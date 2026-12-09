import { describe, it, expect } from "vitest";
import {
  newProject, commit, undo, redo, current, fromHtmlProject, fromLegacyDesign, clampElement,
  HISTORY_LIMIT, KIT_MODEL, ORDER_STATUSES, moveElement, duplicateElement, applyPalette, fromStoredDesign,
} from "./project";

describe("Alpha Kits foundation", () => {
  it("kit model keeps original parts for both views", () => {
    const ids = KIT_MODEL.parts.map((p) => `${p.id}:${p.s}`);
    expect(ids).toContain("punhos:f"); expect(ids).toContain("punhos:b"); expect(ids).toContain("sombra:f");
    expect(Object.keys(newProject().p).sort()).toEqual(["camisa", "gola", "mangas", "punhos", "short"]);
  });
  it("history keeps at most 80 states", () => {
    let h = { stack: [] as string[], index: -1 };
    for (let i = 0; i < 100; i++) h = commit(h, newProject(`n${i}`));
    expect(h.stack.length).toBe(HISTORY_LIMIT);
    expect(current(undo(h)).name).toBe("n98");
    expect(current(redo(undo(h))).name).toBe("n99");
  });
  it("element scale capped at 6x and rotation at ±180", () => {
    const e = clampElement({ id: "a", k: "t", v: "f", x: 0, y: 0, s: 9, r: 270, l: false });
    expect(e.s).toBe(6); expect(e.r).toBe(180);
  });
  it("locked elements cannot be moved", () => {
    const project = fromLegacyDesign({ playerNumber: "10" });
    const id = project.e[0]!.id;
    const locked = { ...project, e: project.e.map((e) => ({ ...e, l: true })) };
    expect(moveElement(locked, id, 999, 999)).toBe(locked);
  });
  it("duplicating an element creates a different id and preserves the original", () => {
    const project = fromLegacyDesign({ playerName: "ALPHA" });
    const result = duplicateElement(project, project.e[0]!.id, "copy-id");
    expect(result.element?.id).toBe("copy-id");
    expect(result.project.e).toHaveLength(2);
    expect(result.project.e[0]?.id).not.toBe("copy-id");
  });
  it("the original blue and lime palette updates all five editable pieces", () => {
    const result = applyPalette(newProject(), ["#1e40af", "#d7ff3a", "#0b1220"]);
    expect(result.p.camisa?.c).toBe("#1e40af");
    expect(result.p.mangas?.c).toBe("#1e40af");
    expect(result.p.gola?.c).toBe("#d7ff3a");
    expect(result.p.punhos?.c).toBe("#d7ff3a");
    expect(result.p.short?.c).toBe("#0b1220");
  });
  it("HTML project conversion keeps colors and does not mutate the original", () => {
    const raw = { name: "Time", m: "kit", p: { camisa: { c: "#c8102e", pt: "list", c2: "#fff", v: true } }, e: [], pr: [] };
    const copy = JSON.stringify(raw);
    const p = fromHtmlProject(raw);
    expect(p.p["camisa"]?.c).toBe("#c8102e"); expect(p.p["gola"]?.c).toBe("#d7ff3a");
    expect(JSON.stringify(raw)).toBe(copy);
  });
  it("legacy design: number only on back when placement is back", () => {
    const p = fromLegacyDesign({ bodyColor: "#111111", playerNumber: "10", numberPlacement: "back" });
    expect(p.p["camisa"]?.c).toBe("#111111");
    expect(p.e.filter((e) => e.t === "10").map((e) => e.v)).toEqual(["b"]);
  });
  it("stored legacy designs use the compatibility converter when reopened", () => {
    const project = fromStoredDesign({ bodyColor: "#123456", playerNumber: "9", numberPlacement: "back" }, "Antigo");
    expect(project.name).toBe("Antigo");
    expect(project.p.camisa?.c).toBe("#123456");
    expect(project.e.find((element) => element.role === "number")?.t).toBe("9");
  });
  it("legacy crest conversion applies the crest to chest and shorts", () => {
    const p = fromLegacyDesign({ crestDataUrl: "data:image/png;base64,AA==" });
    expect(p.e.filter((e) => e.role === "crest")).toHaveLength(2);
  });
  it("order statuses match the original five", () => {
    expect(ORDER_STATUSES).toEqual(["Novo", "Em contato", "Aprovado", "Em produção", "Entregue"]);
  });
});
