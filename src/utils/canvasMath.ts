import type {
  ArtboardBackground,
  DesignElement,
  ElementFill,
} from '../types/design';

export interface GuideLine {
  axis: 'x' | 'y';
  position: number;
}

export function createElementId(prefix = 'el'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function backgroundToCss(bg: ArtboardBackground): string {
  if (bg.type === 'linear-gradient') {
    const angle = bg.gradientAngle ?? 135;
    const from = bg.gradientFrom || bg.color || '#0B0F1E';
    const to = bg.gradientTo || '#1E1B4B';
    if (bg.gradientVia) {
      return `linear-gradient(${angle}deg, ${from}, ${bg.gradientVia}, ${to})`;
    }
    return `linear-gradient(${angle}deg, ${from}, ${to})`;
  }
  if (bg.type === 'radial-gradient') {
    const from = bg.gradientFrom || '#31105E';
    const to = bg.gradientTo || bg.color || '#070911';
    return `radial-gradient(circle at 50% 40%, ${from}, ${to})`;
  }
  return bg.color || '#0B0F1E';
}

export function fillToCss(fill?: ElementFill, fallback = '#9333EA'): string {
  if (!fill) return fallback;
  if (fill.type === 'linear-gradient') {
    const angle = fill.gradientAngle ?? 135;
    const from = fill.gradientFrom || fill.color || fallback;
    const to = fill.gradientTo || '#38BDF8';
    return `linear-gradient(${angle}deg, ${from}, ${to})`;
  }
  return fill.color || fallback;
}

/**
 * Proportionally repositions and scales elements when the artboard format changes,
 * preserving relative layout, readable font sizes, and element aspect ratios.
 */
export function repositionElementsForFormat(
  elements: DesignElement[],
  oldWidth: number,
  oldHeight: number,
  newWidth: number,
  newHeight: number
): DesignElement[] {
  if (oldWidth <= 0 || oldHeight <= 0 || newWidth <= 0 || newHeight <= 0) {
    return elements;
  }
  const scaleX = newWidth / oldWidth;
  const scaleY = newHeight / oldHeight;
  const uniformScale = Math.min(scaleX, scaleY);

  return elements.map((el) => {
    const centerXRatio = (el.x + el.width / 2) / oldWidth;
    const centerYRatio = (el.y + el.height / 2) / oldHeight;

    const nextWidth = Math.max(20, Math.round(el.width * uniformScale));
    const nextHeight =
      el.type === 'line'
        ? el.height
        : Math.max(12, Math.round(el.height * uniformScale));

    const nextCenterX = centerXRatio * newWidth;
    const nextCenterY = centerYRatio * newHeight;

    const nextX = Math.round(nextCenterX - nextWidth / 2);
    const nextY = Math.round(nextCenterY - nextHeight / 2);

    const nextFontSize =
      el.fontSize !== undefined
        ? Math.max(12, Math.round(el.fontSize * uniformScale))
        : undefined;

    const nextStroke =
      el.strokeWidth !== undefined
        ? Math.max(1, Math.round(el.strokeWidth * uniformScale))
        : undefined;

    return {
      ...el,
      x: nextX,
      y: nextY,
      width: nextWidth,
      height: nextHeight,
      fontSize: nextFontSize,
      strokeWidth: nextStroke,
    };
  });
}

/**
 * Computes snapped coordinates and active smart alignment guide lines.
 */
export function computeSnapAndGuides(
  moving: { id: string; x: number; y: number; width: number; height: number },
  others: DesignElement[],
  canvasWidth: number,
  canvasHeight: number,
  options: {
    gridSize: number;
    snapToGrid: boolean;
    showGuides: boolean;
    snapThreshold?: number;
  }
): { x: number; y: number; guides: GuideLine[] } {
  const threshold = options.snapThreshold ?? 8;
  let nextX = moving.x;
  let nextY = moving.y;
  const guides: GuideLine[] = [];

  if (options.snapToGrid && options.gridSize > 1) {
    nextX = Math.round(nextX / options.gridSize) * options.gridSize;
    nextY = Math.round(nextY / options.gridSize) * options.gridSize;
  }

  if (options.showGuides) {
    const targetXs = [
      { pos: 0, edge: 'left' },
      { pos: canvasWidth / 2, edge: 'center' },
      { pos: canvasWidth, edge: 'right' },
    ];
    const targetYs = [
      { pos: 0, edge: 'top' },
      { pos: canvasHeight / 2, edge: 'center' },
      { pos: canvasHeight, edge: 'bottom' },
    ];

    for (const el of others) {
      if (el.id === moving.id || !el.visible) continue;
      targetXs.push(
        { pos: el.x, edge: 'left' },
        { pos: el.x + el.width / 2, edge: 'center' },
        { pos: el.x + el.width, edge: 'right' }
      );
      targetYs.push(
        { pos: el.y, edge: 'top' },
        { pos: el.y + el.height / 2, edge: 'center' },
        { pos: el.y + el.height, edge: 'bottom' }
      );
    }

    const myLeft = nextX;
    const myCenterX = nextX + moving.width / 2;
    const myRight = nextX + moving.width;

    let bestDx = threshold + 1;
    let snappedGuideX: number | null = null;
    for (const t of targetXs) {
      for (const anchor of [myLeft, myCenterX, myRight]) {
        const diff = t.pos - anchor;
        if (Math.abs(diff) < bestDx) {
          bestDx = Math.abs(diff);
          nextX = Math.round(nextX + diff);
          snappedGuideX = t.pos;
        }
      }
    }
    if (snappedGuideX !== null) {
      guides.push({ axis: 'x', position: snappedGuideX });
    }

    const myTop = nextY;
    const myCenterY = nextY + moving.height / 2;
    const myBottom = nextY + moving.height;

    let bestDy = threshold + 1;
    let snappedGuideY: number | null = null;
    for (const t of targetYs) {
      for (const anchor of [myTop, myCenterY, myBottom]) {
        const diff = t.pos - anchor;
        if (Math.abs(diff) < bestDy) {
          bestDy = Math.abs(diff);
          nextY = Math.round(nextY + diff);
          snappedGuideY = t.pos;
        }
      }
    }
    if (snappedGuideY !== null) {
      guides.push({ axis: 'y', position: snappedGuideY });
    }
  }

  return { x: nextX, y: nextY, guides };
}
