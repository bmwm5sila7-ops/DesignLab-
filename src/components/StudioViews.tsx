import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  FileJson,
  FileUp,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Palette,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Type as TypeIcon,
} from 'lucide-react';
import {
  COLOR_PALETTES,
  DESIGN_TEMPLATES,
  FONT_LIBRARY,
  FORMAT_PRESETS,
  STUDIO_IMAGES,
} from '../data/presets';
import type { AiStatusResponse } from '../services/aiClient';
import type {
  ColorPalettePreset,
  DesignProject,
  DesignTemplate,
  FormatPreset,
  StudioSection,
  StudioSettings,
} from '../types/design';
import { compressImageToDataUrl, validateAndParseProjectJson } from '../utils/security';
import { ArtboardPreview } from './ArtboardPreview';
import { ExportModal } from './ExportModal';

interface StudioViewsProps {
  section: Exclude<StudioSection, 'editor'>;
  projects: DesignProject[];
  settings: StudioSettings;
  aiStatus: AiStatusResponse;
  draftAvailable: { project: DesignProject; savedAt: number } | null;
  onNavigate: (sec: StudioSection) => void;
  onCreateBlank: (preset: FormatPreset, customW?: number, customH?: number) => void;
  onOpenTemplate: (tpl: DesignTemplate) => void;
  onOpenProject: (proj: DesignProject) => void;
  onDeleteProject: (id: string) => void;
  onDuplicateProject: (proj: DesignProject) => void;
  onImportProject: (proj: DesignProject) => void;
  onCreateWithPalette: (pal: ColorPalettePreset) => void;
  onCreateWithFont: (fontFamily: string) => void;
  onCreateWithImage: (src: string, name: string, w?: number, h?: number) => void;
  onUpdateSettings: (next: StudioSettings) => void;
  onRestoreDraft: () => void;
  onDismissDraft: () => void;
}

