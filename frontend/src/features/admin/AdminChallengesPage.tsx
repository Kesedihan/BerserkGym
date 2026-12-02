import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, CalendarDays, History, Plus, Trophy, Zap } from 'lucide-react';
import { useChallenges } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Badge, Button, Card, EmptyState, ErrorBox, PageTitle, Segmented, Spinner } from '@/components/ui';
import { fmtDate, fmtNumber } from '@/lib/format';
import { GOAL_LABEL } from '@/lib/labels';
import { apiError } from '@/lib/api';
import { AdminMenu } from './AdminMenu';
import { CreateChallengeSheet } from '../community/CreateChallengeSheet';

export default function AdminChallengesPage() {
  const activeChallenges = useChallenges('OFFICIAL', 'ACTIVE');
  const [view, setView] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');
  const [historyScope, setHistoryScope] = useState<'ALL' | 'OFFICIAL' | 'COMMUNITY'>('ALL');
  const history = useChallenges('ALL', 'FINISHED', view === 'HISTORY');
  const [creating, setCreating] = useState(false);
  const historicalChallenges = (history.data ?? []).filter((challenge) =>
    historyScope === 'ALL' || challenge.official === (historyScope === 'OFFICIAL'));

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Retos y desafíos." subtitle="Publica retos oficiales y consulta el historial del gimnasio." />
      <Button block className="mt-5" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
        Crear reto oficial
      </Button>

      <section className="mt-6">
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'ACTIVE', label: 'Activos y próximos' },
            { value: 'HISTORY', label: <span className="flex items-center justify-center gap-1.5"><History className="size-4" /> Historial</span> },
          ]}
        />
        {view === 'ACTIVE' ? (
          <div className="mt-6">
            <h2 className="display mb-3 text-[26px]">Retos oficiales</h2>
            {activeChallenges.isLoading ? <Spinner /> : activeChallenges.error ? (
              <ErrorBox message={apiError(activeChallenges.error).message} />
            ) : !activeChallenges.data?.length ? (
              <EmptyState icon={<Trophy className="size-6" />} title="Sin retos oficiales activos" text="Crea el primer reto para que los atletas puedan participar." />
            ) : (
              <div className="space-y-3">
                {activeChallenges.data.map((challenge) => (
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
          </div>
        ) : (
          <div className="mt-6">
            <h2 className="display mb-3 text-[26px]">Historial del gimnasio</h2>
            <p className="mb-4 text-xs text-muted">Consulta retos oficiales y comunitarios que ya finalizaron.</p>
            <Segmented
              value={historyScope}
              onChange={setHistoryScope}
              size="sm"
              options={[
                { value: 'ALL', label: 'Todos' },
                { value: 'OFFICIAL', label: 'Oficiales' },
                { value: 'COMMUNITY', label: 'Comunitarios' },
              ]}
            />
            <div className="mt-4">
              {history.isLoading ? <Spinner /> : history.error ? (
                <ErrorBox message={apiError(history.error).message} />
              ) : !historicalChallenges.length ? (
                <EmptyState icon={<History className="size-6" />} title="Sin retos finalizados" text="Los retos terminados aparecerán aquí." />
              ) : (
                <div className="space-y-3">
                  {historicalChallenges.map((challenge) => (
                    <Link key={challenge.id} to={`/community/challenges/${challenge.id}`} state={{ returnTo: '/admin/challenges' }} className="card block p-4">
                      <div className="flex items-start gap-3">
                        <BadgeCheck className={`mt-1 size-5 shrink-0 ${challenge.official ? 'text-gold' : 'text-muted'}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold">{challenge.name}</h3>
                            <Badge tone={challenge.official ? 'gold' : 'neutral'}>
                              {challenge.official ? 'Oficial' : 'Comunitario'}
                            </Badge>
                            <Badge tone="neutral">Finalizado</Badge>
                          </div>
                          {challenge.description && <p className="mt-1 text-sm text-muted">{challenge.description}</p>}
                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                            <span>{GOAL_LABEL[challenge.goalType].title}</span>
                            <span className="flex items-center gap-1"><CalendarDays className="size-3.5" />{fmtDate(challenge.startDate)} – {fmtDate(challenge.endDate)}</span>
                            <span>{challenge.participants} participantes</span>
                            <span>Creado por @{challenge.creator.nickname}</span>
                            {challenge.collective && <span className="text-gold">{challenge.completed ? 'Meta alcanzada' : 'Meta no alcanzada'}</span>}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
      <CreateChallengeSheet open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
