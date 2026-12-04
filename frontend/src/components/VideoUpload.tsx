import { Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

export function VideoUploadField({
  value,
  file,
  onFileChange,
  onRemove,
}: {
  value: string | null;
  file: File | null;
  onFileChange: (file: File | null) => void;
  onRemove: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const upload = (selected: File | undefined) => {
    if (!selected) return;
    if (!VIDEO_TYPES.includes(selected.type)) {
      setError('Usa un video MP4, WebM o QuickTime.');
      return;
    }
    if (selected.size > MAX_VIDEO_BYTES) {
      setError('El video no puede superar 30 MB.');
      return;
    }
    setError(null);
    onFileChange(selected);
  };

  const currentVideoUrl = value?.startsWith('exercises/')
    ? api.getUri({ url: value })
    : value?.startsWith('http')
      ? value
      : null;

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">Video del ejercicio (opcional)</div>
      {(previewUrl || currentVideoUrl) && (
        <div className="space-y-2">
          {previewUrl || value?.startsWith('exercises/') ? (
            <video
              controls
              playsInline
              src={previewUrl ?? currentVideoUrl ?? undefined}
              className="max-h-64 w-full rounded-xl bg-black"
            />
          ) : (
            <a href={currentVideoUrl ?? undefined} target="_blank" rel="noopener noreferrer" className="block truncate text-sm text-brand underline">
              Ver video actual
            </a>
          )}
          {file && <p className="truncate text-xs text-muted">{file.name}</p>}
          <button type="button" onClick={onRemove} className="flex items-center gap-1 text-xs text-muted hover:text-danger">
            <X className="size-4" /> Quitar video
          </button>
        </div>
      )}
      {!file && (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm font-semibold text-muted hover:text-ink">
          <Upload className="size-4 text-brand" />
          {value ? 'Cambiar video' : 'Subir video'}
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="sr-only"
            onChange={(event) => {
              const input = event.currentTarget;
              upload(input.files?.[0]);
              input.value = '';
            }}
          />
        </label>
      )}
      <p className="text-xs text-subtle">MP4, WebM o QuickTime · Máximo 30 MB · Se optimiza automáticamente al guardar; si no reduce el tamaño, se conserva el original.</p>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
