import { ImagePlus, X } from 'lucide-react';
import { useState } from 'react';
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
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const input = e.currentTarget;
            void upload(input.files?.[0]).finally(() => { input.value = ''; });
          }}
        />
      </label>
      <p className="text-xs text-subtle">JPG, PNG o WebP. Máximo {Math.round(maxBytes / 1000)} KB; se comprime antes de guardarse.</p>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function ImageGalleryUpload({
  value,
  onChange,
  maxImages = 3,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  maxImages?: number;
}) {
  const [error, setError] = useState<string | null>(null);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (value.length + selected.length > maxImages) {
      setError(`Puedes agregar hasta ${maxImages} fotos.`);
      return;
    }
    try {
      const photos = await Promise.all(selected.map((file) => compressImage(file)));
      onChange([...value, ...photos]);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron procesar las imágenes.');
    }
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {value.map((url, index) => (
            <div key={`${index}-${url.slice(-24)}`} className="relative">
              <img src={url} alt={`Foto ${index + 1} del entrenamiento`} className="aspect-square w-full rounded-lg bg-surface-2 object-cover" />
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
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm font-semibold text-muted hover:text-ink">
          <ImagePlus className="size-4 text-brand" /> Agregar foto ({value.length}/{maxImages})
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            onChange={(e) => {
              const input = e.currentTarget;
              void upload(input.files).finally(() => { input.value = ''; });
            }}
          />
        </label>
      )}
      <p className="text-xs text-subtle">Hasta {maxImages} fotos, de máximo 450 KB cada una.</p>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
