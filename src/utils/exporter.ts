import type { DesignElement, DesignProject } from '../types/design';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9\u0400-\u04FF_-]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'designlab-loyiha'
  );
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawPolygonPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  sides: number
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2;
  const ry = h / 2;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = (Math.PI * 2 * i) / sides - Math.PI / 2;
    const px = cx + rx * Math.cos(angle);
    const py = cy + ry * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const outerRx = w / 2;
  const outerRy = h / 2;
  const innerRx = outerRx * 0.44;
  const innerRy = outerRy * 0.44;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * i) / 5 - Math.PI / 2;
    const rx = i % 2 === 0 ? outerRx : innerRx;
    const ry = i % 2 === 0 ? outerRy : innerRy;
    const px = cx + rx * Math.cos(angle);
    const py = cy + ry * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function createGradientFromAngle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
  from: string,
  to: string,
  via?: string
): CanvasGradient {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const len = Math.abs(w * Math.cos(rad)) / 2 + Math.abs(h * Math.sin(rad)) / 2;
  const grad = ctx.createLinearGradient(
    cx - Math.cos(rad) * len,
    cy - Math.sin(rad) * len,
    cx + Math.cos(rad) * len,
    cy + Math.sin(rad) * len
  );
  grad.addColorStop(0, from);
  if (via) grad.addColorStop(0.5, via);
  grad.addColorStop(1, to);
  return grad;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Rasm yuklanmadi: ${src}`));
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  letterSpacing: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      const metrics = ctx.measureText(candidate);
      const extra = Math.max(0, candidate.length - 1) * letterSpacing;
      if (metrics.width + extra > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    lines.push(current);
  }
  return lines;
}

export async function renderProjectToCanvas(
  project: DesignProject,
  scale = 1
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(project.width * scale);
  canvas.height = Math.round(project.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Eksport uchun 2D kontekst yaratilmadi.');
  }

  ctx.save();
  ctx.scale(scale, scale);

  // 1. Background
  const bg = project.background;
  if (bg.type === 'linear-gradient') {
    ctx.fillStyle = createGradientFromAngle(
      ctx,
      0,
      0,
      project.width,
      project.height,
      bg.gradientAngle ?? 135,
      bg.gradientFrom || bg.color,
      bg.gradientTo || '#1E1B4B',
      bg.gradientVia
    );
  } else if (bg.type === 'radial-gradient') {
    const rad = ctx.createRadialGradient(
      project.width * 0.5,
      project.height * 0.4,
      10,
      project.width * 0.5,
      project.height * 0.5,
      Math.max(project.width, project.height) * 0.75
    );
    rad.addColorStop(0, bg.gradientFrom || '#3B0764');
    rad.addColorStop(1, bg.gradientTo || bg.color || '#070911');
    ctx.fillStyle = rad;
  } else {
    ctx.fillStyle = bg.color || '#0B0F1E';
  }
  ctx.fillRect(0, 0, project.width, project.height);

  // 2. Elements in z-order
  for (const el of project.elements) {
    if (!el.visible) continue;
    ctx.save();
    ctx.globalAlpha = el.opacity;

    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);

    if (el.shadowBlur && el.shadowColor) {
      ctx.shadowColor = el.shadowColor;
      ctx.shadowBlur = el.shadowBlur;
      ctx.shadowOffsetX = el.shadowOffsetX ?? 0;
      ctx.shadowOffsetY = el.shadowOffsetY ?? 0;
    }

    if (el.type === 'shape') {
      const fill = el.fill;
      if (fill?.type === 'linear-gradient') {
        ctx.fillStyle = createGradientFromAngle(
          ctx,
          el.x,
          el.y,
          el.width,
          el.height,
          fill.gradientAngle ?? 135,
          fill.gradientFrom || fill.color,
          fill.gradientTo || '#38BDF8'
        );
      } else {
        ctx.fillStyle = fill?.color || '#9333EA';
      }

      const shape = el.shape || 'rectangle';
      if (shape === 'circle') {
        ctx.beginPath();
        ctx.ellipse(cx, cy, el.width / 2, el.height / 2, 0, 0, Math.PI * 2);
        ctx.closePath();
      } else if (shape === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(el.x + el.width / 2, el.y);
        ctx.lineTo(el.x + el.width, el.y + el.height);
        ctx.lineTo(el.x, el.y + el.height);
        ctx.closePath();
      } else if (shape === 'star') {
        drawStarPath(ctx, el.x, el.y, el.width, el.height);
      } else if (shape === 'polygon') {
        drawPolygonPath(ctx, el.x, el.y, el.width, el.height, 6);
      } else if (shape === 'pill') {
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, el.height / 2);
      } else {
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, el.borderRadius ?? 0);
      }
      ctx.fill();

      if (el.borderWidth && el.borderWidth > 0 && el.borderColor) {
        ctx.shadowBlur = 0;
        ctx.lineWidth = el.borderWidth;
        ctx.strokeStyle = el.borderColor;
        ctx.stroke();
      }
    } else if (el.type === 'line') {
      ctx.strokeStyle = el.strokeColor || '#38BDF8';
      ctx.lineWidth = el.strokeWidth ?? 4;
      ctx.lineCap = 'round';
      if (el.lineVariant === 'dashed') {
        ctx.setLineDash([(el.strokeWidth ?? 4) * 3, (el.strokeWidth ?? 4) * 2]);
      }
      const midY = el.y + el.height / 2;
      ctx.beginPath();
      ctx.moveTo(el.x, midY);
      ctx.lineTo(el.x + el.width, midY);
      ctx.stroke();

      if (el.lineVariant === 'arrow') {
        ctx.setLineDash([]);
        const head = Math.max(12, (el.strokeWidth ?? 4) * 3.5);
        ctx.beginPath();
        ctx.moveTo(el.x + el.width - head, midY - head * 0.6);
        ctx.lineTo(el.x + el.width, midY);
        ctx.lineTo(el.x + el.width - head, midY + head * 0.6);
        ctx.stroke();
      }
    } else if (el.type === 'image' && el.src) {
      try {
        const img = await loadImage(el.src);
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, el.borderRadius ?? 0);
        ctx.save();
        ctx.clip();

        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const boxAspect = el.width / Math.max(1, el.height);
        let drawW = el.width;
        let drawH = el.height;
        let drawX = el.x;
        let drawY = el.y;

        if (el.objectFit === 'contain') {
          if (imgAspect > boxAspect) {
            drawH = el.width / imgAspect;
            drawY = el.y + (el.height - drawH) / 2;
          } else {
            drawW = el.height * imgAspect;
            drawX = el.x + (el.width - drawW) / 2;
          }
        } else {
          if (imgAspect > boxAspect) {
            drawW = el.height * imgAspect;
            drawX = el.x - (drawW - el.width) / 2;
          } else {
            drawH = el.width / imgAspect;
            drawY = el.y - (drawH - el.height) / 2;
          }
        }
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        ctx.restore();

        if (el.borderWidth && el.borderWidth > 0 && el.borderColor) {
          drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, el.borderRadius ?? 0);
          ctx.lineWidth = el.borderWidth;
          ctx.strokeStyle = el.borderColor;
          ctx.stroke();
        }
      } catch {
        // Fallback neutral frame if image fails to decode
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(el.x, el.y, el.width, el.height);
      }
    } else if (el.type === 'text' && el.text) {
      const fontSize = el.fontSize ?? 36;
      const fontWeight = el.fontWeight ?? 700;
      const fontFamily = el.fontFamily || 'Outfit';
      const lineHeight = (el.lineHeight ?? 1.2) * fontSize;
      const letterSpacing = el.letterSpacing ?? 0;
      const align = el.textAlign || 'left';
      const content = el.textTransform === 'uppercase' ? el.text.toUpperCase() : el.text;

      ctx.font = `${fontWeight} ${fontSize}px "${fontFamily}", sans-serif`;
      ctx.fillStyle = el.fill?.color || '#F8FAFC';
      ctx.textBaseline = 'top';
      ctx.textAlign = align;

      const lines = wrapLines(ctx, content, el.width, letterSpacing);
      lines.forEach((line, idx) => {
        const textX =
          align === 'center'
            ? el.x + el.width / 2
            : align === 'right'
            ? el.x + el.width
            : el.x;
        const textY = el.y + idx * lineHeight;
        ctx.fillText(line, textX, textY);
      });
    }

    ctx.restore();
  }

  ctx.restore();
  return canvas;
}

export async function exportProjectToPng(
  project: DesignProject,
  scale: 1 | 2 | 3 = 2
): Promise<void> {
  const canvas = await renderProjectToCanvas(project, scale);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) {
    throw new Error('PNG fayl yaratishda xatolik yuz berdi.');
  }
  triggerDownload(blob, `${sanitizeFileName(project.name)}-${scale}x.png`);
}

function buildSvgGradientDef(
  id: string,
  from: string,
  to: string,
  angleDeg = 135,
  via?: string
): string {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const x1 = Math.round(50 - Math.cos(rad) * 50);
  const y1 = Math.round(50 - Math.sin(rad) * 50);
  const x2 = Math.round(50 + Math.cos(rad) * 50);
  const y2 = Math.round(50 + Math.sin(rad) * 50);
  return `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">
    <stop offset="0%" stop-color="${escapeXml(from)}" />
    ${via ? `<stop offset="50%" stop-color="${escapeXml(via)}" />` : ''}
    <stop offset="100%" stop-color="${escapeXml(to)}" />
  </linearGradient>`;
}

export function generateProjectSvgString(project: DesignProject): string {
  const defs: string[] = [];
  const body: string[] = [];

  // Background
  const bg = project.background;
  let bgFill = escapeXml(bg.color || '#0B0F1E');
  if (bg.type === 'linear-gradient') {
    defs.push(
      buildSvgGradientDef(
        'artboard-bg',
        bg.gradientFrom || bg.color,
        bg.gradientTo || '#1E1B4B',
        bg.gradientAngle ?? 135,
        bg.gradientVia
      )
    );
    bgFill = 'url(#artboard-bg)';
  } else if (bg.type === 'radial-gradient') {
    defs.push(`<radialGradient id="artboard-bg" cx="50%" cy="40%" r="70%">
      <stop offset="0%" stop-color="${escapeXml(bg.gradientFrom || '#3B0764')}" />
      <stop offset="100%" stop-color="${escapeXml(bg.gradientTo || bg.color || '#070911')}" />
    </radialGradient>`);
    bgFill = 'url(#artboard-bg)';
  }
  body.push(`<rect width="${project.width}" height="${project.height}" fill="${bgFill}" />`);

  project.elements.forEach((el: DesignElement, idx: number) => {
    if (!el.visible) return;
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const transform = el.rotation !== 0 ? ` transform="rotate(${el.rotation} ${cx} ${cy})"` : '';
    const opacity = el.opacity < 1 ? ` opacity="${el.opacity}"` : '';

    if (el.type === 'shape') {
      let fillAttr = escapeXml(el.fill?.color || '#9333EA');
      if (el.fill?.type === 'linear-gradient') {
        const gradId = `grad-${idx}`;
        defs.push(
          buildSvgGradientDef(
            gradId,
            el.fill.gradientFrom || el.fill.color,
            el.fill.gradientTo || '#38BDF8',
            el.fill.gradientAngle ?? 135
          )
        );
        fillAttr = `url(#${gradId})`;
      }
      const strokeAttr =
        el.borderWidth && el.borderColor
          ? ` stroke="${escapeXml(el.borderColor)}" stroke-width="${el.borderWidth}"`
          : '';

      const shape = el.shape || 'rectangle';
      if (shape === 'circle') {
        body.push(
          `<ellipse cx="${cx}" cy="${cy}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${fillAttr}"${strokeAttr}${opacity}${transform} />`
        );
      } else if (shape === 'triangle') {
        const pts = `${el.x + el.width / 2},${el.y} ${el.x + el.width},${el.y + el.height} ${el.x},${el.y + el.height}`;
        body.push(`<polygon points="${pts}" fill="${fillAttr}"${strokeAttr}${opacity}${transform} />`);
      } else if (shape === 'polygon') {
        const pts: string[] = [];
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
          pts.push(`${(cx + (el.width / 2) * Math.cos(a)).toFixed(1)},${(cy + (el.height / 2) * Math.sin(a)).toFixed(1)}`);
        }
        body.push(`<polygon points="${pts.join(' ')}" fill="${fillAttr}"${strokeAttr}${opacity}${transform} />`);
      } else if (shape === 'star') {
        const pts: string[] = [];
        for (let i = 0; i < 10; i++) {
          const a = (Math.PI * i) / 5 - Math.PI / 2;
          const rx = i % 2 === 0 ? el.width / 2 : el.width * 0.22;
          const ry = i % 2 === 0 ? el.height / 2 : el.height * 0.22;
          pts.push(`${(cx + rx * Math.cos(a)).toFixed(1)},${(cy + ry * Math.sin(a)).toFixed(1)}`);
        }
        body.push(`<polygon points="${pts.join(' ')}" fill="${fillAttr}"${strokeAttr}${opacity}${transform} />`);
      } else {
        const r = shape === 'pill' ? el.height / 2 : el.borderRadius ?? 0;
        body.push(
          `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${r}" ry="${r}" fill="${fillAttr}"${strokeAttr}${opacity}${transform} />`
        );
      }
    } else if (el.type === 'line') {
      const midY = el.y + el.height / 2;
      const dash = el.lineVariant === 'dashed' ? ` stroke-dasharray="${(el.strokeWidth ?? 4) * 3} ${(el.strokeWidth ?? 4) * 2}"` : '';
      body.push(
        `<line x1="${el.x}" y1="${midY}" x2="${el.x + el.width}" y2="${midY}" stroke="${escapeXml(
          el.strokeColor || '#38BDF8'
        )}" stroke-width="${el.strokeWidth ?? 4}" stroke-linecap="round"${dash}${opacity}${transform} />`
      );
    } else if (el.type === 'text' && el.text) {
      const fontSize = el.fontSize ?? 36;
      const align = el.textAlign || 'left';
      const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
      const textX =
        align === 'center'
          ? el.x + el.width / 2
          : align === 'right'
          ? el.x + el.width
          : el.x;
      const content = el.textTransform === 'uppercase' ? el.text.toUpperCase() : el.text;
      const lines = content.split('\n');
      const lineH = fontSize * (el.lineHeight ?? 1.2);

      const tspans = lines
        .map(
          (line, lIdx) =>
            `<tspan x="${textX}" y="${el.y + fontSize + lIdx * lineH}">${escapeXml(line)}</tspan>`
        )
        .join('');

      body.push(
        `<text font-family="${escapeXml(el.fontFamily || 'Outfit')}, sans-serif" font-size="${fontSize}" font-weight="${
          el.fontWeight ?? 700
        }" fill="${escapeXml(
          el.fill?.color || '#F8FAFC'
        )}" text-anchor="${anchor}"${opacity}${transform}>${tspans}</text>`
      );
    } else if (el.type === 'image' && el.src) {
      const clipId = `clip-${idx}`;
      defs.push(
        `<clipPath id="${clipId}"><rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${
          el.borderRadius ?? 0
        }" /></clipPath>`
      );
      body.push(
        `<image href="${escapeXml(el.src)}" x="${el.x}" y="${el.y}" width="${el.width}" height="${
          el.height
        }" preserveAspectRatio="${
          el.objectFit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'
        }" clip-path="url(#${clipId})"${opacity}${transform} />`
      );
    }
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${project.width}" height="${project.height}" viewBox="0 0 ${project.width} ${project.height}">
  <defs>
    ${defs.join('\n    ')}
  </defs>
  ${body.join('\n  ')}
</svg>`;
}

export function exportProjectToSvg(project: DesignProject): void {
  const svg = generateProjectSvgString(project);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileName(project.name)}.svg`);
}

export function exportProjectToJson(project: DesignProject): void {
  const cleanPayload = {
    schema: 'designlab-project-v1',
    id: project.id,
    name: project.name,
    formatId: project.formatId,
    width: project.width,
    height: project.height,
    background: project.background,
    elements: project.elements,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
  const blob = new Blob([JSON.stringify(cleanPayload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `${sanitizeFileName(project.name)}.designlab.json`);
}
