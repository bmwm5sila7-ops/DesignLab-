import React, { useEffect, useId, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import type { DesignElement, DesignProject, StudioSettings } from '../types/design';
import {
  backgroundToCss,
  computeSnapAndGuides,
  fillToCss,
  type GuideLine,
} from '../utils/canvasMath';

interface EditorCanvasProps {
  project: DesignProject;
  selectedIds: string[];
  zoom: number;
  settings: StudioSettings;
  onSelect: (ids: string[]) => void;
  onPreviewUpdate: (updater: (prev: DesignProject) => DesignProject) => void;
  onCommitSnapshot: (snapshot: DesignProject) => void;
  onCommitUpdate: (updater: (prev: DesignProject) => DesignProject) => void;
}

type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface GestureState {
  mode: 'drag' | 'resize' | 'rotate';
  startX: number;
  startY: number;
  snapshot: DesignProject;
  targetIds: string[];
  primaryId: string;
  handle?: HandleDir;
  initialBox: { x: number; y: number; width: number; height: number; rotation: number };
  centerPt: { x: number; y: number };
  startAngle: number;
}

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
  project,
  selectedIds,
  zoom,
  settings,
  onSelect,
  onPreviewUpdate,
  onCommitSnapshot,
  onCommitUpdate,
}) => {
  const uid = useId().replace(/:/g, '');
  const viewportRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<GestureState | null>(null);
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [liveAngle, setLiveAngle] = useState<number | null>(null);

  const primaryId = selectedIds[0] ?? null;
  const primaryElement = project.elements.find((e) => e.id === primaryId) ?? null;

  useEffect(() => {
    const handlePointerMove = (ev: PointerEvent) => {
      const g = gestureRef.current;
      if (!g) return;
      const dx = (ev.clientX - g.startX) / zoom;
      const dy = (ev.clientY - g.startY) / zoom;

      if (g.mode === 'drag') {
        const primaryInit = g.snapshot.elements.find((e) => e.id === g.primaryId);
        if (!primaryInit) return;
        const proposed = {
          id: primaryInit.id,
          x: primaryInit.x + dx,
          y: primaryInit.y + dy,
          width: primaryInit.width,
          height: primaryInit.height,
        };
        const others = g.snapshot.elements.filter((e) => !g.targetIds.includes(e.id));
        const snapped = computeSnapAndGuides(
          proposed,
          others,
          g.snapshot.width,
          g.snapshot.height,
          {
            gridSize: settings.gridSize,
            snapToGrid: settings.snapToGrid,
            showGuides: settings.showGuides,
          }
        );
        const appliedDx = snapped.x - primaryInit.x;
        const appliedDy = snapped.y - primaryInit.y;
        setGuides(snapped.guides);

        onPreviewUpdate((prev) => ({
          ...prev,
          elements: prev.elements.map((el) => {
            if (!g.targetIds.includes(el.id) || el.locked) return el;
            const orig = g.snapshot.elements.find((o) => o.id === el.id);
            if (!orig) return el;
            return {
              ...el,
              x: Math.round(orig.x + appliedDx),
              y: Math.round(orig.y + appliedDy),
            };
          }),
        }));
      } else if (g.mode === 'resize' && g.handle) {
        const { x, y, width, height } = g.initialBox;
        let nextX = x;
        let nextY = y;
        let nextW = width;
        let nextH = height;

        if (g.handle.includes('e')) nextW = Math.max(20, width + dx);
        if (g.handle.includes('s')) nextH = Math.max(12, height + dy);
        if (g.handle.includes('w')) {
          const newW = Math.max(20, width - dx);
          nextX = x + (width - newW);
          nextW = newW;
        }
        if (g.handle.includes('n')) {
          const newH = Math.max(12, height - dy);
          nextY = y + (height - newH);
          nextH = newH;
        }

        if (settings.snapToGrid && settings.gridSize > 1) {
          nextW = Math.max(20, Math.round(nextW / 5) * 5);
          nextH = Math.max(12, Math.round(nextH / 5) * 5);
        }

        onPreviewUpdate((prev) => ({
          ...prev,
          elements: prev.elements.map((el) =>
            el.id === g.primaryId
              ? {
                  ...el,
                  x: Math.round(nextX),
                  y: Math.round(nextY),
                  width: Math.round(nextW),
                  height: Math.round(nextH),
                }
              : el
          ),
        }));
      } else if (g.mode === 'rotate') {
        const angleRad = Math.atan2(ev.clientY - g.centerPt.y, ev.clientX - g.centerPt.x);
        const angleDeg = (angleRad * 180) / Math.PI;
        let nextRot = Math.round(g.initialBox.rotation + (angleDeg - g.startAngle));
        if (ev.shiftKey) {
          nextRot = Math.round(nextRot / 15) * 15;
        }
        nextRot = ((nextRot + 180) % 360) - 180;
        setLiveAngle(nextRot);

        onPreviewUpdate((prev) => ({
          ...prev,
          elements: prev.elements.map((el) =>
            el.id === g.primaryId ? { ...el, rotation: nextRot } : el
          ),
        }));
      }
    };

    const handlePointerUp = () => {
      const g = gestureRef.current;
      if (!g) return;
      gestureRef.current = null;
      setGuides([]);
      setLiveAngle(null);
      onCommitSnapshot(g.snapshot);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [zoom, settings, onPreviewUpdate, onCommitSnapshot]);

  const startDrag = (ev: React.PointerEvent, el: DesignElement) => {
    ev.stopPropagation();
    if (editingTextId === el.id) return;

    let nextSelected: string[];
    if (ev.shiftKey) {
      nextSelected = selectedIds.includes(el.id)
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
    } else if (el.groupId) {
      const groupMembers = project.elements
        .filter((item) => item.groupId === el.groupId)
        .map((item) => item.id);
      nextSelected = groupMembers;
    } else if (selectedIds.includes(el.id) && selectedIds.length > 1) {
      nextSelected = selectedIds;
    } else {
      nextSelected = [el.id];
    }

    onSelect(nextSelected);

    if (el.locked) return;
    setEditingTextId(null);

    gestureRef.current = {
      mode: 'drag',
      startX: ev.clientX,
      startY: ev.clientY,
      snapshot: project,
      targetIds: nextSelected,
      primaryId: el.id,
      initialBox: {
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
        rotation: el.rotation,
      },
      centerPt: { x: 0, y: 0 },
      startAngle: 0,
    };
  };

  const startResize = (ev: React.PointerEvent, el: DesignElement, handle: HandleDir) => {
    ev.stopPropagation();
    if (el.locked) return;
    gestureRef.current = {
      mode: 'resize',
      startX: ev.clientX,
      startY: ev.clientY,
      snapshot: project,
      targetIds: [el.id],
      primaryId: el.id,
      handle,
      initialBox: {
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
        rotation: el.rotation,
      },
      centerPt: { x: 0, y: 0 },
      startAngle: 0,
    };
  };

  const startRotate = (ev: React.PointerEvent, el: DesignElement) => {
    ev.stopPropagation();
    if (el.locked) return;
    const target = (ev.currentTarget as HTMLElement).parentElement;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI;

    gestureRef.current = {
      mode: 'rotate',
      startX: ev.clientX,
      startY: ev.clientY,
      snapshot: project,
      targetIds: [el.id],
      primaryId: el.id,
      initialBox: {
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
        rotation: el.rotation,
      },
      centerPt: { x: cx, y: cy },
      startAngle,
    };
  };

  const scaledW = project.width * zoom;
  const scaledH = project.height * zoom;

  const renderElementContent = (el: DesignElement, idx: number) => {
    const gradId = `canvas-grad-${uid}-${idx}`;
    const hasShadow = Boolean(el.shadowBlur && el.shadowColor);

    if (el.type === 'text') {
      if (editingTextId === el.id) {
        return (
          <textarea
            autoFocus
            value={el.text || ''}
            onChange={(e) => {
              const val = e.target.value;
              onCommitUpdate((prev) => ({
                ...prev,
                elements: prev.elements.map((item) =>
                  item.id === el.id ? { ...item, text: val } : item
                ),
              }));
            }}
            onBlur={() => setEditingTextId(null)}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full h-full bg-transparent outline-none resize-none overflow-hidden"
            style={{
              fontFamily: `"${el.fontFamily || 'Outfit'}", sans-serif`,
              fontSize: el.fontSize ?? 36,
              fontWeight: el.fontWeight ?? 700,
              lineHeight: el.lineHeight ?? 1.15,
              letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : undefined,
              textAlign: el.textAlign || 'left',
              textTransform: el.textTransform || 'none',
              color: el.fill?.color || '#F8FAFC',
            }}
          />
        );
      }

      return (
        <div
          className="w-full h-full select-none"
          style={{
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
          className="w-full h-full overflow-hidden"
          style={{
            borderRadius: el.borderRadius ?? 0,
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
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full pointer-events-none"
            style={{ objectFit: el.objectFit || 'cover' }}
          />
        </div>
      );
    }

    if (el.type === 'line') {
      const h = Math.max(el.height, 28);
      const sw = el.strokeWidth ?? 4;
      const head = Math.max(12, sw * 3.5);
      return (
        <svg width={el.width} height={h} className="overflow-visible">
          <line
            x1={0}
            y1={h / 2}
            x2={el.width}
            y2={h / 2}
            stroke={el.strokeColor || '#38BDF8'}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeDasharray={el.lineVariant === 'dashed' ? `${sw * 3} ${sw * 2}` : undefined}
          />
          {el.lineVariant === 'arrow' && (
            <polyline
              points={`${el.width - head},${h / 2 - head * 0.6} ${el.width},${h / 2} ${
                el.width - head
              },${h / 2 + head * 0.6}`}
              fill="none"
              stroke={el.strokeColor || '#38BDF8'}
              strokeWidth={sw}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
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
        <svg
          width={el.width}
          height={el.height}
          className="overflow-visible"
          style={{
            filter: hasShadow
              ? `drop-shadow(${el.shadowOffsetX ?? 0}px ${el.shadowOffsetY ?? 0}px ${
                  (el.shadowBlur ?? 0) / 2
                }px ${el.shadowColor})`
              : undefined,
          }}
        >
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
        className="w-full h-full"
        style={{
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
  };

  const handles: { dir: HandleDir; cursor: string; posClass: string }[] = [
    { dir: 'nw', cursor: 'nwse-resize', posClass: '-top-1.5 -left-1.5' },
    { dir: 'n', cursor: 'ns-resize', posClass: '-top-1.5 left-1/2 -translate-x-1/2' },
    { dir: 'ne', cursor: 'nesw-resize', posClass: '-top-1.5 -right-1.5' },
    { dir: 'e', cursor: 'ew-resize', posClass: 'top-1/2 -right-1.5 -translate-y-1/2' },
    { dir: 'se', cursor: 'nwse-resize', posClass: '-bottom-1.5 -right-1.5' },
    { dir: 's', cursor: 'ns-resize', posClass: '-bottom-1.5 left-1/2 -translate-x-1/2' },
    { dir: 'sw', cursor: 'nesw-resize', posClass: '-bottom-1.5 -left-1.5' },
    { dir: 'w', cursor: 'ew-resize', posClass: 'top-1/2 -left-1.5 -translate-y-1/2' },
  ];

  return (
    <div
      ref={viewportRef}
      onPointerDown={() => {
        onSelect([]);
        setEditingTextId(null);
      }}
      className="relative flex-1 overflow-auto canvas-checkerboard flex items-center justify-center p-8 md:p-16 touch-none"
    >
      <div
        className="relative shrink-0 shadow-[0_24px_80px_rgba(0,0,0,0.65)] ring-1 ring-white/10"
        style={{
          width: scaledW,
          height: scaledH,
        }}
      >
        {/* Scaled Artboard Surface */}
        <div
          style={{
            width: project.width,
            height: project.height,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            background: backgroundToCss(project.background),
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Optional Grid */}
          {settings.gridEnabled && (
            <svg
              width={project.width}
              height={project.height}
              className="absolute inset-0 pointer-events-none"
            >
              <defs>
                <pattern
                  id={`grid-${uid}`}
                  width={settings.gridSize}
                  height={settings.gridSize}
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d={`M ${settings.gridSize} 0 L 0 0 0 ${settings.gridSize}`}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.14)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#grid-${uid})`} />
            </svg>
          )}

          {/* Design Elements */}
          {project.elements.map((el, idx) => {
            if (!el.visible) return null;
            const isSelected = selectedIds.includes(el.id);

            return (
              <div
                key={el.id}
                onPointerDown={(ev) => startDrag(ev, el)}
                onDoubleClick={(ev) => {
                  ev.stopPropagation();
                  if (el.type === 'text' && !el.locked) {
                    setEditingTextId(el.id);
                  }
                }}
                style={{
                  position: 'absolute',
                  left: el.x,
                  top: el.y,
                  width: el.width,
                  height: el.type === 'line' ? Math.max(el.height, 28) : el.height,
                  opacity: el.opacity,
                  transform: `rotate(${el.rotation}deg)`,
                  cursor: el.locked ? 'not-allowed' : 'move',
                  outline: isSelected ? `${Math.max(1.5, 2 / zoom)}px solid #A855F7` : 'none',
                  outlineOffset: '1px',
                }}
              >
                {renderElementContent(el, idx)}
              </div>
            );
          })}

          {/* Active Smart Alignment Guides */}
          {guides.map((g, idx) =>
            g.axis === 'x' ? (
              <div
                key={`gx-${idx}`}
                className="absolute top-0 bottom-0 pointer-events-none"
                style={{
                  left: g.position,
                  width: Math.max(1, 1.5 / zoom),
                  backgroundColor: '#38BDF8',
                  boxShadow: '0 0 8px rgba(56, 189, 248, 0.8)',
                }}
              />
            ) : (
              <div
                key={`gy-${idx}`}
                className="absolute left-0 right-0 pointer-events-none"
                style={{
                  top: g.position,
                  height: Math.max(1, 1.5 / zoom),
                  backgroundColor: '#EC4899',
                  boxShadow: '0 0 8px rgba(236, 72, 153, 0.8)',
                }}
              />
            )
          )}
        </div>

        {/* Selection Handles Overlay (unscaled crisp controls over primary selection) */}
        {primaryElement && primaryElement.visible && !primaryElement.locked && editingTextId !== primaryElement.id && (
          <div
            className="pointer-events-none absolute"
            style={{
              left: primaryElement.x * zoom,
              top: primaryElement.y * zoom,
              width: primaryElement.width * zoom,
              height:
                (primaryElement.type === 'line'
                  ? Math.max(primaryElement.height, 28)
                  : primaryElement.height) * zoom,
              transform: `rotate(${primaryElement.rotation}deg)`,
            }}
          >
            {/* Rotation Handle */}
            <button
              type="button"
              title="Aylantirish"
              onPointerDown={(ev) => startRotate(ev, primaryElement)}
              className="pointer-events-auto absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#0D111E] border border-violet-400 text-violet-200 flex items-center justify-center shadow-lg hover:bg-violet-600 hover:text-white cursor-grab active:cursor-grabbing"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-px h-2 bg-violet-400" />

            {liveAngle !== null && (
              <div className="absolute -top-16 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-900/95 border border-white/15 text-[11px] font-mono-tabular text-sky-300 whitespace-nowrap">
                {liveAngle}°
              </div>
            )}

            {/* 8 Resize Handles */}
            {handles.map((h) => (
              <div
                key={h.dir}
                onPointerDown={(ev) => startResize(ev, primaryElement, h.dir)}
                style={{ cursor: h.cursor }}
                className={`pointer-events-auto absolute ${h.posClass} w-3 h-3 rounded-sm bg-white border-2 border-violet-600 shadow-sm hover:scale-125 transition-transform`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
