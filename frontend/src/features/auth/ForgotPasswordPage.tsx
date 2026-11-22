import { CheckCircle2, KeyRound, Lock, Mail, Phone, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, ErrorBox, Field, Input, PageTitle, Segmented } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { AuthLayout } from './AuthLayout';

/** RF-02: recuperación de contraseña con código de 6 dígitos (SMS o correo). */
export default function ForgotPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const prefilledId = params.get('id') ?? '';
  const [channel, setChannel] = useState<'PHONE' | 'EMAIL'>(prefilledId.includes('@') || !prefilledId ? 'EMAIL' : 'PHONE');
  const [identifier, setIdentifier] = useState(prefilledId);
  const [stage, setStage] = useState<'request' | 'reset' | 'done'>(params.get('code') ? 'reset' : 'request');
  const [code, setCode] = useState(params.get('code') ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const request = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { identifier });
      setStage('reset');
    } catch (err) {
      setError(apiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const reset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { identifier, code, newPassword: password });
      setStage('done');
    } catch (err) {
      const e2 = apiError(err);
      setError(e2.fields?.newPassword ?? e2.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout label="Recuperar contraseña">
      <div className="grid size-16 place-items-center rounded-2xl bg-brand-soft text-brand">
        <KeyRound className="size-7" />
      </div>
      <div className="mt-8">
        <PageTitle
          title={stage === 'done' ? 'Control recuperado.' : 'Recupera el control.'}
          subtitle={
            stage === 'request'
              ? 'Recupera tu contraseña con el teléfono o correo asociado a tu cuenta.'
              : stage === 'reset'
                ? 'Introduce el código de 6 dígitos que te enviamos y elige una nueva contraseña.'
                : 'Tu contraseña se actualizó. Ya puedes iniciar sesión.'
          }
        />
      </div>

      {stage === 'request' && (
        <form onSubmit={request} className="mt-8 space-y-5">
          <Segmented
            value={channel}
            onChange={(v) => {
              setChannel(v);
              setIdentifier('');
            }}
            options={[
              { value: 'PHONE', label: 'Teléfono' },
              { value: 'EMAIL', label: 'Correo' },
            ]}
          />
          <Field label={channel === 'EMAIL' ? 'Correo electrónico' : 'Teléfono'}>
            <Input
              icon={channel === 'EMAIL' ? <Mail className="size-5" /> : <Phone className="size-5" />}
              type={channel === 'EMAIL' ? 'email' : 'tel'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              className="border-brand/60"
            />
          </Field>
          <p className="flex gap-2 text-xs text-subtle">
            <Mail className="size-4 shrink-0" /> Si hay una cuenta asociada, te enviaremos un código para crear una nueva contraseña.
          </p>
          <ErrorBox message={error} />
          <Button type="submit" block loading={loading} icon={<Send className="size-4" />}>
            {channel === 'EMAIL' ? 'Enviar enlace' : 'Enviar código'}
          </Button>
        </form>
      )}

      {stage === 'reset' && (
        <form onSubmit={reset} className="mt-8 space-y-5">
          <Field label="Código de verificación">
            <Input
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="tracking-[0.5em]"
              required
            />
          </Field>
          <Field label="Nueva contraseña" hint="Mínimo 8 caracteres, una letra y un número.">
            <Input icon={<Lock className="size-5" />} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
          </Field>
          <ErrorBox message={error} />
          <Button type="submit" block loading={loading} disabled={code.length !== 6}>
            Guardar nueva contraseña
          </Button>
          <button type="button" onClick={() => setStage('request')} className="block w-full text-center text-sm text-muted">
            ¿No te llegó? Volver a enviar
          </button>
        </form>
      )}

      {stage === 'done' && (
        <div className="mt-8 space-y-5">
          <div className="card flex items-center gap-3 border-gold/40 bg-gold-soft p-4 text-gold">
            <CheckCircle2 className="size-6" /> Contraseña actualizada correctamente
          </div>
          <Button block onClick={() => navigate('/login')}>
            Iniciar sesión
          </Button>
        </div>
      )}

      {stage !== 'done' && (
        <>
          <Link to="/login" className="mt-6 block text-center text-sm font-semibold text-[#ff6f61]">
            Volver a Iniciar Sesión
          </Link>
          <div className="card mt-auto p-4">
            <div className="font-semibold">¿Ya no tienes acceso a esos datos?</div>
            <p className="mt-1 text-sm text-muted">Acércate a recepción. Te ayudaremos a recuperar tu cuenta de forma segura.</p>
          </div>
        </>
      )}
    </AuthLayout>
  );
}
