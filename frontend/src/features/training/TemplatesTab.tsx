import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookmarkPlus, Check, Users } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTemplates } from '@/api/hooks';
import { RoutinePhotoCard } from '@/components/gamification';
import { Avatar, Card, EmptyState, Segmented, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { LEVEL_LABEL } from '@/lib/labels';
import type { RoutineDetail } from '@/types/api';

/** Plantillas: rutinas de administración y de la comunidad; "Guardar" las clona en Mis Rutinas. */
export function TemplatesTab() {
  const [source, setSource] = useState<'ALL' | 'ADMIN' | 'COMMUNITY'>('ALL');
  const { data, isLoading } = useTemplates(source);
  const [saved, setSaved] = useState<Set<number>>(new Set());
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (id: number) => api.post<RoutineDetail>(`/routines/${id}/save`).then((r) => r.data),
    onSuccess: (_, id) => {
      setSaved((s) => new Set(s).add(id));
      qc.invalidateQueries({ queryKey: ['routines'] });
    },
  });

  const SaveButton = ({ id, label }: { id: number; label?: boolean }) =>
    saved.has(id) ? (
      <span className="flex items-center gap-1.5 text-sm font-semibold text-ok">
        <Check className="size-4" /> {label && 'Guardada'}
      </span>
    ) : (
      <button
        onClick={() => save.mutate(id)}
        disabled={save.isPending}
        className="flex items-center gap-1.5 text-sm font-semibold text-[#ff6f61] disabled:opacity-50"
        aria-label="Guardar en mis rutinas"
      >
        <BookmarkPlus className="size-4" /> {label && 'Guardar'}
      </button>
    );

  return (
    <div>
      <Segmented
        value={source}
        onChange={setSource}
        options={[
          { value: 'ALL', label: 'Todas' },
          { value: 'ADMIN', label: 'Administración' },
          { value: 'COMMUNITY', label: 'Comunidad' },
        ]}
      />
      <div className="mt-4 space-y-4">
        {isLoading ? (
          <Spinner />
        ) : !data?.length ? (
          <EmptyState title="Sin plantillas por ahora" text="Cuando tu gimnasio o la comunidad publiquen rutinas aparecerán aquí." />
        ) : (
          data.map((r) =>
            r.kind === 'TEMPLATE' ? (
              <RoutinePhotoCard
                key={r.id}
                routine={r}
                footer={
                  <div className="flex items-center justify-between px-4 py-3 text-sm">
                    <span className="text-muted">Verificada por tu gimnasio</span>
                    <SaveButton id={r.id} label />
                  </div>
                }
              />
            ) : (
              <Card key={r.id} className="flex items-center gap-4 p-4">
                <button className="flex min-w-0 flex-1 items-center gap-4 text-left" onClick={() => navigate(`/train/routines/${r.id}`, { state: { returnTo } })}>
                  <Avatar initials={r.owner?.initials ?? '?'} url={r.owner?.avatarUrl} />
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-3 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      <Users className="size-3" /> Comunidad{r.owner?.nickname ? ` · ${r.owner.nickname}` : ''}
                    </span>
                    <div className="mt-1 truncate font-semibold">{r.name}</div>
                    <div className="text-xs text-muted">
                      {r.durationMin} min · {LEVEL_LABEL[r.level]} · {r.saveCount} guardados
                    </div>
                  </div>
                </button>
                <SaveButton id={r.id} />
              </Card>
            ),
          )
        )}
      </div>
    </div>
  );
}
