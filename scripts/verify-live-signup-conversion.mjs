// Real site HTML/JS (or a local export via OUT) + real wcslog.js. Firebase, Firestore and the API are faked;
// Naver collection requests are captured and answered locally. No member is created and nothing reaches Naver.
// Usage: node scripts/verify-live-signup-conversion.mjs (live) or OUT=<export dir> ... (local export before deploy).
import fs from "fs"; import path from "path";
import { chromium, devices } from "playwright";
const OUT = process.env.OUT, SHOT = process.env.SHOT;
const mime = { ".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".txt":"text/x-component",".woff2":"font/woff2",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".json":"application/json",".ttf":"font/ttf" };
const now = () => new Date().toISOString(), uid = "privateU-signupcheck", mail = "signupcheck@example.invalid";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = `${b64({alg:"none"})}.${b64({sub:uid,user_id:uid,exp:Math.floor(Date.now()/1000)+3600,iat:Math.floor(Date.now()/1000),firebase:{sign_in_provider:"password"}})}.x`;
async function run(profile, kind, tick) {
  const browser = await chromium.launch({ executablePath: process.env.RESETEDU_CHROMIUM, args:["--no-sandbox"] });
  const ctx = await browser.newContext({ ...(profile==="mobile"?devices["Pixel 7"]:{viewport:{width:1366,height:900}}), serviceWorkers:"block" });
  const beacons=[], errors=[], docs={}, sessions={}; let sid=0, created=0;
  const cors = (r) => ({ "access-control-allow-origin": r.headers().origin||"https://resetedu.kr","access-control-allow-headers":r.headers()["access-control-request-headers"]||"*","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-credentials":"true","access-control-expose-headers":"*" });
  const push=(s,m)=>{ s.q.push([++s.id,[m]]); s.wake?.(); };
  const handle=(s,m)=>{
    if (s.kind==="Listen") { if(m.removeTarget) push(s,{targetChange:{targetChangeType:"REMOVE",targetIds:[m.removeTarget]}}); if(!m.addTarget) return; const t=m.addTarget.targetId, time=now();
      push(s,{targetChange:{targetChangeType:"ADD",targetIds:[t]}});
      for (const name of m.addTarget.documents?.documents||[]) push(s, docs[name]?{documentChange:{document:{name,fields:docs[name],createTime:time,updateTime:time},targetIds:[t]}}:{documentDelete:{document:name,readTime:time,removedTargetIds:[t]}});
      push(s,{targetChange:{targetChangeType:"CURRENT",targetIds:[t],resumeToken:"AA==",readTime:time}});
      push(s,{targetChange:{targetChangeType:"NO_CHANGE",targetIds:[],resumeToken:"AA==",readTime:time}});
    } else if (!m.writes) push(s,{streamId:"1",streamToken:"AA=="});
    else { const time=now(); for (const w of m.writes) if(w.update) docs[w.update.name]={...docs[w.update.name],...w.update.fields};
      push(s,{streamId:"1",streamToken:"AA==",writeResults:m.writes.map(w=>({updateTime:time,transformResults:(w.updateTransforms||[]).map(()=>({timestampValue:time}))})),commitTime:time}); }
  };
  await ctx.route("**/*", async (route) => {
    const r=route.request(), u=new URL(r.url());
    try {
      if (r.method()==="OPTIONS") return await route.fulfill({status:204,headers:cors(r)});
      if (u.hostname==="resetedu.kr") {
        if (!OUT) return await route.continue();
        let f=path.join(OUT,decodeURIComponent(u.pathname)); if (fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,"index.html");
        return await (fs.existsSync(f)?route.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||"application/octet-stream"}):route.fulfill({status:404,body:""}));
      }
      if (u.hostname==="wcs.naver.net"&&u.pathname==="/wcslog.js") return await route.continue();
      if (/naver\.(com|net)$/.test(u.hostname)) { beacons.push(decodeURIComponent(u.href+" "+(r.postData()||""))); return await route.fulfill({status:200,headers:cors(r),body:""}); }
      if (u.hostname==="firestore.googleapis.com") {
        const kind=u.pathname.includes("/Listen/")?"Listen":"Write", H={...cors(r),"content-type":"text/plain"}, frame=(x)=>{const t=JSON.stringify(x);return `${t.length}\n${t}`;};
        if (r.method()==="POST") {
          const body=new URLSearchParams(r.postData()||""), msgs=[...body].filter(([k])=>k.endsWith("___data__")).map(([,v])=>JSON.parse(v));
          let s=sessions[u.searchParams.get("SID")]; const fresh=!s;
          if (fresh) { const id="s"+(++sid); s=sessions[id]={kind,q:[],id:0,sid:id}; }
          if (u.searchParams.get("TYPE")==="terminate") return await route.fulfill({headers:H,body:""});
          msgs.forEach(m=>handle(s,m));
          return await route.fulfill({headers:H,body: fresh?frame([[0,["c",s.sid,"",8,12,30000]]]):frame([1,s.id,0])});
        }
        const s=sessions[u.searchParams.get("SID")]; if(!s) return await route.fulfill({headers:H,body:""});
        if(!s.q.length) await Promise.race([new Promise(k=>s.wake=k),new Promise(k=>setTimeout(k,20000))]);
        const q=s.q.splice(0); return await route.fulfill({headers:H,body:q.length?frame(q):frame([[++s.id,["noop"]]])});
      }
      if (u.hostname==="identitytoolkit.googleapis.com") {
        const base={idToken:tok,refreshToken:"r",expiresIn:"3600",localId:uid,email:mail};
        if (/signUp|signInWithCustomToken/.test(u.pathname)) created++;
        return await route.fulfill({headers:cors(r),json:/lookup/.test(u.pathname)?{users:[{localId:uid,email:mail,emailVerified:false,providerUserInfo:[{providerId:"password",rawId:mail,email:mail}]}]}:base});
      }
      if (/workers\.dev$/.test(u.hostname)) return await route.fulfill({headers:cors(r),json:{ok:true,complete:false,prefill:{name:"시험",birthDate:"1990-01-01",phone:"01012345678",email:mail}}});
      return await route.abort();
    } catch {}
  });
  const p=await ctx.newPage(); p.on("pageerror",e=>errors.push(e.message)); p.on("console",m=>{if(m.type()==="error"&&!/net::|Failed to load/.test(m.text()))errors.push(m.text().slice(0,200));});
  if (kind==="naver") {
    await p.addInitScript(()=>{ if(location.pathname==="/auth/naver/"&&!sessionStorage.getItem("seeded")){ sessionStorage.setItem("seeded","1"); localStorage.setItem("resetedu:naver-login-nonce",JSON.stringify({nonce:"n1",at:Date.now()})); sessionStorage.setItem("resetedu:naver-login","nonce=n1&token=t&profile=p&next=%2F"); }});
    await p.goto("https://resetedu.kr/auth/naver/",{waitUntil:"domcontentloaded"});
  } else {
    await p.goto("https://resetedu.kr/signup/",{waitUntil:"domcontentloaded"});
    await p.getByPlaceholder("홍길동").fill("시험회원"); await p.getByPlaceholder("19900101").fill("19900101"); await p.getByPlaceholder("010-0000-0000").fill("01012345678");
    await p.getByPlaceholder("name@example.com").fill(mail); await p.getByPlaceholder("8자 이상").fill("test-pass-123"); await p.getByPlaceholder("한 번 더 입력").fill("test-pass-123");
  }
  const box=p.getByLabel("[선택] 네이버 광고 측정 동의"); await box.waitFor({timeout:20000});
  const initial=await box.isChecked(); await p.getByLabel("필수 약관 전체 동의").check(); const afterAll=await box.isChecked();
  const before=beacons.length; if (tick) await box.check();
  await p.waitForTimeout(2500);
  if (SHOT&&tick) { await box.scrollIntoViewIfNeeded(); await p.screenshot({path:`${SHOT}/${profile}-${kind}.png`}); }
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  await p.getByRole("button",{name:kind==="naver"?"동의하고 바로 시작하기":"회원가입하고 바로 시작하기"}).click();
  await p.waitForURL(x=>x.pathname==="/",{timeout:30000}).catch(()=>errors.push("no redirect: "+p.url()));
  await p.waitForTimeout(5000);
  const su=beacons.filter(x=>x.includes("sign_up")); 
  const r={profile,kind,tick,initial,afterAll,beforeConsent:before,created,finalPath:new URL(p.url()).pathname,beacons:beacons.length,signUp:su.length,account:su.every(x=>x.includes("s_282e28d6411b")),leak:beacons.some(x=>/signupcheck|시험|01012345678|19900101|1990-01-01/.test(x)),overflow,errors:errors.slice(0,4)};
  if (process.env.V&&su[0]) console.log(su[0].slice(0,700));
  await browser.close(); return r;
}
let bad=0;
for (const prof of ["desktop","mobile"]) for (const kind of ["email","naver"]) for (const tick of [true,false]) {
  let r; try { r=await run(prof,kind,tick); } catch(e) { r={prof,kind,tick,error:String(e).slice(0,400)}; }
  const ok=!r.error&&!r.initial&&!r.afterAll&&r.beforeConsent===0&&r.finalPath==="/"&&r.signUp===(tick?1:0)&&(tick||r.beacons===0)&&r.account&&!r.leak&&!r.overflow; if(!ok) bad++;
  console.log(ok?"PASS":"FAIL",JSON.stringify(r));
}
process.exit(bad?1:0);
