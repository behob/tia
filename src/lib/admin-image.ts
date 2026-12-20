export async function compressImage(file: File, purpose: 'studio' | 'thumbnail' | 'crm') {
  if (purpose !== 'crm' && (file.size > 12000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)))
    throw Error('Choose a JPEG, PNG or WebP up to 12 MB.');
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw Error('Choose a readable JPEG, PNG or WebP image.');
  const [sizes, limit, quality] = (
    {
      studio: [[1600, 1200, 900], 800000, 0.86],
      thumbnail: [[640, 480, 320], 160000, 0.86],
      crm: [[1400, 1000, 720], 300000, 0.8],
    } as const
  )[purpose];
  try {
    const canvas = document.createElement('canvas');
    for (const size of sizes) {
      const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
      if (blob?.type === 'image/webp' && blob.size <= limit) return blob;
    }
    throw Error('Try a smaller image.');
  } finally {
    bitmap.close();
  }
}
