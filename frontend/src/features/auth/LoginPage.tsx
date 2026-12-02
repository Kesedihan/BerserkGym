import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button, ErrorBox, Field, Input, PageTitle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AuthResponse } from '@/types/api';
import { AuthLayout } from './AuthLayout';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const setSession = useAuth((s) => s.setSession);
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', { identifier, password, rememberMe });
      setSession(data, rememberMe);
      navigate(data.user.role === 'ADMIN' ? '/admin' : from && from !== '/welcome' ? from : '/', { replace: true });
    } catch (err) {
      setError(apiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout label="Iniciar sesión">
      <form onSubmit={submit} className="flex flex-1 flex-col">
        <Logo />
        <div className="mt-8">
          <PageTitle title="Vuelve a superarte." subtitle="Tu esfuerzo cuenta. Tu próxima victoria empieza aquí." />
        </div>
        <div className="mt-8 space-y-5">
          <Field label="Teléfono o correo electrónico">
            <Input
              icon={<User className="size-5" />}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="+57 300 123 4567"
              autoComplete="username"
              required
            />
          </Field>
          <Field label="Contraseña">
            <Input
              icon={<Lock className="size-5" />}
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              trailing={
                <button type="button" onClick={() => setShow(!show)} className="text-subtle" aria-label="Mostrar contraseña">
                  {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              }
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="size-4 accent-[#ff6f61]"
            />
            Recuérdame (mantener sesión iniciada)
          </label>
          <div className="text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-[#ff6f61]">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
          <ErrorBox message={error} />
        </div>
        <div className="mt-auto pt-10">
          <Button type="submit" block loading={loading} icon={<ArrowRight className="size-4" />}>
            Iniciar Sesión
          </Button>
          <p className="mt-5 text-center text-sm text-muted">
            ¿Aún no tienes cuenta?{' '}
            <Link to="/register" className="font-semibold text-[#ff6f61]">
              Regístrate
            </Link>
          </p>
          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-subtle">
            <ShieldCheck className="size-4" /> Tu cuenta, tus datos y tu progreso, siempre protegidos.
          </p>
        </div>
      </form>
    </AuthLayout>
  );
}
