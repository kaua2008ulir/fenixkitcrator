/**
 * Alpha Kits project document (v1) — foundation for the editor rebuild.
 * Mirrors the original HTML state shape (m, p, e, pr) with explicit types.
 */
import kit from "./kit-model.json";

export type View = "f" | "b";
export interface ModelPart { id: string; n: string; d: string[]; tf?: string; s: "*" | "f" | "b"; c?: string; st?: 1; o?: number }
export interface KitModel { id: string; n: string; t: string; vb?: number[]; ov?: number[]; groups?: Record<string, string[]>; parts: ModelPart[] }
export interface PartState { c: string; pt: string; c2: string; v: boolean }
export type ElementKind = "t" | "sh" | "sp" | "im";
export interface KitElement {
  id: string; k: ElementKind; v: View; x: number; y: number; s: number; r: number; l: boolean;
  t?: string; f?: string; sz?: number; fi?: string; st?: string; sw?: number; bg?: string;
  src?: string; w?: number; h?: number;
}
export interface PrintLayer { id: string; pid: string; tg: string; vw: string; fit: "cover" | "tile" | "mold"; sc: number; x: number; y: number; r: number; op: number; fl: boolean; tn: boolean; tc: string; cm: Record<string, string>; sep?: boolean; ov?: number }
export interface AlphaProject { version: 1; name: string; m: string; p: Record<string, PartState>; e: KitElement[]; pr: PrintLayer[] }

export const KIT_MODEL = kit as unknown as KitModel;
export const HISTORY_LIMIT = 80;
export const LIMITS = { clientImageBytes: 3e6, modelSvgBytes: 2e6, modelMaxShapes: 80, stampSvgChars: 6e5, fontBytes: 5e5, maxScale: 6, minRotation: -180, maxRotation: 180, svgColors: 12, favorites: 12, recents: 12, vaultPassword: 12 } as const;
export const ORDER_STATUSES = ["Novo", "Em contato", "Aprovado", "Em produção", "Entregue"] as const;

const OPT = ["laterais", "faixa", "plk"];
const DEF: Record<string, string> = { corpo: "#1e40af", mangas: "#1e40af", gola: "#d7ff3a", punhos: "#d7ff3a", laterais: "#0b1220", faixa: "#d7ff3a", plk: "#0b1220", barras: "#d7ff3a", cos: "#d7ff3a" };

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

/** Convert a design from the current site editor, keeping colors, name, number and images. */
export function fromLegacyDesign(d: Record<string, unknown>, name = "Meu uniforme"): AlphaProject {
  const p = newProject(name);
  const col = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : undefined);
  const set = (id: string, c?: string) => { if (c && p.p[id]) p.p[id] = { ...p.p[id]!, c }; };
  set("camisa", col("bodyColor")); set("mangas", col("sleeveColor")); set("gola", col("collarColor"));
  set("punhos", col("collarTrim")); set("short", col("shortsColor"));
  const font = col("fontFamily") ?? "Bebas Neue", fi = col("accentColor") ?? "#ffffff";
  let n = 0; const id = () => `c${++n}`;
  const base = { s: 1, r: 0, l: false, f: font, fi, st: "#0b1220", sw: 0 };
  if (col("playerName")) p.e.push({ ...base, id: id(), k: "t", v: "b", x: 200, y: 88, t: col("playerName"), sz: 32 });
  const num = col("playerNumber");
  if (num) {
    p.e.push({ ...base, id: id(), k: "t", v: "b", x: 200, y: 190, t: num, sz: 120, sw: 2 });
    if (d["numberPlacement"] !== "back") p.e.push({ ...base, id: id(), k: "t", v: "f", x: 200, y: 170, t: num, sz: 56, sw: 2 });
  }
  for (const [k, v, y] of [["sponsor", "f", 176], ["sponsorBack", "b", 300]] as const) {
    const t = col(k); if (t) p.e.push({ ...base, id: id(), k: "sp", v, x: 200, y, t, sz: 24, bg: "#ffffff", fi: "#0b1220" });
  }
  for (const [k, x] of [["logoDataUrl", 155], ["crestDataUrl", 245]] as const) {
    const src = col(k); if (src) p.e.push({ ...base, id: id(), k: "im", v: "f", x, y: 105, src, w: 40, h: 40 });
  }
  return p;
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
