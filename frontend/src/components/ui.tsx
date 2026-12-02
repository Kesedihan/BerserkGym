import { clsx } from 'clsx';
import { Info, Loader2, X } from 'lucide-react';
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';

export const cx = clsx;

// ------------------------------------------------------------------ Botones

type Variant = 'primary' | 'secondary' | 'ghost' | 'gold' | 'danger' | 'outline';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover shadow-[var(--shadow-glow)]',
  secondary: 'bg-surface-2 text-ink border border-line hover:bg-surface-3',
  ghost: 'text-muted hover:text-ink hover:bg-surface-2',
  gold: 'bg-gold text-black hover:brightness-105 shadow-[var(--shadow-gold)]',
  danger: 'bg-danger-soft text-danger border border-danger/30 hover:bg-danger/20',
  outline: 'border border-brand text-brand hover:bg-brand-soft',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
}

export function Button({ variant = 'primary', size = 'lg', loading, icon, block, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        size === 'lg' && 'h-14 rounded-2xl px-6 text-[15px]',
        size === 'md' && 'h-11 rounded-xl px-4 text-sm',
        size === 'sm' && 'h-11 min-w-11 rounded-xl px-3 text-xs',
        block && 'w-full',
        VARIANTS[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
      {!loading && icon}
    </button>
  );
}

export function IconButton({ className, children, badge, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { badge?: number }) {
  return (
    <button
      {...rest}
      className={cx(
        'relative grid size-11 place-items-center rounded-2xl border border-line bg-surface text-ink transition hover:bg-surface-2 active:scale-95',
        className,
      )}
    >
      {children}
      {badge ? (
        <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold">
          {badge > 9 ? '9+' : badge}
        </span>
      ) : null}
    </button>
  );
}

// ------------------------------------------------------------------ Superficies

export function Card({ className, children, onClick, to }: { className?: string; children: ReactNode; onClick?: () => void; to?: string }) {
  const interactiveClass = 'card block cursor-pointer transition hover:border-brand/70 active:scale-[0.99]';
  if (to) {
    return <Link to={to} className={cx(interactiveClass, className)}>{children}</Link>;
  }
  if (onClick) {
    return <button type="button" onClick={onClick} className={cx(interactiveClass, 'w-full text-left', className)}>{children}</button>;
  }
  return (
    <div className={cx('card', className)}>{children}</div>
  );
}

export function Badge({ tone = 'neutral', className, children }: { tone?: 'neutral' | 'brand' | 'gold' | 'warn' | 'danger' | 'ok'; className?: string; children: ReactNode }) {
  const tones = {
    neutral: 'bg-surface-3 text-muted',
    brand: 'bg-brand-soft text-[#ff8a80]',
    gold: 'bg-gold-soft text-gold',
    warn: 'bg-warn-soft text-warn',
    danger: 'bg-danger-soft text-danger',
    ok: 'bg-[#16291f] text-ok',
  };
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wider', tones[tone], className)}>
      {children}
    </span>
  );
}

export function ProgressBar({ value, tone = 'brand', className, marker }: { value: number; tone?: 'brand' | 'gold'; className?: string; marker?: boolean }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cx('relative h-1.5 w-full overflow-hidden rounded-full bg-surface-3', className)}>
      <div
        className={cx('h-full rounded-full transition-[width] duration-700', tone === 'gold' ? 'bg-gold' : 'bg-brand')}
        style={{ width: `${pct}%` }}
      />
      {marker && pct > 0 && pct < 100 ? <div className="absolute top-0 h-full w-1 rounded bg-gold" style={{ left: `calc(${pct}% - 2px)` }} /> : null}
    </div>
  );
}

export function Avatar({ initials, url, size = 'md', ring }: { initials: string; url?: string | null; size?: 'sm' | 'md' | 'lg' | 'xl'; ring?: 'gold' | 'brand' }) {
  const sizes = { sm: 'size-8 text-[11px] rounded-lg', md: 'size-11 text-sm rounded-xl', lg: 'size-14 text-base rounded-2xl', xl: 'size-20 text-xl rounded-2xl' };
  return (
    <div
      className={cx(
        'grid shrink-0 place-items-center overflow-hidden bg-brand-soft font-bold text-[#ff6f61]',
        sizes[size],
        ring === 'gold' && 'ring-1 ring-gold',
        ring === 'brand' && 'ring-1 ring-brand',
      )}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : initials}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cx('grid place-items-center py-16 text-subtle', className)}>
      <Loader2 className="size-6 animate-spin" />
    </div>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx('animate-pulse rounded-xl bg-surface-3', className)} />;
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
      {icon ? <div className="grid size-12 place-items-center rounded-2xl bg-surface-2 text-subtle">{icon}</div> : null}
      <div className="font-semibold">{title}</div>
      {text ? <p className="max-w-xs text-sm text-muted">{text}</p> : null}
      {action}
    </div>
  );
}

