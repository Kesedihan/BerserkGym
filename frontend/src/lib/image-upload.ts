const DEFAULT_MAX_FILE_BYTES = 12_000_000;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const DATA_URL_PREFIX = 'data:image/webp;base64,';

type ImageOptions = {
  maxBytes?: number;
  maxDimension?: number;
  maxFileBytes?: number;
};

async function loadBitmap(file: File, maxFileBytes: number): Promise<ImageBitmap> {
  if (!ACCEPTED_TYPES.has(file.type)) {
    throw new Error('Elige una imagen JPG, PNG o WebP.');
  }
  if (file.size > maxFileBytes) {
    throw new Error(`La foto original no puede superar ${Math.round(maxFileBytes / 1_000_000)} MB.`);
  }
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error('No se pudo abrir la imagen. Prueba con JPG, PNG o WebP.');
  }
}

function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('No se pudo procesar la imagen.'));
      } else if (blob.type !== 'image/webp') {
        reject(new Error('Este navegador no permite convertir imágenes a WebP.'));
      } else {
        resolve(blob);
      }
    }, 'image/webp', quality);
  });
}

async function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string'
      ? resolve(reader.result)
      : reject(new Error('No se pudo preparar la imagen.'));
    reader.onerror = () => reject(new Error('No se pudo preparar la imagen.'));
    reader.readAsDataURL(blob);
  });
}

async function createWebp(
  file: File,
  { maxBytes, maxDimension, maxFileBytes = DEFAULT_MAX_FILE_BYTES }: Required<ImageOptions>,
): Promise<Blob> {
  const bitmap = await loadBitmap(file, maxFileBytes);
  try {
    let scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo procesar la imagen.');

    for (let resize = 0; resize < 5; resize++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.86, 0.74, 0.62, 0.5]) {
        const blob = await canvasToWebp(canvas, quality);
        if (blob.size <= maxBytes) return blob;
      }
      scale *= 0.75;
    }
  } finally {
    bitmap.close();
  }

  throw new Error(`No se pudo comprimir la foto por debajo de ${Math.round(maxBytes / 1000)} KB.`);
}

export async function compressImage(file: File, options: ImageOptions = {}): Promise<string> {
  const blob = await createWebp(file, {
    maxBytes: options.maxBytes ?? 450_000,
    maxDimension: options.maxDimension ?? 1280,
    maxFileBytes: options.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES,
  });
  const dataUrl = await readAsDataUrl(blob);
  if (!dataUrl.startsWith(DATA_URL_PREFIX)) {
    throw new Error('La imagen procesada no está en formato WebP.');
  }
  return dataUrl;
}

export async function compressImageFile(file: File, options: ImageOptions = {}): Promise<File> {
  const maxBytes = options.maxBytes ?? 8_000_000;
  const blob = await createWebp(file, {
    maxBytes,
    maxDimension: options.maxDimension ?? 1920,
    maxFileBytes: options.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES,
  });
  const name = file.name.replace(/\.[^.]+$/, '') || 'imagen';
  return new File([blob], `${name}.webp`, { type: 'image/webp' });
}
