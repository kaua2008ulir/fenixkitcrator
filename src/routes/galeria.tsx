import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/SiteShell";
import { JerseyCanvas } from "@/components/jersey/JerseyCanvas";
import { DEFAULT_DESIGN, PRESETS } from "@/lib/jersey-types";

export const Route = createFileRoute("/galeria")({
  head: () => ({ meta: [
    { title: "Galeria de Uniformes — Alpha Kits" },
    { name: "description", content: "Inspire-se em combinações de cores e comece seu uniforme personalizado." },
    { property: "og:title", content: "Galeria de Uniformes — Alpha Kits" },
    { property: "og:description", content: "Escolha uma combinação e personalize cada detalhe no editor." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: GalleryPage,
});

function GalleryPage() {
  return <div className="flex min-h-screen flex-col"><SiteHeader /><main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-12">
    <div className="mb-12"><p className="mb-3 text-[11px] font-bold uppercase tracking-[0.3em] text-primary">[ Inspiração ]</p><h1 className="text-display text-5xl text-foreground md:text-7xl">Galeria</h1><p className="mt-2 max-w-md text-muted-foreground">Combinações para começar seu próximo uniforme. Escolha uma e abra no editor.</p></div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{PRESETS.map((preset) => {
      const merged = { ...DEFAULT_DESIGN, ...preset.design };
      return <Link key={preset.name} to="/editor" search={{ preset: preset.name }} className="group block overflow-hidden border border-border bg-card transition-colors hover:border-primary/40">
        <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-muted/40 p-6 grid-bg"><div className="absolute inset-0 bg-primary/5 blur-[80px]" /><JerseyCanvas design={merged} view="front" className="relative flex h-full w-full items-center justify-center drop-shadow-xl" /></div>
        <div className="flex items-center justify-between border-t border-border p-5"><div><h3 className="font-bold uppercase tracking-tight text-foreground" style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem" }}>{preset.name}</h3><p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">Abrir no editor →</p></div><div className="flex gap-1"><span className="size-4" style={{ background: merged.bodyColor }} /><span className="size-4" style={{ background: merged.collarTrim }} /><span className="size-4" style={{ background: merged.accentColor }} /></div></div>
      </Link>;
    })}</div>
  </main><SiteFooter /></div>;
}