export function ErrorBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return <div className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">{message}</div>;
}

export function InfoPopover({ label, children }: { label: string; children: ReactNode }) {
  const contentId = useId();
  return (
    <details className="group relative inline-flex align-middle">
      <summary
        aria-label={label}
        aria-controls={contentId}
        className="grid size-8 cursor-pointer list-none place-items-center rounded-full text-subtle transition hover:bg-surface-2 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden"
      >
        <Info className="size-4" aria-hidden="true" />
      </summary>
      <div
        id={contentId}
        role="tooltip"
        className="absolute right-0 top-full z-30 mt-2 max-h-[70dvh] w-72 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-xl border border-line bg-[#202023] p-3 text-left text-xs leading-relaxed text-muted shadow-xl"
      >
        {children}
      </div>
    </details>
  );
}

// ------------------------------------------------------------------ Tipografía de página

export function PageTitle({ title, subtitle, eyebrow }: { title: string; subtitle?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="animate-fade-up">
      {eyebrow ? <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">{eyebrow}</div> : null}
      <h1 className="display text-[40px] sm:text-5xl">{title}</h1>
      {subtitle ? <p className="mt-2 text-[15px] text-muted">{subtitle}</p> : null}
    </div>
  );
}

export function SectionTitle({ title, right, subtitle }: { title: string; right?: ReactNode; subtitle?: string }) {
  return (
    <div className="mb-3 mt-8">
      <div className="flex items-end justify-between gap-3">
        <h2 className="display text-[26px]">{title}</h2>
        {right ? <div className="pb-1 text-xs text-muted">{right}</div> : null}
      </div>
      {subtitle ? <p className="mt-1 text-xs text-muted">{subtitle}</p> : null}
    </div>
  );
}

// ------------------------------------------------------------------ Formularios

export function Field({ label, hint, error, right, children }: { label?: string; hint?: string; error?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      {label ? (
        <div className="mb-2 flex items-center justify-between text-sm font-medium">
          <span>{label}</span>
          {right ? <span className="text-xs text-subtle">{right}</span> : null}
        </div>
      ) : null}
      {children}
      {error ? <p className="mt-1.5 text-xs text-danger">{error}</p> : hint ? <p className="mt-1.5 text-xs text-subtle">{hint}</p> : null}
    </label>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ReactNode;
  trailing?: ReactNode;
  invalid?: boolean;
}

export function Input({ icon, trailing, invalid, className, ...rest }: InputProps) {
  return (
    <div
      className={cx(
        'input-shell flex h-14 items-center gap-3 rounded-2xl border bg-surface px-4 transition focus-within:border-brand',
        invalid ? 'border-danger/60' : 'border-line',
        className,
      )}
    >
      {icon ? <span className="text-subtle">{icon}</span> : null}
      <input {...rest} className="h-full w-full min-w-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-subtle" />
      {trailing}
    </div>
  );
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...rest}
      className={cx(
        'w-full resize-none rounded-2xl border border-line bg-surface p-4 text-[15px] text-ink outline-none transition placeholder:text-subtle focus:border-brand',
        className,
      )}
    />
  );
}

export function Select({ value, onChange, options, className, active }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string; active?: boolean }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cx(
        'h-11 appearance-none rounded-xl border bg-surface bg-[length:14px] bg-[right_12px_center] bg-no-repeat pl-3 pr-8 text-xs font-medium outline-none',
        "bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23b0b0b0%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')]",
        active ? 'border-brand bg-brand-soft text-[#ff8a80]' : 'border-line text-ink',
        className,
      )}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-surface text-ink">
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative grid h-11 w-14 shrink-0 place-items-center rounded-xl disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className={cx('relative h-7 w-12 rounded-full transition', checked ? 'bg-brand' : 'bg-surface-3')}>
        <span className={cx('absolute top-1 size-5 rounded-full bg-white transition-all', checked ? 'left-6' : 'left-1')} />
      </span>
    </button>
  );
}

