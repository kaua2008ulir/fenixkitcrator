import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, Copy, Download, Eye, EyeOff,
  FileImage, FlipHorizontal2, FolderOpen, ImagePlus, Layers, Lock, Maximize, Moon,
  MoreHorizontal, Palette, Plus, Redo2, RotateCcw, Save, Shield, Shirt, Sparkles,
  Sun, Trash2, Type, Undo2, Unlock, Upload, X, ZoomIn, ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { AlphaKitCanvas } from "@/components/alpha/AlphaKitCanvas";
import { ColorField, EditorField, EditorSection, EmptyState, ToolButton } from "@/components/alpha/EditorUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { useAlphaProject } from "@/hooks/use-alpha-project";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { exportPng, exportSvg } from "@/lib/alpha/export";
import {
  KIT_MODEL, LIMITS, PALETTES, SPONSOR_SLOTS, applyPalette, duplicateElement, fromHtmlProject,
  fromLegacyDesign, makeElement, moveElement, newProject, partsOf, patchElement, placeSponsor,
  reorderElement, transferElement,
  type AlphaProject, type KitElement, type PartPattern, type PartState, type SponsorSlot, type View,
} from "@/lib/alpha/project";
import { whatsAppQuoteUrl } from "@/lib/alpha/whatsapp";
import { DEFAULT_DESIGN, PRESETS } from "@/lib/jersey-types";
import { STAMPS, fetchDbStamps, type Stamp } from "@/lib/stamps";
import { cn } from "@/lib/utils";

const FONTS = ["Bebas Neue", "Anton", "Barlow Condensed", "Teko", "Manrope", "Impact", "Arial Black", "Georgia"];
const PATTERNS: Array<{ value: PartPattern; label: string }> = [
  { value: "none", label: "Liso" }, { value: "list", label: "Listras verticais" },
  { value: "hor", label: "Listras horizontais" }, { value: "diag", label: "Diagonais" },
  { value: "gra", label: "Degradê" }, { value: "xad", label: "Xadrez" }, { value: "pts", label: "Pontos" },
];
const DRAFT_KEY = "alpha-kits-draft-v1";
const COLORS_KEY = "alpha-kits-colors-v1";

function starterProject() {
  return fromLegacyDesign({
    ...DEFAULT_DESIGN,
    bodyColor: "#1e40af", sleeveColor: "#1e40af", collarColor: "#d7ff3a", collarTrim: "#d7ff3a",
    shortsColor: "#0b1220", shortsTrim: "#d7ff3a", fontFamily: "Bebas Neue", sponsor: "ALPHA KITS",
  }, "Meu uniforme");
}

function patternPreview(pattern: PartPattern, base: string, color: string) {
  if (pattern === "list") return `repeating-linear-gradient(90deg,${base} 0 12px,${color} 12px 24px)`;
  if (pattern === "hor") return `repeating-linear-gradient(0deg,${base} 0 12px,${color} 12px 24px)`;
  if (pattern === "diag") return `repeating-linear-gradient(45deg,${base} 0 10px,${color} 10px 20px)`;
  if (pattern === "gra") return `linear-gradient(${base},${color})`;
  if (pattern === "xad") return `conic-gradient(${color} 0 25%,${base} 0 50%,${color} 0 75%,${base} 0) 0 0/20px 20px`;
  if (pattern === "pts") return `radial-gradient(${color} 2px,${base} 2.5px) 0 0/12px 12px`;
  return base;
}

