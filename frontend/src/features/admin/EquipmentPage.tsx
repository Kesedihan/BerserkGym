import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronRight, Dumbbell, Pencil, Plus, RefreshCw, Search, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { useEquipment, useImpact } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { ImageUploadField } from '@/components/ImageUpload';
import { Button, cx, ErrorBox, Field, Input, PageTitle, Segmented, Sheet, Spinner, TextArea } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtDate, fmtMoney, fmtTime, pad2 } from '@/lib/format';
import { matchesFuzzySearch } from '@/lib/fuzzy-search';
import { EQUIPMENT_STATUS_LABEL } from '@/lib/labels';
import type { EquipmentDto, EquipmentStatus } from '@/types/api';
import { ExerciseRow } from '../training/ExerciseRow';
import { AdminMenu } from './AdminMenu';

type Filter = 'ALL' | 'AVAILABLE' | 'UNAVAILABLE';

/** RF-19: inventario, estado operativo y mantenimiento. Los cambios se reflejan en el catálogo de los atletas. */
export default function EquipmentPage() {
  const { data, isLoading, error } = useEquipment();
  const { data: impact } = useImpact();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<{ eq: EquipmentDto; status: EquipmentStatus } | null>(null);
  const [form, setForm] = useState<{ eq: EquipmentDto | null } | null>(null);
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'equipment'] });
    qc.invalidateQueries({ queryKey: ['admin', 'impact'] });
    qc.invalidateQueries({ queryKey: ['exercises'] });
  };
  const setAvailable = useMutation({ mutationFn: (id: number) => api.patch(`/admin/equipment/${id}/status`, { status: 'AVAILABLE' }), onSuccess: refresh });

  const items = useMemo(
    () =>
      (data?.items ?? []).filter(
        (e) =>
          (filter === 'ALL' || (filter === 'AVAILABLE') === (e.status === 'AVAILABLE')) &&
          matchesFuzzySearch(q, e.code, e.name, ...e.exercises),
      ),
    [data, filter, q],
  );

  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorBox message={apiError(error).message} />;
  const unavailable = data.maintenance + data.outOfService;

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Cuida cada repetición." subtitle={`Inventario y mantenimiento · ${fmtDate(new Date().toISOString())}`} />

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <div className="display text-[40px]">{data.available} / {data.total}</div>
          <div className="text-sm text-muted">Equipos disponibles</div>
        </div>
        <div className={cx('card p-4', unavailable && 'border-warn/30 bg-warn-soft')}>
          <div className="display text-[40px]">{pad2(unavailable)}</div>
          <div className={cx('text-sm', unavailable ? 'text-warn' : 'text-muted')}>En mantenimiento</div>
        </div>
      </div>

      <Link to="/admin/exercises" className="card mt-3 flex items-center gap-3 p-4">
        <Dumbbell className="size-5 text-[#ff6f61]" />
        <span className="flex-1">
          <span className="block font-semibold">Catálogo de ejercicios</span>
          <span className="block text-xs text-muted">Añade, edita o retira ejercicios y vincúlalos a las máquinas.</span>
        </span>
        <ChevronRight className="size-5 text-subtle" />
      </Link>

      <Input className="mt-4" icon={<Search className="size-5" />} placeholder="Buscar máquina o ejercicio" value={q} onChange={(e) => setQ(e.target.value)} />
      <Segmented
        className="mt-3"
        size="sm"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'ALL', label: `Todos · ${data.total}` },
          { value: 'AVAILABLE', label: `Disponibles · ${data.available}` },
          { value: 'UNAVAILABLE', label: `Mantenimiento · ${unavailable}` },
        ]}
      />

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="display text-[26px]">Inventario</h2>
        <button onClick={() => setForm({ eq: null })} className="flex items-center gap-1 pb-1 text-xs text-[#ff6f61]">
          <Plus className="size-3.5" /> Nuevo equipo
        </button>
      </div>
      <div className="space-y-3">
        {items.map((e) =>
          e.status !== 'AVAILABLE' ? (
            <div key={e.id} className="card border-warn/40 p-4">
              <div className="flex items-start gap-4">
                <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-[radial-gradient(circle_at_30%_20%,#3a2a1a,#1d1d20)] text-warn">
                  {e.imageUrl ? <img src={e.imageUrl} alt={e.name} className="size-full rounded-xl object-cover" /> : <Wrench className="size-6" />}
                </div>
                <div className="min-w-0">
                  <div className="display text-[28px]">{e.code}</div>
                  <div className="text-sm text-muted">{e.name} · {e.zone}</div>
                  <span className="mt-1 inline-block rounded-md bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">{EQUIPMENT_STATUS_LABEL[e.status]}</span>
                </div>
              </div>
              <div className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-muted">Estado del equipo</div>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-surface-2 p-1">
                <button onClick={() => setAvailable.mutate(e.id)} className="rounded-lg py-2.5 text-sm text-muted hover:text-ink">Disponible</button>
                <button onClick={() => setEditing({ eq: e, status: e.status })} className="rounded-lg border border-warn bg-warn-soft py-2.5 text-sm font-semibold text-warn">
                  {EQUIPMENT_STATUS_LABEL[e.status]}
                </button>
              </div>
              {e.openMaintenance && (
                <div className="mt-4 border-t border-divider pt-4">
                  <div className="flex items-center justify-between font-semibold">
                    Mantenimiento {e.openMaintenance.kind === 'CORRECTIVE' ? 'correctivo' : 'preventivo'}
                    <button onClick={() => setEditing({ eq: e, status: e.status })} className="text-muted" aria-label="Editar"><Pencil className="size-4" /></button>
                  </div>
                  {e.openMaintenance.description && <p className="mt-2 text-sm text-muted">{e.openMaintenance.description}</p>}
                  <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex justify-between"><dt className="text-muted">Inicio</dt><dd className="font-semibold">{fmtDate(e.openMaintenance.startedAt, { day: 'numeric', month: 'short' })} · {fmtTime(e.openMaintenance.startedAt)} h</dd></div>
                    {e.openMaintenance.responsible && <div className="flex justify-between gap-4"><dt className="text-muted">Responsable</dt><dd className="text-right font-semibold">{e.openMaintenance.responsible}</dd></div>}
                    {e.openMaintenance.expectedReturnAt && <div className="flex justify-between"><dt className="text-muted">Vuelta prevista</dt><dd className="font-semibold">{fmtDate(e.openMaintenance.expectedReturnAt, { day: 'numeric', month: 'short' })} · {fmtTime(e.openMaintenance.expectedReturnAt)} h</dd></div>}
                    {e.openMaintenance.estimatedCost != null && <div className="flex justify-between"><dt className="text-muted">Costo estimado</dt><dd className="font-semibold">{fmtMoney(e.openMaintenance.estimatedCost)}</dd></div>}
                  </dl>
                </div>
              )}
              <Button variant="secondary" size="md" block className="mt-4" onClick={() => setEditing({ eq: e, status: e.status })} icon={<Pencil className="size-4" />}>
                Editar mantenimiento
              </Button>
            </div>
          ) : (
            <button key={e.id} onClick={() => setEditing({ eq: e, status: 'MAINTENANCE' })} className="card flex w-full items-center gap-4 p-3 text-left">
              <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-[radial-gradient(circle_at_30%_20%,#3a2224,#1d1d20)] text-muted">
                {e.imageUrl ? <img src={e.imageUrl} alt={e.name} className="size-full rounded-xl object-cover" /> : <Wrench className="size-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{e.code}</div>
                <div className="truncate text-xs text-muted">{e.exercises.slice(0, 2).join(', ') || e.name} · {e.category}</div>
                <div className="text-xs text-subtle">Disponible</div>
              </div>
              <ChevronRight className="size-5 text-subtle" />
            </button>
          ),
        )}
      </div>

      {impact && impact.unavailableExercises.length > 0 && (
        <>
          <h2 className="display mb-3 mt-8 text-[26px]">Impacto en entrenamientos</h2>
          <div className="card p-4">
            <div className="flex items-center gap-2 font-semibold text-gold">
              <RefreshCw className="size-4" /> Listas actualizadas · {fmtTime(impact.updatedAt)} h
            </div>
            <p className="mt-2 text-sm text-muted">
              {impact.unavailableExercises.length} ejercicio(s) no disponible(s) · {impact.affectedRoutines.length} rutinas afectadas · {impact.affectedUsers} usuarios con alternativa indicada.
            </p>
            <ul className="mt-3 divide-y divide-divider border-t border-divider">
              {impact.affectedRoutines.slice(0, 5).map((r) => (
                <li key={r.id} className="py-2.5">
                  <div className="text-sm font-semibold">{r.name}</div>
                  <div className="text-xs text-muted">
                    {r.kind === 'TEMPLATE' ? `Plantilla · guardada ${r.users} veces` : r.assignedTo ? `Asignada a ${r.assignedTo}` : 'Rutina personal'}
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="mb-2 mt-6 text-[11px] font-semibold uppercase tracking-wider text-[#ff6f61]">Así aparece en «Ejercicios» y «Entrenador»</div>
          <ExerciseRow exercise={impact.unavailableExercises[0]} />
        </>
      )}

      {editing && (
        <StatusSheet
          key={editing.eq.id}
          eq={editing.eq}
          initialStatus={editing.status}
          onClose={() => setEditing(null)}
          onSaved={refresh}
          onEditData={() => {
            setForm({ eq: editing.eq });
            setEditing(null);
          }}
        />
      )}
      {form && <EquipmentFormSheet key={form.eq?.id ?? 'new'} eq={form.eq} onClose={() => setForm(null)} onSaved={refresh} />}
    </div>
  );
}

function StatusSheet({ eq, initialStatus, onClose, onSaved, onEditData }: { eq: EquipmentDto; initialStatus: EquipmentStatus; onClose: () => void; onSaved: () => void; onEditData: () => void }) {
  const m = eq.openMaintenance;
  const [status, setStatus] = useState<EquipmentStatus>(initialStatus);
  const [form, setForm] = useState({
    kind: m?.kind ?? 'CORRECTIVE',
    description: m?.description ?? '',
    responsible: m?.responsible ?? '',
    expectedReturnAt: m?.expectedReturnAt ? m.expectedReturnAt.slice(0, 16) : '',
    estimatedCost: m?.estimatedCost?.toString() ?? '',
    actualCost: m?.actualCost?.toString() ?? '',
    paid: m?.paid ?? false,
  });
  const save = useMutation({
    mutationFn: () =>
      api.patch(`/admin/equipment/${eq.id}/status`, {
        status,
        maintenance: {
          kind: form.kind,
          description: form.description || null,
          responsible: form.responsible || null,
          expectedReturnAt: form.expectedReturnAt ? new Date(form.expectedReturnAt).toISOString() : null,
          estimatedCost: form.estimatedCost ? Number(form.estimatedCost) : null,
          actualCost: form.actualCost ? Number(form.actualCost) : null,
          paid: form.paid,
        },
      }),
    onSuccess: () => {
      onSaved();
      onClose();
    },
  });

  return (
    <Sheet open onClose={onClose} title={eq.code} eyebrow={`${eq.name} · ${eq.category}`}>
      <div className="space-y-4">
        <button type="button" onClick={onEditData} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ff6f61]">
          <Pencil className="size-4" /> Editar datos del equipo
        </button>
        <Segmented
          size="sm"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'AVAILABLE', label: 'Disponible' },
            { value: 'MAINTENANCE', label: 'Mantenimiento' },
            { value: 'OUT_OF_SERVICE', label: 'Fuera de servicio' },
          ]}
        />
        {status !== 'AVAILABLE' ? (
          <>
            <Segmented
              size="sm"
              value={form.kind}
              onChange={(v) => setForm({ ...form, kind: v })}
              options={[
                { value: 'CORRECTIVE', label: 'Correctivo' },
                { value: 'PREVENTIVE', label: 'Preventivo' },
              ]}
            />
            <Field label="Descripción"><TextArea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Cable de tracción desgastado..." /></Field>
            <Field label="Responsable"><Input value={form.responsible} onChange={(e) => setForm({ ...form, responsible: e.target.value })} placeholder="Servicio técnico" /></Field>
            <Field label="Vuelta prevista"><Input type="datetime-local" value={form.expectedReturnAt} onChange={(e) => setForm({ ...form, expectedReturnAt: e.target.value })} /></Field>
            <Field label="Costo estimado"><Input type="number" min={0} value={form.estimatedCost} onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })} /></Field>
            <p className="text-xs text-muted">Los ejercicios de este equipo se marcarán como no disponibles y se mostrará su alternativa a los atletas.</p>
          </>
        ) : (
          <>
            <Field label="Costo final (opcional)"><Input type="number" min={0} value={form.actualCost} onChange={(e) => setForm({ ...form, actualCost: e.target.value })} placeholder={form.estimatedCost} /></Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-[#d32f2f]" checked={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.checked })} /> Reparación pagada
            </label>
            <p className="text-xs text-muted">Solo tras la revisión técnica. Al habilitarla, se retirará el aviso de mantenimiento de los ejercicios.</p>
          </>
        )}
        <ErrorBox message={save.error ? apiError(save.error).message : null} />
        <Button block loading={save.isPending} onClick={() => save.mutate()} icon={status === 'AVAILABLE' ? <Check className="size-4" /> : <Wrench className="size-4" />}>
          {status === 'AVAILABLE' ? 'Marcar como disponible' : 'Guardar mantenimiento'}
        </Button>
      </div>
    </Sheet>
  );
}

