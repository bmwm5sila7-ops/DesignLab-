import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Lock,
  Palette,
  Shapes,
  Sparkles,
  Type as TypeIcon,
  Upload,
} from 'lucide-react';
import {
  COLOR_PALETTES,
  DESIGN_TEMPLATES,
  FORMAT_PRESETS,
  STUDIO_IMAGES,
} from '../data/presets';
import {
  requestAiCopy,
  requestAiIdeas,
  requestAiPalettes,
  requestAiTemplate,
  type AiStatusResponse,
} from '../services/aiClient';
import type {
  AiCopyItem,
  AiIdeaItem,
  AiPaletteItem,
  DesignElement,
  DesignProject,
  DesignTemplate,
  ShapeVariant,
} from '../types/design';
import { createElementId } from '../utils/canvasMath';
import { compressImageToDataUrl } from '../utils/security';
import { ArtboardPreview } from './ArtboardPreview';

export type LeftToolTab = 'elements' | 'templates' | 'images' | 'palettes' | 'layers' | 'ai';

interface EditorLeftSidebarProps {
  project: DesignProject;
  selectedIds: string[];
  aiStatus: AiStatusResponse;
  activeTab: LeftToolTab;
  onTabChange: (tab: LeftToolTab) => void;
  onAddElement: (el: DesignElement) => void;
  onApplyTemplate: (tpl: DesignTemplate) => void;
  onSelect: (ids: string[]) => void;
  onCommitUpdate: (updater: (prev: DesignProject) => DesignProject) => void;
}

