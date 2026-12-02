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
  mine: { title: 'Entrenamiento', subtitle: 'Elige una rutina o empieza libre.' },
  templates: { title: 'Plantillas', subtitle: 'Rutinas del gimnasio y la comunidad.' },
  exercises: { title: 'Ejercicios', subtitle: 'Consulta ejercicios y equipos disponibles.' },
  coach: { title: 'Rutina del entrenador', subtitle: 'Tu plan asignado.' },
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
      <Button variant="secondary" size="md" className="mt-3" icon={<Play className="size-4" />} onClick={() => navigate('/train/session')}>
        Entrenamiento libre
      </Button>
      <Segmented
        className="mt-4"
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
