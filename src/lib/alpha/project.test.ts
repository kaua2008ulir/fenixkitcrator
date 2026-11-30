import { describe, it, expect } from "vitest";
import { newProject, commit, undo, redo, current, fromHtmlProject, fromLegacyDesign, clampElement, HISTORY_LIMIT, KIT_MODEL, ORDER_STATUSES } from "./project";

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
  it("order statuses match the original five", () => {
    expect(ORDER_STATUSES).toEqual(["Novo", "Em contato", "Aprovado", "Em produção", "Entregue"]);
  });
});
