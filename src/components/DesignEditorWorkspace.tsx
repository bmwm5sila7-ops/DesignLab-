import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FileUp,
  Grid3X3,
  Layers,
  Magnet,
  Maximize2,
  Plus,
  Redo2,
  Save,
  SlidersHorizontal,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FORMAT_PRESETS } from '../data/presets';
import { useEditorHistory } from '../hooks/useEditorHistory';
import type { AiStatusResponse } from '../services/aiClient';
import type {
  DesignElement,
  DesignProject,
  DesignTemplate,
  FormatPresetId,
  StudioSettings,
} from '../types/design';
import { createElementId, repositionElementsForFormat } from '../utils/canvasMath';
import { validateAndParseProjectJson } from '../utils/security';
import { saveAutoDraft } from '../utils/storage';
import { EditorCanvas } from './EditorCanvas';
import { EditorInspector } from './EditorInspector';
import { EditorLeftSidebar, type LeftToolTab } from './EditorLeftSidebar';
import { ExportModal } from './ExportModal';

interface DesignEditorWorkspaceProps {
  initialProject: DesignProject;
  settings: StudioSettings;
  aiStatus: AiStatusResponse;
  onUpdateSettings: (next: StudioSettings) => void;
  onSaveProject: (project: DesignProject) => Promise<void>;
  onBackHome: () => void;
}

