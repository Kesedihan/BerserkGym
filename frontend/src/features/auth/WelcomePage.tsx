import { ArrowRight, Dumbbell, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui';

export default function WelcomePage() {
  const navigate = useNavigate();
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            "url('/images/welcome.jpg') center / cover no-repeat, radial-gradient(70% 75% at 80% 18%, #42171a 0%, #1d1213 48%, #101010 100%)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-bg/95" />
      <main className="safe-top relative mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-6 py-8 sm:px-10 lg:grid lg:max-w-6xl lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:py-12">
        <div className="mx-auto flex min-w-0 w-full max-w-2xl flex-col lg:mx-0">
          <header>
            <Logo />
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#c4c4c4]">
              Fuerza. Disciplina. Evolución.
            </p>
          </header>

          <section className="mt-14 animate-fade-up sm:mt-16 md:mt-12">
            <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#e2e2e2]">
              <span className="h-0.5 w-6 rounded bg-brand" />
              Tu mejor versión te espera
            </div>
            <h1 className="display mt-4 text-[clamp(3.25rem,8vw,5.25rem)] leading-[0.9]">
              No naciste
              <br />
              para rendirte.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#d0d0d0] sm:text-lg">
              Entrena con propósito. Haz de cada día una victoria y sube de nivel contigo.
            </p>
            <div className="mt-7 grid max-w-xl grid-cols-1 gap-3 min-[520px]:grid-cols-2">
              <Button block icon={<ArrowRight className="size-4" />} onClick={() => navigate('/login')}>
                Iniciar sesión
              </Button>
              <Button block variant="secondary" onClick={() => navigate('/register')}>
                Registrarse
              </Button>
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-[#bdbdbd]">
              <Sparkles className="size-4 shrink-0 text-gold" aria-hidden="true" />
              La constancia es tu verdadero poder.
            </p>
          </section>
        </div>

        <aside aria-hidden="true" className="relative hidden min-h-[480px] items-center justify-center lg:flex">
          <div className="absolute aspect-square w-full max-w-[460px] rounded-full border border-white/10" />
          <div className="absolute aspect-square w-[78%] rounded-full border border-brand/30" />
          <div className="absolute aspect-square w-[58%] rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(211,47,47,0.2),rgba(211,47,47,0.02)_65%,transparent_70%)]" />
          <div className="relative grid aspect-square w-[46%] max-w-[220px] place-items-center rounded-[2.5rem] border border-white/15 bg-white/[0.04] shadow-[0_0_80px_rgba(211,47,47,0.18)] backdrop-blur-sm">
            <div className="grid size-28 place-items-center rounded-[2rem] bg-brand/15 text-brand ring-1 ring-brand/30">
              <Dumbbell className="size-14" strokeWidth={1.5} />
            </div>
          </div>
          <div className="absolute bottom-[12%] left-[3%] rounded-2xl border border-white/10 bg-[#181416]/90 px-4 py-3 shadow-xl backdrop-blur">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#bdbdbd]">BerserkGym</div>
            <div className="mt-1 text-sm font-semibold text-white">Cada repetición cuenta.</div>
          </div>
          <div className="absolute right-[2%] top-[14%] rounded-full border border-brand/30 bg-[#211517]/90 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f0c4c4]">
            Entrena · Evoluciona
          </div>
        </aside>
      </main>
    </div>
  );
}
