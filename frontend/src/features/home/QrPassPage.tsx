import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Info, Lock, RefreshCw } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQrPass } from '@/api/hooks';
import { BackBar } from '@/components/layout/AppHeader';
import { Button, cx, ErrorBox, PageTitle, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';

/** HU-03 / RF-05: pase de ingreso. El QR es un token firmado que caduca en minutos y se renueva solo. */
export default function QrPassPage() {
  const { data, isLoading, error, refetch, isFetching } = useQrPass();
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!data) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.round((new Date(data.expiresAt).getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [data]);

  const status = data?.subscription.status;
  const expired = status === 'EXPIRED';

  return (
    <div className="mx-auto max-w-md">
      <BackBar label="Pase de ingreso" />
      <PageTitle title="Tu pase de ingreso." subtitle="Un paso más cerca de tu mejor versión. Presenta tu pase en recepción." />

      {isLoading ? (
        <Spinner />
      ) : error || !data ? (
        <div className="mt-6">
          <ErrorBox message={apiError(error).message} />
        </div>
      ) : (
        <>
          <div className="mt-8 animate-pop rounded-[28px] bg-[#fafafa] p-6 text-black shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="display text-2xl text-black">BerserkGym</span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand">{data.user.memberCode}</span>
            </div>
            <div className="relative mx-auto mt-5 w-fit">
              <QRCodeSVG value={data.token} size={220} level="M" marginSize={0} className={cx(expired && 'opacity-15 blur-[2px]')} />
              {expired && (
                <div className="absolute inset-0 grid place-items-center">
                  <div className="grid size-16 place-items-center rounded-2xl bg-brand text-white shadow-lg">
                    <Lock className="size-7" />
                  </div>
                </div>
              )}
            </div>
            <div className="mt-5 text-center">
              <div className="text-2xl font-bold">{data.user.nickname}</div>
              <div className="text-sm text-neutral-500">{data.user.fullName}</div>
            </div>
            <div
              className={cx(
                'mt-4 rounded-xl py-2.5 text-center text-xs font-bold uppercase tracking-wider',
                expired ? 'bg-red-100 text-brand' : status === 'EXPIRING' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-50 text-emerald-700',
              )}
            >
              {expired ? 'Suscripción vencida · Sin acceso' : status === 'EXPIRING' ? 'Válido · Plan por vencer' : 'Válido para ingresar'}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-sm text-muted">
            {expired ? <AlertCircle className="size-4 text-danger" /> : <CheckCircle2 className="size-4" />}
            {expired ? `Venció el ${fmtDate(data.subscription.expiresAt)}` : `Plan al día · Hasta el ${fmtDate(data.subscription.expiresAt)}`}
          </div>

          <div className="mt-5 flex items-start gap-3 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>
              Por seguridad, este código cambia automáticamente cada pocos minutos: una captura de pantalla no sirve para entrar.{' '}
              <span className="inline-flex items-center gap-1 text-subtle">
                <Clock className="size-3.5" /> Caduca en {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </span>
            </span>
          </div>

          <div className="mt-8 grid gap-3">
            <Button variant="secondary" block loading={isFetching} onClick={() => refetch()} icon={<RefreshCw className="size-4" />}>
              Actualizar código
            </Button>
            <Button variant="ghost" block onClick={() => navigate('/')} icon={<ArrowLeft className="size-4" />}>
              Volver al Inicio
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
