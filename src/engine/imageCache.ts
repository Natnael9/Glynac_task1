const cache = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<HTMLImageElement>>();

export function getCachedImage(src: string): HTMLImageElement | undefined {
  const img = cache.get(src);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return undefined;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = getCachedImage(src);
  if (existing) return Promise.resolve(existing);

  const inflight = pending.get(src);
  if (inflight) return inflight;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cache.set(src, img);
      pending.delete(src);
      resolve(img);
    };
    img.onerror = (err) => {
      pending.delete(src);
      reject(err);
    };
    img.src = src;
  });

  pending.set(src, promise);
  return promise;
}

export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Generates a crisp photographic-style studio sample image locally on canvas
 * so users can test non-destructive edits immediately without external network assets.
 */
export function generateSamplePhotoDataURL(width = 1280, height = 854): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Dusk sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.68);
  sky.addColorStop(0, '#172554');
  sky.addColorStop(0.45, '#3b4e87');
  sky.addColorStop(0.78, '#c26d5c');
  sky.addColorStop(1, '#f4a261');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Warm sun disc
  const sunGrad = ctx.createRadialGradient(
    width * 0.68,
    height * 0.42,
    10,
    width * 0.68,
    height * 0.42,
    180
  );
  sunGrad.addColorStop(0, 'rgba(255, 243, 196, 1)');
  sunGrad.addColorStop(0.28, 'rgba(253, 186, 116, 0.85)');
  sunGrad.addColorStop(1, 'rgba(253, 186, 116, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(width * 0.68, height * 0.42, 180, 0, Math.PI * 2);
  ctx.fill();

  // Distant mountain ridge
  ctx.fillStyle = '#312e59';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.66);
  ctx.lineTo(width * 0.18, height * 0.52);
  ctx.lineTo(width * 0.36, height * 0.62);
  ctx.lineTo(width * 0.56, height * 0.47);
  ctx.lineTo(width * 0.78, height * 0.6);
  ctx.lineTo(width, height * 0.5);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Midground ridge
  ctx.fillStyle = '#1e1b3a';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.74);
  ctx.lineTo(width * 0.24, height * 0.61);
  ctx.lineTo(width * 0.48, height * 0.72);
  ctx.lineTo(width * 0.72, height * 0.58);
  ctx.lineTo(width, height * 0.7);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Lake reflection
  const lake = ctx.createLinearGradient(0, height * 0.72, 0, height);
  lake.addColorStop(0, '#2a2b4d');
  lake.addColorStop(0.5, '#191d36');
  lake.addColorStop(1, '#0e1121');
  ctx.fillStyle = lake;
  ctx.fillRect(0, height * 0.72, width, height * 0.28);

  // Subtle sun shimmer on water
  ctx.fillStyle = 'rgba(253, 186, 116, 0.26)';
  for (let i = 0; i < 14; i++) {
    const y = height * 0.74 + i * 14;
    const w = 130 - i * 6;
    ctx.fillRect(width * 0.68 - w / 2 + Math.sin(i * 1.4) * 14, y, w, 4);
  }

  return canvas.toDataURL('image/png');
}
