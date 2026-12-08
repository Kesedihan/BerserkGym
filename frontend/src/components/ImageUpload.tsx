import { Camera, ImagePlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, cx, Sheet } from '@/components/ui';
import { canvasToImageBlob, compressImage, IMAGE_FILE_ACCEPT, prepareImageFile } from '@/lib/image-upload';

export function ImageUploadField({
  value,
  onChange,
  onProcessingChange,
  label = 'Foto del equipo',
  maxBytes = 450_000,
  maxDimension = 1280,
  cropAspectRatio,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  onProcessingChange?: (isProcessing: boolean) => void;
  label?: string;
  maxBytes?: number;
  maxDimension?: number;
  cropAspectRatio?: number;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [cropReady, setCropReady] = useState(false);
  const [cropX, setCropX] = useState(0.5);
  const [cropY, setCropY] = useState(0.5);
  const [cropZoom, setCropZoom] = useState(1);
  const cropImageRef = useRef<HTMLImageElement>(null);
  const setProcessing = (processing: boolean) => {
    setIsProcessing(processing);
    onProcessingChange?.(processing);
  };

  useEffect(() => () => {
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
  }, [pendingPreview]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    try {
      onChange(await compressImage(file, { maxBytes, maxDimension }));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo procesar la imagen.');
    } finally {
      setProcessing(false);
    }
  };

  const selectFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!cropAspectRatio) {
      void upload(file);
      return;
    }
    setProcessing(true);
    try {
      const preview = await prepareImageFile(file);
      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
      setPendingFile(file);
      setPendingPreview(URL.createObjectURL(preview));
      setCropReady(false);
      setCropX(0.5);
      setCropY(0.5);
      setCropZoom(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo preparar la imagen para recortarla.');
    } finally {
      setProcessing(false);
    }
  };

  const confirmCrop = async () => {
    const image = cropImageRef.current;
    if (!pendingFile || !image?.naturalWidth || !image.naturalHeight || !cropAspectRatio) {
      setError('No se pudo abrir la imagen para recortarla. Elige otra imagen compatible.');
      return;
    }
    setProcessing(true);
    try {
      const sourceAspect = image.naturalWidth / image.naturalHeight;
      const baseWidth = sourceAspect > cropAspectRatio ? image.naturalHeight * cropAspectRatio : image.naturalWidth;
      const baseHeight = sourceAspect > cropAspectRatio ? image.naturalHeight : image.naturalWidth / cropAspectRatio;
      const sourceWidth = baseWidth / cropZoom;
      const sourceHeight = baseHeight / cropZoom;
      const sourceX = (image.naturalWidth - sourceWidth) * cropX;
      const sourceY = (image.naturalHeight - sourceHeight) * cropY;
      const canvas = document.createElement('canvas');
      const outputWidth = cropAspectRatio >= 1 ? maxDimension : Math.round(maxDimension * cropAspectRatio);
      const outputHeight = cropAspectRatio >= 1 ? Math.round(maxDimension / cropAspectRatio) : maxDimension;
      canvas.width = Math.max(1, outputWidth);
      canvas.height = Math.max(1, outputHeight);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No se pudo preparar el recorte de la imagen.');
      context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
      const blob = await canvasToImageBlob(canvas, 0.9);
      const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
      const croppedFile = new File([blob], `${pendingFile.name.replace(/\.[^.]+$/, '')}-recortada.${extension}`, { type: blob.type });
      onChange(await compressImage(croppedFile, { maxBytes, maxDimension }));
      setError(null);
      setPendingFile(null);
      setPendingPreview(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo procesar la imagen.');
    } finally {
      setProcessing(false);
    }
  };

  const cancelCrop = () => {
    setPendingFile(null);
    setPendingPreview(null);
    setCropReady(false);
  };

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{label}</div>
      {value && (
        <div className="flex items-start gap-3">
          <img src={value} alt={label} className="size-24 rounded-xl bg-surface-2 object-cover" />
          <button type="button" disabled={isProcessing} onClick={() => onChange(null)} className="flex items-center gap-1 text-xs text-muted hover:text-danger disabled:opacity-50">
            <X className="size-4" /> Quitar foto
          </button>
        </div>
      )}
      <label className={cx('flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm font-semibold text-muted hover:text-ink', isProcessing ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}>
        <ImagePlus className="size-4 text-brand" />
        {value ? 'Cambiar foto' : 'Subir foto'}
        <input
          type="file"
          accept={IMAGE_FILE_ACCEPT}
          className="sr-only"
          disabled={isProcessing}
          onChange={(e) => {
            const input = e.currentTarget;
            void selectFile(input.files?.[0]);
            input.value = '';
          }}
        />
      </label>
      {pendingFile && pendingPreview && (
        <section className="rounded-xl border border-line bg-surface-2 p-3">
          <div className="mb-2 text-sm font-semibold">Paso 1 de 2 · Ajusta el recorte</div>
          <div className="overflow-hidden rounded-lg bg-black" style={{ aspectRatio: cropAspectRatio }}>
            <img
              ref={cropImageRef}
              src={pendingPreview}
              alt="Vista previa del recorte"
              onLoad={() => setCropReady(true)}
              onError={() => {
                setError('Este formato no se puede previsualizar para recortarlo en este dispositivo. Elige una imagen JPG, PNG o WebP.');
                setCropReady(false);
                cancelCrop();
              }}
              className="size-full object-cover"
              style={{ objectPosition: `${cropX * 100}% ${cropY * 100}%`, transform: `scale(${cropZoom})` }}
            />
          </div>
          <label className="mt-3 block text-xs text-muted">
            Encuadre horizontal
            <input type="range" min={0} max={1} step={0.01} value={cropX} onChange={(event) => setCropX(Number(event.target.value))} className="mt-1 w-full" />
          </label>
          <label className="mt-2 block text-xs text-muted">
            Encuadre vertical
            <input type="range" min={0} max={1} step={0.01} value={cropY} onChange={(event) => setCropY(Number(event.target.value))} className="mt-1 w-full" />
          </label>
          <label className="mt-2 block text-xs text-muted">
            Zoom
            <input type="range" min={1} max={2} step={0.05} value={cropZoom} onChange={(event) => setCropZoom(Number(event.target.value))} className="mt-1 w-full" />
          </label>
          <div className="mt-3 text-[11px] text-subtle">Paso 2 de 2 · Confirma el recorte para comprimir y guardar.</div>
          {isProcessing && <p role="status" className="mt-2 text-sm font-semibold text-brand">Procesando imagen…</p>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" disabled={isProcessing} onClick={cancelCrop}>Cancelar</Button>
            <Button type="button" loading={isProcessing} disabled={!cropReady} onClick={() => void confirmCrop()}>Usar este recorte</Button>
          </div>
        </section>
      )}
      {!pendingFile && <p className="text-xs text-subtle">JPG, PNG, WebP o HEIC/HEIF. La foto se optimiza antes de guardarse; si WebP no está disponible, se usa JPG.</p>}
      {isProcessing && !pendingFile && <p role="status" className="text-sm font-semibold text-brand">Procesando imagen…</p>}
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
              accept={IMAGE_FILE_ACCEPT}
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
      <p className="text-xs text-subtle">Hasta {maxImages} fotos. Se optimizan automáticamente; si WebP no está disponible, se usa JPG.</p>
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
