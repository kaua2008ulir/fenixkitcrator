import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteShell";
import { JerseyCanvas } from "@/components/jersey/JerseyCanvas";
import { AlphaKitCanvas } from "@/components/alpha/AlphaKitCanvas";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { type JerseyDesign } from "@/lib/jersey-types";
import { fromHtmlProject, type AlphaProject } from "@/lib/alpha/project";
import { Button } from "@/components/ui/button";
import { Trash2, Plus, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface DesignRow { id: string; name: string; data: JerseyDesign | AlphaProject; created_at: string }

export const Route = createFileRoute("/designs")({
  head: () => ({ meta: [
    { title: "Meus Projetos — Alpha Kits" },
    { name: "description", content: "Abra, edite e gerencie seus uniformes personalizados salvos." },
    { property: "og:title", content: "Meus Projetos — Alpha Kits" },
    { property: "og:description", content: "Continue criando seus uniformes personalizados de onde parou." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: DesignsPage,
});

function isAlpha(data: JerseyDesign | AlphaProject): data is AlphaProject {
  return "version" in data && data.version === 1 && "p" in data;
}

function DesignsPage() {
  const { user, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<DesignRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase.from("designs").select("id,name,data,created_at").order("created_at", { ascending: false });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    setRows((data ?? []) as unknown as DesignRow[]);
  };

  useEffect(() => {
    if (authLoading) return;
    if (user) void load();
    else setLoading(false);
  }, [user?.id, authLoading]);

  const remove = async (id: string) => {
    const { error } = await supabase.from("designs").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Projeto removido."); setRows((items) => items.filter((item) => item.id !== id));
  };

  if (!authLoading && !user) return <div className="flex min-h-screen flex-col"><SiteHeader /><main className="flex flex-1 items-center justify-center px-6"><div className="max-w-md border border-border bg-card p-8 text-center"><h1 className="text-display text-4xl">Entre para ver seus projetos</h1><p className="mt-3 text-sm text-muted-foreground">Seus uniformes salvos ficam protegidos na sua conta.</p><Link to="/login" className="mt-6 inline-flex bg-primary px-6 py-3 text-xs font-bold uppercase tracking-widest text-primary-foreground">Fazer login</Link></div></main></div>;

  return <div className="flex min-h-screen flex-col"><SiteHeader /><main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-12">
    <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between"><div>
      <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.3em] text-primary">[ Meus projetos ]</p>
      <h1 className="text-display text-5xl text-foreground md:text-7xl">Uniformes salvos</h1>
      <p className="mt-2 text-muted-foreground">{rows.length} projeto{rows.length === 1 ? "" : "s"} na sua conta</p>
    </div><Link to="/editor" className="inline-flex items-center gap-2 bg-primary px-6 py-3 font-bold uppercase tracking-widest text-primary-foreground hover:bg-primary/90"><Plus className="size-4" />Novo projeto</Link></div>
    {loading || authLoading ? <div className="flex items-center justify-center py-24"><Loader2 className="size-6 animate-spin text-primary" /></div> : rows.length === 0 ? <div className="border border-dashed border-border py-24 text-center"><p className="mb-6 text-muted-foreground">Você ainda não salvou um projeto. Crie seu primeiro uniforme.</p><Link to="/editor" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">Abrir editor →</Link></div> :
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{rows.map((design) => <div key={design.id} className="group overflow-hidden border border-border bg-card transition-colors hover:border-primary/40">
        <Link to="/editor" search={{ design: design.id }} className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-muted/40 p-4 grid-bg">
          {isAlpha(design.data) ? <AlphaKitCanvas project={fromHtmlProject(design.data)} view="f" className="relative h-full w-full" /> : <JerseyCanvas design={design.data} view="front" className="relative flex h-full w-full items-center justify-center" />}
          <span className="absolute bottom-3 right-3 flex items-center gap-1 bg-primary px-2 py-1 text-[10px] font-bold uppercase text-primary-foreground opacity-0 transition-opacity group-hover:opacity-100"><Pencil className="size-3" />Editar</span>
        </Link>
        <div className="border-t border-border p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate font-bold uppercase tracking-tight text-foreground">{design.name}</h3><p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{formatDistanceToNow(new Date(design.created_at), { addSuffix: true })}</p></div>
          <Button size="icon" variant="ghost" onClick={() => void remove(design.id)}><Trash2 className="size-4 text-muted-foreground" /></Button></div></div>
      </div>)}</div>}
  </main></div>;
}
