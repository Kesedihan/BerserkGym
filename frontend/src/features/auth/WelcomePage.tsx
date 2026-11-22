import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui';

/** Pantalla de bienvenida. Coloca la foto del diseño en public/images/welcome.jpg para usarla de fondo. */
export default function WelcomePage() {
  const navigate = useNavigate();
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            "url('/images/welcome.jpg') center top / cover no-repeat, radial-gradient(90% 60% at 70% 15%, #4a1a1d 0%, #1d1213 45%, #121212 75%)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-bg" />
      <div className="safe-top relative mx-auto flex w-full max-w-lg flex-1 flex-col px-6 pb-10 pt-10">
        <Logo />
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Fuerza. Disciplina. Evolución.</p>

        <div className="mt-auto animate-fade-up">
          <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider">
            <span className="h-0.5 w-6 rounded bg-brand" /> Tu mejor versión te espera
          </div>
          <h1 className="display mt-4 text-[64px] leading-[0.9]">
            No naciste
            <br />
            para rendirte.
          </h1>
          <p className="mt-4 text-[17px] text-muted">Entrena con propósito. Haz de cada día una victoria y sube de nivel contigo.</p>
          <div className="mt-8 flex flex-col gap-3">
            <Button block icon={<ArrowRight className="size-4" />} onClick={() => navigate('/login')}>
              Iniciar Sesión
            </Button>
            <Button block variant="secondary" onClick={() => navigate('/register')}>
              Registrarse
            </Button>
          </div>
          <p className="mt-6 text-center text-xs text-subtle">La constancia es tu verdadero poder.</p>
        </div>
      </div>
    </div>
  );
}
