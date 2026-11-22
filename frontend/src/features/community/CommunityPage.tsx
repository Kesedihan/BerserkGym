import { useSearchParams } from 'react-router-dom';
import { AppHeader } from '@/components/layout/AppHeader';
import { NotificationsButton } from '@/components/NotificationsButton';
import { PageTitle, Segmented } from '@/components/ui';
import { ChallengesTab } from './ChallengesTab';
import { CompetitionTab } from './CompetitionTab';
import { FriendsTab } from './FriendsTab';

type Tab = 'friends' | 'competition' | 'challenges';

const HEADERS: Record<Tab, { title: string; subtitle: string; eyebrow?: string }> = {
  friends: { title: 'Más fuertes, juntos.', subtitle: 'La energía de tu equipo también te impulsa.' },
  competition: { title: 'El reto es superarte.', subtitle: 'Compite con respeto. Evoluciona con tu equipo.' },
  challenges: { title: 'Tu disciplina. Tu poder.', subtitle: 'Retos reales. Progreso compartido.', eyebrow: 'Comunidad / Competencia' },
};

export default function CommunityPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'friends';
  const header = HEADERS[tab] ?? HEADERS.friends;

  return (
    <div>
      <AppHeader action={<NotificationsButton />} />
      <PageTitle title={header.title} subtitle={header.subtitle} eyebrow={header.eyebrow} />
      <Segmented
        className="mt-6"
        value={tab}
        onChange={(v) => setParams({ tab: v }, { replace: true })}
        options={[
          { value: 'friends', label: 'Amigos' },
          { value: 'competition', label: 'Competencia' },
          { value: 'challenges', label: 'Retos' },
        ]}
      />
      <div className="mt-5">
        {tab === 'friends' && <FriendsTab />}
        {tab === 'competition' && <CompetitionTab />}
        {tab === 'challenges' && <ChallengesTab />}
      </div>
    </div>
  );
}
