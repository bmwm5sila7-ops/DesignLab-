import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { DesignEditorWorkspace } from './components/DesignEditorWorkspace';
import { StudioViews } from './components/StudioViews';
import { FORMAT_PRESETS } from './data/presets';
import { fetchAiStatus, type AiStatusResponse } from './services/aiClient';
import type {
  ColorPalettePreset,
  DesignProject,
  DesignTemplate,
  FormatPreset,
  StudioSection,
  StudioSettings,
} from './types/design';
import { createElementId } from './utils/canvasMath';
import {
  clearAutoDraft,
  deleteProjectFromStorage,
  loadAllProjects,
  loadAutoDraft,
  loadSettings,
  saveProjectToStorage,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [section, setSection] = useState<StudioSection>('home');
  const [projects, setProjects] = useState<DesignProject[]>([]);
  const [activeProject, setActiveProject] = useState<DesignProject | null>(null);
  const [settings, setSettings] = useState<StudioSettings>(() => loadSettings());
  const [aiStatus, setAiStatus] = useState<AiStatusResponse>({
    configured: false,
    model: null,
  });
  const [draftAvailable, setDraftAvailable] = useState<{
    project: DesignProject;
    savedAt: number;
  } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    loadAllProjects().then(setProjects);
    loadAutoDraft().then((draft) => {
      if (draft?.project) setDraftAvailable(draft);
    });
    fetchAiStatus().then(setAiStatus);
  }, []);

  const handleUpdateSettings = (next: StudioSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const openEditorWithProject = (proj: DesignProject) => {
    setActiveProject(proj);
    setSection('editor');
    setMobileMenuOpen(false);
  };

  const handleCreateBlank = (preset: FormatPreset, customW?: number, customH?: number) => {
    const now = Date.now();
    const w = customW ?? preset.width;
    const h = customH ?? preset.height;
    const proj: DesignProject = {
      id: `proj-${now.toString(36)}`,
      name: `${preset.name} — Yangi`,
      formatId: preset.id,
      width: w,
      height: h,
      background: {
        type: 'linear-gradient',
        color: '#0B0F1E',
        gradientFrom: '#0B0F1E',
        gradientVia: '#1E143B',
        gradientTo: '#0D1E3C',
        gradientAngle: 135,
      },
      elements: [
        {
          id: createElementId('txt'),
          type: 'text',
          name: 'Sarlavha',
          x: Math.round(w * 0.1),
          y: Math.round(h * 0.42),
          width: Math.round(w * 0.8),
          height: 120,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'DesignLab Yangi Maket',
          fontFamily: 'Outfit',
          fontSize: Math.max(36, Math.round(Math.min(w, h) * 0.065)),
          fontWeight: 800,
          lineHeight: 1.1,
          textAlign: 'center',
          fill: { type: 'solid', color: '#F8FAFC' },
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    openEditorWithProject(proj);
  };

  const handleOpenTemplate = (tpl: DesignTemplate) => {
    const now = Date.now();
    const proj: DesignProject = {
      id: `proj-${now.toString(36)}`,
      name: tpl.name,
      formatId: tpl.formatId,
      width: tpl.width,
      height: tpl.height,
      background: { ...tpl.background },
      elements: tpl.elements.map((el) => ({ ...el, id: createElementId('el') })),
      createdAt: now,
      updatedAt: now,
    };
    openEditorWithProject(proj);
  };

  const handleSaveProject = async (proj: DesignProject) => {
    await saveProjectToStorage(proj);
    const all = await loadAllProjects();
    setProjects(all);
    setActiveProject(proj);
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProjectFromStorage(id);
    setProjects(await loadAllProjects());
  };

  const handleDuplicateProject = async (proj: DesignProject) => {
    const now = Date.now();
    const copy: DesignProject = {
      ...proj,
      id: `proj-${now.toString(36)}`,
      name: `${proj.name} (nusxa)`,
      createdAt: now,
      updatedAt: now,
    };
    await saveProjectToStorage(copy);
    setProjects(await loadAllProjects());
  };

  const handleImportProject = async (proj: DesignProject) => {
    await saveProjectToStorage(proj);
    setProjects(await loadAllProjects());
    openEditorWithProject(proj);
  };

  const handleCreateWithPalette = (pal: ColorPalettePreset) => {
    const now = Date.now();
    const proj: DesignProject = {
      id: `proj-${now.toString(36)}`,
      name: `${pal.name} dizayni`,
      formatId: 'instagram-post',
      width: 1080,
      height: 1080,
      background: {
        type: 'linear-gradient',
        color: pal.gradient.from,
        gradientFrom: pal.gradient.from,
        gradientVia: pal.gradient.via,
        gradientTo: pal.gradient.to,
        gradientAngle: pal.gradient.angle,
      },
      elements: [
        {
          id: createElementId('shp'),
          type: 'shape',
          name: 'Dekorativ doira',
          x: 290,
          y: 260,
          width: 500,
          height: 500,
          rotation: 0,
          opacity: 0.35,
          visible: true,
          locked: false,
          shape: 'circle',
          fill: {
            type: 'linear-gradient',
            color: pal.colors[2],
            gradientFrom: pal.colors[2],
            gradientTo: pal.colors[3],
            gradientAngle: 135,
          },
        },
        {
          id: createElementId('txt'),
          type: 'text',
          name: 'Asosiy sarlavha',
          x: 110,
          y: 440,
          width: 860,
          height: 180,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: pal.name,
          fontFamily: 'Outfit',
          fontSize: 82,
          fontWeight: 800,
          textAlign: 'center',
          fill: { type: 'solid', color: pal.colors[4] },
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    openEditorWithProject(proj);
  };

  const handleCreateWithFont = (fontFamily: string) => {
    const now = Date.now();
    const proj: DesignProject = {
      id: `proj-${now.toString(36)}`,
      name: `${fontFamily} Tipografika`,
      formatId: 'instagram-post',
      width: 1080,
      height: 1080,
      background: {
        type: 'linear-gradient',
        color: '#090B15',
        gradientFrom: '#090B15',
        gradientTo: '#1A1336',
        gradientAngle: 145,
      },
      elements: [
        {
          id: createElementId('txt'),
          type: 'text',
          name: 'Tipografiya namunasi',
          x: 100,
          y: 400,
          width: 880,
          height: 240,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Kreativ Tipografiya',
          fontFamily,
          fontSize: 88,
          fontWeight: 700,
          lineHeight: 1.1,
          textAlign: 'center',
          fill: { type: 'solid', color: '#F8FAFC' },
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    openEditorWithProject(proj);
  };

  const handleCreateWithImage = (src: string, name: string, naturalW = 640, naturalH = 480) => {
    const now = Date.now();
    const fmt = FORMAT_PRESETS[0];
    const scale = Math.min(720 / naturalW, 720 / naturalH, 1);
    const w = Math.round(naturalW * scale);
    const h = Math.round(naturalH * scale);
    const proj: DesignProject = {
      id: `proj-${now.toString(36)}`,
      name: `${name} Maketi`,
      formatId: fmt.id,
      width: fmt.width,
      height: fmt.height,
      background: {
        type: 'linear-gradient',
        color: '#070911',
        gradientFrom: '#070911',
        gradientTo: '#171430',
        gradientAngle: 135,
      },
      elements: [
        {
          id: createElementId('img'),
          type: 'image',
          name,
          x: Math.round((fmt.width - w) / 2),
          y: Math.round((fmt.height - h) / 2),
          width: w,
          height: h,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: 24,
          src,
          objectFit: 'cover',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    openEditorWithProject(proj);
  };

  if (section === 'editor' && activeProject) {
    return (
      <DesignEditorWorkspace
        initialProject={activeProject}
        settings={settings}
        aiStatus={aiStatus}
        onUpdateSettings={handleUpdateSettings}
        onSaveProject={handleSaveProject}
        onBackHome={() => {
          loadAllProjects().then(setProjects);
          setSection('home');
        }}
      />
    );
  }

  const navItems: { id: StudioSection; label: string }[] = [
    { id: 'home', label: 'Bosh sahifa' },
    { id: 'templates', label: 'Shablonlar' },
    { id: 'projects', label: 'Loyihalarim' },
    { id: 'palettes', label: 'Kutubxona' },
    { id: 'settings', label: 'Sozlamalar' },
  ];

  const isLibraryActive =
    section === 'palettes' ||
    section === 'typography' ||
    section === 'assets' ||
    section === 'export';

  return (
    <div className="min-h-screen bg-[#070911] text-slate-100 relative overflow-x-hidden">
      {/* Subtle Ambient Laboratory Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-24 w-[520px] h-[520px] rounded-full bg-violet-700/12 blur-[140px]" />
        <div className="absolute top-1/3 -right-32 w-[480px] h-[480px] rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute -bottom-32 left-1/3 w-[440px] h-[440px] rounded-full bg-pink-600/8 blur-[140px]" />
      </div>

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070911]/85 backdrop-blur-xl">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setSection('home')}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            DesignLab
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active =
                item.id === 'palettes' ? isLibraryActive : section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-white border-violet-400'
                      : 'text-slate-400 border-transparent hover:text-white hover:border-white/30'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSection('create')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:brightness-110 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all"
            >
              Yangi dizayn
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menyuni ochish"
              className="md:hidden p-2 rounded-lg bg-white/5 text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden px-5 py-3 border-t border-white/10 bg-[#0A0D19] flex flex-col gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className="text-left py-2 text-sm font-medium text-slate-200 hover:text-white"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 pt-10">
        <StudioViews
          section={section === 'editor' ? 'home' : section}
          projects={projects}
          settings={settings}
          aiStatus={aiStatus}
          draftAvailable={draftAvailable}
          onNavigate={setSection}
          onCreateBlank={handleCreateBlank}
          onOpenTemplate={handleOpenTemplate}
          onOpenProject={openEditorWithProject}
          onDeleteProject={handleDeleteProject}
          onDuplicateProject={handleDuplicateProject}
          onImportProject={handleImportProject}
          onCreateWithPalette={handleCreateWithPalette}
          onCreateWithFont={handleCreateWithFont}
          onCreateWithImage={handleCreateWithImage}
          onUpdateSettings={handleUpdateSettings}
          onRestoreDraft={() => {
            if (draftAvailable) {
              openEditorWithProject(draftAvailable.project);
              setDraftAvailable(null);
            }
          }}
          onDismissDraft={() => {
            clearAutoDraft();
            setDraftAvailable(null);
          }}
        />
      </main>

      <footer className="relative z-10 border-t border-white/10 py-8 mt-12">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>DesignLab Kreativ Dizayn Studiyasi</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setSection('templates')} className="hover:text-slate-300">
              Shablonlar
            </button>
            <button type="button" onClick={() => setSection('export')} className="hover:text-slate-300">
              Eksport
            </button>
            <button type="button" onClick={() => setSection('settings')} className="hover:text-slate-300">
              Sozlamalar
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
