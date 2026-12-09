/**
 * Alpha Kits project document (v1) — foundation for the editor rebuild.
 * Mirrors the original HTML state shape (m, p, e, pr) with explicit types.
 */
import kit from "./kit-model.json";

export type View = "f" | "b";
export interface ModelPart { id: string; n: string; d: string[]; tf?: string; s: "*" | "f" | "b"; c?: string; st?: 1; o?: number }
export interface KitModel { id: string; n: string; t: string; vb?: number[]; ov?: number[]; groups?: Record<string, string[]>; parts: ModelPart[] }
export type PartPattern = "none" | "list" | "hor" | "diag" | "gra" | "xad" | "pts";
export interface PartState { c: string; pt: PartPattern; c2: string; v: boolean }
export type ElementKind = "t" | "sh" | "sp" | "im";
export type SponsorSlot = "belly" | "sleeve" | "back-top" | "back-bottom" | "shorts-back";
export interface KitElement {
  id: string; k: ElementKind; v: View; x: number; y: number; s: number; r: number; l: boolean;
  t?: string; f?: string; sz?: number; fi?: string; st?: string; sw?: number; bg?: string;
  src?: string; w?: number; h?: number; role?: "text" | "name" | "number" | "crest" | "sponsor" | "image";
  slot?: SponsorSlot;
}
export interface PrintLayer { id: string; pid: string; tg: string; vw: string; fit: "cover" | "tile" | "mold"; sc: number; x: number; y: number; r: number; op: number; fl: boolean; tn: boolean; tc: string; cm: Record<string, string>; sep?: boolean; ov?: number; svg?: string }
export interface AlphaProject { version: 1; name: string; m: string; p: Record<string, PartState>; e: KitElement[]; pr: PrintLayer[] }

export const KIT_MODEL = kit as unknown as KitModel;
export const HISTORY_LIMIT = 80;
export const LIMITS = { clientImageBytes: 3e6, modelSvgBytes: 2e6, modelMaxShapes: 80, stampSvgChars: 6e5, fontBytes: 5e5, maxScale: 6, minRotation: -180, maxRotation: 180, svgColors: 12, favorites: 12, recents: 12, vaultPassword: 12 } as const;
export const ORDER_STATUSES = ["Novo", "Em contato", "Aprovado", "Em produção", "Entregue"] as const;

const OPT = ["laterais", "faixa", "plk"];
const DEF: Record<string, string> = { corpo: "#1e40af", mangas: "#1e40af", gola: "#d7ff3a", punhos: "#d7ff3a", laterais: "#0b1220", faixa: "#d7ff3a", plk: "#0b1220", barras: "#d7ff3a", cos: "#d7ff3a" };

export const PALETTES = [
  { name: "Azul e lima", colors: ["#1e40af", "#d7ff3a", "#0b1220"] },
  { name: "Vermelho e branco", colors: ["#c8102e", "#ffffff", "#111111"] },
  { name: "Verde e amarelo", colors: ["#0a7d3b", "#ffd400", "#0a2e18"] },
  { name: "Preto e dourado", colors: ["#111111", "#d4af37", "#2b2b2b"] },
  { name: "Branco e azul", colors: ["#ffffff", "#1e40af", "#0b1220"] },
  { name: "Laranja e grafite", colors: ["#f26a1b", "#ffffff", "#2a2d34"] },
] as const;

export const SPONSOR_SLOTS: Record<SponsorSlot, { label: string; v: View; x: number; y: number }> = {
  belly: { label: "Barriga (frente)", v: "f", x: 200, y: 176 },
  sleeve: { label: "Manga", v: "f", x: 292, y: 120 },
  "back-top": { label: "Costas (em cima)", v: "b", x: 200, y: 65 },
  "back-bottom": { label: "Costas (em baixo)", v: "b", x: 200, y: 300 },
  "shorts-back": { label: "Short (costas)", v: "b", x: 200, y: 350 },
};

export function partsOf(m: KitModel, back: boolean) {
  return m.parts.filter((p) => p.s === "*" || p.s === (back ? "b" : "f"));
}

/** Build per-part state, keeping existing colors (same as original mkP). */
export function makeParts(m: KitModel, old: Record<string, PartState> = {}) {
  const out: Record<string, PartState> = {};
  for (const x of [...partsOf(m, false), ...partsOf(m, true)]) {
    if (x.st) continue;
    out[x.id] = old[x.id] ?? { c: DEF[x.id] ?? x.c ?? "#9aa3af", pt: "none", c2: "#ffffff", v: !OPT.includes(x.id) };
  }
  return out;
}

export function newProject(name = "Meu uniforme"): AlphaProject {
  return { version: 1, name, m: "kit", p: makeParts(KIT_MODEL), e: [], pr: [] };
}

