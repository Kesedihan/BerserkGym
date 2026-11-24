const MAX_FILE_BYTES = 12_000_000;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const DATA_URL_PREFIX = 'data:image/jpeg;base64,';

export async function compressImage(
  file: File,
  { maxBytes = 450_000, maxDimension = 1280 }: { maxBytes?: number; maxDimension?: number } = {},
): Promise<string> {
  if (!ACCEPTED_TYPES.has(file.type)) {
    throw new Error('Elige una imagen JPG, PNG o WebP.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('La foto original no puede superar 12 MB.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('No se pudo abrir la imagen. Prueba con JPG, PNG o WebP.');
  }
  try {
    const maxDataUrlChars = DATA_URL_PREFIX.length + Math.ceil(maxBytes / 3) * 4;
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
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= maxDataUrlChars) return dataUrl;
      }
      scale *= 0.75;
    }
  } finally {
    bitmap.close();
  }

  throw new Error(`No se pudo comprimir la foto por debajo de ${Math.round(maxBytes / 1000)} KB.`);
}
