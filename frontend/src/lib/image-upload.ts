const STANDARD_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const STANDARD_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const HEIF_EXTENSIONS = new Set(['heic', 'heif']);
const RAW_EXTENSIONS = new Set([
  '3fr', 'ari', 'arw', 'bay', 'cap', 'cr2', 'cr3', 'dcs', 'dcr', 'dng', 'drf',
  'eip', 'erf', 'fff', 'gpr', 'iiq', 'k25', 'kdc', 'mdc', 'mef', 'mos', 'mrw',
  'nef', 'nrw', 'obm', 'orf', 'pef', 'ptx', 'pxn', 'r3d', 'raf', 'raw', 'rw2',
  'rwl', 'rwz', 'sr2', 'srf', 'srw', 'x3f',
]);
export const IMAGE_FILE_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,.dng,.raw,.3fr,.ari,.arw,.bay,.cap,.cr2,.cr3,.dcs,.dcr,.drf,.eip,.erf,.fff,.gpr,.iiq,.k25,.kdc,.mdc,.mef,.mos,.mrw,.nef,.nrw,.obm,.orf,.pef,.ptx,.pxn,.r3d,.raf,.rw2,.rwl,.rwz,.sr2,.srf,.srw,.x3f';

type ImageKind = 'standard' | 'heif' | 'raw';

function imageKind(file: File): ImageKind | null {
  const type = file.type.toLowerCase();
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (RAW_EXTENSIONS.has(extension) || type.includes('raw') || type.includes('dng')) return 'raw';
  if (HEIF_EXTENSIONS.has(extension) || type.includes('heic') || type.includes('heif')) return 'heif';
  if (STANDARD_IMAGE_EXTENSIONS.has(extension) || STANDARD_IMAGE_TYPES.has(type)) return 'standard';
  return null;
}

export function isSupportedImageFile(file: File): boolean {
  return imageKind(file) !== null;
}

type ImageOptions = {
  maxBytes?: number;
  maxDimension?: number;
};

let rawDecoderPromise: Promise<typeof import('@colorhythm/libraw-wasm')> | null = null;

async function loadRawDecoder(): Promise<typeof import('@colorhythm/libraw-wasm')> {
  rawDecoderPromise ??= (async () => {
    const [decoderModule, wasmAsset] = await Promise.all([
      import('@colorhythm/libraw-wasm'),
      import('@colorhythm/libraw-wasm/libraw.wasm?url'),
    ]);
    const response = await fetch(wasmAsset.default);
    if (!response.ok) throw new Error(`No se pudo cargar el decodificador RAW (${response.status}).`);
    await decoderModule.LibRaw.initialize(await response.arrayBuffer());
    return decoderModule;
  })();
  return rawDecoderPromise;
}

async function decodeRawImage(file: File): Promise<Blob> {
  const { LibRaw } = await loadRawDecoder();
  const decoder = new LibRaw();
  await decoder.waitUntilReady();
  try {
    decoder.open(await file.arrayBuffer());
    decoder.unpack();
    decoder.setHalfSize(1);
    decoder.setOutputColor(1);
    decoder.setOutputBps(8);
    decoder.setUseCameraWb(1);
    decoder.dcrawProcess();

    const image = decoder.dcrawMakeMemImage();
    if (image.type_ === 'LIBRAW_IMAGE_JPEG') {
      return new Blob([image.data], { type: 'image/jpeg' });
    }
    if (image.type_ !== 'LIBRAW_IMAGE_BITMAP' || image.bits !== 8 || ![3, 4].includes(image.colors)) {
      throw new Error('El formato RAW de esta cámara no se puede convertir en este navegador.');
    }

    const pixelCount = image.width * image.height;
    if (!image.width || !image.height || image.data.length < pixelCount * image.colors) {
      throw new Error('El archivo RAW no contiene una imagen que se pueda convertir.');
    }
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo preparar la conversión del archivo RAW.');
    const pixels = context.createImageData(image.width, image.height);
    for (let source = 0, target = 0; target < pixels.data.length; source += image.colors, target += 4) {
      pixels.data[target] = image.data[source];
      pixels.data[target + 1] = image.data[source + 1];
      pixels.data[target + 2] = image.data[source + 2];
      pixels.data[target + 3] = image.colors === 4 ? image.data[source + 3] : 255;
    }
    context.putImageData(pixels, 0, 0);
    return canvasToImageBlob(canvas, 0.94);
  } finally {
    decoder.dispose();
  }
}

export async function prepareImageFile(file: File): Promise<Blob> {
  const kind = imageKind(file);
  if (!kind) {
    throw new Error('Elige una imagen JPG, PNG, WebP, HEIF o un formato RAW compatible.');
  }
  if (kind === 'raw') {
    try {
      return await decodeRawImage(file);
    } catch (error) {
      if (error instanceof Error && error.message.includes('no se puede convertir')) throw error;
      throw new Error('No se pudo convertir este RAW. Prueba con un DNG compatible o exporta la foto como HEIF/JPG.');
    }
  }
  if (kind === 'heif') {
    try {
      const { convertHeic } = await import('@keeratita/heic-converter');
      return await convertHeic(file, { to: 'jpeg', quality: 0.94, nativeDecode: true });
    } catch {
      throw new Error('No se pudo leer esta imagen HEIF. Prueba guardarla como JPG e inténtalo de nuevo.');
    }
  }
  return file;
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  const image = await prepareImageFile(file);
  try {
    return await createImageBitmap(image);
  } catch {
    throw new Error('No se pudo abrir la imagen. Prueba con JPG, PNG, WebP, HEIF o un RAW compatible.');
  }
}

export function canvasToImageBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.type === 'image/webp') {
        resolve(blob);
      } else {
        canvas.toBlob((fallback) => {
          if (fallback?.type === 'image/jpeg') resolve(fallback);
          else reject(new Error('No se pudo codificar la imagen en un formato compatible.'));
        }, 'image/jpeg', quality);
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

async function createOptimizedImage(
  file: File,
  { maxBytes, maxDimension }: Required<ImageOptions>,
): Promise<Blob> {
  const bitmap = await loadBitmap(file);
  try {
    let scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo procesar la imagen.');
    let smallest: Blob | null = null;

    for (let resize = 0; resize < 5; resize++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.86, 0.74, 0.62, 0.5]) {
        const blob = await canvasToImageBlob(canvas, quality);
        if (blob.size <= maxBytes) return blob;
        if (!smallest || blob.size < smallest.size) smallest = blob;
      }
      scale *= 0.75;
    }
    if (smallest) return smallest;
  } finally {
    bitmap.close();
  }

  throw new Error('No se pudo procesar la imagen.');
}

export async function compressImage(file: File, options: ImageOptions = {}): Promise<string> {
  const blob = await createOptimizedImage(file, {
    maxBytes: options.maxBytes ?? 450_000,
    maxDimension: options.maxDimension ?? 1280,
  });
  const dataUrl = await readAsDataUrl(blob);
  if (!dataUrl.startsWith('data:image/')) {
    throw new Error('La imagen procesada no tiene un formato compatible.');
  }
  return dataUrl;
}

export async function compressImageFile(file: File, options: ImageOptions = {}): Promise<File> {
  const maxBytes = options.maxBytes ?? 8_000_000;
  const blob = await createOptimizedImage(file, {
    maxBytes,
    maxDimension: options.maxDimension ?? 1920,
  });
  const name = file.name.replace(/\.[^.]+$/, '') || 'imagen';
  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
  return new File([blob], `${name}.${extension}`, { type: blob.type });
}