export const clampElement = (e: KitElement): KitElement => ({
  ...e,
  s: Math.max(0.1, Math.min(LIMITS.maxScale, e.s)),
  r: Math.max(LIMITS.minRotation, Math.min(LIMITS.maxRotation, e.r)),
});

export function applyPalette(project: AlphaProject, colors: readonly string[]): AlphaProject {
  const [main = "#1e40af", contrast = "#d7ff3a", shorts = "#0b1220"] = colors;
  const p = structuredClone(project.p);
  const set = (id: string, c: string) => { if (p[id]) p[id] = { ...p[id], c }; };
  set("camisa", main); set("mangas", main); set("gola", contrast); set("punhos", contrast); set("short", shorts);
  return { ...project, p };
}

export function makeElement(kind: "texto" | "nome" | "numero" | "escudo" | "patro", view: View, id: string): KitElement {
  const back = view === "b";
  const base: KitElement = { id, k: "t", v: view, x: 200, y: 150, s: 1, r: 0, l: false, f: "Bebas Neue", sz: 40, fi: "#ffffff", st: "#0b1220", sw: 0, t: "TEXTO", role: "text" };
  if (kind === "nome") return { ...base, t: "SOBRENOME", sz: 32, y: back ? 88 : 130, role: "name" };
  if (kind === "numero") return { ...base, t: "10", f: "Anton", sz: back ? 120 : 56, y: back ? 190 : 170, sw: 2, role: "number" };
  if (kind === "escudo") return { ...base, k: "sh", fi: "#d7ff3a", x: 245, y: 105, s: 0.8, role: "crest" };
  if (kind === "patro") return { ...base, k: "sp", t: "SEU LOGO", sz: 24, f: "Barlow Condensed", bg: "#ffffff", fi: "#0b1220", y: 176, role: "sponsor", slot: back ? "back-bottom" : "belly" };
  return base;
}

export function patchElement(project: AlphaProject, id: string, patch: Partial<KitElement>): AlphaProject {
  return { ...project, e: project.e.map((e) => e.id === id ? clampElement({ ...e, ...patch }) : e) };
}

/** Locked elements deliberately ignore pointer movement. */
export function moveElement(project: AlphaProject, id: string, x: number, y: number): AlphaProject {
  const found = project.e.find((e) => e.id === id);
  if (!found || found.l) return project;
  return patchElement(project, id, { x: Math.round(x), y: Math.round(y) });
}

export function duplicateElement(project: AlphaProject, id: string, newId: string): { project: AlphaProject; element: KitElement | null } {
  const found = project.e.find((e) => e.id === id);
  if (!found) return { project, element: null };
  const element = { ...structuredClone(found), id: newId, x: found.x + 14, y: found.y + 14, l: false };
  return { project: { ...project, e: [...project.e, element] }, element };
}

export function reorderElement(project: AlphaProject, id: string, direction: 1 | -1): AlphaProject {
  const i = project.e.findIndex((e) => e.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= project.e.length) return project;
  const e = [...project.e];
  [e[i], e[j]] = [e[j]!, e[i]!];
  return { ...project, e };
}

export function transferElement(project: AlphaProject, id: string): AlphaProject {
  const found = project.e.find((e) => e.id === id);
  return found ? patchElement(project, id, { v: found.v === "f" ? "b" : "f", slot: undefined }) : project;
}

export function placeSponsor(project: AlphaProject, id: string, slot: SponsorSlot): AlphaProject {
  const at = SPONSOR_SLOTS[slot];
  return patchElement(project, id, { slot, v: at.v, x: at.x, y: at.y });
}

/** Convert a project saved by the original HTML (no version field). Never mutates input. */
export function fromHtmlProject(raw: unknown): AlphaProject {
  const s = structuredClone((raw ?? {}) as Partial<AlphaProject>);
  return {
    version: 1,
    name: typeof s.name === "string" ? s.name : "Meu uniforme",
    m: "kit",
    p: makeParts(KIT_MODEL, s.p ?? {}),
    e: Array.isArray(s.e) ? s.e.map(clampElement) : [],
    pr: Array.isArray(s.pr) ? s.pr : [],
  };
}

