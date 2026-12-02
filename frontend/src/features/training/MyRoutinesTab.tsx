import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dumbbell, Footprints, Globe, Lock, MoreVertical, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMyRoutines } from '@/api/hooks';
import { Badge, Button, Card, EmptyState, PhotoBackdrop, Sheet, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import type { RoutineSummary } from '@/types/api';

export function MyRoutinesTab() {
  const { data, isLoading, error } = useMyRoutines();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const [menu, setMenu] = useState<RoutineSummary | null>(null);
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/routines/${id}`),
    onSuccess: () => {
      setMenu(null);
      qc.invalidateQueries({ queryKey: ['routines'] });
    },
  });

  if (isLoading) return <Spinner />;
  if (error && !data) return <div className="card p-4 text-sm text-danger">{apiError(error).message}</div>;
  const [first, ...rest] = data ?? [];

  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="display text-[26px]">Mis rutinas</h2>
        <span className="pb-1 text-xs text-muted">{data?.length ?? 0} creadas por ti</span>
      </div>

      {!first ? (
        <EmptyState
          icon={<Dumbbell className="size-6" />}
          title="Aún no tienes rutinas"
          text="Crea la tuya o guarda una plantilla del gimnasio para empezar."
          action={
            <Button size="md" onClick={() => navigate('/train/routines/new')} icon={<Plus className="size-4" />}>
              Crear rutina
            </Button>
          }
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <button onClick={() => navigate(`/train/routines/${first.id}`, { state: { returnTo } })} className="relative block h-40 w-full text-left">
              <PhotoBackdrop url={first.imageUrl} seed={first.id} />
              <div className="relative flex h-full flex-col justify-between p-4">
                <Badge tone="brand">Lista para entrenar</Badge>
                <div>
                  <div className="display text-[34px]">{first.name}</div>
                  <div className="text-sm text-muted">{first.description}</div>
                </div>
              </div>
            </button>
            <div className="p-4">
              <div className="flex items-center justify-between text-sm text-muted">
                <span>
                  {first.exerciseCount} ejercicios · {first.durationMin} min
                </span>
                <span className="text-xs">Por ti · {first.visibility === 'PUBLIC' ? 'Pública' : 'Privada'}</span>
              </div>
              <Button block className="mt-4" icon={<Play className="size-4" />} onClick={() => navigate(`/train/session?routine=${first.id}`)}>
                Empezar rutina
              </Button>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {rest.map((r) => (
              <Card key={r.id} className="flex items-center gap-4 p-4">
                <button onClick={() => navigate(`/train/routines/${r.id}`, { state: { returnTo } })} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted">
                    {r.category?.toLowerCase().includes('pierna') ? <Footprints className="size-5" /> : <Dumbbell className="size-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{r.name}</div>
                    <div className="text-sm text-muted">
                      {r.exerciseCount} ejercicios · {r.durationMin} min
                    </div>
                    <div className="text-xs text-subtle">
                      {r.lastPerformedAt ? `Última vez: ${fmtDate(r.lastPerformedAt, { day: 'numeric', month: 'short' })}` : 'Sin estrenar'}
                    </div>
                  </div>
                </button>
                <button onClick={() => setMenu(r)} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Opciones">
                  <MoreVertical className="size-5" />
                </button>
              </Card>
            ))}
          </div>
        </>
      )}

      <Button variant="secondary" block className="mt-5" icon={<Plus className="size-4" />} onClick={() => navigate('/train/routines/new')}>
        Crear nueva rutina
      </Button>

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name} eyebrow="Rutina">
        {menu && (
          <div className="grid gap-2">
            <Button variant="primary" size="md" icon={<Play className="size-4" />} onClick={() => navigate(`/train/session?routine=${menu.id}`)}>
              Empezar
            </Button>
            <Button variant="secondary" size="md" icon={<Pencil className="size-4" />} onClick={() => navigate(`/train/routines/${menu.id}/edit`)}>
              Editar
            </Button>
            <div className="flex items-center gap-2 px-1 py-2 text-xs text-muted">
              {menu.visibility === 'PUBLIC' ? <Globe className="size-4" /> : <Lock className="size-4" />}
              {menu.visibility === 'PUBLIC' ? 'Pública: aparece en Plantillas › Comunidad' : 'Privada: solo tú la ves'}
            </div>
            <Button variant="danger" size="md" loading={remove.isPending} icon={<Trash2 className="size-4" />} onClick={() => remove.mutate(menu.id)}>
              Eliminar
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
