import { useId, useLayoutEffect, useRef, useState } from "react";
import type { Stamp } from "@/lib/stamps";
import {
  KIT_MODEL,
  LIMITS,
  partsOf,
  type AlphaProject,
  type KitElement,
  type ModelPart,
  type PartState,
  type PrintLayer,
  type View,
} from "@/lib/alpha/project";

interface Box { x: number; y: number; width: number; height: number }
interface DragState {
  id: string;
  mode: "move" | "scale" | "rotate";
  pointerX: number;
  pointerY: number;
  x: number;
  y: number;
  scale: number;
  distance: number;
  moved: boolean;
}

interface Props {
  project: AlphaProject;
  view: View;
  className?: string;
  interactive?: boolean;
  selectedElement?: string | null;
  selectedPart?: string | null;
  stamps?: Stamp[];
  svgRef?: React.RefObject<SVGSVGElement | null>;
  onSelectElement?: (id: string | null) => void;
  onSelectPart?: (id: string | null) => void;
  onMove?: (id: string, x: number, y: number) => void;
  onTransform?: (id: string, patch: Partial<KitElement>) => void;
  onGestureEnd?: () => void;
}

const BOXES: Record<View, Record<string, Box>> = {
  f: {
    camisa: { x: 1969, y: 2874, width: 6108, height: 9849 },
    short: { x: 2400, y: 12500, width: 6100, height: 6000 },
    mangas: { x: 850, y: 3000, width: 8350, height: 5200 },
    gola: { x: 3400, y: 2600, width: 3300, height: 1400 },
    punhos: { x: 850, y: 5600, width: 8350, height: 1800 },
  },
  b: {
    camisa: { x: 12393, y: 2891, width: 6073, height: 9959 },
    short: { x: 12700, y: 12400, width: 5900, height: 6000 },
    mangas: { x: 11300, y: 3000, width: 8200, height: 5200 },
    gola: { x: 13600, y: 2500, width: 3600, height: 1400 },
    punhos: { x: 11300, y: 5600, width: 8200, height: 1800 },
  },
};

function PatternDef({ id, state }: { id: string; state: PartState }) {
  const color = state.c2;
  switch (state.pt) {
    case "list": return <pattern id={id} width="48" height="40" patternUnits="userSpaceOnUse"><rect width="24" height="40" fill={color} /></pattern>;
    case "hor": return <pattern id={id} width="40" height="64" patternUnits="userSpaceOnUse"><rect width="40" height="32" fill={color} /></pattern>;
    case "diag": return <pattern id={id} width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="18" height="36" fill={color} /></pattern>;
    case "gra": return <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0" stopColor={color} stopOpacity="0" /><stop offset="1" stopColor={color} /></linearGradient>;
    case "xad": return <pattern id={id} width="40" height="40" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill={color} /><rect x="20" y="20" width="20" height="20" fill={color} /></pattern>;
    case "pts": return <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="3" fill={color} /></pattern>;
    default: return null;
  }
}

function ElementArt({ element }: { element: KitElement }) {
  const font = `'${element.f ?? "Bebas Neue"}',Impact,'Arial Narrow',sans-serif`;
  if (element.k === "t") {
    const size = element.sz ?? 40;
    const width = (element.t ?? "").length * size * 0.6;
    return <>
      <rect x={-width / 2} y={-size * 0.6} width={width} height={size * 1.2} fill="transparent" />
      <text textAnchor="middle" dominantBaseline="central" fontFamily={font} fontSize={size} fill={element.fi} stroke={element.sw ? element.st : "none"} strokeWidth={element.sw} paintOrder="stroke" strokeLinejoin="round">{element.t}</text>
    </>;
  }
  if (element.k === "sh") {
    const d = "M-30 -36 H30 V8 Q30 30 0 42 Q-30 30 -30 8 Z";
    return <><path d={d} fill={element.fi} stroke={element.st} strokeWidth="4" strokeLinejoin="round" /><path d={d} transform="scale(.62) translate(0 -3)" fill="none" stroke={element.st} strokeWidth="3" opacity=".8" /></>;
  }
  if (element.k === "sp") {
    const size = element.sz ?? 24;
    const width = Math.max(40, (element.t ?? "").length * size * 0.58 + 18);
    const height = size * 1.5;
    return <><rect x={-width / 2} y={-height / 2} width={width} height={height} rx="6" fill={element.bg} /><text textAnchor="middle" dominantBaseline="central" fontFamily={font} fontSize={size} fill={element.fi}>{element.t}</text></>;
  }
  return <image href={element.src} x={-(element.w ?? 100) / 2} y={-(element.h ?? 100) / 2} width={element.w ?? 100} height={element.h ?? 100} preserveAspectRatio="xMidYMid meet" />;
}

