import { AlertCircle, ArrowUpRight, CheckCircle2, ChevronRight, Clock, Flame, QrCode, Quote } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccessMode, useHome } from '@/api/hooks';
import { AppHeader } from '@/components/layout/AppHeader';
import { NotificationsButton } from '@/components/NotificationsButton';
import { LevelCard, RoutinePhotoCard, StreakWeek } from '@/components/gamification';
import { Button, cx, EmptyState, ErrorBox, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtDate, fmtDayHeader } from '@/lib/format';
import type { SubscriptionView } from '@/types/api';

/** RF-04: barra inteligente de suscripción (al día / por vencer / vencida). */
function SubscriptionBar({ sub, onClick }: { sub: SubscriptionView; onClick: () => void }) {
  const styles = {
    ACTIVE: { box: 'bg-surface border-line', icon: <CheckCircle2 className="size-5 text-muted" />, title: 'Suscripción al día', tone: 'text-ink', trail: <ChevronRight className="size-5 text-subtle" /> },
    EXPIRING: { box: 'bg-warn-soft border-warn/20', icon: <Clock className="size-5 text-warn" />, title: sub.message, tone: 'text-warn', trail: <ArrowUpRight className="size-5 text-warn" /> },
    EXPIRED: { box: 'bg-danger-soft border-danger/25', icon: <AlertCircle className="size-5 text-danger" />, title: 'Tu suscripción ha vencido', tone: 'text-danger', trail: <ArrowUpRight className="size-5 text-danger" /> },
  }[sub.status];
  const detail =
    sub.status === 'ACTIVE'
      ? `Vigente hasta el ${fmtDate(sub.expiresAt, { day: 'numeric', month: 'short', year: 'numeric' })}`
      : sub.status === 'EXPIRING'
        ? `Hasta el ${fmtDate(sub.expiresAt, { day: 'numeric', month: 'short' })} · Renovar ahora`
        : 'Sin acceso al gimnasio · Renovar en recepción';
  return (
    <button onClick={onClick} className={cx('flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition active:scale-[0.99]', styles.box)}>
      {styles.icon}
      <div className="min-w-0 flex-1">
        <div className={cx('font-semibold', styles.tone)}>{styles.title}</div>
        <div className={cx('text-sm', sub.status === 'ACTIVE' ? 'text-muted' : styles.tone, 'opacity-80')}>{detail}</div>
      </div>
      {styles.trail}
    </button>
  );
}

export default function HomePage() {
  const { data, isLoading, error } = useHome();
  const accessMode = useAccessMode();
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);

  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorBox message={apiError(error).message} />;

  const expired = data.subscription.status === 'EXPIRED';
  const firstName = data.user.nickname.split(' ')[0];

  return (
    <div>
      <AppHeader
        sticky
        action={
          <NotificationsButton />
        }
      />

      <SubscriptionBar sub={data.subscription} onClick={() => navigate('/pass')} />
      <Button
        variant="secondary"
        block
        className="mt-3"
        icon={<QrCode className={cx('size-5', expired && accessMode.data === 'PERSONAL_USER' && 'opacity-50')} />}
        onClick={() => navigate('/pass')}
      >
        {accessMode.data === 'STATIC_VENUE'
          ? 'Escanear QR de recepción'
          : accessMode.data === 'PERSONAL_USER' ? 'Mostrar mi pase' : 'Pase de ingreso'}
      </Button>

      <div className="mt-6 animate-fade-up">
        <div className="text-xs font-semibold tracking-wider text-muted">{fmtDayHeader(data.today)}</div>
        <h1 className="display mt-2 text-[44px]">A por más, {firstName}.</h1>
      </div>
      <section className="card mt-4 flex items-start gap-3 border-brand/20 p-4">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <Quote className="size-5" />
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Frase motivacional</div>
          <p className="mt-1 text-[15px] font-medium leading-relaxed text-ink">{data.motivationalMessage}</p>
        </div>
      </section>

      <div className="mt-8 flex items-end justify-between">
        <div>
          <h2 className="display text-[28px]">Entrenamientos</h2>
          <p className="text-xs text-muted">Predeterminados · Por tu gimnasio</p>
        </div>
        {data.featured.length > 0 && (
          <span className="text-xs text-muted">
            {String(slide + 1).padStart(2, '0')} / {String(data.featured.length).padStart(2, '0')}
          </span>
        )}
      </div>
      {data.featured.length === 0 ? (
        <div className="mt-3">
          <EmptyState title="Sin entrenamientos destacados" text="Tu gimnasio publicará aquí rutinas generales." />
        </div>
      ) : (
        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            setSlide(Math.round(el.scrollLeft / (el.firstElementChild?.clientWidth ?? 1)));
          }}
          className="no-scrollbar -mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        >
          {data.featured.map((r) => (
            <RoutinePhotoCard key={r.id} routine={r} className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-6px)]" />
          ))}
        </div>
      )}

      <button onClick={() => navigate('/community?tab=competition&board=STREAK')} className="card mt-6 block w-full p-5 text-left">
        <div className="flex items-center gap-4">
          <div className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
            <Flame className="size-6" />
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Racha actual</div>
            <div className="text-2xl font-bold">
              {data.streak.current} {data.streak.current === 1 ? 'día imparable' : 'días imparables'}
            </div>
          </div>
        </div>
        <StreakWeek week={data.week} />
      </button>

      <button onClick={() => navigate('/ranks')} className="mt-4 block w-full text-left">
        <LevelCard level={data.level} />
      </button>
    </div>
  );
}
