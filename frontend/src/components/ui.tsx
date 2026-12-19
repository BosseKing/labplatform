import * as Dialog from "@radix-ui/react-dialog";
import { clsx, type ClassValue } from "clsx";
import { Loader2, X } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { twMerge } from "tailwind-merge";
import { initials } from "@/lib/format";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Boutons ────────────────────────────────────────────────────────────

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-pine text-white hover:bg-pine-dark disabled:bg-pine/50",
  secondary: "border border-line bg-white text-ink hover:border-ink-muted disabled:text-ink-muted",
  ghost: "text-ink-soft hover:bg-ink/5 disabled:text-ink-muted",
  danger: "border border-brick/30 bg-white text-brick hover:bg-brick-light",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md";
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, icon, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded font-medium transition-colors disabled:cursor-not-allowed",
        size === "md" ? "h-9 px-3.5 text-[14px]" : "h-8 px-2.5 text-[13px]",
        variants[variant],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

// ─── Champs de formulaire ───────────────────────────────────────────────

export function Field({
  label,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-[13px] text-brick">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[12px] text-slate-450">{hint}</span>
      ) : null}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn("field", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} rows={4} className={cn("field resize-y", className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select ref={ref} className={cn("field pr-8", className)} {...props}>
      {children}
    </select>
  );
});

export function Checkbox({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-[14px] text-ink-soft">
      <input type="checkbox" className="h-4 w-4 rounded border-line accent-pine" {...props} />
      {label}
    </label>
  );
}

/** Sélection multiple de membres sous forme de cases à cocher filtrables. */
export function MemberPicker({
  options,
  value,
  onChange,
}: {
  options: { id: number; name: string; hint?: string }[];
  value: number[];
  onChange: (ids: number[]) => void;
}) {
  const [q, setQ] = useState("");
  const shown = options.filter((o) => o.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="rounded border border-line bg-white">
      <input
        className="w-full border-b border-line bg-transparent px-3 py-2 text-[14px] focus:outline-none"
        placeholder="Filtrer par nom"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="max-h-44 overflow-y-auto py-1">
        {shown.map((o) => (
          <label key={o.id} className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[14px] hover:bg-paper">
            <input
              type="checkbox"
              className="h-4 w-4 accent-pine"
              checked={value.includes(o.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((v) => v !== o.id))}
            />
            <span>{o.name}</span>
            {o.hint && <span className="ml-auto text-[12px] text-slate-450">{o.hint}</span>}
          </label>
        ))}
        {shown.length === 0 && <p className="px-3 py-2 text-[13px] text-slate-450">Aucun résultat.</p>}
      </div>
    </div>
  );
}

// ─── Badges et avatars ──────────────────────────────────────────────────

type Tone = "neutral" | "pine" | "amber" | "brick" | "ink";

const tones: Record<Tone, string> = {
  neutral: "bg-ink/[0.06] text-ink-soft",
  pine: "bg-pine-light text-pine-dark",
  amber: "bg-amber-light text-[#7A5206]",
  brick: "bg-brick-light text-brick",
  ink: "bg-ink text-white",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-[12px] font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

const avatarHues = ["#0E6B5C", "#3D5A80", "#7A4E8C", "#9C5B2E", "#2F6F8F", "#5C6B2E"];

export function Avatar({ first, last, size = 32 }: { first?: string; last?: string; size?: number }) {
  const hue = avatarHues[((first?.charCodeAt(0) ?? 0) + (last?.charCodeAt(0) ?? 0)) % avatarHues.length];
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: hue, fontSize: size * 0.38 }}
    >
      {initials(first, last)}
    </span>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.08]" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-pine" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

// ─── Mise en page ───────────────────────────────────────────────────────

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="min-w-0 max-w-3xl">
        {back}
        <h1 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.01em] sm:text-[34px]">{title}</h1>
        {description && <p className="mt-1.5 text-[15px] text-slate-450">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-md border border-line bg-white", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        {action}
      </div>
      <div>{children}</div>
    </section>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="px-6 py-12 text-center">
      <p className="font-medium text-ink">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-[14px] text-slate-450">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading({ label = "Chargement" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 px-5 py-10 text-[14px] text-slate-450" role="status">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {label}…
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p className="rounded border border-brick/25 bg-brick-light px-3 py-2 text-[14px] text-brick">{children}</p>;
}

export function Pagination({
  page,
  pages,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  onPage: (p: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[13px] text-slate-450">
      <span>
        Page {page} sur {pages} ({total} éléments)
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Précédente
        </Button>
        <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Suivante
        </Button>
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [local, setLocal] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => local !== value && onChange(local), 300);
    return () => clearTimeout(t);
  }, [local, value, onChange]);
  return (
    <input
      type="search"
      className="field w-full sm:w-64"
      placeholder={placeholder}
      aria-label={placeholder}
      value={local}
      onChange={(e) => setLocal(e.target.value)}
    />
  );
}

// ─── Fenêtre modale ─────────────────────────────────────────────────────

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-[6vh] z-50 max-h-[88vh] w-[calc(100vw-2rem)] -translate-x-1/2 overflow-y-auto rounded-md border border-line bg-white shadow-[0_20px_60px_-20px_rgba(23,32,46,0.45)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2",
            wide ? "max-w-2xl" : "max-w-lg",
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div>
              <Dialog.Title className="font-serif text-[22px] font-medium leading-snug">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-0.5 text-[14px] text-slate-450">{description}</Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">{title}</Dialog.Description>
              )}
            </div>
            <Dialog.Close className="rounded p-1 text-ink-muted hover:bg-paper hover:text-ink" aria-label="Fermer">
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          <div className="px-6 py-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function FormActions({ onCancel, submitLabel, loading }: { onCancel: () => void; submitLabel: string; loading?: boolean }) {
  return (
    <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
      <Button type="button" variant="ghost" onClick={onCancel}>
        Annuler
      </Button>
      <Button type="submit" loading={loading}>
        {submitLabel}
      </Button>
    </div>
  );
}

/** Onglets simples pilotés par l'état local. */
export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string; count?: number }[];
}) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line">
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-[14px] transition-colors",
            value === it.value ? "border-pine font-medium text-ink" : "border-transparent text-slate-450 hover:text-ink",
          )}
        >
          {it.label}
          {it.count !== undefined && <span className="ml-1.5 text-[12px] text-ink-muted tabular">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}
