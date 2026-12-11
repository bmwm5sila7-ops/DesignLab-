import React, { useId } from 'react';
import type { ArtboardBackground, DesignElement } from '../types/design';
import { backgroundToCss, fillToCss } from '../utils/canvasMath';

interface ArtboardPreviewProps {
  width: number;
  height: number;
  background: ArtboardBackground;
  elements: DesignElement[];
  maxWidth?: number;
  maxHeight?: number;
  className?: string;
}

export const ArtboardPreview: React.FC<ArtboardPreviewProps> = ({
  width,
  height,
  background,
  elements,
  maxWidth = 320,
  maxHeight = 220,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const scale = Math.min(maxWidth / width, maxHeight / height);
  const displayW = Math.round(width * scale);
  const displayH = Math.round(height * scale);

  return (
    <div
      className={`relative overflow-hidden select-none shadow-lg ${className}`}
      style={{
        width: displayW,
        height: displayH,
        background: backgroundToCss(background),
      }}
    >
      <div
        style={{
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          position: 'relative',
        }}
      >
        {elements.map((el, idx) => {
          if (!el.visible) return null;
          const gradId = `prev-grad-${uid}-${idx}`;
          const hasShadow = Boolean(el.shadowBlur && el.shadowColor);

          const baseStyle: React.CSSProperties = {
            position: 'absolute',
            left: el.x,
            top: el.y,
            width: el.width,
            height: el.height,
            opacity: el.opacity,
            transform: `rotate(${el.rotation}deg)`,
            pointerEvents: 'none',
          };

          if (el.type === 'text') {
            return (
              <div
                key={el.id}
                style={{
                  ...baseStyle,
                  fontFamily: `"${el.fontFamily || 'Outfit'}", sans-serif`,
                  fontSize: el.fontSize ?? 36,
                  fontWeight: el.fontWeight ?? 700,
                  lineHeight: el.lineHeight ?? 1.15,
                  letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : undefined,
                  textAlign: el.textAlign || 'left',
                  textTransform: el.textTransform || 'none',
                  color: el.fill?.color || '#F8FAFC',
                  textShadow: hasShadow
                    ? `${el.shadowOffsetX ?? 0}px ${el.shadowOffsetY ?? 0}px ${el.shadowBlur ?? 0}px ${el.shadowColor}`
                    : undefined,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {el.text}
              </div>
            );
          }

          if (el.type === 'image' && el.src) {
            return (
              <div
                key={el.id}
                style={{
                  ...baseStyle,
                  borderRadius: el.borderRadius ?? 0,
                  overflow: 'hidden',
                  border:
                    el.borderWidth && el.borderColor
                      ? `${el.borderWidth}px solid ${el.borderColor}`
                      : undefined,
                  boxShadow: hasShadow
                    ? `${el.shadowOffsetX ?? 0}px ${el.shadowOffsetY ?? 0}px ${el.shadowBlur ?? 0}px ${el.shadowColor}`
                    : undefined,
                }}
              >
                <img
                  src={el.src}
                  alt={el.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full"
                  style={{ objectFit: el.objectFit || 'cover' }}
                />
              </div>
            );
          }

          if (el.type === 'line') {
            return (
              <svg
                key={el.id}
                width={el.width}
                height={Math.max(el.height, 24)}
                style={{
                  ...baseStyle,
                  height: Math.max(el.height, 24),
                  top: el.y + el.height / 2 - Math.max(el.height, 24) / 2,
                }}
              >
                <line
                  x1={0}
                  y1={Math.max(el.height, 24) / 2}
                  x2={el.width}
                  y2={Math.max(el.height, 24) / 2}
                  stroke={el.strokeColor || '#38BDF8'}
                  strokeWidth={el.strokeWidth ?? 4}
                  strokeLinecap="round"
                  strokeDasharray={
                    el.lineVariant === 'dashed'
                      ? `${(el.strokeWidth ?? 4) * 3} ${(el.strokeWidth ?? 4) * 2}`
                      : undefined
                  }
                />
              </svg>
            );
          }

          const shape = el.shape || 'rectangle';
          if (shape === 'triangle' || shape === 'star' || shape === 'polygon') {
            const fillCss =
              el.fill?.type === 'linear-gradient' ? `url(#${gradId})` : el.fill?.color || '#9333EA';
            let points = '';
            if (shape === 'triangle') {
              points = `${el.width / 2},0 ${el.width},${el.height} 0,${el.height}`;
            } else if (shape === 'polygon') {
              const pts: string[] = [];
              for (let i = 0; i < 6; i++) {
                const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
                pts.push(
                  `${(el.width / 2 + (el.width / 2) * Math.cos(a)).toFixed(1)},${(
                    el.height / 2 +
                    (el.height / 2) * Math.sin(a)
                  ).toFixed(1)}`
                );
              }
              points = pts.join(' ');
            } else {
              const pts: string[] = [];
              for (let i = 0; i < 10; i++) {
                const a = (Math.PI * i) / 5 - Math.PI / 2;
                const rx = i % 2 === 0 ? el.width / 2 : el.width * 0.22;
                const ry = i % 2 === 0 ? el.height / 2 : el.height * 0.22;
                pts.push(
                  `${(el.width / 2 + rx * Math.cos(a)).toFixed(1)},${(
                    el.height / 2 +
                    ry * Math.sin(a)
                  ).toFixed(1)}`
                );
              }
              points = pts.join(' ');
            }

            return (
              <svg key={el.id} width={el.width} height={el.height} style={baseStyle}>
                {el.fill?.type === 'linear-gradient' && (
                  <defs>
                    <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={el.fill.gradientFrom || el.fill.color} />
                      <stop offset="100%" stopColor={el.fill.gradientTo || '#38BDF8'} />
                    </linearGradient>
                  </defs>
                )}
                <polygon
                  points={points}
                  fill={fillCss}
                  stroke={el.borderWidth && el.borderColor ? el.borderColor : undefined}
                  strokeWidth={el.borderWidth}
                />
              </svg>
            );
          }

          return (
            <div
              key={el.id}
              style={{
                ...baseStyle,
                background: fillToCss(el.fill),
                borderRadius:
                  shape === 'circle'
                    ? '9999px'
                    : shape === 'pill'
                    ? `${el.height / 2}px`
                    : `${el.borderRadius ?? 0}px`,
                border:
                  el.borderWidth && el.borderColor
                    ? `${el.borderWidth}px solid ${el.borderColor}`
                    : undefined,
                boxShadow: hasShadow
                  ? `${el.shadowOffsetX ?? 0}px ${el.shadowOffsetY ?? 0}px ${el.shadowBlur ?? 0}px ${el.shadowColor}`
                  : undefined,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
