import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Info, Lock, QrCode, RefreshCw } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccessMode, useQrPass } from '@/api/hooks';
import { BackBar } from '@/components/layout/AppHeader';
import { Button, cx, ErrorBox, PageTitle, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import type { AccessResult } from '@/types/api';
import { QrScanner } from '../admin/QrScanner';

/** HU-03 / RF-05: pase de ingreso. El QR es un token firmado que caduca en minutos y se renueva solo. */
export default function QrPassPage() {
  const accessMode = useAccessMode();
  const personalPass = useQrPass(accessMode.data === 'PERSONAL_USER');
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!personalPass.data) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.round((new Date(personalPass.data.expiresAt).getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [personalPass.data]);

  if (accessMode.isLoading) return <Spinner />;
  if (accessMode.error || !accessMode.data) return <ErrorBox message={apiError(accessMode.error).message} />;
  if (accessMode.data === 'STATIC_VENUE') return <VenueCheckInPage />;

  const { data, isLoading, error, refetch, isFetching } = personalPass;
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

function VenueCheckInPage() {
  const busy = useRef(false);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<AccessResult | null>(null);
  const checkIn = useMutation({
    mutationFn: (token: string) => api.post<AccessResult>('/access/check-in/venue', { token }).then((response) => response.data),
    onSuccess: setResult,
    onSettled: () => {
      busy.current = false;
    },
  });

  return (
    <div className="mx-auto max-w-md">
      <BackBar label="Ingreso al gimnasio" />
      <PageTitle title="Registra tu ingreso." subtitle="Escanea el QR fijo de recepción para validar tu membresía." />
      {!scanning && !result ? (
        <div className="card mt-5 space-y-3 p-4">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 size-5 shrink-0 text-brand" />
            <p className="text-sm text-muted">
              Busca el código QR fijo instalado en recepción y apunta la cámara hacia él. No escanees tu pase personal.
            </p>
          </div>
          <Button block icon={<QrCode className="size-4" />} onClick={() => setScanning(true)}>
            Escanear QR de recepción
          </Button>
        </div>
      ) : scanning && !result ? (
        <div className="mt-5">
          <QrScanner
            paused={checkIn.isPending || result !== null}
            onScan={(token) => {
              if (busy.current) return;
              busy.current = true;
              checkIn.mutate(token);
            }}
          />
        </div>
      ) : null}
      {checkIn.isPending && <Spinner className="py-4" />}
      <ErrorBox message={checkIn.error ? apiError(checkIn.error).message : null} />
      {result && (
        <section className={cx('card mt-5 border p-5', result.granted ? 'border-ok' : 'border-danger')}>
          <h2 className={cx('display text-2xl', result.granted ? 'text-ok' : 'text-danger')}>
            {result.granted ? 'Ingreso permitido' : 'Ingreso denegado'}
          </h2>
          <p className="mt-2 text-sm text-muted">{result.message}</p>
          {result.subscription && (
            <p className="mt-2 text-xs text-subtle">
              Membresía: {result.subscription.status === 'EXPIRED' ? 'vencida' : 'vigente'}
              {result.subscription.expiresAt ? ` · hasta ${fmtDate(result.subscription.expiresAt)}` : ''}
            </p>
          )}
          <Button
            block
            className="mt-4"
            variant="secondary"
            onClick={() => {
              setResult(null);
              checkIn.reset();
              setScanning(true);
            }}
          >
            Escanear de nuevo
          </Button>
        </section>
      )}
    </div>
  );
}
