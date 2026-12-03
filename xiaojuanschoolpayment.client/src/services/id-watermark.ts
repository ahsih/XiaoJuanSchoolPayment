/**
 * Identity documents get a watermark in the browser before upload (user decision 2026-12-02), so the server only ever stores the
 * watermarked copy: passport page, ID photo and visa files sent through the student's link or uploaded by a consultant. PDFs and other
 * files are uploaded as they are. Browser-only (canvas); never call it during prerendering.
 */
export const WATERMARKED_TYPES = new Set(['护照首页', '证件照', '签证材料', '签证文件']);

export function watermarkText(date = new Date()): string {
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return `仅限思达启航办理境外学校入学申请使用，他用无效 ${day}`;
}

export async function watermarkIdentityFile(file: File, documentType: string): Promise<File> {
  if (!WATERMARKED_TYPES.has(documentType) || !/^image\/(jpeg|png|webp)$/i.test(file.type) || typeof document === 'undefined') return file;
  const image = await loadImage(file);
  const scale = Math.min(1, 2400 / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.round(image.naturalWidth * scale);
  const height = Math.round(image.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return file;
  context.drawImage(image, 0, 0, width, height);
  const size = Math.max(14, Math.round(Math.min(width, height) / 26));
  context.font = `${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  context.fillStyle = 'rgba(90, 90, 90, 0.38)';
  context.textBaseline = 'middle';
  const text = watermarkText();
  const step = size * 5;
  context.save();
  context.translate(width / 2, height / 2);
  context.rotate(-Math.PI / 7);
  const reach = Math.hypot(width, height);
  const textWidth = context.measureText(text).width + size * 2;
  for (let y = -reach / 2; y < reach / 2; y += step) {
    const offset = (Math.round(y / step) % 2) * (textWidth / 2);
    for (let x = -reach / 2 - offset; x < reach / 2; x += textWidth) context.fillText(text, x, y);
  }
  context.restore();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob) return file;
  const base = file.name.replace(/\.[^.]+$/, '');
  return new File([blob], `${base}-水印.jpg`, { type: 'image/jpeg' });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片打不开')); };
    image.src = url;
  });
}