function readImage(file: File): Promise<{ src: string; w: number; h: number }> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) { reject(new Error("Escolha uma imagem PNG, JPG ou SVG.")); return; }
    if (file.size > LIMITS.clientImageBytes) { reject(new Error("Imagem muito grande. Use um arquivo de até 3 MB.")); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler esta imagem."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Não foi possível abrir esta imagem."));
      image.onload = () => {
        const w = 110;
        const h = Math.round(w * (image.naturalHeight || image.height || w) / (image.naturalWidth || image.width || w));
        resolve({ src: String(reader.result), w, h });
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const Route = createFileRoute("/editor")({
  validateSearch: (search: Record<string, unknown>): { design?: string; preset?: string } => ({
    ...(typeof search.design === "string" ? { design: search.design } : {}),
    ...(typeof search.preset === "string" ? { preset: search.preset } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Editor de Uniformes — Alpha Kits" },
      { name: "description", content: "Crie seu uniforme com cores, estampas, nomes, números, escudos e patrocínios em tempo real." },
      { property: "og:title", content: "Editor de Uniformes — Alpha Kits" },
      { property: "og:description", content: "Personalize cada peça, organize camadas e exporte seu uniforme completo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EditorPage,
});

function EditorPage() {
  const initial = useMemo(starterProject, []);
  const { project, apply, live, commitLive, undo, redo, replace, canUndo, canRedo } = useAlphaProject(initial);
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [view, setView] = useState<View | "full">("f");
  const [selectedPart, setSelectedPart] = useState<string | null>("camisa");
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobilePanel, setMobilePanel] = useState<"library" | "properties" | null>(null);
  const [dbStamps, setDbStamps] = useState<Stamp[]>([]);
  const [draftReady, setDraftReady] = useState(false);
  const [designId, setDesignId] = useState<string | null>(search.design ?? null);
  const [saving, setSaving] = useState(false);
  const [watermark, setWatermark] = useState(false);
  const [recents, setRecents] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [copiedColor, setCopiedColor] = useState<string | null>(null);
  const frontExport = useRef<SVGSVGElement>(null);
  const backExport = useRef<SVGSVGElement>(null);

  const allStamps = useMemo(() => [...STAMPS, ...dbStamps], [dbStamps]);
  const selected = project.e.find((element) => element.id === selectedElement) ?? null;
  const activeView: View = view === "full" ? selected?.v ?? "f" : view;
  const part = selectedPart ? project.p[selectedPart] : null;
  const activePartId = selectedPart ?? "camisa";
  const numberElements = project.e.filter((element) => element.role === "number");
  const numberValue = numberElements[0]?.t ?? "";
  const nameValue = project.e.find((element) => element.role === "name")?.t ?? "";
  const numberPlacement = numberElements.some((element) => element.v === "f" && element.y >= 250)
    ? "back-front-shorts"
    : numberElements.some((element) => element.v === "f") ? "back-front" : "back";

  useEffect(() => { fetchDbStamps().then(setDbStamps); }, []);

  useEffect(() => {
    const storedTheme = localStorage.getItem("alpha-theme");
    if (storedTheme === "light" || storedTheme === "dark") setTheme(storedTheme);
    try {
      const colors = JSON.parse(localStorage.getItem(COLORS_KEY) ?? "{}") as { recents?: string[]; favorites?: string[] };
      setRecents((colors.recents ?? []).slice(0, LIMITS.recents));
      setFavorites((colors.favorites ?? []).slice(0, LIMITS.favorites));
    } catch { /* A damaged preference must not block the editor. */ }
    if (search.design || search.preset) { setDraftReady(true); return; }
    try {
      const draft = localStorage.getItem(DRAFT_KEY);
      if (draft) replace(fromHtmlProject(JSON.parse(draft)));
    } catch { toast.error("O rascunho local não pôde ser lido. Um novo projeto foi aberto."); }
    setDraftReady(true);
  }, []);

  useEffect(() => {
    if (!search.preset) return;
    const preset = PRESETS.find((item) => item.name === search.preset);
    if (preset) replace(fromLegacyDesign({ ...DEFAULT_DESIGN, ...preset.design, sponsor: "ALPHA KITS" }, preset.name));
  }, [search.preset]);

  useEffect(() => {
    if (!search.design || !user) return;
    let active = true;
    supabase.from("designs").select("id,name,data").eq("id", search.design).single().then(({ data, error }) => {
      if (!active) return;
      if (error) { toast.error(`Não foi possível abrir o projeto: ${error.message}`); return; }
      replace(fromHtmlProject(data.data));
      setDesignId(data.id);
      toast.success("Projeto aberto para edição.");
    });
    return () => { active = false; };
  }, [search.design, user?.id]);

  useEffect(() => {
    if (!draftReady) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(project)); } catch { /* Storage can be full with uploaded images. */ }
  }, [project, draftReady]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("alpha-theme", theme);
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem(COLORS_KEY, JSON.stringify({ recents, favorites })); } catch { /* Non-critical preferences. */ }
  }, [recents, favorites]);

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (/INPUT|SELECT|TEXTAREA/.test((event.target as HTMLElement).tagName)) return;
      const command = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (command && key === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); }
      else if (command && key === "y") { event.preventDefault(); redo(); }
      else if (command && key === "d" && selectedElement) {
        event.preventDefault();
        const result = duplicateElement(project, selectedElement, crypto.randomUUID());
        if (result.element) { apply(result.project === project ? (p) => p : () => result.project); setSelectedElement(result.element.id); }
      } else if ((event.key === "Delete" || event.key === "Backspace") && selectedElement) {
        event.preventDefault(); apply((p) => ({ ...p, e: p.e.filter((element) => element.id !== selectedElement) })); setSelectedElement(null);
      }
    };
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [project, selectedElement, undo, redo, apply]);

  const updatePart = (patch: Partial<PartState>) => {
    if (!selectedPart) return;
    apply((p) => ({ ...p, p: { ...p.p, [selectedPart]: { ...p.p[selectedPart]!, ...patch } } }));
    if (patch.c) setRecents((items) => [patch.c!, ...items.filter((color) => color !== patch.c)].slice(0, LIMITS.recents));
  };

  const selectPattern = (pattern: PartPattern) => {
    apply((p) => ({
      ...p,
      p: { ...p.p, [activePartId]: { ...p.p[activePartId]!, pt: pattern } },
      pr: p.pr.filter((layer) => !(KIT_MODEL.groups?.[layer.tg] ?? [layer.tg]).includes(activePartId)),
    }));
  };

  const selectStamp = (stamp: Stamp) => {
    apply((p) => ({
      ...p,
      pr: [...p.pr.filter((layer) => !(KIT_MODEL.groups?.[layer.tg] ?? [layer.tg]).includes(activePartId)), {
        id: crypto.randomUUID(), pid: stamp.id, tg: activePartId, vw: "fb", fit: "cover", sc: 1,
        x: 0, y: 0, r: 0, op: 1, fl: false, tn: false, tc: "#ffffff", cm: {}, svg: stamp.svg,
      }],
    }));
    toast.success(`${stamp.name} aplicada em ${KIT_MODEL.parts.find((item) => item.id === activePartId)?.n ?? "peça"}.`);
  };

  const addElement = (kind: "texto" | "nome" | "numero" | "escudo" | "patro") => {
    const element = makeElement(kind, activeView, crypto.randomUUID());
    apply((p) => ({ ...p, e: [...p.e, element] }));
    setSelectedElement(element.id); setSelectedPart(null);
  };

  const uploadImages = async (files: File[], crest = false, logo = false) => {
    try {
      const images = await Promise.all(files.map(readImage));
      const elements: KitElement[] = [];
      for (const image of images) {
        if (crest) {
          elements.push(
            { id: crypto.randomUUID(), k: "im", v: "f", x: 245, y: 105, s: 1, r: 0, l: false, src: image.src, w: 40, h: Math.round(40 * image.h / image.w), role: "crest" },
            { id: crypto.randomUUID(), k: "im", v: "f", x: 165, y: 325, s: 1, r: 0, l: false, src: image.src, w: 28, h: Math.round(28 * image.h / image.w), role: "crest" },
          );
        } else if (logo) {
          elements.push({ id: crypto.randomUUID(), k: "im", v: "f", x: 155, y: 105, s: 1, r: 0, l: false, src: image.src, w: 40, h: Math.round(40 * image.h / image.w), role: "image" });
        } else {
          elements.push({ id: crypto.randomUUID(), k: "im", v: activeView, x: 200, y: 176, s: 1, r: 0, l: false, src: image.src, w: image.w, h: image.h, role: "sponsor", slot: activeView === "b" ? "back-bottom" : "belly" });
        }
      }
      apply((p) => ({ ...p, e: [...p.e, ...elements] }));
      const last = elements.at(-1);
      if (last) { setSelectedElement(last.id); setSelectedPart(null); if (last.v !== activeView) setView(last.v); }
      toast.success(crest ? "Escudo aplicado no peito e no short." : logo ? "Logo aplicado no peito esquerdo." : `${images.length} imagem${images.length === 1 ? "" : "s"} adicionada${images.length === 1 ? "" : "s"}. Arraste para posicionar.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível adicionar a imagem."); }
  };

  const updateNumber = (value: string) => {
    const t = value.replace(/\D/g, "").slice(0, 3);
    if (!numberElements.length) {
      const element = { ...makeElement("numero", "b", crypto.randomUUID()), t };
      apply((p) => ({ ...p, e: [...p.e, element] })); setSelectedElement(element.id); setSelectedPart(null);
    } else apply((p) => ({ ...p, e: p.e.map((element) => element.role === "number" ? { ...element, t } : element) }));
  };

  const updateName = (value: string) => {
    const t = value.toUpperCase().slice(0, 18);
    const names = project.e.filter((element) => element.role === "name");
    if (!names.length) {
      const element = { ...makeElement("nome", "b", crypto.randomUUID()), t };
      apply((p) => ({ ...p, e: [...p.e, element] })); setSelectedElement(element.id); setSelectedPart(null);
    } else apply((p) => ({ ...p, e: p.e.map((element) => element.role === "name" ? { ...element, t } : element) }));
  };

  const setNumberPlacement = (placement: "back" | "back-front" | "back-front-shorts") => {
    const template = numberElements[0] ?? makeElement("numero", "b", crypto.randomUUID());
    const text = template.t || "10";
    const back: KitElement = { ...makeElement("numero", "b", crypto.randomUUID()), ...template, id: crypto.randomUUID(), v: "b", x: 200, y: 190, t: text };
    const elements: KitElement[] = [back];
    if (placement !== "back") elements.push({ ...template, ...makeElement("numero", "f", crypto.randomUUID()), t: text, f: template.f, fi: template.fi, st: template.st });
    if (placement === "back-front-shorts") elements.push({ ...template, id: crypto.randomUUID(), v: "f", x: 165, y: 335, sz: 28, t: text });
    apply((p) => ({ ...p, e: [...p.e.filter((element) => element.role !== "number"), ...elements] }));
  };

  const saveDesign = async () => {
    if (!user) { toast.error("Faça login para salvar o projeto na sua conta. O rascunho continua salvo neste aparelho."); return; }
    setSaving(true);
    const payload = { name: project.name, data: project as unknown as never };
    const result = designId
      ? await supabase.from("designs").update(payload).eq("id", designId).eq("user_id", user.id).select("id").single()
      : await supabase.from("designs").insert({ ...payload, user_id: user.id }).select("id").single();
    setSaving(false);
    if (result.error) { toast.error(`Erro ao salvar: ${result.error.message}`); return; }
    setDesignId(result.data.id);
    if (!designId) void navigate({ to: "/editor", search: { design: result.data.id }, replace: true });
    toast.success(designId ? "Projeto atualizado na sua conta." : "Projeto salvo na sua conta.");
  };

  const doExport = async (format: "svg" | "png") => {
    if (!frontExport.current || !backExport.current) return;
    try {
      if (format === "svg") exportSvg(frontExport.current, backExport.current, project.name, watermark);
      else await exportPng(frontExport.current, backExport.current, project.name, watermark);
      toast.success(format === "png" ? "PNG 2280 × 1200 exportado com frente e costas." : "SVG com frente e costas exportado.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível exportar."); }
  };

  const openQuote = () => {
    const popup = window.open(whatsAppQuoteUrl(project), "_blank", "noopener,noreferrer");
    if (!popup) toast.error("Permita a abertura de novas janelas para falar no WhatsApp.");
    else toast.success("Resumo aberto no WhatsApp. Envie a prévia exportada em seguida.");
  };

  const library = () => <>
    <EditorSection title="Projeto" icon={FolderOpen}>
      <Input value={project.name} onChange={(event) => apply((p) => ({ ...p, name: event.target.value }))} className="h-10 font-semibold" aria-label="Nome do projeto" />
      <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground"><span>Kit completo</span><span>{designId ? "Salvo na conta" : "Rascunho neste aparelho"}</span></div>
      <ToolButton className="mt-3 w-full" onClick={() => { apply(() => starterProject()); setDesignId(null); setSelectedPart("camisa"); setSelectedElement(null); void navigate({ to: "/editor", replace: true }); }}><RotateCcw />Novo projeto</ToolButton>
    </EditorSection>

    <EditorSection title="Modelo" icon={Shirt}>
      <button type="button" className="w-full rounded-sm border border-primary bg-primary/5 p-2 text-left">
        <div className="h-36 bg-card"><AlphaKitCanvas project={{ ...project, e: [] }} view="f" className="h-full w-full" /></div>
        <div className="mt-2 flex items-center justify-between"><span className="text-xs font-semibold">Kit completo</span><Check className="size-4 text-primary" /></div>
      </button>
      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Molde original com frente, costas, mangas, gola, punhos e short.</p>
    </EditorSection>

    <EditorSection title="Paletas" icon={Palette}>
      <div className="grid grid-cols-2 gap-2">{PALETTES.map((palette) => <button key={palette.name} type="button" onClick={() => apply((p) => applyPalette(p, palette.colors))} className="rounded-sm border border-border p-2 text-left transition-colors hover:border-primary/60">
        <div className="mb-2 flex h-5 overflow-hidden rounded-sm">{palette.colors.map((color) => <span key={color} className="flex-1" style={{ backgroundColor: color }} />)}</div>
        <span className="text-[10px] text-muted-foreground">{palette.name}</span>
      </button>)}</div>
    </EditorSection>

    <EditorSection title="Peças" icon={Layers}>
      <div className="space-y-1">{partsOf(KIT_MODEL, activeView === "b").filter((item) => !item.st).map((item) => {
        const state = project.p[item.id];
        return <div key={item.id} className={cn("flex items-center rounded-sm border", selectedPart === item.id && !selectedElement ? "border-primary bg-primary/5" : "border-transparent")}>
          <button type="button" onClick={() => { setSelectedPart(item.id); setSelectedElement(null); }} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left text-xs"><span className="size-4 shrink-0 rounded-full border border-border" style={{ backgroundColor: state?.c }} /><span className={cn("truncate", !state?.v && "text-muted-foreground line-through")}>{item.n}</span></button>
          <button type="button" onClick={() => apply((p) => ({ ...p, p: { ...p.p, [item.id]: { ...p.p[item.id]!, v: !p.p[item.id]!.v } } }))} className="p-2 text-muted-foreground hover:text-foreground" title={state?.v ? "Ocultar peça" : "Mostrar peça"}>{state?.v ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}</button>
        </div>;
      })}</div>
    </EditorSection>

    <EditorSection title="Nome e número" icon={Type}>
      <div className="space-y-3">
        <EditorField label="Nome nas costas"><Input value={nameValue} onChange={(event) => updateName(event.target.value)} placeholder="SOBRENOME" /></EditorField>
        <EditorField label="Número"><Input value={numberValue} onChange={(event) => updateNumber(event.target.value)} inputMode="numeric" placeholder="10" /></EditorField>
        <EditorField label="Onde imprimir o número"><Select value={numberPlacement} onValueChange={(value) => setNumberPlacement(value as typeof numberPlacement)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="back">Só nas costas</SelectItem><SelectItem value="back-front">Costas + frente</SelectItem><SelectItem value="back-front-shorts">Costas + frente + short</SelectItem></SelectContent></Select></EditorField>
      </div>
    </EditorSection>

    <EditorSection title="Estampas e padrões" icon={Sparkles} action={<span className="text-[9px] text-muted-foreground">{KIT_MODEL.parts.find((item) => item.id === activePartId)?.n}</span>}>
      <div className="grid grid-cols-3 gap-2">{PATTERNS.map((pattern) => {
        const state = project.p[activePartId]!;
        const active = state.pt === pattern.value && !project.pr.some((layer) => (KIT_MODEL.groups?.[layer.tg] ?? [layer.tg]).includes(activePartId));
        return <button key={pattern.value} type="button" onClick={() => selectPattern(pattern.value)} className={cn("rounded-sm border p-1.5", active ? "border-primary" : "border-border hover:border-primary/50")} title={pattern.label}>
          <div className="aspect-square rounded-sm border border-border/50" style={{ background: patternPreview(pattern.value, state.c, state.c2) }} /><span className="mt-1 block truncate text-[9px] text-muted-foreground">{pattern.label}</span>
        </button>;
      })}{allStamps.map((stamp) => {
        const active = project.pr.some((layer) => layer.pid === stamp.id && (KIT_MODEL.groups?.[layer.tg] ?? [layer.tg]).includes(activePartId));
        return <button key={stamp.id} type="button" onClick={() => selectStamp(stamp)} className={cn("rounded-sm border p-1.5", active ? "border-primary" : "border-border hover:border-primary/50")} title={stamp.name}>
          <div className="aspect-square overflow-hidden rounded-sm border border-border/50 bg-card"><img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(stamp.svg)}`} alt="" className="size-full object-cover" /></div><span className="mt-1 block truncate text-[9px] text-muted-foreground">{stamp.name}</span>
        </button>;
      })}</div>
      {project.p[activePartId]?.pt !== "none" && <div className="mt-4"><ColorField label="Cor do padrão" value={project.p[activePartId]!.c2} onChange={(c2) => updatePart({ c2 })} /></div>}
    </EditorSection>

    <EditorSection title="Adicionar" icon={Plus}>
      <div className="grid grid-cols-3 gap-2">
        <ToolButton onClick={() => addElement("texto")}><Type />Texto</ToolButton><ToolButton onClick={() => addElement("nome")}>Nome</ToolButton>
        <ToolButton onClick={() => addElement("numero")}>Número</ToolButton><ToolButton onClick={() => addElement("escudo")}><Shield />Escudo</ToolButton>
        <ToolButton onClick={() => addElement("patro")}>Patrocínio</ToolButton>
        <label className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1.5 text-[10px] font-semibold uppercase text-muted-foreground hover:border-primary/60 hover:text-foreground"><ImagePlus className="size-3.5" />Imagem<input type="file" multiple accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={(event) => { void uploadImages(Array.from(event.target.files ?? [])); event.target.value = ""; }} /></label>
      </div>
      <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-primary/50 bg-primary/5 px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-primary"><Upload className="size-4" />Escudo automático<input type="file" accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={(event) => { if (event.target.files?.[0]) void uploadImages([event.target.files[0]], true); event.target.value = ""; }} /></label>
      <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-border px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:border-primary/50 hover:text-foreground"><Upload className="size-4" />Logo no peito esquerdo<input type="file" accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={(event) => { if (event.target.files?.[0]) void uploadImages([event.target.files[0]], false, true); event.target.value = ""; }} /></label>
      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Imagens de até 3 MB. O escudo automático entra no peito direito e no short.</p>
    </EditorSection>
  </>;

  const properties = () => <>
    {selected ? <>
      <EditorSection title="Elemento selecionado" icon={selected.k === "im" ? FileImage : Type}>
        <div className="space-y-4">
          {(selected.k === "t" || selected.k === "sp") && <EditorField label="Texto"><Input value={selected.t ?? ""} onChange={(event) => apply((p) => patchElement(p, selected.id, { t: event.target.value }))} /></EditorField>}
          {(selected.k === "t" || selected.k === "sp") && <EditorField label="Fonte"><Select value={selected.f ?? "Bebas Neue"} onValueChange={(f) => apply((p) => patchElement(p, selected.id, { f }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{FONTS.map((font) => <SelectItem key={font} value={font}>{font}</SelectItem>)}</SelectContent></Select></EditorField>}
          {(selected.k === "t" || selected.k === "sp") && <EditorField label={`Tamanho · ${selected.sz ?? 40}`}><Slider value={[selected.sz ?? 40]} min={8} max={selected.k === "sp" ? 60 : 160} step={1} onValueChange={([sz]) => live((p) => patchElement(p, selected.id, { sz }))} onValueCommit={commitLive} /></EditorField>}
          {selected.k === "im" && selected.role === "sponsor" && <EditorField label="Lugar do patrocínio"><Select value={selected.slot ?? "belly"} onValueChange={(slot) => { apply((p) => placeSponsor(p, selected.id, slot as SponsorSlot)); setView(SPONSOR_SLOTS[slot as SponsorSlot].v); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(SPONSOR_SLOTS).map(([value, slot]) => <SelectItem key={value} value={value}>{slot.label}</SelectItem>)}</SelectContent></Select></EditorField>}
          {selected.k !== "im" && <ColorField label={selected.k === "sh" ? "Cor do escudo" : "Cor do texto"} value={selected.fi ?? "#ffffff"} onChange={(fi) => apply((p) => patchElement(p, selected.id, { fi }))} />}
          {(selected.k === "t" || selected.k === "sh") && <ColorField label="Cor do contorno" value={selected.st ?? "#0b1220"} onChange={(st) => apply((p) => patchElement(p, selected.id, { st }))} />}
          {selected.k === "t" && <EditorField label={`Contorno · ${selected.sw ?? 0}`}><Slider value={[selected.sw ?? 0]} min={0} max={10} step={0.5} onValueChange={([sw]) => live((p) => patchElement(p, selected.id, { sw }))} onValueCommit={commitLive} /></EditorField>}
          {selected.k === "sp" && <ColorField label="Cor do fundo" value={selected.bg ?? "#ffffff"} onChange={(bg) => apply((p) => patchElement(p, selected.id, { bg }))} />}
          <div className="grid grid-cols-2 gap-3">
            <EditorField label={`Escala · ${selected.s.toFixed(2)}×`}><Slider value={[selected.s]} min={0.15} max={LIMITS.maxScale} step={0.01} onValueChange={([s]) => live((p) => patchElement(p, selected.id, { s }))} onValueCommit={commitLive} /></EditorField>
            <EditorField label={`Rotação · ${selected.r}°`}><Slider value={[selected.r]} min={LIMITS.minRotation} max={LIMITS.maxRotation} step={1} onValueChange={([r]) => live((p) => patchElement(p, selected.id, { r }))} onValueCommit={commitLive} /></EditorField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <EditorField label={`Horizontal · ${Math.round(selected.x)}`}><Slider value={[selected.x]} min={-40} max={440} step={1} onValueChange={([x]) => live((p) => patchElement(p, selected.id, { x }))} onValueCommit={commitLive} /></EditorField>
            <EditorField label={`Vertical · ${Math.round(selected.y)}`}><Slider value={[selected.y]} min={-40} max={440} step={1} onValueChange={([y]) => live((p) => patchElement(p, selected.id, { y }))} onValueCommit={commitLive} /></EditorField>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ToolButton active={selected.l} onClick={() => apply((p) => patchElement(p, selected.id, { l: !selected.l }))}>{selected.l ? <Unlock /> : <Lock />}{selected.l ? "Desbloquear" : "Bloquear"}</ToolButton>
            <ToolButton onClick={() => { apply((p) => transferElement(p, selected.id)); setView(selected.v === "f" ? "b" : "f"); }}><FlipHorizontal2 />{selected.v === "f" ? "Para costas" : "Para frente"}</ToolButton>
            <ToolButton onClick={() => { const result = duplicateElement(project, selected.id, crypto.randomUUID()); apply(() => result.project); if (result.element) setSelectedElement(result.element.id); }}><Copy />Duplicar</ToolButton>
            <ToolButton onClick={() => { apply((p) => ({ ...p, e: p.e.filter((element) => element.id !== selected.id) })); setSelectedElement(null); }}><Trash2 />Excluir</ToolButton>
          </div>
          <p className="text-[10px] leading-relaxed text-muted-foreground">Arraste no uniforme. Use a alça superior para girar e a inferior direita para escalar.</p>
        </div>
      </EditorSection>
    </> : part && selectedPart ? <>
      <EditorSection title={`Propriedades · ${KIT_MODEL.parts.find((item) => item.id === selectedPart)?.n ?? "Peça"}`} icon={Palette}>
        <div className="space-y-4">
          <ColorField label="Cor principal" value={part.c} onChange={(c) => updatePart({ c })} />
          <div className="flex flex-wrap gap-2">
            <ToolButton onClick={() => setCopiedColor(part.c)}><Copy />Copiar cor</ToolButton>
            <ToolButton disabled={!copiedColor} onClick={() => copiedColor && updatePart({ c: copiedColor })}>Colar</ToolButton>
            <ToolButton active={favorites.includes(part.c)} disabled={!favorites.includes(part.c) && favorites.length >= LIMITS.favorites} onClick={() => setFavorites((items) => items.includes(part.c) ? items.filter((color) => color !== part.c) : [...items, part.c].slice(0, LIMITS.favorites))}><Sparkles />{favorites.includes(part.c) ? "Favorita" : "Favoritar"}</ToolButton>
          </div>
          {favorites.length > 0 && <EditorField label="Cores favoritas"><div className="flex flex-wrap gap-2">{favorites.map((color) => <button key={color} type="button" title={color} onClick={() => updatePart({ c: color })} className="size-7 rounded-sm border border-border" style={{ backgroundColor: color }} />)}</div></EditorField>}
          {recents.length > 0 && <EditorField label="Cores recentes"><div className="flex flex-wrap gap-2">{recents.map((color) => <button key={color} type="button" title={color} onClick={() => updatePart({ c: color })} className="size-7 rounded-sm border border-border" style={{ backgroundColor: color }} />)}</div></EditorField>}
          <ToolButton className="w-full" onClick={() => updatePart({ v: !part.v })}>{part.v ? <EyeOff /> : <Eye />}{part.v ? "Ocultar peça" : "Mostrar peça"}</ToolButton>
        </div>
      </EditorSection>
    </> : <EditorSection title="Propriedades" icon={MoreHorizontal}><EmptyState>Selecione uma peça ou um elemento no uniforme para editar suas propriedades.</EmptyState></EditorSection>}

    <EditorSection title={`Camadas · ${activeView === "f" ? "Frente" : "Costas"}`} icon={Layers}>
      <div className="space-y-1">{project.e.filter((element) => element.v === activeView).reverse().map((element) => <div key={element.id} className={cn("flex items-center rounded-sm border", selectedElement === element.id ? "border-primary bg-primary/5" : "border-border")}>
        <button type="button" onClick={() => { setSelectedElement(element.id); setSelectedPart(null); }} className="min-w-0 flex-1 truncate px-2 py-2 text-left text-[11px]">{element.t || (element.k === "sh" ? "Escudo vetorial" : element.role === "crest" ? "Escudo" : element.role === "sponsor" ? "Patrocínio" : "Imagem")}</button>
        <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground" title="Subir camada" onClick={() => apply((p) => reorderElement(p, element.id, 1))}><ArrowUp className="size-3" /></button>
        <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground" title="Descer camada" onClick={() => apply((p) => reorderElement(p, element.id, -1))}><ArrowDown className="size-3" /></button>
        <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground" title={element.l ? "Desbloquear" : "Bloquear"} onClick={() => apply((p) => patchElement(p, element.id, { l: !element.l }))}>{element.l ? <Lock className="size-3" /> : <Unlock className="size-3" />}</button>
      </div>)}</div>
      {!project.e.some((element) => element.v === activeView) && <p className="text-[10px] text-muted-foreground">Nenhum elemento nesta vista.</p>}
    </EditorSection>
  </>;

  const preview = (canvasView: View) => <AlphaKitCanvas
    project={project} view={canvasView} interactive stamps={allStamps} selectedElement={selectedElement} selectedPart={selectedPart}
    onSelectElement={(id) => { setSelectedElement(id); if (id) setSelectedPart(null); }}
    onSelectPart={(id) => { setSelectedPart(id); if (id) setSelectedElement(null); }}
    onMove={(id, x, y) => live((p) => moveElement(p, id, x, y))}
    onTransform={(id, patch) => live((p) => patchElement(p, id, patch))}
    onGestureEnd={commitLive}
    className="h-full w-full drop-shadow-xl"
  />;

  return <div className="flex min-h-screen flex-col bg-background text-foreground lg:h-screen lg:overflow-hidden">
    <header className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-3 md:px-4">
      <Link to="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground" title="Voltar ao início"><ArrowLeft className="size-4" /><span className="hidden text-sm font-black uppercase tracking-[0.18em] text-foreground sm:inline">Alpha <span className="text-primary">Kits</span></span></Link>
      <span className="mx-1 h-5 w-px bg-border" />
      <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex"><span className="max-w-48 truncate text-xs font-semibold">{project.name}</span><span className="rounded-sm bg-muted px-1.5 py-0.5 text-[9px] text-muted-foreground">KIT 01</span></div>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={undo} disabled={!canUndo} title="Desfazer (Ctrl+Z)"><Undo2 /></Button>
        <Button variant="ghost" size="icon" onClick={redo} disabled={!canRedo} title="Refazer (Ctrl+Y)"><Redo2 /></Button>
        <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} title="Alternar tema">{theme === "dark" ? <Sun /> : <Moon />}</Button>
        <Button variant="outline" size="sm" onClick={() => void saveDesign()} disabled={saving} className="hidden sm:inline-flex"><Save />{saving ? "Salvando" : "Salvar"}</Button>
        <Button variant="outline" size="sm" onClick={() => void doExport("svg")} className="hidden xl:inline-flex"><Download />SVG</Button>
        <Button variant="outline" size="sm" onClick={() => void doExport("png")}><FileImage /><span className="hidden sm:inline">PNG</span></Button>
        <Button size="sm" onClick={openQuote}><span className="hidden sm:inline">Solicitar orçamento</span><span className="sm:hidden">Orçamento</span></Button>
      </div>
    </header>

    <div className="grid min-h-0 flex-1 lg:grid-cols-[276px_minmax(0,1fr)_300px]">
      <aside className="hidden min-h-0 overflow-y-auto border-r border-border bg-card lg:block">{library()}</aside>

      <main className="relative flex min-h-[430px] flex-col overflow-hidden bg-muted/30 lg:min-h-0">
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-sm border border-border bg-background/90 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur"><span className="size-1.5 rounded-full bg-primary" />Visualização em tempo real</div>
        <div className="absolute right-3 top-3 z-20 flex rounded-sm border border-border bg-background/90 p-1 backdrop-blur">{(["f", "b", "full"] as const).map((item) => <button key={item} type="button" onClick={() => setView(item)} className={cn("rounded-sm px-2.5 py-1.5 text-[10px] font-semibold uppercase", view === item ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{item === "f" ? "Frente" : item === "b" ? "Costas" : "Frente + costas"}</button>)}</div>
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-10 pt-16">
          <div className={cn("h-full max-h-[660px] w-full transition-transform duration-150", view === "full" && "grid grid-cols-2 gap-3")} style={{ transform: `scale(${zoom})` }}>
            {view === "full" ? <><div className="min-w-0">{preview("f")}</div><div className="min-w-0">{preview("b")}</div></> : preview(view)}
          </div>
        </div>
        <div className="absolute bottom-4 right-3 z-20 flex items-center gap-1 rounded-sm border border-border bg-background/90 p-1 backdrop-blur">
          <Button variant="ghost" size="icon" className="size-8" onClick={() => setZoom((value) => Math.max(0.5, value - 0.1))} title="Reduzir"><ZoomOut /></Button>
          <span className="w-10 text-center text-[10px] tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
          <Button variant="ghost" size="icon" className="size-8" onClick={() => setZoom((value) => Math.min(2, value + 0.1))} title="Ampliar"><ZoomIn /></Button>
          <Button variant="ghost" size="icon" className="size-8" onClick={() => setZoom(1)} title="Ajustar à tela"><Maximize /></Button>
        </div>
        <div className="absolute bottom-4 left-3 hidden items-center gap-2 text-[9px] text-muted-foreground md:flex"><RotateCcw className="size-3" />Ctrl+Z desfaz · Delete exclui · Ctrl+D duplica</div>
      </main>

      <aside className="hidden min-h-0 overflow-y-auto border-l border-border bg-card lg:block">{properties()}
        <div className="p-4"><label className="flex cursor-pointer items-center gap-2 text-[10px] text-muted-foreground"><input type="checkbox" checked={watermark} onChange={(event) => setWatermark(event.target.checked)} className="accent-primary" />Incluir marca-d'água na exportação</label></div>
      </aside>
    </div>

    <nav className="z-30 grid h-16 shrink-0 grid-cols-3 border-t border-border bg-background lg:hidden">
      <button type="button" onClick={() => setMobilePanel("library")} className="flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-muted-foreground"><Palette className="size-4 text-primary" />Biblioteca</button>
      <button type="button" onClick={() => { addElement("texto"); setMobilePanel("properties"); }} className="flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-muted-foreground"><Plus className="size-4 text-primary" />Adicionar</button>
      <button type="button" onClick={() => setMobilePanel("properties")} className="flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-muted-foreground"><Layers className="size-4 text-primary" />Propriedades</button>
    </nav>

    <Sheet open={mobilePanel !== null} onOpenChange={(open) => !open && setMobilePanel(null)}>
      <SheetContent side={mobilePanel === "properties" ? "right" : "left"} className="w-[92vw] overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader className="sticky top-0 z-10 flex-row items-center justify-between border-b border-border bg-background px-4 py-4"><SheetTitle className="text-xs uppercase tracking-widest">{mobilePanel === "properties" ? "Propriedades e camadas" : "Biblioteca do uniforme"}</SheetTitle></SheetHeader>
        {mobilePanel === "properties" ? <>{properties()}<div className="p-4"><label className="flex items-center gap-2 text-[10px] text-muted-foreground"><input type="checkbox" checked={watermark} onChange={(event) => setWatermark(event.target.checked)} />Incluir marca-d'água na exportação</label></div></> : library()}
      </SheetContent>
    </Sheet>

    <div className="pointer-events-none fixed -left-[10000px] top-0 -z-50" aria-hidden><AlphaKitCanvas project={project} view="f" stamps={allStamps} svgRef={frontExport} className="h-[800px] w-[760px]" /><AlphaKitCanvas project={project} view="b" stamps={allStamps} svgRef={backExport} className="h-[800px] w-[760px]" /></div>
  </div>;
}
