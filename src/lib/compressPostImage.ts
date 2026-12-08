const MAX_IMAGE_DIMENSION = 64;
const MAX_QUALITY = 0.92;
const MIN_QUALITY = 0.55;

const canvasToWebp = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not compress an image.'));
      } else if (blob.type !== 'image/webp') {
        reject(new Error('This browser cannot compress images to WebP.'));
      } else {
        resolve(blob);
      }
    }, 'image/webp', quality);
  });

const highestQualityWithinLimit = async (
  canvas: HTMLCanvasElement,
  maxBytes: number,
): Promise<Blob | null> => {
  let best = await canvasToWebp(canvas, MAX_QUALITY);
  if (best.size <= maxBytes) return best;

  best = await canvasToWebp(canvas, MIN_QUALITY);
  if (best.size > maxBytes) return null;

  let low = MIN_QUALITY;
  let high = MAX_QUALITY;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const quality = (low + high) / 2;
    const candidate = await canvasToWebp(canvas, quality);
    if (candidate.size <= maxBytes) {
      best = candidate;
      low = quality;
    } else {
      high = quality;
    }
  }
  return best;
};

export const compressPostImage = async (file: File, maxBytes: number): Promise<Blob> => {
  if (file.size <= maxBytes) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`Could not read ${file.name || 'an image'} for compression.`);
  }

  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image compression is unavailable in this browser.');

    let scale = 1;
    do {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const compressed = await highestQualityWithinLimit(canvas, maxBytes);
      if (compressed) return compressed;
      scale *= 0.8;
    } while (Math.max(bitmap.width, bitmap.height) * scale >= MAX_IMAGE_DIMENSION);

    throw new Error(`Could not compress ${file.name || 'an image'} enough to fit the 2 MB post limit.`);
  } finally {
    bitmap.close();
  }
};
