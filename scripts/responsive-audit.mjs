import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

const baseUrl = process.env.AUDIT_BASE_URL || "http://127.0.0.1:3000";
const outputDir = process.env.AUDIT_OUTPUT_DIR || "tmp-screenshots/responsive-audit";
const chromium = process.env.CHROMIUM_PATH || "chromium";
const widths = (process.env.AUDIT_WIDTHS || "280,320,360,375,390,412,430,480,768,1024,1440")
  .split(",")
  .map(Number)
  .filter(Boolean);
const routes = (process.env.AUDIT_ROUTES || "/,/courses,/courses/dui-prevention,/family-education,/prison-education,/login,/signup,/dashboard,/course-room,/prevention-documents,/checkout,/payment")
  .split(",")
  .filter(Boolean);

await mkdir(outputDir, { recursive: true });
const chrome = spawn(chromium, [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  "--hide-scrollbars",
  "--remote-debugging-port=9223",
  `--user-data-dir=/tmp/resetedu-responsive-audit-${process.pid}`,
  "about:blank",
], { stdio: "ignore" });

async function waitForDebugger() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch("http://127.0.0.1:9223/json/version");
      if (response.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Chromium debugger did not become ready");
}

function connect(url) {
  const socket = new WebSocket(url);
  let nextId = 1;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  };
  const ready = new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  return {
    ready,
    send(method, params = {}) {
      const id = nextId++;
      socket.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
    close: () => socket.close(),
  };
}

async function openPage() {
  const response = await fetch("http://127.0.0.1:9223/json/new?about:blank", { method: "PUT" });
  const target = await response.json();
  return { target, client: connect(target.webSocketDebuggerUrl) };
}

async function evaluate(client, expression) {
  const result = await client.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return result.result.value;
}

const results = [];
try {
  await waitForDebugger();
  for (const width of widths) {
    for (const route of routes) {
      const { target, client } = await openPage();
      await client.ready;
      await client.send("Page.enable");
      await client.send("Runtime.enable");
      await client.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: width < 768 ? 900 : 1000,
        deviceScaleFactor: 1,
        mobile: width < 768,
        screenWidth: width,
        screenHeight: width < 768 ? 900 : 1000,
      });
      await client.send("Page.navigate", { url: baseUrl + route });
      await delay(1800);
      const audit = await evaluate(client, `(() => {
        const root = document.documentElement;
        const viewportWidth = root.clientWidth;
        const visible = (element) => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
        };
        const selector = (element) => {
          const id = element.id ? "#" + element.id : "";
          const classes = [...element.classList].slice(0, 3).map((item) => "." + CSS.escape(item)).join("");
          return element.tagName.toLowerCase() + id + classes;
        };
        const outside = [...document.body.querySelectorAll("*")]
          .filter(visible)
          .map((element) => ({ element, rect: element.getBoundingClientRect() }))
          .filter(({ rect }) => rect.right > viewportWidth + 1 || rect.left < -1)
          .filter(({ element }) => {
            if (element.closest("[data-responsive-audit-ignore], .overflow-x-auto, [class*='overflow-x-auto'], [class*='snap-x']")) return false;
            for (let parent = element.parentElement; parent; parent = parent.parentElement) {
              const overflow = getComputedStyle(parent).overflowX;
              if (overflow === "hidden" || overflow === "clip") return false;
            }
            return true;
          })
          .slice(0, 12)
          .map(({ element, rect }) => ({ selector: selector(element), left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) }));
        const smallTargets = [...document.querySelectorAll("a, button, input:not([type=hidden]), select, textarea, [role=button]")]
          .filter(visible)
          .map((element) => ({ element, rect: element.getBoundingClientRect() }))
          .filter(({ rect }) => rect.width < 44 || rect.height < 44)
          .slice(0, 12)
          .map(({ element, rect }) => ({ selector: selector(element), width: Math.round(rect.width), height: Math.round(rect.height), text: (element.textContent || element.getAttribute("aria-label") || "").trim().slice(0, 40) }));
        return {
          url: location.pathname,
          title: document.title,
          viewportWidth,
          scrollWidth: root.scrollWidth,
          bodyScrollWidth: document.body.scrollWidth,
          overflow: root.scrollWidth > viewportWidth + 1 || document.body.scrollWidth > viewportWidth + 1,
          outside,
          smallTargets,
        };
      })()`);
      results.push({ width, route, ...audit });
      if ([280, 390, 480, 768, 1440].includes(width) && ["/", "/courses", "/checkout", "/course-room"].includes(route)) {
        const capture = await client.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
        const slug = route === "/" ? "home" : route.slice(1).replaceAll("/", "-");
        await writeFile(`${outputDir}/${slug}-${width}.png`, Buffer.from(capture.data, "base64"));
      }
      client.close();
      await fetch(`http://127.0.0.1:9223/json/close/${target.id}`, {
        signal: AbortSignal.timeout(500),
      }).catch(() => undefined);
    }
  }
  await writeFile(`${outputDir}/report.json`, JSON.stringify(results, null, 2));
  const failures = results.filter((result) => result.overflow);
  console.log(JSON.stringify({ pages: results.length, failures: failures.length, failuresDetail: failures }, null, 2));
} finally {
  chrome.kill("SIGTERM");
}
