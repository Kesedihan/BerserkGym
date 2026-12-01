import { BellRing } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, ErrorBox } from '@/components/ui';
import { isNative } from '@/lib/native';
import { enableWebPush, registerExistingWebPush, requiresIosHomeScreenInstall, supportsWebPush } from '@/lib/web-push';
import { useAuth } from '@/lib/auth-store';

export function PushSubscriptionBanner() {
  const userId = useAuth((state) => state.user?.id);
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const iosInstallRequired = requiresIosHomeScreenInstall();

  useEffect(() => {
    let active = true;
    if (!userId || isNative() || !supportsWebPush()) {
      setAvailable(false);
      setEnabled(false);
      return () => { active = false; };
    }
    setAvailable(true);
    void registerExistingWebPush().then((registered) => {
      if (!active) return;
      setEnabled(registered);
      if (registered) setAvailable(false);
    }).catch((registrationError: unknown) => {
      if (active) setError(registrationError instanceof Error ? registrationError.message : 'No se pudo comprobar la suscripción push.');
    });
    return () => { active = false; };
  }, [userId]);

  if (!available || enabled) return null;

  return (
    <aside className="fixed inset-x-3 bottom-40 z-50 mx-auto flex max-w-md flex-col gap-2">
      <div className="card flex items-center gap-3 p-3 shadow-xl">
        <BellRing className="size-5 shrink-0 text-brand" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Recibe avisos importantes</p>
          <p className="text-xs text-muted">
            {iosInstallRequired
              ? 'En iPhone, instala la app en inicio y ábrela desde allí (iOS 16.4+).'
              : 'Activa las notificaciones del navegador.'}
          </p>
        </div>
        <Button size="sm" loading={loading} onClick={() => {
          setLoading(true);
          setError(null);
          void enableWebPush().then(() => {
            setEnabled(true);
            setAvailable(false);
          }).catch((activationError: unknown) => {
            setError(activationError instanceof Error ? activationError.message : 'No se pudo activar Web Push.');
          }).finally(() => setLoading(false));
        }}>
          Activar
        </Button>
      </div>
      <ErrorBox message={error} />
    </aside>
  );
}
