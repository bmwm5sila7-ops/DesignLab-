import React from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Group,
  Lock,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import { COLOR_PALETTES, FONT_LIBRARY } from '../data/presets';
import type { ArtboardBackground, DesignElement, DesignProject } from '../types/design';

interface EditorInspectorProps {
  project: DesignProject;
  selectedIds: string[];
  onCommitUpdate: (updater: (prev: DesignProject) => DesignProject) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onGroupToggle: () => void;
  onReorderLayer: (id: string, direction: 'up' | 'down' | 'front' | 'back') => void;
}

export const EditorInspector: React.FC<EditorInspectorProps> = ({
  project,
  selectedIds,
  onCommitUpdate,
  onDuplicateSelected,
  onDeleteSelected,
  onGroupToggle,
  onReorderLayer,
}) => {
  const selectedElements = project.elements.filter((e) => selectedIds.includes(e.id));
  const el = selectedElements.length === 1 ? selectedElements[0] : null;
  const hasGroup = selectedElements.some((e) => Boolean(e.groupId));

  const updateElement = (id: string, patch: Partial<DesignElement>) => {
    onCommitUpdate((prev) => ({
      ...prev,
      elements: prev.elements.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const updateBackground = (patch: Partial<ArtboardBackground>) => {
    onCommitUpdate((prev) => ({
      ...prev,
      background: { ...prev.background, ...patch },
    }));
  };

  if (selectedElements.length > 1) {
    return (
      <div className="p-4 space-y-5 text-sm">
        <div>
          <h3 className="text-xs font-semibold text-slate-300 mb-3">
            Bir nechta element ({selectedElements.length} ta)
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onGroupToggle}
              className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 border border-violet-500/30 text-violet-200 text-xs font-medium whitespace-nowrap"
            >
              {hasGroup ? <Ungroup className="w-3.5 h-3.5" /> : <Group className="w-3.5 h-3.5" />}
              {hasGroup ? 'Guruhdan ajratish' : 'Guruhlash'}
            </button>
            <button
              type="button"
              onClick={onDuplicateSelected}
              className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-medium whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              Nusxalash
            </button>
          </div>
          <button
            type="button"
            onClick={onDeleteSelected}
            className="mt-2 w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Tanlanganlarni o‘chirish
          </button>
        </div>
      </div>
    );
  }

  if (!el) {
    return (
      <div className="p-4 space-y-6 text-sm">
        <div>
          <h3 className="text-xs font-semibold text-slate-200 mb-3">Artboard foni</h3>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-900/90 border border-white/10 mb-4">
            {(
              [
                { id: 'solid', label: 'Yaxlit' },
                { id: 'linear-gradient', label: 'Chiziqli' },
                { id: 'radial-gradient', label: 'Radial' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => updateBackground({ type: mode.id })}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  project.background.type === mode.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {project.background.type === 'solid' ? (
            <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white/5 border border-white/10">
              <span className="text-xs text-slate-300">Fon rangi</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono-tabular text-slate-400">
                  {project.background.color}
                </span>
                <input
                  type="color"
                  value={project.background.color}
                  onChange={(e) => updateBackground({ color: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
            </label>
          ) : (
            <div className="space-y-3">
              <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white/5 border border-white/10">
                <span className="text-xs text-slate-300">1-rang</span>
                <input
                  type="color"
                  value={project.background.gradientFrom || project.background.color}
                  onChange={(e) => updateBackground({ gradientFrom: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white/5 border border-white/10">
                <span className="text-xs text-slate-300">2-rang</span>
                <input
                  type="color"
                  value={project.background.gradientTo || '#1E1B4B'}
                  onChange={(e) => updateBackground({ gradientTo: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              {project.background.type === 'linear-gradient' && (
                <div>
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Gradient burchagi</span>
                    <span className="font-mono-tabular">{project.background.gradientAngle ?? 135}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={project.background.gradientAngle ?? 135}
                    onChange={(e) => updateBackground({ gradientAngle: Number(e.target.value) })}
                    className="w-full accent-violet-500"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-white/10">
          <h4 className="text-xs font-semibold text-slate-300 mb-3">Tezkor fon gradientlari</h4>
          <div className="grid grid-cols-3 gap-2">
            {COLOR_PALETTES.map((pal) => (
              <button
                key={pal.id}
                type="button"
                title={pal.name}
                onClick={() =>
                  updateBackground({
                    type: 'linear-gradient',
                    color: pal.gradient.from,
                    gradientFrom: pal.gradient.from,
                    gradientVia: pal.gradient.via,
                    gradientTo: pal.gradient.to,
                    gradientAngle: pal.gradient.angle,
                  })
                }
                className="h-10 rounded-lg border border-white/15 hover:scale-105 transition-transform"
                style={{
                  background: `linear-gradient(${pal.gradient.angle}deg, ${pal.gradient.from}, ${pal.gradient.to})`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-5 text-sm">
      {/* Quick Layer Actions */}
      <div className="flex items-center justify-between gap-1 pb-3 border-b border-white/10">
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Oldinga chiqarish"
            onClick={() => onReorderLayer(el.id, 'up')}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Orqaga o‘tkazish"
            onClick={() => onReorderLayer(el.id, 'down')}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={el.locked ? 'Qulfdan chiqarish' : 'Qulflash'}
            onClick={() => updateElement(el.id, { locked: !el.locked })}
            className={`p-2 rounded-lg ${
              el.locked ? 'bg-amber-500/20 text-amber-300' : 'bg-white/5 hover:bg-white/10 text-slate-200'
            }`}
          >
            {el.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title={el.visible ? 'Yashirish' : 'Ko‘rsatish'}
            onClick={() => updateElement(el.id, { visible: !el.visible })}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200"
          >
            {el.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="flex items-center gap-1">
          {el.groupId && (
            <button
              type="button"
              title="Guruhdan ajratish"
              onClick={onGroupToggle}
              className="p-2 rounded-lg bg-violet-500/20 text-violet-200"
            >
              <Ungroup className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            title="Nusxalash"
            onClick={onDuplicateSelected}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="O‘chirish"
            onClick={onDeleteSelected}
            className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Geometry */}
      <div>
        <h4 className="text-xs font-semibold text-slate-300 mb-2">O‘lcham va joylashuv</h4>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { label: 'X', key: 'x', val: el.x },
              { label: 'Y', key: 'y', val: el.y },
              { label: 'Kenglik', key: 'width', val: el.width },
              { label: 'Balandlik', key: 'height', val: el.height },
            ] as const
          ).map((field) => (
            <label
              key={field.key}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10"
            >
              <span className="text-[11px] text-slate-400">{field.label}</span>
              <input
                type="number"
                value={Math.round(field.val)}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (!Number.isFinite(n)) return;
                  updateElement(el.id, {
                    [field.key]:
                      field.key === 'width' || field.key === 'height' ? Math.max(8, n) : n,
                  });
                }}
                className="w-16 bg-transparent text-right text-xs font-mono-tabular text-white outline-none"
              />
            </label>
          ))}
        </div>

        <div className="mt-3">
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Aylanish</span>
            <span className="font-mono-tabular">{el.rotation}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            value={el.rotation}
            onChange={(e) => updateElement(el.id, { rotation: Number(e.target.value) })}
            className="w-full accent-violet-500"
          />
        </div>

        <div className="mt-2">
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Shaffoflik</span>
            <span className="font-mono-tabular">{Math.round(el.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            value={Math.round(el.opacity * 100)}
            onChange={(e) => updateElement(el.id, { opacity: Number(e.target.value) / 100 })}
            className="w-full accent-sky-400"
          />
        </div>
      </div>

      {/* Text Controls */}
      {el.type === 'text' && (
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-xs font-semibold text-slate-300">Matn sozlamalari</h4>
          <textarea
            rows={3}
            value={el.text || ''}
            onChange={(e) => updateElement(el.id, { text: e.target.value })}
            className="w-full rounded-lg bg-slate-900/90 border border-white/10 px-3 py-2 text-xs text-white outline-none focus:border-violet-500"
          />
          <select
            value={el.fontFamily || 'Outfit'}
            onChange={(e) => updateElement(el.id, { fontFamily: e.target.value })}
            className="w-full rounded-lg bg-slate-900/90 border border-white/10 px-2.5 py-2 text-xs text-white outline-none"
          >
            {FONT_LIBRARY.map((f) => (
              <option key={f.family} value={f.family}>
                {f.label} ({f.category})
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <span className="text-[11px] text-slate-400">Hajm</span>
              <input
                type="number"
                min={8}
                max={300}
                value={el.fontSize ?? 36}
                onChange={(e) =>
                  updateElement(el.id, { fontSize: Math.max(8, Number(e.target.value) || 12) })
                }
                className="w-14 bg-transparent text-right text-xs font-mono-tabular text-white outline-none"
              />
            </label>
            <select
              value={el.fontWeight ?? 700}
              onChange={(e) => updateElement(el.id, { fontWeight: Number(e.target.value) })}
              className="rounded-lg bg-slate-900/90 border border-white/10 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value={400}>Oddiy (400)</option>
              <option value={500}>O‘rta (500)</option>
              <option value={600}>Yarim qalin (600)</option>
              <option value={700}>Qalin (700)</option>
              <option value={800}>Juda qalin (800)</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-white/10">
              {(
                [
                  { align: 'left', Icon: AlignLeft },
                  { align: 'center', Icon: AlignCenter },
                  { align: 'right', Icon: AlignRight },
                ] as const
              ).map(({ align, Icon }) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => updateElement(el.id, { textAlign: align })}
                  className={`p-1.5 rounded ${
                    (el.textAlign || 'left') === align
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <span className="text-[11px] text-slate-400">Rang</span>
              <input
                type="color"
                value={el.fill?.color || '#F8FAFC'}
                onChange={(e) =>
                  updateElement(el.id, {
                    fill: { type: 'solid', color: e.target.value },
                  })
                }
                className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>
        </div>
      )}

      {/* Shape Controls */}
      {el.type === 'shape' && (
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-xs font-semibold text-slate-300">Shakl va rang</h4>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900/90 border border-white/10">
            <button
              type="button"
              onClick={() =>
                updateElement(el.id, {
                  fill: {
                    type: 'solid',
                    color: el.fill?.color || '#9333EA',
                  },
                })
              }
              className={`py-1 text-xs rounded ${
                el.fill?.type !== 'linear-gradient'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Yaxlit rang
            </button>
            <button
              type="button"
              onClick={() =>
                updateElement(el.id, {
                  fill: {
                    type: 'linear-gradient',
                    color: el.fill?.color || '#9333EA',
                    gradientFrom: el.fill?.gradientFrom || el.fill?.color || '#9333EA',
                    gradientTo: el.fill?.gradientTo || '#EC4899',
                    gradientAngle: el.fill?.gradientAngle ?? 135,
                  },
                })
              }
              className={`py-1 text-xs rounded ${
                el.fill?.type === 'linear-gradient'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Gradient
            </button>
          </div>

          {el.fill?.type === 'linear-gradient' ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
                <span className="text-[11px] text-slate-400">Bosh</span>
                <input
                  type="color"
                  value={el.fill.gradientFrom || '#9333EA'}
                  onChange={(e) =>
                    updateElement(el.id, {
                      fill: { ...el.fill!, gradientFrom: e.target.value, color: e.target.value },
                    })
                  }
                  className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
                <span className="text-[11px] text-slate-400">Oxir</span>
                <input
                  type="color"
                  value={el.fill.gradientTo || '#EC4899'}
                  onChange={(e) =>
                    updateElement(el.id, {
                      fill: { ...el.fill!, gradientTo: e.target.value },
                    })
                  }
                  className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                />
              </label>
            </div>
          ) : (
            <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <span className="text-xs text-slate-300">Rang</span>
              <input
                type="color"
                value={el.fill?.color || '#9333EA'}
                onChange={(e) =>
                  updateElement(el.id, {
                    fill: { type: 'solid', color: e.target.value },
                  })
                }
                className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
              />
            </label>
          )}

          {(el.shape === 'rectangle' || !el.shape) && (
            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Burchak radiusi</span>
                <span className="font-mono-tabular">{el.borderRadius ?? 0}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                value={el.borderRadius ?? 0}
                onChange={(e) => updateElement(el.id, { borderRadius: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
          )}
        </div>
      )}

      {/* Line Controls */}
      {el.type === 'line' && (
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-xs font-semibold text-slate-300">Chiziq uslubi</h4>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-900/90 border border-white/10">
            {(
              [
                { id: 'solid', label: 'Yaxlit' },
                { id: 'dashed', label: 'Uzuk' },
                { id: 'arrow', label: 'Ko‘rsatkich' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => updateElement(el.id, { lineVariant: v.id })}
                className={`py-1 text-[11px] rounded ${
                  (el.lineVariant || 'solid') === v.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
            <span className="text-xs text-slate-300">Chiziq rangi</span>
            <input
              type="color"
              value={el.strokeColor || '#38BDF8'}
              onChange={(e) => updateElement(el.id, { strokeColor: e.target.value })}
              className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
            />
          </label>
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Qalinlik</span>
              <span className="font-mono-tabular">{el.strokeWidth ?? 4}px</span>
            </div>
            <input
              type="range"
              min={1}
              max={24}
              value={el.strokeWidth ?? 4}
              onChange={(e) => updateElement(el.id, { strokeWidth: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </div>
        </div>
      )}

      {/* Border & Shadow (for Shape / Image / Text) */}
      {el.type !== 'line' && (
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-xs font-semibold text-slate-300">Soya va chegara</h4>
          {el.type !== 'text' && (
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
                <span className="text-[11px] text-slate-400">Chegara</span>
                <input
                  type="number"
                  min={0}
                  max={24}
                  value={el.borderWidth ?? 0}
                  onChange={(e) =>
                    updateElement(el.id, { borderWidth: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-12 bg-transparent text-right text-xs font-mono-tabular text-white outline-none"
                />
              </label>
              <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
                <span className="text-[11px] text-slate-400">Rangi</span>
                <input
                  type="color"
                  value={el.borderColor || '#A855F7'}
                  onChange={(e) => updateElement(el.id, { borderColor: e.target.value })}
                  className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                />
              </label>
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Soya tarqalishi</span>
              <span className="font-mono-tabular">{el.shadowBlur ?? 0}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={64}
              value={el.shadowBlur ?? 0}
              onChange={(e) =>
                updateElement(el.id, {
                  shadowBlur: Number(e.target.value),
                  shadowColor: el.shadowColor || 'rgba(168, 85, 247, 0.5)',
                  shadowOffsetY: el.shadowOffsetY ?? 8,
                })
              }
              className="w-full accent-pink-500"
            />
          </div>
        </div>
      )}
    </div>
  );
};