function PrintArt({ layer, part, view, uid, stamps }: { layer: PrintLayer; part: ModelPart; view: View; uid: string; stamps: Stamp[] }) {
  const svg = layer.svg ?? stamps.find((stamp) => stamp.id === layer.pid)?.svg;
  if (!svg) return null;
  const href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const box = layer.fit === "mold" ? { x: 0, y: 0, width: 21000, height: 29700 } : BOXES[view][part.id] ?? BOXES[view].camisa!;
  const cx = box.x + box.width / 2 + layer.x * box.width;
  const cy = box.y + box.height / 2 + layer.y * box.height;
  const clipId = `${uid}-print-clip-${layer.id}-${part.id}`;
  const tileId = `${uid}-tile-${layer.id}-${part.id}`;
  const flip = layer.fl ? "scale(-1 1)" : undefined;
  return <>
    <defs><clipPath id={clipId}>{part.d.map((d) => <path key={d} d={d} fillRule="evenodd" clipRule="evenodd" />)}</clipPath>
      {layer.fit === "tile" && <pattern id={tileId} width={box.width * 0.22 * layer.sc} height={box.height * 0.22 * layer.sc} patternUnits="userSpaceOnUse" patternTransform={`rotate(${layer.r} ${cx} ${cy})`}><image href={href} x="0" y="0" width={box.width * 0.22 * layer.sc} height={box.height * 0.22 * layer.sc} preserveAspectRatio="xMidYMid slice" transform={flip} /></pattern>}
    </defs>
    <g clipPath={`url(#${clipId})`} pointerEvents="none">
      {layer.fit === "tile" ? <rect x={box.x - box.width} y={box.y - box.height} width={box.width * 3} height={box.height * 3} fill={`url(#${tileId})`} opacity={layer.op} /> :
        <g transform={`translate(${cx} ${cy}) rotate(${layer.r})`} opacity={layer.op}>
          <image href={href} x={-box.width * layer.sc / 2} y={-box.height * layer.sc / 2} width={box.width * layer.sc} height={box.height * layer.sc} preserveAspectRatio={layer.fit === "mold" ? "none" : "xMidYMid slice"} transform={flip} />
        </g>}
    </g>
  </>;
}

