import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, ChevronDown, ChevronLeft, ChevronRight, Pin, Quote, ScanLine, Trash2, TrendingUp, Users, Wallet, Wrench } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { useDashboard, useMotivationalMessages, useNotes } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Button, cx, ErrorBox, Field, Input, PageTitle, Select, Sheet, Spinner, TextArea } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { addDays, fmtDate, fmtMoney, fmtMonthYear, fmtNumber, LOCALE, parseDate, timeAgo, toIsoDate } from '@/lib/format';
import { DAY_LONG, DAY_SHORT, DAYS } from '@/lib/labels';
import type { Heatmap, QuickNoteDto } from '@/types/api';
import { AdminMenu } from './AdminMenu';

function Kpi({ icon, label, value, foot, footTone }: { icon: ReactNode; label: string; value: string; foot: string; footTone?: string }) {
  return (
    <div className="card p-4">
      <div className="text-brand">{icon}</div>
      <div className="mt-3 text-sm text-muted">{label}</div>
      <div className="display mt-1 text-[38px]">{value}</div>
      <div className={cx('mt-1 text-xs', footTone ?? 'text-muted')}>{foot}</div>
    </div>
  );
}

/** RF-14 / HU-12: "El control, en tus manos". */
export default function DashboardPage() {
  const [weekStart, setWeekStart] = useState<string>();
  const [revenueYear, setRevenueYear] = useState<string>();
  const { data, isLoading, error } = useDashboard(weekStart);
  const motivation = useMotivationalMessages(0, '', true);
  const navigate = useNavigate();

  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorBox message={apiError(error).message} />;

  const month = fmtMonthYear(parseDate(`${data.month}-01`));
  const shiftWeek = (n: number) => setWeekStart(toIsoDate(addDays(parseDate(data.attendance.weekStart), n * 7)));
  const revenueYears = [...new Set(data.revenueByMonth.map((item) => item.month.slice(0, 4)))].reverse();
  const selectedRevenueYear = revenueYear && revenueYears.includes(revenueYear)
    ? revenueYear
    : revenueYears[0] ?? data.month.slice(0, 4);
  const selectedYearRevenue = data.revenueByMonth.filter((item) => item.month.startsWith(`${selectedRevenueYear}-`));
  const selectedYearTotal = selectedYearRevenue.reduce((total, item) => total + item.value, 0);

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle
        title="Resumen del gimnasio"
        subtitle={new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
      />

      <div className="mb-3 mt-7 flex items-center justify-between">
        <span className="font-semibold">{month}</span>
        <span className="text-xs text-muted">Este mes</span>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<Wallet className="size-5" />} label="Ingresos mensuales" value={fmtMoney(data.revenue)} foot={`Ganancia neta: ${fmtMoney(data.netProfit)}`} footTone="text-gold" />
        <Kpi icon={<BadgeCheck className="size-5" />} label="Planes al día" value={fmtNumber(data.plansUpToDate)} foot={`${data.expiringSoon} vencen en ≤ ${data.expiringThresholdDays} días`} />
        <Kpi icon={<Users className="size-5" />} label="Usuarios registrados" value={fmtNumber(data.registeredUsers)} foot={`+${data.newUsersThisMonth} este mes`} />
        <Kpi
          icon={<Wrench className="size-5" />}
          label="Mantenimiento"
          value={fmtMoney(data.maintenanceCost)}
          foot={`${fmtMoney(data.maintenancePaid)} pagados · ${fmtMoney(data.maintenancePending)} prev.`}
        />
      </div>

      <div className="mt-4 space-y-2">
        <Button block icon={<ScanLine className="size-5" />} onClick={() => navigate('/admin/access')}>
          Control de acceso
        </Button>
        <Button variant="secondary" block icon={<Wallet className="size-5" />} onClick={() => navigate('/admin/manual-members')}>
          Ventas sin cuenta
        </Button>
        {data.expiringSoon > 0 && (
          <Button variant="secondary" block onClick={() => navigate('/admin/users?status=EXPIRING')}>
            Ver {data.expiringSoon} planes por vencer
          </Button>
        )}
      </div>

      <details className="group mt-4">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-xl border border-line bg-surface px-4 text-sm font-semibold">
          Estadísticas y herramientas
          <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3 space-y-4">
          <section className="card border-brand/40 bg-brand-soft p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
              <Quote className="size-4" /> Frase motivacional
            </div>
            <p className="mt-2 text-lg font-semibold">
              {motivation.isLoading
                ? 'Cargando frase...'
                : motivation.error
                  ? 'No se pudo cargar la frase motivacional.'
                  : motivation.data?.items[0]?.text ?? 'No hay frases activas. Agrega una desde Ajustes.'}
            </p>
            {motivation.error && <div className="mt-3"><ErrorBox message={apiError(motivation.error).message} /></div>}
            {!motivation.isLoading && !motivation.error && motivation.data?.items.length === 0 && (
              <button type="button" className="mt-2 text-sm font-semibold text-brand" onClick={() => navigate('/admin/settings')}>
                Ir a Ajustes
              </button>
            )}
          </section>

          <AttendanceHeatmap h={data.attendance} onShift={shiftWeek} />

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Altas por mes</span>
              <span className="text-xs text-muted">Últimos 12 meses</span>
            </div>
            <div className="mt-3 h-36">
              <ResponsiveContainer>
                <BarChart data={data.registrationsByMonth} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                  <XAxis dataKey="month" tickFormatter={(m: string) => parseDate(`${m}-01`).toLocaleDateString(LOCALE, { month: 'narrow' }).toUpperCase()} tick={{ fill: '#7c7c82', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#ffffff08' }}
                    contentStyle={{ background: '#1b1b1d', border: '1px solid #2e2e33', borderRadius: 12, fontSize: 12 }}
                    labelFormatter={(m: string) => parseDate(`${m}-01`).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })}
                    formatter={(v: number) => [`${v} altas`, '']}
                    separator=""
                  />
                  <Bar dataKey="value" fill="#d32f2f" radius={[6, 6, 2, 2]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Histórico de ingresos</h2>
                <p className="mt-1 text-xs text-muted">Total de {selectedRevenueYear}: {fmtMoney(selectedYearTotal)}</p>
              </div>
              <Select
                className="h-10 min-w-28 rounded-xl"
                value={selectedRevenueYear}
                onChange={setRevenueYear}
                options={(revenueYears.length ? revenueYears : [selectedRevenueYear]).map((year) => ({ value: year, label: year }))}
              />
            </div>
            {selectedYearRevenue.length > 0 ? (
              <div className="mt-3 h-40">
                <ResponsiveContainer>
                  <BarChart data={selectedYearRevenue} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="month" tickFormatter={(value: string) => parseDate(`${value}-01`).toLocaleDateString(LOCALE, { month: 'short' }).replace('.', '')} tick={{ fill: '#7c7c82', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: '#ffffff08' }}
                      contentStyle={{ background: '#1b1b1d', border: '1px solid #2e2e33', borderRadius: 12, fontSize: 12 }}
                      labelFormatter={(value: string) => parseDate(`${value}-01`).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })}
                      formatter={(value: number) => [fmtMoney(value), 'Ingresos']}
                    />
                    <Bar dataKey="value" fill="#d32f2f" radius={[6, 6, 2, 2]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">Aún no hay ingresos registrados.</p>
            )}
          </div>

          <QuickNotes />
        </div>
      </details>
    </div>
  );
}

