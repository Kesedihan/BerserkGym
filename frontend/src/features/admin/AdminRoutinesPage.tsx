import { CopyPlus, Dumbbell, Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdminRoutines } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Avatar, Badge, Button, Card, EmptyState, PageTitle, Segmented, Spinner } from '@/components/ui';
import { DAY_LETTER, LEVEL_LABEL } from '@/lib/labels';
import type { RoutineKind } from '@/types/api';
import { AdminMenu } from './AdminMenu';
import { AdminRoutineAssignmentSheet } from './AdminRoutineAssignmentSheet';

export default function AdminRoutinesPage() {
  const [kind, setKind] = useState<RoutineKind>('ASSIGNED');
  const { data, isLoading } = useAdminRoutines(kind);
  const navigate = useNavigate();
  const [assigning, setAssigning] = useState<NonNullable<typeof data>[number] | null>(null);

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Planes que forjan." subtitle="Plantillas del gimnasio y rutinas personalizadas para tus atletas." />
      <Segmented
        className="mt-6"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'ASSIGNED', label: 'Asignadas' },
          { value: 'TEMPLATE', label: 'Plantillas' },
        ]}
      />
      <Button block className="mt-4" icon={<Plus className="size-4" />} onClick={() => navigate(`/admin/routines/new?kind=${kind}`)}>
        {kind === 'ASSIGNED' ? 'Crear y asignar rutina' : 'Nueva plantilla del gimnasio'}
      </Button>

      <div className="mt-6 space-y-3">
        {isLoading ? (
          <Spinner />
        ) : !data?.length ? (
          <EmptyState icon={<Dumbbell className="size-6" />} title="Nada por aquí" text={kind === 'ASSIGNED' ? 'Aún no has asignado rutinas.' : 'Crea plantillas para que los atletas las guarden.'} />
        ) : (
          data.map((r) => (
            <Card key={r.id} className="p-4">
              <Link to={`/admin/routines/${r.id}/edit`} className="flex items-center gap-3 rounded-lg">
                {r.assignedTo ? <Avatar initials={r.assignedTo.initials} /> : <div className="grid size-11 place-items-center rounded-xl bg-surface-2 text-muted"><Dumbbell className="size-5" /></div>}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold">{r.name}</span>
                    {r.draft && <Badge tone="brand">Borrador</Badge>}
                    {r.featured && <Star className="size-4 fill-gold text-gold" />}
                  </div>
                  <div className="truncate text-xs text-muted">
                    {r.assignedTo ? `Para ${r.assignedTo.nickname} · ` : ''}
                    {r.exerciseCount} ejercicios · {r.durationMin} min · {LEVEL_LABEL[r.level]}
                  </div>
                  {r.scheduleDays.length > 0 && <div className="text-xs text-subtle">Días: {r.scheduleDays.map((d) => DAY_LETTER[d]).join(' · ')}</div>}
                </div>
                {r.unavailableCount > 0 && <Badge tone="warn">{r.unavailableCount} no disp.</Badge>}
              </Link>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="mt-3"
                icon={<CopyPlus className="size-3.5" />}
                onClick={(event) => {
                  event.stopPropagation();
                  setAssigning(r);
                }}
              >
                Asignar a otro atleta
              </Button>
            </Card>
          ))
        )}
      </div>
      <AdminRoutineAssignmentSheet routine={assigning} onClose={() => setAssigning(null)} />
    </div>
  );
}
