import type { DesignElement, DesignProject, FormatPresetId } from '../types/design';

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_JSON_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_MIME.has(file.type)) {
    return {
      valid: false,
      error:
        'Faqat PNG, JPG yoki WebP formatidagi rasmlar qabul qilinadi (xavfsizlik uchun SVG va boshqa fayllar taqiqlangan).',
    };
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return {
      valid: false,
      error: 'Rasm hajmi 10 MB dan oshmasligi kerak.',
    };
  }
  return { valid: true };
}

/**
 * Downscales large uploaded images to save memory before storing in state/IndexedDB.
 */
export async function compressImageToDataUrl(
  file: File,
  maxDimension = 1600
): Promise<{ dataUrl: string; width: number; height: number }> {
  const check = validateImageFile(file);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi. Fayl buzilgan bo‘lishi mumkin.'));
      image.src = objectUrl;
    });

    let targetW = img.naturalWidth || 800;
    let targetH = img.naturalHeight || 600;

    if (targetW > maxDimension || targetH > maxDimension) {
      const scale = Math.min(maxDimension / targetW, maxDimension / targetH);
      targetW = Math.max(1, Math.round(targetW * scale));
      targetH = Math.max(1, Math.round(targetH * scale));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Brauzer rasmni qayta ishlash kontekstini yaratolmadi.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
    const dataUrl = canvas.toDataURL(outputMime, 0.88);
    return { dataUrl, width: targetW, height: targetH };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function isSafeImageSrc(src: unknown): src is string {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const VALID_FORMATS = new Set<FormatPresetId>([
  'instagram-post',
  'instagram-story',
  'youtube-thumbnail',
  'web-banner',
  'ad-poster',
  'phone-wallpaper',
  'custom',
]);

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function validateAndParseProjectJson(rawText: string): DesignProject {
  if (rawText.length > MAX_JSON_FILE_BYTES) {
    throw new Error('JSON fayl hajmi juda katta (maksimum 5 MB).');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('JSON formati noto‘g‘ri. Yaroqli DesignLab loyiha faylini tanlang.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Loyiha tuzilmasi yaroqsiz.');
  }

  const obj = parsed as Record<string, unknown>;
  const width = clampNum(obj.width, 200, 4000, 1080);
  const height = clampNum(obj.height, 200, 4000, 1080);
  const formatId = VALID_FORMATS.has(obj.formatId as FormatPresetId)
    ? (obj.formatId as FormatPresetId)
    : 'custom';

  const bgRaw = (obj.background && typeof obj.background === 'object'
    ? obj.background
    : {}) as Record<string, unknown>;

  const bgType =
    bgRaw.type === 'linear-gradient' || bgRaw.type === 'radial-gradient'
      ? bgRaw.type
      : 'solid';

  const rawElements = Array.isArray(obj.elements) ? obj.elements : [];
  if (rawElements.length > 200) {
    throw new Error('Loyihada elementlar soni ruxsat etilgan chegaradan oshdi (maksimum 200).');
  }

  const sanitizedElements: DesignElement[] = [];
  for (let i = 0; i < rawElements.length; i++) {
    const item = rawElements[i];
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    const type =
      e.type === 'text' || e.type === 'shape' || e.type === 'line' || e.type === 'image'
        ? e.type
        : null;
    if (!type) continue;

    if (type === 'image' && !isSafeImageSrc(e.src)) {
      continue; // Skip unsafe or malformed image URLs
    }

    const fillRaw = (e.fill && typeof e.fill === 'object' ? e.fill : null) as Record<
      string,
      unknown
    > | null;

    sanitizedElements.push({
      id: typeof e.id === 'string' && e.id ? e.id.slice(0, 64) : `imp-${i}`,
      type,
      name: typeof e.name === 'string' ? e.name.slice(0, 80) : `Qatlam ${i + 1}`,
      x: clampNum(e.x, -4000, 8000, 100),
      y: clampNum(e.y, -4000, 8000, 100),
      width: clampNum(e.width, 4, 5000, 200),
      height: clampNum(e.height, 2, 5000, 100),
      rotation: clampNum(e.rotation, -360, 360, 0),
      opacity: clampNum(e.opacity, 0, 1, 1),
      visible: e.visible !== false,
      locked: e.locked === true,
      groupId: typeof e.groupId === 'string' ? e.groupId.slice(0, 64) : undefined,
      shadowColor: typeof e.shadowColor === 'string' ? e.shadowColor.slice(0, 40) : undefined,
      shadowBlur: e.shadowBlur !== undefined ? clampNum(e.shadowBlur, 0, 120, 0) : undefined,
      shadowOffsetX:
        e.shadowOffsetX !== undefined ? clampNum(e.shadowOffsetX, -100, 100, 0) : undefined,
      shadowOffsetY:
        e.shadowOffsetY !== undefined ? clampNum(e.shadowOffsetY, -100, 100, 0) : undefined,
      borderColor: typeof e.borderColor === 'string' ? e.borderColor.slice(0, 40) : undefined,
      borderWidth: e.borderWidth !== undefined ? clampNum(e.borderWidth, 0, 40, 0) : undefined,
      borderRadius: e.borderRadius !== undefined ? clampNum(e.borderRadius, 0, 500, 0) : undefined,
      text: type === 'text' && typeof e.text === 'string' ? e.text.slice(0, 1000) : undefined,
      fontFamily:
        type === 'text' && typeof e.fontFamily === 'string'
          ? e.fontFamily.slice(0, 60)
          : undefined,
      fontSize:
        type === 'text' ? clampNum(e.fontSize, 8, 400, 36) : undefined,
      fontWeight:
        type === 'text' ? clampNum(e.fontWeight, 100, 900, 600) : undefined,
      lineHeight:
        type === 'text' ? clampNum(e.lineHeight, 0.7, 3, 1.2) : undefined,
      letterSpacing:
        type === 'text' ? clampNum(e.letterSpacing, -10, 40, 0) : undefined,
      textAlign:
        e.textAlign === 'center' || e.textAlign === 'right' ? e.textAlign : 'left',
      textTransform: e.textTransform === 'uppercase' ? 'uppercase' : 'none',
      fill: fillRaw
        ? {
            type: fillRaw.type === 'linear-gradient' ? 'linear-gradient' : 'solid',
            color: typeof fillRaw.color === 'string' ? fillRaw.color.slice(0, 40) : '#9333EA',
            gradientFrom:
              typeof fillRaw.gradientFrom === 'string'
                ? fillRaw.gradientFrom.slice(0, 40)
                : undefined,
            gradientTo:
              typeof fillRaw.gradientTo === 'string'
                ? fillRaw.gradientTo.slice(0, 40)
                : undefined,
            gradientAngle:
              fillRaw.gradientAngle !== undefined
                ? clampNum(fillRaw.gradientAngle, 0, 360, 135)
                : undefined,
          }
        : undefined,
      shape:
        type === 'shape' &&
        (e.shape === 'rectangle' ||
          e.shape === 'circle' ||
          e.shape === 'triangle' ||
          e.shape === 'star' ||
          e.shape === 'polygon' ||
          e.shape === 'pill')
          ? e.shape
          : type === 'shape'
          ? 'rectangle'
          : undefined,
      lineVariant:
        type === 'line' &&
        (e.lineVariant === 'solid' || e.lineVariant === 'dashed' || e.lineVariant === 'arrow')
          ? e.lineVariant
          : type === 'line'
          ? 'solid'
          : undefined,
      strokeColor:
        type === 'line' && typeof e.strokeColor === 'string'
          ? e.strokeColor.slice(0, 40)
          : undefined,
      strokeWidth:
        type === 'line' ? clampNum(e.strokeWidth, 1, 40, 4) : undefined,
      src: type === 'image' && typeof e.src === 'string' ? e.src : undefined,
      objectFit: e.objectFit === 'contain' ? 'contain' : 'cover',
    });
  }

  const now = Date.now();
  return {
    id: `proj-${now.toString(36)}`,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 80) : 'Import qilingan dizayn',
    formatId,
    width,
    height,
    background: {
      type: bgType,
      color: typeof bgRaw.color === 'string' ? bgRaw.color.slice(0, 40) : '#0B0F1E',
      gradientFrom:
        typeof bgRaw.gradientFrom === 'string' ? bgRaw.gradientFrom.slice(0, 40) : undefined,
      gradientVia:
        typeof bgRaw.gradientVia === 'string' ? bgRaw.gradientVia.slice(0, 40) : undefined,
      gradientTo:
        typeof bgRaw.gradientTo === 'string' ? bgRaw.gradientTo.slice(0, 40) : undefined,
      gradientAngle:
        bgRaw.gradientAngle !== undefined ? clampNum(bgRaw.gradientAngle, 0, 360, 135) : undefined,
    },
    elements: sanitizedElements,
    createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : now,
    updatedAt: now,
  };
}