/** Convert a design from the current site editor, keeping colors, number, stamps and images. */
export function fromLegacyDesign(d: Record<string, unknown>, name = "Meu uniforme"): AlphaProject {
  const p = newProject(name);
  const col = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : undefined);
  const set = (id: string, c?: string) => { if (c && p.p[id]) p.p[id] = { ...p.p[id]!, c }; };
  set("camisa", col("bodyColor")); set("mangas", col("sleeveColor")); set("gola", col("collarColor"));
  set("punhos", col("collarTrim")); set("short", col("shortsColor"));
  const patterns: Record<string, PartPattern> = { "stripes-v": "list", "stripes-h": "hor", sash: "diag", halves: "gra", checks: "xad" };
  const legacyPattern = col("bodyPattern");
  if (p.p.camisa && legacyPattern && patterns[legacyPattern]) p.p.camisa = { ...p.p.camisa, pt: patterns[legacyPattern], c2: col("bodyPatternColor") ?? "#ffffff" };
  const font = col("fontFamily") ?? "Bebas Neue", fi = col("accentColor") ?? "#ffffff";
  let n = 0; const id = () => `c${++n}`;
  const base = { s: 1, r: 0, l: false, f: font, fi, st: "#0b1220", sw: 0 };
  if (col("playerName")) p.e.push({ ...base, id: id(), k: "t", v: "b", x: 200, y: 88, t: col("playerName"), sz: 32, role: "name" });
  const num = col("playerNumber");
  if (num) {
    p.e.push({ ...base, id: id(), k: "t", v: "b", x: 200, y: 190, t: num, sz: 120, sw: 2, role: "number" });
    if (d["numberPlacement"] !== "back") p.e.push({ ...base, id: id(), k: "t", v: "f", x: 200, y: 170, t: num, sz: 56, sw: 2, role: "number" });
    if (d["numberPlacement"] === "back-front-shorts") p.e.push({ ...base, id: id(), k: "t", v: "f", x: 165, y: 335, t: num, sz: 28, role: "number" });
  }
  for (const [k, v, y, slot] of [["sponsor", "f", 176, "belly"], ["sponsorBack", "b", 300, "back-bottom"]] as const) {
    const t = col(k); if (t) p.e.push({ ...base, id: id(), k: "sp", v, x: 200, y, t, sz: 24, bg: "#ffffff", fi: "#0b1220", role: "sponsor", slot });
  }
  const sleeve = col("sponsorSleeve");
  if (sleeve) p.e.push({ ...base, id: id(), k: "sp", v: "f", x: 292, y: 120, t: sleeve, sz: 15, bg: "#ffffff", fi: "#0b1220", role: "sponsor", slot: "sleeve" });
  for (const [k, x] of [["logoDataUrl", 155], ["crestDataUrl", 245]] as const) {
    const src = col(k); if (src) p.e.push({ ...base, id: id(), k: "im", v: "f", x, y: 105, src, w: 40, h: 40, role: k === "crestDataUrl" ? "crest" : "image" });
  }
  const crest = col("crestDataUrl");
  if (crest) p.e.push({ ...base, id: id(), k: "im", v: "f", x: 165, y: 325, src: crest, w: 28, h: 28, role: "crest" });
  const sponsors = Array.isArray(d["sponsors"]) ? d["sponsors"] as Array<Record<string, unknown>> : [];
  for (const item of sponsors) {
    const src = col2(item, "imageDataUrl"); const slot = col2(item, "position") as SponsorSlot;
    if (!src || !SPONSOR_SLOTS[slot]) continue;
    const at = SPONSOR_SLOTS[slot];
    p.e.push({ id: id(), k: "im", v: at.v, x: at.x + (Number(item["dx"]) || 0) / 100, y: at.y + (Number(item["dy"]) || 0) / 100, s: Math.max(0.1, Math.min(6, Number(item["scale"]) || 1)), r: 0, l: false, src, w: 90, h: 55, role: "sponsor", slot });
  }
  const stamp = col("stampSvg");
  if (stamp) p.pr.push({ id: id(), pid: col("stampId") ?? "estampa", tg: "corpo", vw: "fb", fit: "cover", sc: 1, x: 0, y: 0, r: 0, op: 1, fl: false, tn: false, tc: "#ffffff", cm: {}, svg: stamp });
  return p;
}

function col2(d: Record<string, unknown>, k: string) { return typeof d[k] === "string" ? d[k] : undefined; }

/** Read either the versioned Alpha document or a design saved by the previous editor. */
export function fromStoredDesign(raw: unknown, name = "Meu uniforme"): AlphaProject {
  const source = (raw ?? {}) as Record<string, unknown>;
  return source["version"] === 1 && source["p"] ? fromHtmlProject(source) : fromLegacyDesign(source, name);
}

/** Undo/redo history capped at HISTORY_LIMIT snapshots. */
export interface History { stack: string[]; index: number }
export function commit(h: History, project: AlphaProject): History {
  const snap = JSON.stringify(project);
  if (h.stack[h.index] === snap) return h;
  const stack = [...h.stack.slice(0, h.index + 1), snap].slice(-HISTORY_LIMIT);
  return { stack, index: stack.length - 1 };
}
export const undo = (h: History): History => (h.index > 0 ? { ...h, index: h.index - 1 } : h);
export const redo = (h: History): History => (h.index < h.stack.length - 1 ? { ...h, index: h.index + 1 } : h);
export const current = (h: History) => JSON.parse(h.stack[h.index]!) as AlphaProject;