export function AlphaKitCanvas({
  project,
  view,
  className,
  interactive = false,
  selectedElement = null,
  selectedPart = null,
  stamps = [],
  svgRef,
  onSelectElement,
  onSelectPart,
  onMove,
  onTransform,
  onGestureEnd,
}: Props) {
  const generatedId = useId().replace(/:/g, "");
  const uid = `${generatedId}-${view}`;
  const internalRef = useRef<SVGSVGElement>(null);
  const rootRef = svgRef ?? internalRef;
  const drag = useRef<DragState | null>(null);
  const selectedNode = useRef<SVGGElement | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const selected = project.e.find((element) => element.id === selectedElement && element.v === view) ?? null;
  const parts = partsOf(KIT_MODEL, view === "b");

  useLayoutEffect(() => {
    if (!selected || !interactive) { setBox(null); return; }
    const bounds = selectedNode.current?.getBBox();
    setBox(bounds ? { x: bounds.x - 3, y: bounds.y - 3, width: bounds.width + 6, height: bounds.height + 6 } : null);
  }, [selected, interactive, project.e]);

  const point = (clientX: number, clientY: number) => {
    const svg = rootRef.current;
    if (!svg) return { x: 0, y: 0 };
    const p = svg.createSVGPoint(); p.x = clientX; p.y = clientY;
    const matrix = svg.getScreenCTM();
    return matrix ? p.matrixTransform(matrix.inverse()) : { x: 0, y: 0 };
  };

  const start = (event: React.PointerEvent, element: KitElement, mode: DragState["mode"] = "move") => {
    event.stopPropagation(); event.preventDefault();
    onSelectElement?.(element.id); onSelectPart?.(null);
    if (!interactive || element.l || mode === "move" && !onMove) return;
    const p = point(event.clientX, event.clientY);
    drag.current = { id: element.id, mode, pointerX: p.x, pointerY: p.y, x: element.x, y: element.y, scale: element.s, distance: Math.hypot(p.x - element.x, p.y - element.y) || 1, moved: false };
    rootRef.current?.setPointerCapture(event.pointerId);
  };

  const move = (event: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = point(event.clientX, event.clientY);
    if (Math.hypot(p.x - d.pointerX, p.y - d.pointerY) > 0.2) d.moved = true;
    if (d.mode === "move") onMove?.(d.id, d.x + p.x - d.pointerX, d.y + p.y - d.pointerY);
    if (d.mode === "scale") onTransform?.(d.id, { s: Math.max(0.15, Math.min(LIMITS.maxScale, d.scale * Math.hypot(p.x - d.x, p.y - d.y) / d.distance)) });
    if (d.mode === "rotate") {
      let r = Math.round(Math.atan2(p.y - d.y, p.x - d.x) * 180 / Math.PI + 90);
      if (r > 180) r -= 360;
      onTransform?.(d.id, { r: Math.abs(r) < 4 ? 0 : r });
    }
  };

  const end = (event: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (rootRef.current?.hasPointerCapture(event.pointerId)) rootRef.current.releasePointerCapture(event.pointerId);
    if (d.moved) onGestureEnd?.();
  };

  const layersFor = (partId: string) => project.pr.filter((layer) => {
    const targets = KIT_MODEL.groups?.[layer.tg] ?? [layer.tg];
    return targets.includes(partId) && (layer.vw === "fb" || layer.vw === view);
  });

  return <svg
    ref={rootRef}
    className={className}
    viewBox="10 20 380 400"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label={`Uniforme ${view === "f" ? "frente" : "costas"}`}
    onPointerMove={move}
    onPointerUp={end}
    onPointerCancel={end}
    onPointerDown={(event) => { if (event.target === event.currentTarget) { onSelectElement?.(null); onSelectPart?.(null); } }}
    style={{ touchAction: interactive ? "none" : "auto" }}
  >
    <defs>
      <linearGradient id={`${uid}-shade`} x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0" stopColor="var(--kit-shade)" stopOpacity=".2" /><stop offset=".25" stopColor="var(--kit-shade)" stopOpacity="0" /><stop offset=".75" stopColor="var(--kit-shade)" stopOpacity="0" /><stop offset="1" stopColor="var(--kit-shade)" stopOpacity=".22" /></linearGradient>
      {parts.filter((part) => !part.st && project.p[part.id]?.pt !== "none").map((part) => <PatternDef key={`${part.id}-${part.s}`} id={`${uid}-pattern-${part.id}`} state={project.p[part.id]!} />)}
    </defs>
    {parts.map((part) => {
      if (part.st) return <g key={`${part.id}-${part.s}`} transform={part.tf} pointerEvents="none">{part.d.map((d) => <path key={d} d={d} fillRule="evenodd" fill={part.c} opacity={part.o ?? 1} />)}</g>;
      const state = project.p[part.id];
      if (!state?.v) return null;
      const selectedPartHere = interactive && selectedPart === part.id;
      return <g
        key={`${part.id}-${part.s}`}
        transform={part.tf}
        data-p={part.id}
        onPointerDown={interactive ? (event) => { event.stopPropagation(); onSelectPart?.(part.id); onSelectElement?.(null); } : undefined}
        style={{ cursor: interactive ? "pointer" : undefined }}
      >
        {part.d.map((d) => <path key={d} d={d} fillRule="evenodd" clipRule="evenodd" fill={state.c} />)}
        {state.pt !== "none" && part.d.map((d) => <path key={`pattern-${d}`} d={d} fillRule="evenodd" fill={`url(#${uid}-pattern-${part.id})`} pointerEvents="none" />)}
        {layersFor(part.id).map((layer) => <PrintArt key={layer.id} layer={layer} part={part} view={view} uid={uid} stamps={stamps} />)}
        {part.d.map((d) => <path key={`outline-${d}`} d={d} fill="none" stroke={selectedPartHere ? "var(--primary)" : "var(--kit-outline)"} strokeWidth={selectedPartHere ? 3 : 1.2} vectorEffect="non-scaling-stroke" strokeDasharray={selectedPartHere ? "6 4" : undefined} strokeLinejoin="round" pointerEvents="none" />)}
      </g>;
    })}
    {parts.filter((part) => part.tf && (part.st || project.p[part.id]?.v)).map((part) => <g key={`shade-${part.id}-${part.s}`} transform={part.tf} pointerEvents="none">{part.d.map((d) => <path key={d} d={d} fillRule="evenodd" fill={`url(#${uid}-shade)`} />)}</g>)}
    {project.e.filter((element) => element.v === view).map((element) => <g
      key={element.id}
      ref={element.id === selected?.id ? (node) => { selectedNode.current = node; } : undefined}
      data-e={element.id}
      transform={`translate(${element.x} ${element.y}) rotate(${element.r}) scale(${element.s})`}
      onPointerDown={interactive ? (event) => start(event, element) : undefined}
      style={{ cursor: interactive ? element.l ? "not-allowed" : "move" : undefined }}
    ><ElementArt element={element} /></g>)}
    {interactive && selected && box && <g transform={`translate(${selected.x} ${selected.y}) rotate(${selected.r}) scale(${selected.s})`} pointerEvents="none">
      <rect x={box.x} y={box.y} width={box.width} height={box.height} fill="none" stroke="var(--primary)" strokeWidth={1.5 / selected.s} strokeDasharray={selected.l ? `${4 / selected.s}` : undefined} />
      {!selected.l && <>
        <line x1={box.x + box.width / 2} y1={box.y} x2={box.x + box.width / 2} y2={box.y - 22 / selected.s} stroke="var(--primary)" strokeWidth={1.5 / selected.s} />
        <circle cx={box.x + box.width / 2} cy={box.y - 22 / selected.s} r={7 / selected.s} fill="var(--background)" stroke="var(--primary)" strokeWidth={1.5 / selected.s} pointerEvents="all" style={{ cursor: "grab" }} onPointerDown={(event) => start(event, selected, "rotate")} />
        <circle cx={box.x + box.width} cy={box.y + box.height} r={7 / selected.s} fill="var(--primary)" stroke="var(--background)" strokeWidth={1.5 / selected.s} pointerEvents="all" style={{ cursor: "nwse-resize" }} onPointerDown={(event) => start(event, selected, "scale")} />
      </>}
    </g>}
  </svg>;
}
