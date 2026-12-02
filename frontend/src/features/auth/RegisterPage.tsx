import { ArrowRight, AtSign, Check, Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, User, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar, Button, cx, ErrorBox, Field, Input, PageTitle, Stepper } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { isValidColombianNationalPhone, toNationalColombianPhoneInput } from '@/lib/colombian-phone';
import type { AuthResponse, UserSummary } from '@/types/api';
import { AuthLayout } from './AuthLayout';

const STEPS = ['Tu identidad', 'Tu cuenta', 'Tu punto de partida'];
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0] ?? '?').slice(0, 2).toUpperCase();
}

/** RF-01 / HU-01: registro en 3 pasos. */
export default function RegisterPage({ adminMode = false }: { adminMode?: boolean }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<{
    fullName: string; nickname: string; phone: string; email: string; password: string;
    weightKg: number; heightCm: number; birthDate: string; strengthReferenceSex: 'M' | 'F' | null;
    whatsappOptIn: boolean;
  }>({ fullName: '', nickname: '', phone: '', email: '', password: '', weightKg: 75, heightCm: 175, birthDate: '', strengthReferenceSex: null, whatsappOptIn: false });
  const [show, setShow] = useState(false);
  const [bodyDataConfirmed, setBodyDataConfirmed] = useState(false);
  const [nickFree, setNickFree] = useState<boolean | null>(null);
  const [phoneAvailability, setPhoneAvailability] = useState<'idle' | 'checking' | 'available' | 'taken' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const setSession = useAuth((s) => s.setSession);
  const navigate = useNavigate();
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const today = new Date();
  const maxBirthDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  // HU-01: el apodo debe ser único -> comprobación en vivo
  useEffect(() => {
    const nick = form.nickname.trim();
    if (nick.length < 3) return setNickFree(null);
    const t = setTimeout(() => {
      api.get<{ available: boolean }>('/auth/nickname-available', { params: { nickname: nick } })
        .then((r) => setNickFree(r.data.available))
        .catch(() => setNickFree(null));
    }, 350);
    return () => clearTimeout(t);
  }, [form.nickname]);

  useEffect(() => {
    const phone = form.phone.trim();
    if (!isValidColombianNationalPhone(phone)) return;

    let active = true;
    const t = setTimeout(() => {
      api.get<{ available: boolean }>('/auth/phone-available', { params: { phone } })
        .then((r) => {
          if (active) setPhoneAvailability(r.data.available ? 'available' : 'taken');
        })
        .catch(() => {
          if (active) setPhoneAvailability('error');
        });
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [form.phone]);

  const canNext = [
    form.fullName.trim().length >= 2 && form.nickname.trim().length >= 3 && nickFree !== false,
    isValidColombianNationalPhone(form.phone) && phoneAvailability !== 'checking' && phoneAvailability !== 'taken'
      && EMAIL_RE.test(form.email.trim()) && PASSWORD_RE.test(form.password),
    form.strengthReferenceSex !== null && !!form.birthDate && form.birthDate <= maxBirthDate && bodyDataConfirmed,
  ][step];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (step < 2) return setStep(step + 1);
    setError(null);
    setLoading(true);
    try {
      if (adminMode) {
        const { data } = await api.post<UserSummary>('/admin/users', { ...form, email: form.email.trim() });
        navigate(`/admin/users/${data.id}`, { replace: true });
      } else {
        const { data } = await api.post<AuthResponse>('/auth/register', { ...form, email: form.email.trim() || null });
        setSession(data);
        navigate('/', { replace: true });
      }
    } catch (err) {
      const e2 = apiError(err);
      setError(e2.code === 'PHONE_TAKEN' ? null : e2.message);
      setFieldErrors(e2.fields ?? {});
      if (e2.code === 'PHONE_TAKEN') setPhoneAvailability('taken');
      if (e2.code === 'NICKNAME_TAKEN' || e2.fields?.nickname || e2.fields?.fullName) setStep(0);
      else if (['PHONE_TAKEN', 'EMAIL_TAKEN'].includes(e2.code) || e2.fields?.phone || e2.fields?.password) setStep(1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      label={adminMode ? 'Registrar atleta' : 'Crea tu cuenta'}
      onBack={step > 0 ? () => setStep(step - 1) : adminMode ? () => navigate('/admin/users') : undefined}
    >
      <form onSubmit={submit} className="flex flex-1 flex-col">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">{STEPS[step]}</span>
          <span className="font-semibold">0{step + 1} / 03</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {STEPS.map((s, i) => (
            <span key={s} className={cx('h-1 rounded-full', i <= step ? 'bg-brand' : 'bg-surface-3')} />
          ))}
        </div>

        {step === 0 && (
          <div key="s0" className="mt-8 space-y-5">
            <PageTitle
              title={adminMode ? 'Registra un atleta.' : 'Elige tu identidad.'}
              subtitle={adminMode ? 'Ingresa los datos personales y el apodo que usará en BerserkGym.' : 'Toda gran historia empieza con un nombre. Esta es la tuya.'}
            />
            <Field label="Nombre" error={fieldErrors.fullName}>
              <Input icon={<User className="size-5" />} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="Alejandro Torres" autoComplete="name" />
            </Field>
            <Field
              label="Apodo público"
              error={nickFree === false ? 'Ese apodo ya está en uso' : fieldErrors.nickname}
              hint="Así te verá la comunidad. Puedes cambiarlo después."
            >
              <Input
                icon={<AtSign className="size-5" />}
                value={form.nickname}
                onChange={(e) => set('nickname', e.target.value)}
                placeholder="Alex Berserk"
                maxLength={40}
                invalid={nickFree === false}
                className={nickFree ? 'border-brand/60' : undefined}
                trailing={nickFree === true ? <Check className="size-5 text-ok" /> : nickFree === false ? <X className="size-5 text-danger" /> : null}
              />
            </Field>
            {form.nickname.trim().length >= 3 && (
              <div className="card flex items-center gap-4 p-4">
                <Avatar initials={initials(form.nickname)} size="lg" />
                <div className="flex-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Tu nombre en la comunidad</div>
                  <div className="text-lg font-bold">{form.nickname}</div>
                </div>
                {nickFree && <Check className="size-5 text-brand" />}
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div key="s1" className="mt-8 space-y-5">
            <PageTitle title="Crea tu acceso." subtitle="Luego podrás iniciar sesión con tu correo o tu teléfono." />
            <Field
              label="Teléfono"
              hint={
                phoneAvailability === 'checking'
                  ? 'Verificando si ya está registrado...'
                  : phoneAvailability === 'available'
                    ? 'Este número está disponible.'
                    : phoneAvailability === 'error'
                      ? 'No se pudo verificar ahora; se validará de nuevo al crear la cuenta.'
                      : 'Escribe los 10 dígitos; agregaremos +57 automáticamente.'
              }
              error={phoneAvailability === 'taken' ? 'Este teléfono ya está registrado.' : fieldErrors.phone}
            >
              <Input
                icon={<Phone className="size-5" />}
                type="tel"
                inputMode="numeric"
                value={form.phone}
                onChange={(e) => {
                  const phone = toNationalColombianPhoneInput(e.target.value);
                  set('phone', phone);
                  setPhoneAvailability(isValidColombianNationalPhone(phone) ? 'checking' : 'idle');
                  setFieldErrors((previous) => {
                    const next = { ...previous };
                    delete next.phone;
                    return next;
                  });
                  setError(null);
                }}
                placeholder="300 123 4567"
                autoComplete="tel-national"
                trailing={
                  phoneAvailability === 'available' ? <Check className="size-5 text-ok" />
                    : phoneAvailability === 'taken' ? <X className="size-5 text-danger" />
                      : null
                }
              />
            </Field>
            <label className="flex items-start gap-3 rounded-xl border border-brand/40 bg-brand-soft p-4 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4 shrink-0 accent-[#d32f2f]"
                checked={form.whatsappOptIn}
                onChange={(e) => set('whatsappOptIn', e.target.checked)}
              />
              <span>
                <span className="block font-semibold text-ink">Acepto recibir recordatorios por WhatsApp</span>
                <span className="mt-1 block text-muted">
                  Te enviaremos avisos de tu plan y confirmaciones de renovación. Es opcional y puedes cambiarlo desde tu perfil.
                </span>
              </span>
            </label>
            <Field label="Correo electrónico · Obligatorio" error={fieldErrors.email}>
              <Input icon={<Mail className="size-5" />} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="tu@correo.com" autoComplete="email" required />
            </Field>
            <Field label="Contraseña" hint="Mínimo 8 caracteres, una letra y un número." error={fieldErrors.password}>
              <Input
                icon={<Lock className="size-5" />}
                type={show ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                autoComplete="new-password"
                trailing={
                  <button type="button" onClick={() => setShow(!show)} className="text-subtle" aria-label="Mostrar contraseña">
                    {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                }
              />
            </Field>
          </div>
        )}

        {step === 2 && (
          <div key="s2" className="mt-8 space-y-4">
            <PageTitle
              title={adminMode ? 'Completa sus datos.' : 'Tu punto de partida.'}
              subtitle={adminMode ? 'Confirma sus datos corporales y de referencia para configurar su perfil.' : 'Cada cuerpo tiene su historia. Empecemos por conocer el tuyo.'}
            />
            <Field label="Fecha de nacimiento" hint="La usamos para comparar tus rangos por edad." error={fieldErrors.birthDate}>
              <Input type="date" max={maxBirthDate} value={form.birthDate} onChange={(e) => set('birthDate', e.target.value)} autoComplete="bday" />
            </Field>
            <Field label="Sexo de referencia" hint="Se usa para elegir tu figura y comparar tus rangos con personas de una categoría similar.">
              <div className="grid grid-cols-2 gap-3">
                {([
                  { value: 'M', label: 'Masculino', figure: '♂' },
                  { value: 'F', label: 'Femenino', figure: '♀' },
                ] as const).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={form.strengthReferenceSex === option.value}
                    onClick={() => set('strengthReferenceSex', option.value)}
                    className={cx(
                      'card flex min-h-24 flex-col items-center justify-center gap-1 border p-3 transition',
                      form.strengthReferenceSex === option.value ? 'border-brand bg-brand-soft text-ink' : 'border-line text-muted',
                    )}
                  >
                    <span className="text-2xl" aria-hidden="true">{option.figure}</span>
                    <span className="text-sm font-semibold">{option.label}</span>
                  </button>
                ))}
              </div>
            </Field>
            <p className="rounded-xl bg-surface-2 p-3 text-sm text-muted">
              Los valores iniciales de peso y altura son sugerencias: revísalos y ajústalos para que tu perfil y las comparaciones de fuerza sean útiles.
            </p>
            <div className="space-y-2">
              <Stepper
                label="Peso corporal · confirma el valor"
                value={form.weightKg}
                onChange={(v) => { set('weightKg', v); setBodyDataConfirmed(false); }}
                min={40}
                max={160}
                unit="kg"
              />
              <p className="px-1 text-xs text-muted">El peso corporal permite calcular la fuerza relativa y compararte con personas de una categoría similar.</p>
            </div>
            <div className="space-y-2">
              <Stepper
                label="Altura · confirma el valor"
                value={form.heightCm}
                onChange={(v) => { set('heightCm', v); setBodyDataConfirmed(false); }}
                min={120}
                max={220}
                unit="cm"
              />
              <p className="px-1 text-xs text-muted">Completa tu perfil corporal; la altura no cambia actualmente el cálculo de tus rangos de fuerza.</p>
            </div>
            <label className="flex items-start gap-3 rounded-xl border border-line bg-surface-2 p-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4 shrink-0 accent-[#d32f2f]"
                checked={bodyDataConfirmed}
                onChange={(event) => setBodyDataConfirmed(event.target.checked)}
              />
              <span>Confirmo que el peso y la altura indicados son correctos.</span>
            </label>
            <p className="flex items-center gap-2 text-xs text-subtle">
              <ShieldCheck className="size-4 shrink-0" /> Estos datos son privados. Podrás actualizarlos cuando lo necesites.
            </p>
          </div>
        )}

        <div className="mt-auto space-y-4 pt-10">
          <ErrorBox message={error} />
          <Button type="submit" block loading={loading} disabled={!canNext} icon={<ArrowRight className="size-4" />}>
            {step < 2 ? 'Continuar' : adminMode ? 'Registrar atleta' : 'Crear mi cuenta'}
          </Button>
          {adminMode ? (
            <p className="text-center text-xs text-subtle">Comparte la contraseña con el atleta de forma segura para que pueda iniciar sesión.</p>
          ) : step === 0 ? (
            <p className="text-center text-sm text-muted">
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" className="font-semibold text-[#ff6f61]">
                Inicia sesión
              </Link>
            </p>
          ) : step === 1 ? (
            <p className="text-center text-xs text-subtle">Al crear tu cuenta aceptas los Términos de uso y la Política de privacidad de BerserkGym.</p>
          ) : (
            <p className="text-center text-xs text-subtle">Tu evolución empieza hoy.</p>
          )}
        </div>
      </form>
    </AuthLayout>
  );
}
