import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function EditorSection({ title, icon: Icon, children, action }: { title: string; icon?: LucideIcon; children: React.ReactNode; action?: React.ReactNode }) {
  return <section className="border-b border-border px-4 py-5">
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-foreground">{Icon && <Icon className="size-3.5 text-primary" />}{title}</h2>
      {action}
    </div>
    {children}
  </section>;
}

export function EditorField({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <div className="space-y-2">
    <Label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</Label>
    {children}
    {hint && <p className="text-[10px] leading-relaxed text-muted-foreground">{hint}</p>}
  </div>;
}

function hexInfo(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "";
  const rgb = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const [r = 0, g = 0, b = 0] = rgb.map((value) => value / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), light = (max + min) / 2, delta = max - min;
  let hue = 0, saturation = 0;
  if (delta) {
    saturation = delta / (1 - Math.abs(2 * light - 1));
    hue = (max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60;
  }
  return `RGB ${rgb.join(", ")} · HSL ${Math.round(hue)}°, ${Math.round(saturation * 100)}%, ${Math.round(light * 100)}%`;
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const commitText = (next: string) => {
    setText(next);
    if (/^#[0-9a-f]{6}$/i.test(next)) onChange(next.toLowerCase());
  };
  return <div className="space-y-2">
    <Label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</Label>
    <div className="flex items-center gap-2">
      <label className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-sm border border-border" style={{ backgroundColor: value }}>
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" aria-label={`Escolher ${label}`} />
      </label>
      <Input value={text} onChange={(event) => commitText(event.target.value)} onBlur={() => setText(value)} className="h-9 flex-1 font-mono text-xs uppercase" maxLength={7} spellCheck={false} />
    </div>
    <p className="text-[9px] text-muted-foreground">{hexInfo(value)}</p>
  </div>;
}

export function ToolButton({ active, children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return <button type="button" className={cn("inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40", active && "border-primary bg-primary/10 text-primary", className)} {...props}>{children}</button>;
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-sm border border-dashed border-border px-4 py-6 text-center text-xs leading-relaxed text-muted-foreground">{children}</div>;
}