export const StudioViews: React.FC<StudioViewsProps> = ({
  section,
  projects,
  settings,
  aiStatus,
  draftAvailable,
  onNavigate,
  onCreateBlank,
  onOpenTemplate,
  onOpenProject,
  onDeleteProject,
  onDuplicateProject,
  onImportProject,
  onCreateWithPalette,
  onCreateWithFont,
  onCreateWithImage,
  onUpdateSettings,
  onRestoreDraft,
  onDismissDraft,
}) => {
  const [tplCategory, setTplCategory] = useState<string>('Barchasi');
  const [projectSearch, setProjectSearch] = useState('');
  const [customW, setCustomW] = useState(1200);
  const [customH, setCustomH] = useState(900);
  const [importError, setImportError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [exportTarget, setExportTarget] = useState<DesignProject | null>(null);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = validateAndParseProjectJson(text);
      onImportProject(parsed);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'JSON import xatoligi.');
    }
  };

  const handleAssetImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const res = await compressImageToDataUrl(file);
      onCreateWithImage(res.dataUrl, file.name.slice(0, 32), res.width, res.height);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Rasm yuklashda xatolik.');
    }
  };

  // Library sub-navigation helper
  const LibrarySubNav = () => (
    <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-white/10 w-fit mb-8">
      {(
        [
          { id: 'palettes', label: 'Ranglar palitrasi' },
          { id: 'typography', label: 'Matn va shriftlar' },
          { id: 'assets', label: 'Rasm va shakllar' },
          { id: 'export', label: 'Eksport va yuklab olish' },
        ] as const
      ).map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onNavigate(tab.id)}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
            section === tab.id
              ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );

  if (section === 'home') {
    return (
      <div className="space-y-16 pb-20">
        {/* Auto-Save Draft Recovery Banner */}
        {draftAvailable && (
          <div className="rounded-2xl studio-glass p-4 flex flex-wrap items-center justify-between gap-4 border-violet-500/30">
            <div className="text-sm text-slate-200">
              <span className="font-semibold text-white">Avtomatik saqlangan qoralama topildi: </span>
              <span>{draftAvailable.project.name}</span>
              <span className="text-slate-400 mx-2">·</span>
              <span className="text-xs text-slate-400 font-mono-tabular">
                {new Date(draftAvailable.savedAt).toLocaleTimeString('uz-UZ')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRestoreDraft}
                className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap"
              >
                Tiklash
              </button>
              <button
                type="button"
                onClick={onDismissDraft}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium whitespace-nowrap"
              >
                Yopish
              </button>
            </div>
          </div>
        )}

        {/* Futuristic Hero Split */}
        <section className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6 py-4">
            <p className="text-xs font-medium text-sky-400 tracking-wide">
              Kreativ grafik laboratoriya · Banner, poster va ijtimoiy tarmoq maketlari
            </p>
            <h1
              className="text-4xl sm:text-5xl xl:text-[56px] font-extrabold tracking-tight text-white leading-[1.06]"
              style={{ textWrap: 'balance' }}
            >
              G‘oyalarni daqiqalar ichida{' '}
              <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-pink-400 bg-clip-text text-transparent">
                yorqin dizaynga
              </span>{' '}
              aylantiring
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              DesignLab — qatlamli grafik muharrir, tayyor zamonaviy shablonlar, gradient
              palitralar va HD PNG/SVG/JSON eksport tizimiga ega to‘liq dizayn studiyasi.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 hover:brightness-110 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-violet-600/25 transition-all whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Yangi dizayn yaratish
              </button>
              <button
                type="button"
                onClick={() => onNavigate('templates')}
                className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Tayyor shablonlar
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-white/10 bg-[#0D1120] min-h-[320px] lg:min-h-[420px]">
            <img
              src="/src/assets/images/hero_studio_3d_1796986111197.jpg"
              alt="DesignLab 3D kreativ studiya sahnasi"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070911]/85 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3">
              <div className="studio-glass px-4 py-2.5 rounded-xl">
                <div className="text-xs font-semibold text-white">Interaktiv qatlamli muharrir</div>
                <div className="text-[11px] text-slate-300 font-mono-tabular">
                  PNG 3x HD · Vektor SVG · JSON
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenTemplate(DESIGN_TEMPLATES[0])}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-xs font-semibold text-white whitespace-nowrap"
              >
                Namuna maketni ochish
              </button>
            </div>
          </div>
        </section>

        {/* Format Quick Start Strip */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Tezkor format tanlash</h2>
              <p className="text-sm text-slate-400">
                Bo‘sh artboard oching va bir bosishda o‘lchamga mos muharrirga o‘ting.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap"
            >
              Barcha o‘lchamlar
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {FORMAT_PRESETS.filter((f) => f.id !== 'custom').map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => onCreateBlank(fmt)}
                className="group text-left p-4 rounded-2xl studio-glass-subtle hover:border-violet-500/40 hover:bg-white/[0.06] transition-all space-y-3"
              >
                <div className="h-12 flex items-center justify-start">
                  <div
                    className="rounded-md border border-violet-400/40 bg-gradient-to-br from-violet-500/20 to-sky-500/20 group-hover:border-sky-400/70 transition-colors"
                    style={{
                      width: Math.max(20, Math.round((fmt.width / Math.max(fmt.width, fmt.height)) * 42)),
                      height: Math.max(18, Math.round((fmt.height / Math.max(fmt.width, fmt.height)) * 42)),
                    }}
                  />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white truncate">{fmt.name}</div>
                  <div className="text-xs font-mono-tabular text-slate-400 mt-0.5">
                    {fmt.width}×{fmt.height}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Featured Templates */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Tanlangan shablonlar</h2>
              <p className="text-sm text-slate-400">
                Har bir shablon qatlamlar bo‘yicha to‘liq tahrirlanadi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap"
            >
              Hammasini ko‘rish
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {DESIGN_TEMPLATES.slice(0, 3).map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-2xl studio-glass-subtle p-4 flex flex-col justify-between gap-4 hover:border-white/20 transition-colors"
              >
                <div className="h-52 rounded-xl bg-[#060811] flex items-center justify-center p-3 overflow-hidden">
                  <ArtboardPreview
                    width={tpl.width}
                    height={tpl.height}
                    background={tpl.background}
                    elements={tpl.elements}
                    maxWidth={300}
                    maxHeight={185}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">{tpl.name}</h3>
                    <p className="text-xs text-slate-400 font-mono-tabular">
                      {tpl.category} · {tpl.width}×{tpl.height}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTemplate(tpl)}
                    className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Tahrirlash
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Studio Capabilities Directory (Direct links to all 9 sections) */}
        <section className="space-y-5">
          <h2 className="text-xl font-bold text-white">Studiya bo‘limlari</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                {
                  id: 'palettes',
                  title: 'Ranglar palitrasi',
                  desc: 'Neon, editorial va gradient kombinatsiyalar',
                  Icon: Palette,
                },
                {
                  id: 'typography',
                  title: 'Matn va shriftlar',
                  desc: 'Displey, serif va texnik shrift kutubxonasi',
                  Icon: TypeIcon,
                },
                {
                  id: 'assets',
                  title: 'Rasm va shakllar',
                  desc: '3D studiya rasmlari va vektor figuralar',
                  Icon: ImageIcon,
                },
                {
                  id: 'export',
                  title: 'Eksport va yuklab olish',
                  desc: 'HD PNG, vektor SVG va JSON loyiha eksporti',
                  Icon: Download,
                },
              ] as const
            ).map(({ id, title, desc, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="text-left p-5 rounded-2xl studio-glass-subtle hover:border-violet-500/35 hover:bg-white/[0.05] transition-all space-y-2.5"
              >
                <Icon className="w-5 h-5 text-violet-400" />
                <div className="text-sm font-semibold text-white">{title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (section === 'create') {
    return (
      <div className="space-y-8 pb-16">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Yangi dizayn yaratish</h1>
          <p className="text-sm text-slate-400 mt-1">
            Tayyor formatlardan birini tanlang yoki maxsus o‘lcham kiriting.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FORMAT_PRESETS.filter((f) => f.id !== 'custom').map((fmt) => (
            <button
              key={fmt.id}
              type="button"
              onClick={() => onCreateBlank(fmt)}
              className="text-left p-5 rounded-2xl studio-glass-subtle hover:border-violet-500/45 hover:bg-white/[0.06] transition-all flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-base font-semibold text-white">{fmt.name}</div>
                <p className="text-xs text-slate-400">{fmt.description}</p>
                <div className="text-xs font-mono-tabular text-sky-300 pt-1">
                  {fmt.width} × {fmt.height} px · {fmt.aspectLabel}
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5 text-violet-300" />
              </div>
            </button>
          ))}
        </div>

        {/* Custom Size Card */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const customPreset = FORMAT_PRESETS.find((f) => f.id === 'custom')!;
            onCreateBlank(
              customPreset,
              Math.max(200, Math.min(4000, customW)),
              Math.max(200, Math.min(4000, customH))
            );
          }}
          className="p-6 rounded-2xl studio-glass max-w-xl space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-white">Maxsus o‘lcham</h2>
            <p className="text-xs text-slate-400">200 px dan 4000 px gacha istalgan artboard.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs text-slate-300 block">Kenglik (px)</span>
              <input
                type="number"
                min={200}
                max={4000}
                value={customW}
                onChange={(e) => setCustomW(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono-tabular text-white outline-none focus:border-violet-500"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs text-slate-300 block">Balandlik (px)</span>
              <input
                type="number"
                min={200}
                max={4000}
                value={customH}
                onChange={(e) => setCustomH(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono-tabular text-white outline-none focus:border-violet-500"
              />
            </label>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:brightness-110 text-white text-sm font-semibold"
          >
            Bo‘sh artboard ochish
          </button>
        </form>
      </div>
    );
  }

  if (section === 'templates') {
    const categories = ['Barchasi', ...Array.from(new Set(DESIGN_TEMPLATES.map((t) => t.category)))];
    const filtered =
      tplCategory === 'Barchasi'
        ? DESIGN_TEMPLATES
        : DESIGN_TEMPLATES.filter((t) => t.category === tplCategory);

    return (
      <div className="space-y-8 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Tayyor shablonlar</h1>
            <p className="text-sm text-slate-400 mt-1">
              Shablonni oching va matn, rang, rasm hamda qatlamlarni o‘zingizga moslang.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900 border border-white/10">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTplCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  tplCategory === cat ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl studio-glass-subtle p-4 flex flex-col justify-between gap-4 hover:border-violet-500/40 transition-colors"
            >
              <div className="h-60 rounded-xl bg-[#060811] flex items-center justify-center p-3 overflow-hidden">
                <ArtboardPreview
                  width={tpl.width}
                  height={tpl.height}
                  background={tpl.background}
                  elements={tpl.elements}
                  maxWidth={300}
                  maxHeight={215}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate">{tpl.name}</h3>
                  <p className="text-xs text-slate-400 font-mono-tabular">
                    {tpl.category} · {tpl.width}×{tpl.height}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTemplate(tpl)}
                  className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Muharrirda ochish
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'projects') {
    const filtered = projects.filter((p) =>
      p.name.toLowerCase().includes(projectSearch.trim().toLowerCase())
    );

    return (
      <div className="space-y-8 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Mening loyihalarim</h1>
            <p className="text-sm text-slate-400 mt-1">
              Loyihalar brauzeringiz xotirasida (IndexedDB) saqlanadi va JSON orqali ulashiladi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleJsonUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 inline-flex items-center gap-2 whitespace-nowrap"
            >
              <FileUp className="w-4 h-4 text-sky-400" />
              JSON import qilish
            </button>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Yangi loyiha
            </button>
          </div>
        </div>

        {importError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
            {importError}
          </div>
        )}

        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={projectSearch}
            onChange={(e) => setProjectSearch(e.target.value)}
            placeholder="Loyiha nomi bo‘yicha qidirish..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900/90 border border-white/10 text-xs text-white placeholder:text-slate-500 outline-none focus:border-violet-500"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 rounded-2xl studio-glass-subtle text-center space-y-4">
            <FolderOpen className="w-10 h-10 text-slate-500 mx-auto" />
            <div className="text-base font-semibold text-white">Hozircha saqlangan loyihalar yo‘q</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Yangi dizayn yarating yoki tayyor shablonlardan birini ochib tahrirlang.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
            >
              Birinchi dizaynni yaratish
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((proj) => (
              <div
                key={proj.id}
                className="rounded-2xl studio-glass-subtle p-4 flex flex-col justify-between gap-4"
              >
                <div
                  onClick={() => onOpenProject(proj)}
                  className="h-52 rounded-xl bg-[#060811] flex items-center justify-center p-3 overflow-hidden cursor-pointer hover:ring-1 hover:ring-violet-500/50 transition-all"
                >
                  <ArtboardPreview
                    width={proj.width}
                    height={proj.height}
                    background={proj.background}
                    elements={proj.elements}
                    maxWidth={290}
                    maxHeight={185}
                  />
                </div>
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white truncate">{proj.name}</h3>
                    <p className="text-xs text-slate-400 font-mono-tabular">
                      {proj.width}×{proj.height} · {new Date(proj.updatedAt).toLocaleDateString('uz-UZ')}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Ochish
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Eksport"
                        onClick={() => setExportTarget(proj)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Nusxalash"
                        onClick={() => onDuplicateProject(proj)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="O‘chirish"
                        onClick={() => onDeleteProject(proj.id)}
                        className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {exportTarget && (
          <ExportModal
            project={exportTarget}
            defaultScale={settings.defaultExportScale}
            onClose={() => setExportTarget(null)}
          />
        )}
      </div>
    );
  }

  if (section === 'palettes') {
    return (
      <div className="space-y-6 pb-16">
        <LibrarySubNav />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Ranglar palitrasi</h1>
          <p className="text-sm text-slate-400 mt-1">
            Tayyor futuristik ranglar uyg‘unligi va gradientlar to‘plami.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {COLOR_PALETTES.map((pal) => (
            <div key={pal.id} className="rounded-2xl studio-glass-subtle p-5 space-y-4">
              <div
                className="h-24 rounded-xl border border-white/10"
                style={{
                  background: `linear-gradient(${pal.gradient.angle}deg, ${pal.gradient.from}, ${
                    pal.gradient.via ? `${pal.gradient.via}, ` : ''
                  }${pal.gradient.to})`,
                }}
              />
              <div>
                <h3 className="text-base font-semibold text-white">{pal.name}</h3>
                <p className="text-xs text-slate-400">{pal.mood}</p>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {pal.colors.map((hex) => (
                  <div key={hex} className="space-y-1 text-center">
                    <div
                      className="h-9 rounded-lg border border-white/15"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-[10px] font-mono-tabular text-slate-400 block">
                      {hex}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onCreateWithPalette(pal)}
                className="w-full py-2 rounded-xl bg-white/5 hover:bg-violet-600/25 border border-white/10 text-xs font-semibold text-white transition-colors"
              >
                Shu palitra bilan dizayn boshlash
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'typography') {
    return (
      <div className="space-y-6 pb-16">
        <LibrarySubNav />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Matn va shriftlar kutubxonasi</h1>
          <p className="text-sm text-slate-400 mt-1">
            Banner, poster va reklama matnlari uchun sinovdan o‘tgan shrift juftliklari.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {FONT_LIBRARY.map((font) => (
            <div
              key={font.family}
              className="rounded-2xl studio-glass-subtle p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-sky-400">{font.label}</span>
                  <span>{font.category}</span>
                </div>
                <p
                  className="text-2xl text-white leading-snug"
                  style={{ fontFamily: `"${font.family}", sans-serif` }}
                >
                  {font.sample}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <span className="text-xs font-mono-tabular text-slate-400">
                  Vaznlar: {font.weights.join(', ')}
                </span>
                <button
                  type="button"
                  onClick={() => onCreateWithFont(font.family)}
                  className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap"
                >
                  Muharrirda sinash
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'assets') {
    return (
      <div className="space-y-6 pb-16">
        <LibrarySubNav />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Rasm va shakllar</h1>
            <p className="text-sm text-slate-400 mt-1">
              Studiya kutubxonasidagi 3D tasvirlardan foydalaning yoki o‘z rasmingizni yuklang.
            </p>
          </div>
          <div>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAssetImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap"
            >
              <FileUp className="w-4 h-4" />
              Yangi rasm yuklab dizayn boshlash
            </button>
          </div>
        </div>

        {uploadError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
            {uploadError}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STUDIO_IMAGES.map((img) => (
            <div
              key={img.id}
              className="rounded-2xl studio-glass-subtle overflow-hidden flex flex-col justify-between"
            >
              <div className="aspect-[4/3] bg-slate-950 overflow-hidden">
                <img
                  src={img.src}
                  alt={img.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">{img.name}</h3>
                  <p className="text-xs text-slate-400">
                    {img.category} · {img.aspect}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCreateWithImage(img.src, img.name)}
                  className="w-full py-2 rounded-lg bg-white/5 hover:bg-violet-600 text-xs font-semibold text-white transition-colors"
                >
                  Muharrirda ochish
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'export') {
    return (
      <div className="space-y-6 pb-16">
        <LibrarySubNav />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Eksport va yuklab olish</h1>
          <p className="text-sm text-slate-400 mt-1">
            Saqlangan loyihalaringizni HD PNG, vektor SVG yoki JSON shaklida yuklab oling.
          </p>
        </div>

        {projects.length === 0 ? (
          <div className="p-10 rounded-2xl studio-glass-subtle text-center space-y-3">
            <Layers className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-semibold text-white">Eksport qilish uchun loyiha tanlang</div>
            <p className="text-xs text-slate-400">
              Avval dizayn yarating va saqlang yoki shablondan ochib eksport qiling.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold"
            >
              Shablonlarni ko‘rish
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((proj) => (
              <div key={proj.id} className="rounded-2xl studio-glass-subtle p-4 space-y-4">
                <div className="h-44 rounded-xl bg-[#060811] flex items-center justify-center p-3">
                  <ArtboardPreview
                    width={proj.width}
                    height={proj.height}
                    background={proj.background}
                    elements={proj.elements}
                    maxWidth={260}
                    maxHeight={160}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{proj.name}</div>
                    <div className="text-xs font-mono-tabular text-slate-400">
                      {proj.width}×{proj.height}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExportTarget(proj)}
                    className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Yuklab olish
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {exportTarget && (
          <ExportModal
            project={exportTarget}
            defaultScale={settings.defaultExportScale}
            onClose={() => setExportTarget(null)}
          />
        )}
      </div>
    );
  }

  // Settings view
  return (
    <div className="space-y-8 pb-16 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Sozlamalar</h1>
        <p className="text-sm text-slate-400 mt-1">
          Muharrir kataklari, avtomatik saqlash va standart eksport sifatini boshqaring.
        </p>
      </div>

      <div className="rounded-2xl studio-glass p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-white">Katak (Grid) ko‘rsatish</div>
            <div className="text-xs text-slate-400">Artboard ustida yordamchi katak chiziqlari</div>
          </div>
          <input
            type="checkbox"
            checked={settings.gridEnabled}
            onChange={(e) => onUpdateSettings({ ...settings, gridEnabled: e.target.checked })}
            className="w-5 h-5 accent-violet-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/10">
          <div>
            <div className="text-sm font-semibold text-white">Katakka yopishtirish (Snap)</div>
            <div className="text-xs text-slate-400">Sudraganda elementlarni aniq qadamga tekislash</div>
          </div>
          <input
            type="checkbox"
            checked={settings.snapToGrid}
            onChange={(e) => onUpdateSettings({ ...settings, snapToGrid: e.target.checked })}
            className="w-5 h-5 accent-violet-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/10">
          <div>
            <div className="text-sm font-semibold text-white">Katak o‘lchami (px)</div>
            <div className="text-xs text-slate-400">Tekislash qadami kattaligi</div>
          </div>
          <select
            value={settings.gridSize}
            onChange={(e) => onUpdateSettings({ ...settings, gridSize: Number(e.target.value) })}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs font-mono-tabular text-white"
          >
            <option value={10}>10 px</option>
            <option value={20}>20 px</option>
            <option value={40}>40 px</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/10">
          <div>
            <div className="text-sm font-semibold text-white">Avtomatik saqlash</div>
            <div className="text-xs text-slate-400">Ish jarayonida qoralamani saqlab borish</div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSaveEnabled}
            onChange={(e) => onUpdateSettings({ ...settings, autoSaveEnabled: e.target.checked })}
            className="w-5 h-5 accent-violet-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/10">
          <div>
            <div className="text-sm font-semibold text-white">Standart PNG eksport sifati</div>
            <div className="text-xs text-slate-400">Yuklab olishdagi piksellar zichligi</div>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-white/10">
            {([1, 2, 3] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, defaultExportScale: s })}
                className={`px-3 py-1 rounded text-xs font-mono-tabular ${
                  settings.defaultExportScale === s
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Honest AI Backend Status */}
      <div className="rounded-2xl studio-glass-subtle p-6 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Sparkles className="w-4 h-4 text-violet-400" />
          <span>AI xizmat qatlami holati</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {aiStatus.configured
            ? `Serverda Gemini AI xizmati faol (${aiStatus.model}). API kaliti faqat server muhitida saqlanadi.`
            : 'Server muhitida GEMINI_API_KEY sozlanmagan. Muharrir va eksport to‘liq ishlaydi; AI bo‘limi esa kalit ulanganidan so‘ng faollashadi.'}
        </p>
      </div>
    </div>
  );
};
