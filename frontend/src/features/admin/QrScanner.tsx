import { Html5Qrcode } from 'html5-qrcode';
import { CameraOff, Flashlight, QrCode, SwitchCamera } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { cx } from '@/components/ui';

/**
 * Escáner QR con la cámara (getUserMedia). Funciona en navegador y dentro del WebView de Capacitor
 * (Android/iOS) siempre que la app tenga permiso de cámara.
 */
export function QrScanner({ onScan, paused }: { onScan: (text: string) => void; paused: boolean }) {
  const id = 'qr-' + useId().replace(/:/g, '');
  const scanner = useRef<Html5Qrcode | null>(null);
  const [state, setState] = useState<'idle' | 'running' | 'error'>('idle');
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [torch, setTorch] = useState(false);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (paused) return;
    const s = new Html5Qrcode(id, { verbose: false });
    scanner.current = s;
    let cancelled = false;
    s.start(
      { facingMode: facing },
      { fps: 10, qrbox: (w, h) => ({ width: Math.min(w, h) * 0.7, height: Math.min(w, h) * 0.7 }) },
      (text) => onScanRef.current(text),
      () => undefined,
    )
      .then(() => !cancelled && setState('running'))
      .catch(() => !cancelled && setState('error'));
    return () => {
      cancelled = true;
      if (s.isScanning) s.stop().then(() => s.clear()).catch(() => undefined);
      setTorch(false);
    };
  }, [id, facing, paused]);

  const toggleTorch = async () => {
    try {
      await scanner.current?.applyVideoConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      /* linterna no soportada */
    }
  };

  return (
    <div className="card relative overflow-hidden p-4">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted">
        <span>Cámara {facing === 'environment' ? 'trasera' : 'frontal'}</span>
        <button onClick={() => setFacing(facing === 'environment' ? 'user' : 'environment')} aria-label="Cambiar cámara">
          <SwitchCamera className="size-5" />
        </button>
      </div>
      <div className="relative mx-auto mt-3 aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-black">
        <div id={id} className="size-full [&_video]:!size-full [&_video]:object-cover" />
        {state !== 'running' && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">
            {state === 'error' ? (
              <div className="flex flex-col items-center gap-2">
                <CameraOff className="size-8" />
                No se pudo abrir la cámara. Concede el permiso o usa la búsqueda manual.
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <QrCode className="size-10 opacity-60" /> Coloca el pase QR dentro del marco
              </div>
            )}
          </div>
        )}
        {/* Esquinas del marco */}
        {['left-6 top-6 border-l-2 border-t-2', 'right-6 top-6 border-r-2 border-t-2', 'bottom-6 left-6 border-b-2 border-l-2', 'bottom-6 right-6 border-b-2 border-r-2'].map((c) => (
          <span key={c} className={cx('pointer-events-none absolute size-10 rounded-md border-[#ff6f61]', c)} />
        ))}
        <span className="pointer-events-none absolute inset-x-10 top-1/2 h-0.5 bg-brand shadow-[0_0_12px_#d32f2f]" />
      </div>
      <div className="mt-3 flex justify-center">
        <button onClick={toggleTorch} className={cx('flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs', torch ? 'bg-gold text-black' : 'bg-surface-2 text-muted')}>
          <Flashlight className="size-4" /> {torch ? 'Apagar linterna' : 'Activar linterna'}
        </button>
      </div>
    </div>
  );
}