function EquipmentFormSheet({ eq, onClose, onSaved }: { eq: EquipmentDto | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    code: eq?.code ?? '',
    name: eq?.name ?? '',
    category: eq?.category ?? '',
    zone: eq?.zone ?? '',
    imageUrl: eq?.imageUrl ?? null,
  });
  const save = useMutation({
    mutationFn: () => {
      const body = { ...form, zone: form.zone || null };
      return eq ? api.put(`/admin/equipment/${eq.id}`, body) : api.post('/admin/equipment', body);
    },
    onSuccess: () => {
      onSaved();
      onClose();
    },
  });
  return (
    <Sheet open onClose={onClose} title={eq ? 'Editar equipo' : 'Nuevo equipo'} eyebrow="Inventario">
      <div className="space-y-4">
        <Field label="Código en sala"><Input value={form.code} maxLength={30} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="Máquina 10" /></Field>
        <Field label="Nombre"><Input value={form.name} maxLength={100} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Press inclinado convergente" /></Field>
        <Field label="Tipo"><Input value={form.category} maxLength={60} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Máquina convergente" /></Field>
        <Field label="Zona"><Input value={form.zone} maxLength={80} onChange={(e) => setForm({ ...form, zone: e.target.value })} placeholder="Zona de fuerza" /></Field>
        <ImageUploadField value={form.imageUrl} onChange={(imageUrl) => setForm({ ...form, imageUrl })} />
        <ErrorBox message={save.error ? apiError(save.error).message : null} />
        <Button block loading={save.isPending} disabled={!form.code.trim() || !form.name.trim() || !form.category.trim()} onClick={() => save.mutate()}>
          {eq ? 'Guardar cambios' : 'Añadir equipo'}
        </Button>
      </div>
    </Sheet>
  );
}