export const EditorLeftSidebar: React.FC<EditorLeftSidebarProps> = ({
  project,
  selectedIds,
  aiStatus,
  activeTab,
  onTabChange,
  onAddElement,
  onApplyTemplate,
  onSelect,
  onCommitUpdate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // AI Panel state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiMode, setAiMode] = useState<'ideas' | 'palettes' | 'copy' | 'template'>('template');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<AiIdeaItem[]>([]);
  const [aiPalettes, setAiPalettes] = useState<AiPaletteItem[]>([]);
  const [aiCopy, setAiCopy] = useState<AiCopyItem[]>([]);

  const addText = (preset: 'heading' | 'sub' | 'badge') => {
    const cx = Math.round(project.width / 2 - 260);
    const cy = Math.round(project.height / 2 - 60);
    if (preset === 'heading') {
      onAddElement({
        id: createElementId('txt'),
        type: 'text',
        name: 'Katta sarlavha',
        x: Math.max(40, cx),
        y: Math.max(40, cy),
        width: Math.min(520, project.width - 80),
        height: 110,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Yorqin Kelajak Dizayni',
        fontFamily: 'Outfit',
        fontSize: 56,
        fontWeight: 800,
        lineHeight: 1.1,
        textAlign: 'center',
        fill: { type: 'solid', color: '#F8FAFC' },
      });
    } else if (preset === 'sub') {
      onAddElement({
        id: createElementId('txt'),
        type: 'text',
        name: 'Izoh matni',
        x: Math.max(40, cx),
        y: Math.max(40, cy + 70),
        width: Math.min(520, project.width - 80),
        height: 70,
        rotation: 0,
        opacity: 0.9,
        visible: true,
        locked: false,
        text: 'Zamonaviy brendlar uchun kreativ maket',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 28,
        fontWeight: 500,
        lineHeight: 1.35,
        textAlign: 'center',
        fill: { type: 'solid', color: '#CBD5E1' },
      });
    } else {
      onAddElement({
        id: createElementId('txt'),
        type: 'text',
        name: 'Teg matni',
        x: Math.max(40, cx + 80),
        y: Math.max(40, cy - 60),
        width: 360,
        height: 44,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'YANGI KOLLEKSIYA',
        fontFamily: 'JetBrains Mono',
        fontSize: 22,
        fontWeight: 600,
        letterSpacing: 3,
        textAlign: 'center',
        fill: { type: 'solid', color: '#38BDF8' },
      });
    }
  };

  const addShape = (shape: ShapeVariant, label: string) => {
    const size = Math.min(240, Math.round(Math.min(project.width, project.height) * 0.25));
    onAddElement({
      id: createElementId('shp'),
      type: 'shape',
      name: label,
      x: Math.round(project.width / 2 - size / 2),
      y: Math.round(project.height / 2 - size / 2),
      width: shape === 'pill' ? size * 1.4 : size,
      height: shape === 'pill' ? Math.round(size * 0.42) : size,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      shape,
      borderRadius: shape === 'rectangle' ? 20 : 0,
      fill: {
        type: 'linear-gradient',
        color: '#9333EA',
        gradientFrom: '#9333EA',
        gradientTo: '#EC4899',
        gradientAngle: 135,
      },
    });
  };

  const addLine = (variant: 'solid' | 'dashed' | 'arrow', label: string) => {
    const w = Math.min(420, Math.round(project.width * 0.5));
    onAddElement({
      id: createElementId('ln'),
      type: 'line',
      name: label,
      x: Math.round(project.width / 2 - w / 2),
      y: Math.round(project.height / 2 - 14),
      width: w,
      height: 28,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      lineVariant: variant,
      strokeColor: '#38BDF8',
      strokeWidth: 4,
    });
  };

  const addImage = (src: string, name: string, naturalW = 520, naturalH = 380) => {
    const maxTarget = Math.min(project.width, project.height) * 0.55;
    const scale = Math.min(1, maxTarget / Math.max(naturalW, naturalH));
    const w = Math.max(160, Math.round(naturalW * scale));
    const h = Math.max(120, Math.round(naturalH * scale));
    onAddElement({
      id: createElementId('img'),
      type: 'image',
      name,
      x: Math.round(project.width / 2 - w / 2),
      y: Math.round(project.height / 2 - h / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      borderRadius: 18,
      src,
      objectFit: 'cover',
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const result = await compressImageToDataUrl(file);
      addImage(result.dataUrl, file.name.slice(0, 32), result.width, result.height);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Rasmni yuklashda xatolik.');
    } finally {
      setUploading(false);
    }
  };

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading) return;
    setAiError(null);
    setAiLoading(true);
    const fmtName =
      FORMAT_PRESETS.find((f) => f.id === project.formatId)?.name || 'Maxsus o‘lcham';

    try {
      if (aiMode === 'ideas') {
        const res = await requestAiIdeas(aiPrompt, fmtName);
        setIdeas(res);
      } else if (aiMode === 'palettes') {
        const res = await requestAiPalettes(aiPrompt);
        setAiPalettes(res);
      } else if (aiMode === 'copy') {
        const res = await requestAiCopy(aiPrompt, fmtName);
        setAiCopy(res);
      } else {
        const tpl = await requestAiTemplate(aiPrompt, project.width, project.height);
        onCommitUpdate((prev) => ({
          ...prev,
          name: tpl.name || prev.name,
          background: tpl.background,
          elements: tpl.elements,
        }));
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI so‘rovi bajarilmadi.');
    } finally {
      setAiLoading(false);
    }
  };

  const tabs: { id: LeftToolTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'elements', label: 'Qo‘shish', Icon: Shapes },
    { id: 'templates', label: 'Shablon', Icon: LayoutTemplate },
    { id: 'images', label: 'Rasmlar', Icon: ImageIcon },
    { id: 'palettes', label: 'Ranglar', Icon: Palette },
    { id: 'layers', label: 'Qatlam', Icon: Layers },
    { id: 'ai', label: 'AI Lab', Icon: Sparkles },
  ];

  return (
    <div className="flex h-full border-r border-white/10 bg-[#0A0D19]/90 backdrop-blur-xl">
      {/* Vertical Icon Rail */}
      <div className="w-16 shrink-0 border-r border-white/10 py-3 flex flex-col items-center gap-1.5">
        {tabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`w-12 py-2.5 rounded-xl flex flex-col items-center gap-1 transition-colors ${
                active
                  ? 'bg-violet-600/25 text-violet-200 border border-violet-500/35'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Drawer Content */}
      <div className="w-72 overflow-y-auto p-4 space-y-5">
        {activeTab === 'elements' && (
          <>
            <div>
              <h3 className="text-xs font-semibold text-slate-300 mb-2.5 flex items-center gap-2">
                <TypeIcon className="w-3.5 h-3.5 text-violet-400" />
                Matn qo‘shish
              </h3>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => addText('heading')}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <div className="text-sm font-bold text-white">Katta sarlavha</div>
                  <div className="text-[11px] text-slate-400">Outfit Bold · 56px</div>
                </button>
                <button
                  type="button"
                  onClick={() => addText('sub')}
                  className="w-full text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <div className="text-xs font-semibold text-slate-200">Izoh matni</div>
                  <div className="text-[11px] text-slate-400">Plus Jakarta Sans · 28px</div>
                </button>
                <button
                  type="button"
                  onClick={() => addText('badge')}
                  className="w-full text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <div className="text-[11px] font-mono-tabular text-sky-300 tracking-wider">
                    TEG YOKI SANA MATNI
                  </div>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10">
              <h3 className="text-xs font-semibold text-slate-300 mb-2.5">Shakllar</h3>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'rectangle', label: 'To‘rtburchak' },
                    { id: 'circle', label: 'Doira' },
                    { id: 'pill', label: 'Kapsula' },
                    { id: 'triangle', label: 'Uchburchak' },
                    { id: 'polygon', label: 'Oltiburchak' },
                    { id: 'star', label: 'Yulduz' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addShape(s.id, s.label)}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-violet-600/20 border border-white/10 flex flex-col items-center gap-1.5 text-[11px] text-slate-300 hover:text-white transition-colors"
                  >
                    <div
                      className={`w-6 h-6 bg-gradient-to-br from-violet-500 to-pink-500 ${
                        s.id === 'circle'
                          ? 'rounded-full'
                          : s.id === 'pill'
                          ? 'rounded-full h-3.5 my-1'
                          : s.id === 'rectangle'
                          ? 'rounded-md'
                          : ''
                      }`}
                    />
                    <span className="truncate w-full text-center">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10">
              <h3 className="text-xs font-semibold text-slate-300 mb-2.5">Chiziqlar</h3>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => addLine('solid', 'To‘g‘ri chiziq')}
                  className="py-2 px-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
                >
                  Yaxlit
                </button>
                <button
                  type="button"
                  onClick={() => addLine('dashed', 'Uzuk chiziq')}
                  className="py-2 px-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
                >
                  Uzuk
                </button>
                <button
                  type="button"
                  onClick={() => addLine('arrow', 'Ko‘rsatkich')}
                  className="py-2 px-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
                >
                  Strelka
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'templates' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-300">Tayyor shablonlar</h3>
            {DESIGN_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className="w-full text-left p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors space-y-2"
              >
                <div className="flex justify-center bg-slate-950/80 rounded-lg p-2 overflow-hidden">
                  <ArtboardPreview
                    width={tpl.width}
                    height={tpl.height}
                    background={tpl.background}
                    elements={tpl.elements}
                    maxWidth={220}
                    maxHeight={130}
                  />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white truncate">{tpl.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {tpl.category} · {tpl.width}×{tpl.height}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {activeTab === 'images' && (
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Qayta ishlanmoqda...' : 'Qurilmadan rasm yuklash'}
            </button>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              PNG, JPG yoki WebP (maks. 10 MB). Katta rasmlar xotirani tejash uchun avtomatik
              optimallashtiriladi.
            </p>
            {uploadError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="pt-3 border-t border-white/10 space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-300">Studiya kutubxonasi</h4>
              <div className="grid grid-cols-2 gap-2">
                {STUDIO_IMAGES.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => addImage(img.src, img.name)}
                    className="group rounded-xl overflow-hidden bg-slate-900 border border-white/10 hover:border-violet-500/50 text-left"
                  >
                    <div className="aspect-square overflow-hidden bg-slate-950">
                      <img
                        src={img.src}
                        alt={img.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-1.5 text-[11px] text-slate-300 truncate">{img.name}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'palettes' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-300">Ranglar palitrasi</h3>
            <p className="text-[11px] text-slate-400">
              Palitrani bosib artboard foniga qo‘llang yoki alohida rangni nusxalang.
            </p>
            {COLOR_PALETTES.map((pal) => (
              <div
                key={pal.id}
                className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{pal.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onCommitUpdate((prev) => ({
                        ...prev,
                        background: {
                          type: 'linear-gradient',
                          color: pal.gradient.from,
                          gradientFrom: pal.gradient.from,
                          gradientVia: pal.gradient.via,
                          gradientTo: pal.gradient.to,
                          gradientAngle: pal.gradient.angle,
                        },
                      }))
                    }
                    className="text-[11px] text-sky-300 hover:text-sky-200 font-medium whitespace-nowrap"
                  >
                    Fonga qo‘llash
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {pal.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      title={`${c} — tanlangan elementga qo‘llash`}
                      onClick={() => {
                        if (selectedIds.length === 0) return;
                        onCommitUpdate((prev) => ({
                          ...prev,
                          elements: prev.elements.map((el) =>
                            selectedIds.includes(el.id)
                              ? el.type === 'line'
                                ? { ...el, strokeColor: c }
                                : { ...el, fill: { type: 'solid', color: c } }
                              : el
                          ),
                        }));
                      }}
                      className="h-7 rounded-md border border-white/15 hover:scale-105 transition-transform"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'layers' && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-300 mb-2">
              Qatlamlar ({project.elements.length})
            </h3>
            {project.elements.length === 0 ? (
              <p className="text-xs text-slate-400">Hozircha elementlar yo‘q.</p>
            ) : (
              [...project.elements].reverse().map((el) => {
                const selected = selectedIds.includes(el.id);
                return (
                  <div
                    key={el.id}
                    onClick={() => onSelect([el.id])}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-violet-600/20 border-violet-500/40 text-white'
                        : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{el.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {el.type === 'text'
                          ? 'Matn'
                          : el.type === 'shape'
                          ? 'Shakl'
                          : el.type === 'image'
                          ? 'Rasm'
                          : 'Chiziq'}
                        {el.groupId ? ' · Guruh' : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onCommitUpdate((prev) => ({
                            ...prev,
                            elements: prev.elements.map((i) =>
                              i.id === el.id ? { ...i, locked: !i.locked } : i
                            ),
                          }));
                        }}
                        className="p-1 text-slate-400 hover:text-white"
                      >
                        <Lock className={`w-3.5 h-3.5 ${el.locked ? 'text-amber-300' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onCommitUpdate((prev) => ({
                            ...prev,
                            elements: prev.elements.map((i) =>
                              i.id === el.id ? { ...i, visible: !i.visible } : i
                            ),
                          }));
                        }}
                        className="p-1 text-slate-400 hover:text-white"
                      >
                        {el.visible ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-white mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                AI Dizayn Yordamchisi
              </h3>
              <p className="text-[11px] text-slate-400">
                {aiStatus.configured
                  ? `Serverda ulangan (${aiStatus.model})`
                  : 'Serverda AI API kaliti sozlanmagan'}
              </p>
            </div>

            {!aiStatus.configured && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 space-y-1.5 leading-relaxed">
                <div className="font-semibold">Haqiqiy AI ulanmagan</div>
                <p>
                  AI tavsiyalarini olish uchun server muhitida Gemini API kalitini sozlang. Ulanmagan
                  holatda soxta demo natijalar AI javobi sifatida ko‘rsatilmaydi.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900 border border-white/10">
              {(
                [
                  { id: 'template', label: 'Shablon' },
                  { id: 'ideas', label: 'G‘oyalar' },
                  { id: 'palettes', label: 'Ranglar' },
                  { id: 'copy', label: 'Matnlar' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAiMode(m.id)}
                  className={`py-1.5 text-[11px] font-medium rounded-md ${
                    aiMode === m.id ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleAiSubmit} className="space-y-2.5">
              <textarea
                rows={3}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Masalan: Kiber sport musobaqasi uchun neon uslubdagi Instagram posteri"
                className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiPrompt.trim()}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white text-xs font-semibold disabled:opacity-50"
              >
                {aiLoading ? 'AI tayyorlamoqda...' : 'AI bilan yaratish'}
              </button>
            </form>

            {aiError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
                {aiError}
              </div>
            )}

            {ideas.length > 0 && aiMode === 'ideas' && (
              <div className="space-y-2">
                {ideas.map((item, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                    <div className="text-xs font-semibold text-white">{item.title}</div>
                    <p className="text-[11px] text-slate-300">{item.concept}</p>
                    <p className="text-[11px] text-sky-300">{item.visualDirection}</p>
                  </div>
                ))}
              </div>
            )}

            {aiPalettes.length > 0 && aiMode === 'palettes' && (
              <div className="space-y-2">
                {aiPalettes.map((pal, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">{pal.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onCommitUpdate((prev) => ({
                            ...prev,
                            background: {
                              type: 'linear-gradient',
                              color: pal.gradientFrom,
                              gradientFrom: pal.gradientFrom,
                              gradientTo: pal.gradientTo,
                              gradientAngle: 135,
                            },
                          }))
                        }
                        className="text-[11px] text-sky-300 hover:underline"
                      >
                        Qo‘llash
                      </button>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {pal.colors.map((c, ci) => (
                        <div
                          key={ci}
                          className="h-6 rounded border border-white/10"
                          style={{ backgroundColor: c }}
                          title={c}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {aiCopy.length > 0 && aiMode === 'copy' && (
              <div className="space-y-2">
                {aiCopy.map((c, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                    <div className="text-xs font-bold text-white">{c.headline}</div>
                    <div className="text-[11px] text-slate-300">{c.subheadline}</div>
                    <button
                      type="button"
                      onClick={() =>
                        onAddElement({
                          id: createElementId('ai-txt'),
                          type: 'text',
                          name: 'AI Sarlavha',
                          x: 80,
                          y: 120,
                          width: Math.min(640, project.width - 160),
                          height: 120,
                          rotation: 0,
                          opacity: 1,
                          visible: true,
                          locked: false,
                          text: `${c.headline}\n${c.subheadline}`,
                          fontFamily: 'Outfit',
                          fontSize: 44,
                          fontWeight: 700,
                          lineHeight: 1.15,
                          textAlign: 'left',
                          fill: { type: 'solid', color: '#F8FAFC' },
                        })
                      }
                      className="text-[11px] text-violet-300 hover:text-violet-200 font-medium"
                    >
                      + Canvasga qo‘shish ({c.cta})
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
