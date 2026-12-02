import { useState, type ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, cx, ErrorBox, Spinner } from '@/components/ui';
import { useMe } from '@/api/hooks';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { Me } from '@/types/api';

export function ProfileSetupGate({ children }: { children: ReactNode }) {
  const user = useAuth((state) => state.user);
  const { data: me, isLoading, error, refetch } = useMe(user?.role !== 'ADMIN');
  const [sex, setSex] = useState<'M' | 'F' | null>(null);
  const [deferred, setDeferred] = useState(() => !!user && sessionStorage.getItem(`profile-setup-deferred-${user.id}`) === 'true');
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () =>
      api.put<Me>('/me', {
        strengthReference: { birthYear: me?.birthYear ?? null, sex },
      }).then((response) => response.data),
    onSuccess: (updated) => queryClient.setQueryData(['me'], updated),
  });

  if (user?.role === 'ADMIN' || me?.strengthReferenceSex || deferred) return <>{children}</>;
  if (isLoading) return <Spinner className="min-h-dvh" />;
  if (error || !me) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-4 p-5">
        <ErrorBox message={apiError(error).message} />
        <Button variant="secondary" block onClick={() => refetch()}>Reintentar</Button>
      </main>
    );
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-5 p-5">
      <div className="card space-y-4 p-5">
        <ShieldCheck className="size-8 text-brand" />
        <div>
          <h1 className="display text-3xl">Completa tu perfil</h1>
          <p className="mt-2 text-sm text-muted">
            Elige tu sexo de referencia para configurar tu figura y comparar tus rangos con una cohorte adecuada.
            Este dato solo se usa para la experiencia de entrenamiento. Puedes continuar ahora y completarlo después en Perfil &gt; Ajustes; mientras tanto, tus comparaciones por categoría no estarán disponibles.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {([
            { value: 'M', label: 'Masculino', figure: '♂' },
            { value: 'F', label: 'Femenino', figure: '♀' },
          ] as const).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={sex === option.value}
              onClick={() => setSex(option.value)}
              className={cx(
                'card flex min-h-24 flex-col items-center justify-center gap-1 border p-3 transition',
                sex === option.value ? 'border-brand bg-brand-soft text-ink' : 'border-line text-muted',
              )}
            >
              <span className="text-2xl" aria-hidden="true">{option.figure}</span>
              <span className="text-sm font-semibold">{option.label}</span>
            </button>
          ))}
        </div>
        <ErrorBox message={save.error ? apiError(save.error).message : null} />
        <Button block loading={save.isPending} disabled={!sex} onClick={() => save.mutate()}>
          Guardar y continuar
        </Button>
        <Button
          variant="ghost"
          block
          onClick={() => {
            if (user) sessionStorage.setItem(`profile-setup-deferred-${user.id}`, 'true');
            setDeferred(true);
          }}
        >
          Completar después
        </Button>
      </div>
    </main>
  );
}
