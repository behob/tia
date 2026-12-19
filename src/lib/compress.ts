function validate(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12000000)
    throw Error('Choose JPEG, PNG or WebP files under 12 MB each.');
}

async function render(image: ImageBitmap, maxDimension: number, qualities: number[], cap: number) {
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height)),
    canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of qualities) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (blob?.type === 'image/webp' && blob.size <= cap) return blob;
  }
  return null;
}

const fullError = 'Use a smaller image or a browser that supports WebP export.';

export async function compress(file: File) {
  validate(file);
  const image = await createImageBitmap(file);
  try {
    const blob = await render(image, 1600, [0.87, 0.75, 0.6], 1000000);
    if (blob) return blob;
  } finally {
    image.close();
  }
  throw Error(fullError);
}

export interface CompressedPair {
  full: Blob;
  thumb: Blob | null;
}

// Full-size export plus a small card thumbnail from the same decoded image.
// The thumbnail is best-effort: callers fall back to the full image when it
// is null or its upload fails.
export async function compressPair(file: File): Promise<CompressedPair> {
  validate(file);
  const image = await createImageBitmap(file);
  try {
    const full = await render(image, 1600, [0.87, 0.75, 0.6], 1000000);
    if (!full) throw Error(fullError);
    const thumb = await render(image, 480, [0.75, 0.6, 0.45], 256000);
    return { full, thumb };
  } finally {
    image.close();
  }
}