export const DesignEditorWorkspace: React.FC<DesignEditorWorkspaceProps> = ({
  initialProject,
  settings,
  aiStatus,
  onUpdateSettings,
  onSaveProject,
  onBackHome,
}) => {
  const {
    project,
    canUndo,
    canRedo,
    loadProject,
    commitChange,
    previewChange,
    commitFromSnapshot,
    undo,
    redo,
  } = useEditorHistory(initialProject);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [zoom, setZoom] = useState<number>(() => {
    const availW = typeof window !== 'undefined' ? window.innerWidth - 680 : 720;
    const availH = typeof window !== 'undefined' ? window.innerHeight - 180 : 600;
    const fit = Math.min(availW / initialProject.width, availH / initialProject.height, 0.9);
    return Math.max(0.2, Math.min(1, Number(fit.toFixed(2))));
  });
  const [leftTab, setLeftTab] = useState<LeftToolTab>('elements');
  const [showExport, setShowExport] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [showCustomSize, setShowCustomSize] = useState(false);
  const [customW, setCustomW] = useState(project.width);
  const [customH, setCustomH] = useState(project.height);
  const [mobileDrawer, setMobileDrawer] = useState<'tools' | 'inspector' | null>(null);

  const jsonInputRef = useRef<HTMLInputElement>(null);

  // Sync if caller switches projects
  useEffect(() => {
    loadProject(initialProject);
    setSelectedIds([]);
    setCustomW(initialProject.width);
    setCustomH(initialProject.height);
  }, [initialProject.id, loadProject]);

  // Auto-save draft
  useEffect(() => {
    if (!settings.autoSaveEnabled) return;
    const timer = setTimeout(() => {
      saveAutoDraft(project);
    }, settings.autoSaveIntervalSec * 1000);
    return () => clearTimeout(timer);
  }, [project, settings.autoSaveEnabled, settings.autoSaveIntervalSec]);

  const handleDuplicate = () => {
    if (selectedIds.length === 0) return;
    const copies: DesignElement[] = [];
    const newIds: string[] = [];
    for (const el of project.elements) {
      if (!selectedIds.includes(el.id)) continue;
      const copyId = createElementId('dup');
      copies.push({
        ...el,
        id: copyId,
        name: `${el.name} (nusxa)`,
        x: el.x + 28,
        y: el.y + 28,
        groupId: undefined,
      });
      newIds.push(copyId);
    }
    commitChange((prev) => ({
      ...prev,
      elements: [...prev.elements, ...copies],
    }));
    setSelectedIds(newIds);
  };

  const handleDelete = () => {
    if (selectedIds.length === 0) return;
    commitChange((prev) => ({
      ...prev,
      elements: prev.elements.filter((el) => !selectedIds.includes(el.id)),
    }));
    setSelectedIds([]);
  };

  const handleGroupToggle = () => {
    if (selectedIds.length === 0) return;
    const selected = project.elements.filter((e) => selectedIds.includes(e.id));
    const hasGroup = selected.some((e) => Boolean(e.groupId));
    if (hasGroup) {
      const groupIds = new Set(selected.map((e) => e.groupId).filter(Boolean));
      commitChange((prev) => ({
        ...prev,
        elements: prev.elements.map((e) =>
          e.groupId && groupIds.has(e.groupId) ? { ...e, groupId: undefined } : e
        ),
      }));
    } else if (selected.length > 1) {
      const newGroupId = createElementId('grp');
      commitChange((prev) => ({
        ...prev,
        elements: prev.elements.map((e) =>
          selectedIds.includes(e.id) ? { ...e, groupId: newGroupId } : e
        ),
      }));
    }
  };

  const handleReorderLayer = (id: string, dir: 'up' | 'down' | 'front' | 'back') => {
    commitChange((prev) => {
      const idx = prev.elements.findIndex((e) => e.id === id);
      if (idx === -1) return prev;
      const copy = [...prev.elements];
      const [item] = copy.splice(idx, 1);
      if (dir === 'up') copy.splice(Math.min(copy.length, idx + 1), 0, item);
      else if (dir === 'down') copy.splice(Math.max(0, idx - 1), 0, item);
      else if (dir === 'front') copy.push(item);
      else copy.unshift(item);
      return { ...prev, elements: copy };
    });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicate();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          handleDelete();
        }
      } else if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) &&
        selectedIds.length > 0
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 2;
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
        const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
        commitChange((prev) => ({
          ...prev,
          elements: prev.elements.map((el) =>
            selectedIds.includes(el.id) && !el.locked
              ? { ...el, x: el.x + dx, y: el.y + dy }
              : el
          ),
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIds, undo, redo, project]);

  const handleFormatChange = (formatId: FormatPresetId) => {
    if (formatId === 'custom') {
      setShowCustomSize(true);
      return;
    }
    const preset = FORMAT_PRESETS.find((f) => f.id === formatId);
    if (!preset) return;
    setShowCustomSize(false);
    commitChange((prev) => ({
      ...prev,
      formatId: preset.id,
      width: preset.width,
      height: preset.height,
      elements: repositionElementsForFormat(
        prev.elements,
        prev.width,
        prev.height,
        preset.width,
        preset.height
      ),
    }));
    setCustomW(preset.width);
    setCustomH(preset.height);
  };

  const applyCustomFormat = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(200, Math.min(4000, Math.round(customW)));
    const h = Math.max(200, Math.min(4000, Math.round(customH)));
    commitChange((prev) => ({
      ...prev,
      formatId: 'custom',
      width: w,
      height: h,
      elements: repositionElementsForFormat(prev.elements, prev.width, prev.height, w, h),
    }));
    setShowCustomSize(false);
  };

  const handleApplyTemplate = (tpl: DesignTemplate) => {
    const cloned = tpl.elements.map((el) => ({ ...el, id: createElementId('tpl') }));
    commitChange((prev) => ({
      ...prev,
      name: tpl.name,
      formatId: tpl.formatId,
      width: tpl.width,
      height: tpl.height,
      background: { ...tpl.background },
      elements: cloned,
    }));
    setSelectedIds([]);
  };

  const handleManualSave = async () => {
    await onSaveProject(project);
    setSaveFeedback('Saqlandi');
    setTimeout(() => setSaveFeedback(null), 2000);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const imported = validateAndParseProjectJson(text);
      loadProject(imported);
      setSelectedIds([]);
      setSaveFeedback('JSON ochildi');
      setTimeout(() => setSaveFeedback(null), 2500);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'JSON import xatoligi.');
    }
  };

  const fitZoom = () => {
    const isDesktop = window.innerWidth >= 1024;
    const availW = isDesktop ? window.innerWidth - 660 : window.innerWidth - 48;
    const availH = window.innerHeight - 180;
    const fit = Math.min(availW / project.width, availH / project.height, 1);
    setZoom(Math.max(0.15, Math.min(1.5, Number(fit.toFixed(2)))));
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#070911] text-slate-100 overflow-hidden">
      {/* Top Editor Bar */}
      <header className="h-14 shrink-0 px-3 md:px-5 border-b border-white/10 bg-[#0A0D19]/95 backdrop-blur-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Studiya</span>
          </button>

          <input
            type="text"
            value={project.name}
            onChange={(e) =>
              commitChange((prev) => ({ ...prev, name: e.target.value.slice(0, 80) }))
            }
            aria-label="Loyiha nomi"
            className="w-32 sm:w-48 bg-white/5 hover:bg-white/10 focus:bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-violet-500 truncate"
          />

          <select
            value={project.formatId}
            onChange={(e) => handleFormatChange(e.target.value as FormatPresetId)}
            aria-label="Format o‘lchami"
            className="hidden md:block bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-violet-500"
          >
            {FORMAT_PRESETS.map((fmt) => (
              <option key={fmt.id} value={fmt.id}>
                {fmt.name} ({fmt.width}×{fmt.height})
              </option>
            ))}
          </select>

          <span className="hidden xl:inline text-xs font-mono-tabular text-slate-400 whitespace-nowrap">
            {project.width} × {project.height} px
          </span>
        </div>

        {/* Center Undo/Redo & Grid */}
        <div className="hidden sm:flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={undo}
            title="Bekor qilish (Ctrl+Z)"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={redo}
            title="Qaytarish (Ctrl+Shift+Z)"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-white/10 mx-1" />

          <button
            type="button"
            title="Katakni ko‘rsatish"
            onClick={() =>
              onUpdateSettings({ ...settings, gridEnabled: !settings.gridEnabled })
            }
            className={`p-2 rounded-lg transition-colors ${
              settings.gridEnabled
                ? 'bg-violet-600/25 text-violet-200 border border-violet-500/35'
                : 'bg-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Tekislash yo‘riqchilari"
            onClick={() =>
              onUpdateSettings({ ...settings, showGuides: !settings.showGuides })
            }
            className={`p-2 rounded-lg transition-colors ${
              settings.showGuides
                ? 'bg-sky-500/20 text-sky-200 border border-sky-400/35'
                : 'bg-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <Magnet className="w-4 h-4" />
          </button>
        </div>

        {/* Right Zoom, Save, Import, Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden lg:flex items-center gap-1 bg-white/5 rounded-lg p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.15, Number((z - 0.1).toFixed(2))))}
              className="p-1 hover:bg-white/10 rounded text-slate-300"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono-tabular text-slate-200 w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
              className="p-1 hover:bg-white/10 rounded text-slate-300"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Ekranga moslash"
              onClick={fitZoom}
              className="p-1 hover:bg-white/10 rounded text-slate-300"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            title="JSON loyiha ochish"
            onClick={() => jsonInputRef.current?.click()}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">JSON ochish</span>
          </button>

          <button
            type="button"
            onClick={handleManualSave}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white whitespace-nowrap"
          >
            {saveFeedback ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>{saveFeedback}</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Saqlash</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-xs font-semibold text-white whitespace-nowrap shadow-lg shadow-violet-600/20"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Eksport</span>
          </button>
        </div>
      </header>

      {/* Custom Size Popover */}
      {showCustomSize && (
        <form
          onSubmit={applyCustomFormat}
          className="px-4 py-2.5 bg-slate-900 border-b border-violet-500/30 flex flex-wrap items-center gap-3 text-xs"
        >
          <span className="font-semibold text-violet-200">Maxsus o‘lcham (px):</span>
          <label className="flex items-center gap-1.5">
            <span className="text-slate-400">Kenglik</span>
            <input
              type="number"
              min={200}
              max={4000}
              value={customW}
              onChange={(e) => setCustomW(Number(e.target.value))}
              className="w-20 px-2 py-1 rounded bg-slate-950 border border-white/15 font-mono-tabular text-white"
            />
          </label>
          <label className="flex items-center gap-1.5">
            <span className="text-slate-400">Balandlik</span>
            <input
              type="number"
              min={200}
              max={4000}
              value={customH}
              onChange={(e) => setCustomH(Number(e.target.value))}
              className="w-20 px-2 py-1 rounded bg-slate-950 border border-white/15 font-mono-tabular text-white"
            />
          </label>
          <button
            type="submit"
            className="px-3 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white font-medium"
          >
            Qo‘llash
          </button>
          <button
            type="button"
            onClick={() => setShowCustomSize(false)}
            className="px-2 py-1 text-slate-400 hover:text-white"
          >
            Bekor qilish
          </button>
        </form>
      )}

      {importError && (
        <div className="px-4 py-2 bg-rose-500/20 border-b border-rose-500/30 text-xs text-rose-200 flex items-center justify-between">
          <span>{importError}</span>
          <button type="button" onClick={() => setImportError(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Column Editor Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Desktop Left Sidebar */}
        <div className="hidden lg:flex h-full shrink-0">
          <EditorLeftSidebar
            project={project}
            selectedIds={selectedIds}
            aiStatus={aiStatus}
            activeTab={leftTab}
            onTabChange={setLeftTab}
            onAddElement={(el) => {
              commitChange((prev) => ({ ...prev, elements: [...prev.elements, el] }));
              setSelectedIds([el.id]);
            }}
            onApplyTemplate={handleApplyTemplate}
            onSelect={setSelectedIds}
            onCommitUpdate={commitChange}
          />
        </div>

        {/* Center Canvas */}
        <EditorCanvas
          project={project}
          selectedIds={selectedIds}
          zoom={zoom}
          settings={settings}
          onSelect={setSelectedIds}
          onPreviewUpdate={previewChange}
          onCommitSnapshot={commitFromSnapshot}
          onCommitUpdate={commitChange}
        />

        {/* Desktop Right Inspector */}
        <aside className="hidden lg:block w-72 shrink-0 border-l border-white/10 bg-[#0A0D19]/90 backdrop-blur-xl overflow-y-auto">
          <EditorInspector
            project={project}
            selectedIds={selectedIds}
            onCommitUpdate={commitChange}
            onDuplicateSelected={handleDuplicate}
            onDeleteSelected={handleDelete}
            onGroupToggle={handleGroupToggle}
            onReorderLayer={handleReorderLayer}
          />
        </aside>
      </div>

      {/* Mobile Compact Bottom Toolbar */}
      <div className="lg:hidden shrink-0 h-14 px-3 border-t border-white/10 bg-[#0A0D19]/95 flex items-center justify-around gap-2">
        <button
          type="button"
          onClick={() => {
            setLeftTab('elements');
            setMobileDrawer(mobileDrawer === 'tools' ? null : 'tools');
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 text-xs font-medium text-white"
        >
          <Plus className="w-4 h-4 text-violet-400" />
          <span>Qo‘shish</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setLeftTab('layers');
            setMobileDrawer(mobileDrawer === 'tools' ? null : 'tools');
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 text-xs font-medium text-white"
        >
          <Layers className="w-4 h-4 text-sky-400" />
          <span>Qatlamlar</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileDrawer(mobileDrawer === 'inspector' ? null : 'inspector')}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 text-xs font-medium text-white"
        >
          <SlidersHorizontal className="w-4 h-4 text-pink-400" />
          <span>Xossalar</span>
        </button>
        <button
          type="button"
          disabled={!canUndo}
          onClick={undo}
          className="p-2 rounded-lg bg-white/5 text-slate-200 disabled:opacity-35"
        >
          <Undo2 className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile Slide-Up Drawer */}
      {mobileDrawer && (
        <div className="lg:hidden fixed inset-x-0 bottom-14 top-24 z-40 bg-[#0A0D19]/95 backdrop-blur-2xl border-t border-white/15 flex flex-col">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
            <span className="text-xs font-semibold text-white">
              {mobileDrawer === 'tools' ? 'Elementlar va shablonlar' : 'Element xossalari'}
            </span>
            <button
              type="button"
              onClick={() => setMobileDrawer(null)}
              className="p-1.5 rounded-lg bg-white/5 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {mobileDrawer === 'tools' ? (
              <EditorLeftSidebar
                project={project}
                selectedIds={selectedIds}
                aiStatus={aiStatus}
                activeTab={leftTab}
                onTabChange={setLeftTab}
                onAddElement={(el) => {
                  commitChange((prev) => ({ ...prev, elements: [...prev.elements, el] }));
                  setSelectedIds([el.id]);
                  setMobileDrawer(null);
                }}
                onApplyTemplate={(tpl) => {
                  handleApplyTemplate(tpl);
                  setMobileDrawer(null);
                }}
                onSelect={(ids) => {
                  setSelectedIds(ids);
                  setMobileDrawer(null);
                }}
                onCommitUpdate={commitChange}
              />
            ) : (
              <EditorInspector
                project={project}
                selectedIds={selectedIds}
                onCommitUpdate={commitChange}
                onDuplicateSelected={handleDuplicate}
                onDeleteSelected={handleDelete}
                onGroupToggle={handleGroupToggle}
                onReorderLayer={handleReorderLayer}
              />
            )}
          </div>
        </div>
      )}

      {showExport && (
        <ExportModal
          project={project}
          defaultScale={settings.defaultExportScale}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
};