/** RF-15: accesos por franja de 2 horas y día de la semana. */
function AttendanceHeatmap({ h, onShift }: { h: Heatmap; onShift: (n: number) => void }) {
  const step = Math.max(1, Math.ceil((h.max + 1) / 4));
  const tone = (v: number) => (v >= step * 3 ? 'bg-brand text-white' : v >= step * 2 ? 'bg-[#8e2226] text-white' : v >= step ? 'bg-[#4f1c20] text-ink' : 'bg-surface-2 text-muted');
  return (
    <div className="card mt-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="display text-[26px]">Asistencia semanal</h2>
        <div className="flex text-muted">
          <button onClick={() => onShift(-1)} className="p-1" aria-label="Semana anterior"><ChevronLeft className="size-5" /></button>
          <button onClick={() => onShift(1)} className="p-1" aria-label="Semana siguiente"><ChevronRight className="size-5" /></button>
        </div>
      </div>
      <p className="text-xs text-muted">
        {fmtDate(h.weekStart, { day: 'numeric' })}–{fmtDate(h.weekEnd, { day: 'numeric', month: 'short' })} · Accesos por franja de 2 horas
      </p>
      <div className="mt-4 grid grid-cols-[44px_repeat(7,1fr)] gap-1.5 text-center text-[11px]">
        <span className="text-left text-subtle">Hora</span>
        {DAYS.map((d) => <span key={d} className="text-muted">{DAY_SHORT[d]}</span>)}
        {h.slots.map((slot, si) => (
          <div key={slot} className="contents">
            <span className="self-center text-left text-subtle">{slot}</span>
            {h.counts[si].map((v, di) => (
              <span key={di} className={cx('grid h-8 place-items-center rounded-md font-semibold', tone(v))}>
                {v}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted">
        <span className="flex items-center gap-1"><span className="size-2.5 rounded bg-surface-2" /> 0–{step - 1}</span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded bg-[#4f1c20]" /> {step}–{step * 2 - 1}</span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded bg-[#8e2226]" /> {step * 2}–{step * 3 - 1}</span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded bg-brand" /> {step * 3}+</span>
      </div>
      {h.peakDay && (
        <div className="mt-3 flex items-center gap-2 text-sm text-gold">
          <TrendingUp className="size-4" /> Pico: {DAY_LONG[h.peakDay]} {h.peakSlot?.replace('-', '–')} h · {h.peakCount} accesos
        </div>
      )}
    </div>
  );
}

const NOTE_COLORS: Record<QuickNoteDto['color'], string> = {
  YELLOW: 'bg-[#e8cf7a] text-black',
  PINK: 'bg-[#d9a0a0] text-black',
  RED: 'bg-[#c94b4b] text-white',
  GREEN: 'bg-[#8fc79a] text-black',
  BLUE: 'bg-[#8fb7d9] text-black',
  GRAY: 'bg-[#b7b7b7] text-black',
};

/** RF-16: tablero de notas rápidas tipo post-it. */
function QuickNotes() {
  const { data } = useNotes();
  const [editing, setEditing] = useState<Partial<QuickNoteDto> | null>(null);
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'notes'] });
  const save = useMutation({
    mutationFn: (n: Partial<QuickNoteDto>) => {
      const body = { title: n.title, body: n.body, category: n.category || 'GENERAL', color: n.color ?? 'YELLOW', pinned: n.pinned ?? true, done: n.done ?? false };
      return n.id ? api.put(`/admin/notes/${n.id}`, body) : api.post('/admin/notes', body);
    },
    onSuccess: () => {
      setEditing(null);
      refresh();
    },
  });
  const remove = useMutation({ mutationFn: (id: number) => api.delete(`/admin/notes/${id}`), onSuccess: () => { setEditing(null); refresh(); } });

  return (
    <>
      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="display text-[26px]">Notas rápidas</h2>
        <button onClick={() => setEditing({ color: 'YELLOW', category: 'MANTENIMIENTO', pinned: true })} className="pb-1 text-sm text-[#ff6f61]">
          + Nueva nota
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {data?.map((n) => (
          <button key={n.id} onClick={() => setEditing(n)} className={cx('flex min-h-36 flex-col rounded-2xl p-4 text-left shadow-lg transition active:scale-[0.98]', NOTE_COLORS[n.color], n.done && 'opacity-50')}>
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-70">
              {n.category}
              {n.pinned && <Pin className="size-3.5" />}
            </div>
            <div className={cx('mt-2 font-bold leading-snug', n.done && 'line-through')}>{n.title}</div>
            <div className="mt-auto pt-3 text-xs opacity-70">
              {n.author.split(' ')[0]} · {timeAgo(n.updatedAt)}
            </div>
          </button>
        ))}
        {!data?.length && <p className="col-span-2 text-sm text-muted">Sin notas. Anota mejoras, mantenimiento o tareas del staff.</p>}
      </div>

      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Editar nota' : 'Nueva nota'} eyebrow="Tablero interno">
        {editing && (
          <div className="space-y-4">
            <Field label="Título"><Input value={editing.title ?? ''} maxLength={80} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></Field>
            <Field label="Detalle"><TextArea rows={3} value={editing.body ?? ''} maxLength={500} onChange={(e) => setEditing({ ...editing, body: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Categoría">
                <Select className="h-14 w-full rounded-2xl" value={editing.category ?? 'GENERAL'} onChange={(v) => setEditing({ ...editing, category: v })}
                  options={['MANTENIMIENTO', 'STAFF', 'FINANZAS', 'MEJORA', 'GENERAL'].map((c) => ({ value: c, label: c.charAt(0) + c.slice(1).toLowerCase() }))} />
              </Field>
              <Field label="Color">
                <div className="flex h-14 items-center gap-2">
                  {(Object.keys(NOTE_COLORS) as QuickNoteDto['color'][]).map((c) => (
                    <button key={c} type="button" onClick={() => setEditing({ ...editing, color: c })} className={cx('size-7 rounded-full', NOTE_COLORS[c], editing.color === c && 'ring-2 ring-white ring-offset-2 ring-offset-bg')} aria-label={c} />
                  ))}
                </div>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={editing.done ?? false} onChange={(e) => setEditing({ ...editing, done: e.target.checked })} className="size-4 accent-[#d32f2f]" /> Marcar como hecha
            </label>
            <ErrorBox message={save.error ? apiError(save.error).message : null} />
            <div className="flex gap-2">
              {editing.id && (
                <Button variant="danger" size="md" onClick={() => remove.mutate(editing.id!)} loading={remove.isPending} aria-label="Eliminar"><Trash2 className="size-4" /></Button>
              )}
              <Button size="md" className="flex-1" loading={save.isPending} disabled={!editing.title?.trim()} onClick={() => save.mutate(editing)}>Guardar nota</Button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
