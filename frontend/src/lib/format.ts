export const LOCALE = (import.meta.env.VITE_LOCALE as string | undefined) ?? 'es-CO';
const CURRENCY = (import.meta.env.VITE_CURRENCY as string | undefined) ?? 'COP';

const num0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const num1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const money = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 });

// "6.840" — también fuerza el separador de miles en los formatos de cuatro cifras.
function group(n: number, fmt: Intl.NumberFormat) {
  const s = fmt.format(n);
  return Math.abs(n) >= 1000 && Math.abs(n) < 10000 && !/[.,\s]\d{3}/.test(s) ? s.replace(/^(-?\d)(\d{3})/, '$1.$2') : s;
}

export const fmtNumber = (n: number | null | undefined, decimals = 0) =>
  n == null ? '—' : group(n, decimals ? num1 : num0);

export const fmtKg = (n: number | null | undefined, decimals = 0) => (n == null ? '—' : `${fmtNumber(n, decimals)} kg`);

export const fmtMoney = (n: number | null | undefined) => {
  if (n == null) return '—';
  const s = money.format(n);
  return Math.abs(n) >= 1000 && Math.abs(n) < 10000 ? s.replace(/(\d)(\d{3})(?!\d)/, '$1.$2') : s;
};

export const parseDate = (iso: string) => (iso.length === 10 ? new Date(`${iso}T00:00:00`) : new Date(iso));

export const fmtDate = (iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? parseDate(iso).toLocaleDateString(LOCALE, opts).replace('.', '') : '—';

export const fmtDateLong = (iso: string | null | undefined) =>
  fmtDate(iso, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/ de (\d{4})$/, ' $1');

export const fmtTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' }) : '—';

export const fmtDayHeader = (iso: string) =>
  parseDate(iso).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();

export function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'Ahora';
  if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Hace ${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `Hace ${Math.floor(diff / 86400)} d`;
  return fmtDate(iso, { day: 'numeric', month: 'short' });
}

export function timeLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'Finalizado';
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  if (days === 0) return `Quedan ${hours} h`;
  return `Quedan ${days} ${days === 1 ? 'día' : 'días'} · ${String(hours).padStart(2, '0')} h`;
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const toIsoDate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const addDays = (d: Date, n: number) => {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
};

/** "noviembre de 2026" -> "Noviembre de 2026" (solo la primera letra). */
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const fmtMonthYear = (d: Date) => capitalize(d.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' }));
