import { afterEach, describe, expect, it, vi } from 'vitest';
import { compressImage, compressImageFile } from './image-upload';

function mockImageProcessing(outputType = 'image/webp') {
  const bitmap = {
    width: 800,
    height: 600,
    close: vi.fn(),
  };
  const context = {
    fillStyle: '',
    fillRect: vi.fn(),
    drawImage: vi.fn(),
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => context),
    toBlob: vi.fn((callback: BlobCallback) => callback(new Blob(['encoded'], { type: outputType }))),
  };
  class TestFileReader {
    result: string | null = null;
    onload: FileReader['onload'] = null;
    onerror: FileReader['onerror'] = null;

    readAsDataURL(blob: Blob) {
      this.result = `data:${blob.type};base64,ZW5jb2RlZA==`;
      this.onload?.call(this as unknown as FileReader, {} as ProgressEvent<FileReader>);
    }
  }
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
  vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });
  vi.stubGlobal('FileReader', TestFileReader);
  return { bitmap, canvas };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('image upload conversion', () => {
  it('converts uploads to WebP data URLs', async () => {
    const { bitmap, canvas } = mockImageProcessing();
    const file = new File(['source'], 'photo.jpg', { type: 'image/jpeg' });

    await expect(compressImage(file)).resolves.toMatch(/^data:image\/webp;base64,/);

    expect(canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/webp', 0.86);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('returns a WebP file for multipart image uploads', async () => {
    const { bitmap } = mockImageProcessing();
    const file = new File(['source'], 'story.png', { type: 'image/png' });

    const result = await compressImageFile(file);

    expect(result.type).toBe('image/webp');
    expect(result.name).toBe('story.webp');
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('reports browsers that do not support WebP encoding', async () => {
    mockImageProcessing('image/png');
    const file = new File(['source'], 'photo.jpg', { type: 'image/jpeg' });

    await expect(compressImage(file)).rejects.toThrow('no permite convertir imágenes a WebP');
  });
});
