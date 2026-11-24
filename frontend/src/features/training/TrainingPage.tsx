import { Play } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppHeader } from '@/components/layout/AppHeader';
import { NotificationsButton } from '@/components/NotificationsButton';
import { Button, PageTitle, Segmented } from '@/components/ui';
import { CoachTab } from './CoachTab';
import { ExercisesTab } from './ExercisesTab';
import { MyRoutinesTab } from './MyRoutinesTab';
import { TemplatesTab } from './TemplatesTab';

type Tab = 'mine' | 'templates' | 'exercises' | 'coach';

const HEADERS: Record<Tab, { title: string; subtitle: string }> = {
  mine: { title: 'Tu próxima victoria.', subtitle: 'Tu plan. Tu ritmo. Tu mejor versión.' },
  templates: { title: 'Inspírate. Supérate.', subtitle: 'Planes del gimnasio y de tu comunidad.' },
  exercises: { title: 'Domina cada repetición.', subtitle: 'Explora la técnica y el equipo de tu gimnasio.' },
  coach: { title: 'Un plan solo para ti.', subtitle: 'Asignado por tu entrenador. Diseñado para ti.' },
};

/** RF-07: Entrenar con 4 pestañas. */
export default function TrainingPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tab = (params.get('tab') as Tab) || 'mine';
  const header = HEADERS[tab] ?? HEADERS.mine;

  return (
    <div>
      <AppHeader action={<NotificationsButton />} />
      <PageTitle title={header.title} subtitle={header.subtitle} />
      <Button block className="mt-5" icon={<Play className="size-4" />} onClick={() => navigate('/train/session')}>
        Empezar entrenamiento
      </Button>
      <Segmented
        className="mt-6"
        size="sm"
        value={tab}
        onChange={(v) => setParams({ tab: v }, { replace: true })}
        options={[
          { value: 'mine', label: 'Mis Rutinas' },
          { value: 'templates', label: 'Plantillas' },
          { value: 'exercises', label: 'Ejercicios' },
          { value: 'coach', label: 'Entrenador' },
        ]}
      />
      <div className="mt-6">
        {tab === 'mine' && <MyRoutinesTab />}
        {tab === 'templates' && <TemplatesTab />}
        {tab === 'exercises' && <ExercisesTab />}
        {tab === 'coach' && <CoachTab />}
      </div>
    </div>
  );
}