/** Pestañas tipo "segmented control" del diseño (Amigos / Competencia, Mis Rutinas / Plantillas...). */
export function Segmented<T extends string>({ value, onChange, options, className, size = 'md' }: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div className={cx('flex gap-1 rounded-2xl border border-line bg-surface p-1', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cx(
              'relative min-w-11 flex-1 rounded-xl px-2 font-medium transition',
              size === 'md' ? 'h-11 text-sm' : 'h-11 text-xs',
              active ? 'bg-surface-3 text-ink shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            {o.label}
            {active ? <span className="absolute bottom-1 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded bg-brand" /> : null}
          </button>
        );
      })}
    </div>
  );
}

/** Selector numérico +/- con slider (registro: peso y altura). */
export function Stepper({ label, value, onChange, min, max, step = 1, unit }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; unit: string }) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="card p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={() => onChange(clamp(value - step))} className="grid size-11 place-items-center rounded-xl bg-surface-2 text-xl">
          −
        </button>
        <div className="flex items-baseline gap-1.5">
          <span className="display text-5xl">{value}</span>
          <span className="text-muted">{unit}</span>
        </div>
        <button type="button" onClick={() => onChange(clamp(value + step))} className="grid size-11 place-items-center rounded-xl bg-surface-2 text-xl">
          +
        </button>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        className="mt-5 h-1.5 w-full cursor-pointer appearance-none rounded-full [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-brand"
        style={{ background: `linear-gradient(90deg, var(--color-brand) ${pct}%, var(--color-surface-3) ${pct}%)` }}
      />
      <div className="mt-2 flex justify-between text-xs text-subtle">
        <span>
          {min} {unit}
        </span>
        <span>
          {max} {unit}
        </span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Bottom sheet / modal

export function Sheet({ open, onClose, title, eyebrow, subtitle, children, footer }: {
  open: boolean;
  onClose: () => void;
  title?: string;
  eyebrow?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previousActiveElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    (closeButtonRef.current ?? dialog)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusable = Array.from(dialog?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? []).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) {
        e.preventDefault();
        dialog?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      const focusIsInside = activeElement instanceof Node && dialog?.contains(activeElement);
      if (e.shiftKey && (activeElement === first || !focusIsInside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (activeElement === last || !focusIsInside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      if (previousActiveElement?.isConnected) previousActiveElement.focus();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div aria-hidden="true" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : 'Panel de información'}
        tabIndex={-1}
        className="animate-sheet-up safe-bottom relative flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-[28px] border border-line bg-[#161618] sm:rounded-[28px]"
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-surface-3 sm:hidden" />
        {title ? (
          <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-4">
            <div>
              {eyebrow ? <div className="text-[11px] font-semibold uppercase tracking-wider text-subtle">{eyebrow}</div> : null}
              <h2 id={titleId} className="mt-1 text-3xl font-bold tracking-tight">{title}</h2>
              {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
            </div>
            <button ref={closeButtonRef} type="button" onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-muted hover:text-ink" aria-label="Cerrar">
              <X className="size-5" />
            </button>
          </div>
        ) : null}
        <div className="overflow-y-auto px-6 pb-6 pt-2">{children}</div>
        {footer ? <div className="border-t border-divider px-6 py-4">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

/** Fondo para tarjetas con foto: usa la imagen si existe o un degradado de marca. */
export function PhotoBackdrop({
  url,
  seed = 0,
  className,
  fit = 'cover',
}: {
  url?: string | null;
  seed?: number;
  className?: string;
  fit?: 'cover' | 'contain';
}) {
  const gradients = [
    'radial-gradient(120% 90% at 85% 10%, #5a1a1d 0%, #241214 45%, #121212 100%)',
    'radial-gradient(120% 90% at 15% 0%, #4a1630 0%, #1e1216 50%, #121212 100%)',
    'radial-gradient(120% 90% at 70% 0%, #3d2a12 0%, #1c1611 50%, #121212 100%)',
  ];
  return (
    <div className={cx('absolute inset-0', className)}>
      {url ? (
        fit === 'contain' ? (
          <div className="relative size-full overflow-hidden bg-black">
            <img src={url} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-xl" />
            <img src={url} alt="" className="relative size-full object-contain p-2" />
          </div>
        ) : (
          <img src={url} alt="" className="size-full object-cover" />
        )
      ) : (
        <div className="size-full" style={{ background: gradients[Math.abs(seed) % gradients.length] }} />
      )}
      <div className="photo-fade absolute inset-0" />
    </div>
  );
}
