import { useState } from 'react';
import { BadgeCheck, CalendarDays, Plus, Trophy, Zap } from 'lucide-react';
import { useChallenges } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Badge, Button, Card, EmptyState, ErrorBox, PageTitle, Spinner } from '@/components/ui';
import { fmtDate, fmtNumber } from '@/lib/format';
import { GOAL_LABEL } from '@/lib/labels';
import { apiError } from '@/lib/api';
import { AdminMenu } from './AdminMenu';
import { CreateChallengeSheet } from '../community/CreateChallengeSheet';

export default function AdminChallengesPage() {
  const { data, isLoading, error } = useChallenges('OFFICIAL');
  const [creating, setCreating] = useState(false);

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Retos oficiales." subtitle="Crea desafíos para todo el gimnasio y revisa los que siguen activos." />
      <Button block className="mt-5" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
        Crear reto oficial
      </Button>

      <section className="mt-8">
        <h2 className="display mb-3 text-[26px]">Activos y próximos</h2>
        {isLoading ? <Spinner /> : error ? <ErrorBox message={apiError(error).message} /> : !data?.length ? (
          <EmptyState icon={<Trophy className="size-6" />} title="Sin retos oficiales activos" text="Crea el primer reto para que los atletas puedan participar." />
        ) : (
          <div className="space-y-3">
            {data.map((challenge) => (
              <Card key={challenge.id} className="p-4">
                <div className="flex items-start gap-3">
                  <BadgeCheck className="mt-1 size-5 shrink-0 text-gold" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{challenge.name}</h3>
                      <Badge tone={challenge.status === 'UPCOMING' ? 'neutral' : 'ok'}>
                        {challenge.status === 'UPCOMING' ? 'Próximo' : 'Activo'}
                      </Badge>
                    </div>
                    {challenge.description && <p className="mt-1 text-sm text-muted">{challenge.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                      <span>{GOAL_LABEL[challenge.goalType].title}{challenge.targetValue ? ` · Meta ${fmtNumber(challenge.targetValue)} ${challenge.unit}` : ''}</span>
                      <span className="flex items-center gap-1"><CalendarDays className="size-3.5" />{fmtDate(challenge.startDate)} – {fmtDate(challenge.endDate)}</span>
                      <span>{challenge.participants} participantes</span>
                      {challenge.goalType !== 'ONE_RM' && <span className="flex items-center gap-1 text-gold"><Zap className="size-3.5" />{challenge.xpReward} XP</span>}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
      <CreateChallengeSheet open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
