import antonUrl from "@/assets/fonts/anton.ttf?url";
import barlowCondensedUrl from "@/assets/fonts/barlow-condensed.ttf?url";
import bebasNeueUrl from "@/assets/fonts/bebas-neue.ttf?url";
import manropeUrl from "@/assets/fonts/manrope.ttf?url";
import tekoUrl from "@/assets/fonts/teko.ttf?url";

const FONT_SOURCES = [
  { family: "Anton", weight: 400, url: antonUrl },
  { family: "Barlow Condensed", weight: 400, url: barlowCondensedUrl },
  { family: "Bebas Neue", weight: 400, url: bebasNeueUrl },
  { family: "Manrope", weight: 400, url: manropeUrl },
  { family: "Teko", weight: 500, url: tekoUrl },
] as const;

let fontCssPromise: Promise<string> | null = null;

function blobDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível incorporar uma fonte."));
    reader.readAsDataURL(blob);
  });
}

/** Embedded fonts make standalone SVG and rasterized PNG match the editor. */
function embeddedFonts() {
  fontCssPromise ??= Promise.all(FONT_SOURCES.map(async (font) => {
    const response = await fetch(font.url);
    if (!response.ok) throw new Error(`Não foi possível carregar a fonte ${font.family}.`);
    const data = await blobDataUrl(await response.blob());
    return `@font-face{font-family:'${font.family}';font-style:normal;font-weight:${font.weight};src:url('${data}') format('truetype')}`;
  })).then((faces) => faces.join("\n"));
  return fontCssPromise;
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function safeName(name: string) {
  return name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "uniforme";
}

function sheet(front: SVGSVGElement, back: SVGSVGElement, name: string, watermark: boolean, fonts: string) {
  const mark = watermark
    ? `<text x="380" y="210" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#0b1220" opacity=".08" transform="rotate(-24 380 210)">${escapeXml(name)} · ALPHA KITS</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="1520" height="800"><style>:root{--kit-outline:rgba(0,0,0,.4);--kit-shade:#000;--primary:#d7ff3a;--background:#fff}${fonts}</style><rect width="760" height="400" fill="#ffffff"/><svg x="0" y="0" width="380" height="400" viewBox="10 20 380 400">${front.innerHTML}</svg><svg x="380" y="0" width="380" height="400" viewBox="10 20 380 400">${back.innerHTML}</svg>${mark}</svg>`;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSvg(front: SVGSVGElement, back: SVGSVGElement, name: string, watermark = false) {
  const xml = sheet(front, back, name, watermark, await embeddedFonts());
  download(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }), `${safeName(name)}-frente-costas.svg`);
}

/** Original Alpha Kits export size: 2280 × 1200, white background. */
export async function exportPng(front: SVGSVGElement, back: SVGSVGElement, name: string, watermark = false) {
  const xml = sheet(front, back, name, watermark, await embeddedFonts());
  const source = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Não foi possível preparar a imagem."));
      image.src = source;
    });
    const canvas = document.createElement("canvas");
    canvas.width = 2280;
    canvas.height = 1200;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas não disponível.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Falha ao gerar PNG.")), "image/png"));
    download(blob, `${safeName(name)}-2280x1200.png`);
  } finally {
    URL.revokeObjectURL(source);
  }
}
