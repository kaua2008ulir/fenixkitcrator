import { Link, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useIsAdmin } from "@/lib/use-admin";
import { Button } from "@/components/ui/button";
import { LogOut, User as UserIcon } from "lucide-react";

export function SiteHeader() {
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();
  const path = useRouterState({ select: (state) => state.location.pathname });

  const navLink = (to: string, label: string) => (
    <Link to={to} className={`text-xs font-bold uppercase tracking-[0.18em] transition-colors ${path === to ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 md:px-6">
        <Link to="/" className="flex items-center gap-3">
          <div className="size-2 bg-primary shadow-[0_0_10px_var(--primary)]" />
          <span className="text-sm font-black uppercase tracking-[0.22em] text-foreground">Alpha <span className="text-primary">Kits</span></span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          {navLink("/", "Início")}{navLink("/editor", "Editor")}{navLink("/galeria", "Galeria")}
          {user && navLink("/designs", "Meus projetos")}{isAdmin && navLink("/admin/estampas", "Estampas")}
        </nav>
        <div className="flex items-center gap-2">
          {user ? <>
            <Link to="/designs" className="hidden items-center gap-2 border border-border px-3 py-2 text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary sm:flex">
              <UserIcon className="size-3.5" /><span className="max-w-[100px] truncate">{user.email?.split("@")[0]}</span>
            </Link>
            <Button variant="ghost" size="sm" onClick={signOut} className="text-muted-foreground hover:text-primary"><LogOut className="size-4" /></Button>
          </> : <Link to="/login" className="border border-primary/40 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground">Entrar</Link>}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-6 py-12 md:grid-cols-4">
        <div>
          <div className="mb-4 flex items-center gap-3"><div className="size-2 bg-primary" /><span className="text-sm font-black uppercase tracking-[0.22em]">Alpha Kits</span></div>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">Criação e personalização de uniformes esportivos, do primeiro detalhe ao orçamento.</p>
        </div>
        <div><h4 className="mb-4 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Produto</h4><ul className="space-y-2 text-sm"><li><Link to="/editor" className="hover:text-primary">Editor</Link></li><li><Link to="/galeria" className="hover:text-primary">Galeria</Link></li></ul></div>
        <div><h4 className="mb-4 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Conta</h4><ul className="space-y-2 text-sm"><li><Link to="/login" className="hover:text-primary">Entrar</Link></li><li><Link to="/designs" className="hover:text-primary">Meus projetos</Link></li></ul></div>
        <div><h4 className="mb-4 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Criação</h4><p className="text-xs text-muted-foreground">Molde vetorial e visualização em tempo real</p><p className="mt-2 flex items-center gap-2 text-xs text-primary"><span className="size-1.5 animate-pulse rounded-full bg-primary" />Editor disponível</p></div>
      </div>
      <div className="border-t border-border px-6 py-4 text-center text-[10px] uppercase tracking-widest text-muted-foreground">© {new Date().getFullYear()} Alpha Kits — Uniformes personalizados</div>
    </footer>
  );
}
