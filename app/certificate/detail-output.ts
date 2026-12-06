import { inlineImages, normalizeCanvasColors } from "@/lib/pdf-client";

type DetailPageImage = { bytes: Uint8Array<ArrayBuffer>; width: number; height: number };

export async function renderDetailPageImages(container: HTMLElement): Promise<DetailPageImage[]> {
  const papers = container.querySelectorAll<HTMLElement>(".certificate-flow-paper.certificate-print-root");
  if (!papers.length) throw new Error("출력할 교육이수 상세내역서가 없습니다.");

  await document.fonts.ready;
  const pages: DetailPageImage[] = [];

  for (const paper of papers) {
    const content = paper.querySelector(".certificate-flow-detail");
    const pageNumber = paper.querySelector(".certificate-flow-number");
    const lastContent = content?.lastElementChild ?? content?.previousElementSibling;
    if (!lastContent || !pageNumber || lastContent.getBoundingClientRect().bottom > pageNumber.getBoundingClientRect().top + 1) {
      throw new Error("상세내역서의 본문이 A4 인쇄 영역을 벗어났습니다.");
    }

    pages.push(await captureCertificatePaper(paper));
  }
  return pages;
}

export async function captureCertificatePaper(paper: HTMLElement): Promise<DetailPageImage> {
  const { default: html2canvas } = await import("html2canvas");
  await document.fonts.ready;
  const snapshot = paper.cloneNode(true) as HTMLElement;
  snapshot.classList.remove("certificate-print-root");
  snapshot.setAttribute("aria-hidden", "true");
  Object.assign(snapshot.style, {
    position: "fixed",
    top: "0",
    left: "-12000px",
    margin: "0",
    pointerEvents: "none",
  });
  document.body.appendChild(snapshot);

  try {
    await inlineImages(snapshot);
    normalizeCanvasColors(snapshot);
    const width = snapshot.offsetWidth;
    const height = snapshot.offsetHeight;
    const canvas = await html2canvas(snapshot, {
      backgroundColor: "#fff",
      scale: 2.5,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: width,
      windowHeight: height,
      ignoreElements: (element) => element.parentElement === document.body && element !== snapshot && element.tagName !== "STYLE",
      onclone: (clonedDocument, clonedPage) => {
        clonedDocument.documentElement.style.overflow = "hidden";
        clonedDocument.body.style.margin = "0";
        clonedPage.style.position = "relative";
        clonedPage.style.left = "0";
      },
    });
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((image) => image ? resolve(image) : reject(new Error("상세내역서 페이지를 변환하지 못했습니다.")), "image/jpeg", 0.94);
    });
    return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
  } finally {
    snapshot.remove();
  }
}

export async function printDetailPageImages(pages: DetailPageImage[], title: string) {
  const frame = document.createElement("iframe");
  frame.title = title;
  frame.setAttribute("aria-hidden", "true");
  Object.assign(frame.style, { position: "fixed", width: "1px", height: "1px", opacity: "0", pointerEvents: "none" });
  document.body.appendChild(frame);
  const urls: string[] = [];
  const cleanup = () => {
    frame.remove();
    urls.forEach((url) => URL.revokeObjectURL(url));
  };

  try {
    const printDocument = frame.contentDocument;
    const printWindow = frame.contentWindow;
    if (!printDocument || !printWindow) throw new Error("상세내역서 인쇄 화면을 열지 못했습니다.");
    printDocument.title = title;
    printDocument.documentElement.lang = "ko";
    const style = printDocument.createElement("style");
    style.textContent = `
      @page { size: A4 portrait; margin: 0; }
      html, body { margin: 0; padding: 0; }
      .sheet { width: 210mm; height: 296.5mm; box-sizing: border-box; padding-top: .25mm; break-inside: avoid; break-after: page; }
      .sheet:last-child { break-after: auto; }
      .sheet img { display: block; margin: auto; width: 209.45mm; height: 296.25mm; object-fit: contain; }
    `;
    printDocument.head.appendChild(style);
    const images = pages.map(({ bytes }, index) => {
      const section = printDocument.createElement("section");
      section.className = "sheet";
      const image = printDocument.createElement("img");
      image.alt = `교육이수 상세내역서 ${index + 1}페이지`;
      const url = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" }));
      urls.push(url);
      image.src = url;
      section.appendChild(image);
      printDocument.body.appendChild(section);
      return image;
    });
    await Promise.all(images.map((image) => image.decode()));
    printWindow.addEventListener("afterprint", cleanup, { once: true });
    printWindow.focus();
    printWindow.print();
  } catch (error) {
    cleanup();
    throw error;
  }
}
