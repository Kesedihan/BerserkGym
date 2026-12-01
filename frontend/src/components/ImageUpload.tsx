import { Camera, ImagePlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, Sheet } from '@/components/ui';
import { compressImage } from '@/lib/image-upload';

export function ImageUploadField({
  value,
  onChange,
  label = 'Foto del equipo',
  maxBytes = 450_000,
  maxDimension = 1280,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  label?: string;
  maxBytes?: number;
  maxDimension?: number;
}) {
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    try {
      onChange(await compressImage(file, { maxBytes, maxDimension }));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo procesar la imagen.');
    }
  };

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{label}</div>
      {value && (
        <div className="flex items-start gap-3">
          <img src={value} alt={label} className="size-24 rounded-xl bg-surface-2 object-cover" />
          <button type="button" onClick={() => onChange(null)} className="flex items-center gap-1 text-xs text-muted hover:text-danger">
            <X className="size-4" /> Quitar foto
          </button>
        </div>
      )}
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm font-semibold text-muted hover:text-ink">
        <ImagePlus className="size-4 text-brand" />
        {value ? 'Cambiar foto' : 'Subir foto'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="sr-only"
          onChange={(e) => {
            const input = e.currentTarget;
            void upload(input.files?.[0]).finally(() => { input.value = ''; });
          }}
        />
      </label>
      <p className="text-xs text-subtle">JPG, PNG, WebP o HEIC/HEIF. Máximo {Math.round(maxBytes / 1000)} KB; se comprime antes de guardarse.</p>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function ImageGalleryUpload({
  value,
  onChange,
  maxImages = 3,
  label = 'Imágenes del entrenamiento',
}: {
  value: string[];
  onChange: (value: string[]) => void;
  maxImages?: number;
  label?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!cameraOpen) return;
    let active = true;
    setCameraReady(false);

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Este navegador no permite abrir la cámara. Usa una conexión segura o sube una foto.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (cause) {
        if (!active) return;
        const name = cause instanceof DOMException ? cause.name : '';
        setCameraError(
          name === 'NotAllowedError'
            ? 'Permite el acceso a la cámara en tu navegador e inténtalo de nuevo.'
            : name === 'NotFoundError'
              ? 'No se encontró una cámara disponible en este dispositivo.'
              : 'No se pudo abrir la cámara. Revisa sus permisos e inténtalo de nuevo.',
        );
      }
    };

    void startCamera();
    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [cameraOpen]);

  const upload = async (selected: File[]): Promise<boolean> => {
    if (!selected.length) return false;
    if (value.length + selected.length > maxImages) {
      setError(`Puedes agregar hasta ${maxImages} fotos.`);
      return false;
    }
    try {
      const photos = await Promise.all(selected.map((file) => compressImage(file, { maxBytes: 2_000_000, maxDimension: 1920 })));
      onChange([...value, ...photos]);
      setError(null);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron procesar las imágenes.');
      return false;
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('La cámara todavía se está iniciando. Espera un momento e inténtalo de nuevo.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      setCameraError('No se pudo capturar la imagen.');
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        setCameraError('No se pudo crear la foto. Inténtalo de nuevo.');
        return;
      }
      const photo = new File([blob], `entrenamiento-${Date.now()}.jpg`, { type: 'image/jpeg' });
      void upload([photo]).then((uploaded) => {
        if (uploaded) setCameraOpen(false);
      });
    }, 'image/jpeg', 0.92);
  };

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{label}</div>
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {value.map((url, index) => (
            <div key={`${index}-${url.slice(-24)}`} className="relative">
              <img src={url} alt={`${label}, imagen ${index + 1}`} className="aspect-square w-full rounded-lg bg-surface-2 object-cover" />
              <button
                type="button"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/70 text-white"
                aria-label={`Quitar foto ${index + 1}`}
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      {value.length < maxImages && (
        <div className="grid grid-cols-2 gap-2">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-3 text-sm font-semibold text-muted hover:text-ink">
            <ImagePlus className="size-4 text-brand" /> Subir foto
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              multiple
              className="sr-only"
              onChange={(e) => {
                const input = e.currentTarget;
                void upload(Array.from(input.files ?? [])).finally(() => { input.value = ''; });
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setCameraError(null);
              setCameraOpen(true);
            }}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-3 text-sm font-semibold text-muted hover:text-ink"
          >
            <Camera className="size-4 text-brand" /> Tomar foto
          </button>
        </div>
      )}
      <p className="text-xs text-subtle">Hasta {maxImages} fotos, máximo 2 MB cada una. Se comprimen automáticamente antes de guardarse.</p>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      <Sheet open={cameraOpen} onClose={() => setCameraOpen(false)} title="Tomar foto" eyebrow="Cámara">
        <div className="space-y-4">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onCanPlay={() => setCameraReady(true)}
            className="aspect-[3/4] max-h-[60dvh] w-full rounded-xl bg-black object-cover"
          />
          {cameraError && <p role="alert" className="text-sm text-danger">{cameraError}</p>}
          <Button block disabled={!cameraReady || !!cameraError} onClick={capturePhoto} icon={<Camera className="size-4" />}>
            Capturar y adjuntar
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
