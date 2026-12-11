import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCode2,
  FileJson,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import type { DesignProject } from '../types/design';
import {
  exportProjectToJson,
  exportProjectToPng,
  exportProjectToSvg,
} from '../utils/exporter';
import { ArtboardPreview } from './ArtboardPreview';

interface ExportModalProps {
  project: DesignProject;
  defaultScale?: 1 | 2 | 3;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  defaultScale = 2,
  onClose,
}) => {
  const [scale, setScale] = useState<1 | 2 | 3>(defaultScale);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePng = async () => {
    setBusy('png');
    setError(null);
    setMessage(null);
    try {
      await exportProjectToPng(project, scale);
      setMessage(`PNG fayl (${project.width * scale}×${project.height * scale} px) yuklab olindi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PNG eksportida xatolik.');
    } finally {
      setBusy(null);
    }
  };

  const handleSvg = () => {
    setBusy('svg');
    setError(null);
    setMessage(null);
    try {
      exportProjectToSvg(project);
      setMessage('SVG vektor fayli yuklab olindi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'SVG eksportida xatolik.');
    } finally {
      setBusy(null);
    }
  };

  const handleJson = () => {
    setError(null);
    exportProjectToJson(project);
    setMessage('Loyiha JSON fayli saqlandi.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full max-w-2xl rounded-2xl studio-glass p-6 shadow-2xl space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">Eksport va yuklab olish</h2>
            <p className="text-xs text-slate-400">
              Faqat toza dizayn maydoni eksport qilinadi — boshqaruv panellarisiz.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-6 items-center">
          <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-slate-950/80 border border-white/10">
            <ArtboardPreview
              width={project.width}
              height={project.height}
              background={project.background}
              elements={project.elements}
              maxWidth={260}
              maxHeight={220}
            />
            <div className="mt-3 text-xs font-mono-tabular text-slate-400">
              {project.name} · {project.width} × {project.height} px
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <span className="text-xs font-semibold text-slate-300 block mb-2">
                PNG sifat masshtabi
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-900 border border-white/10">
                {([1, 2, 3] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScale(s)}
                    className={`py-1.5 text-xs font-medium rounded-lg font-mono-tabular transition-colors ${
                      scale === s
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {s}x ({project.width * s}px)
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy !== null}
                onClick={handlePng}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <ImageIcon className="w-4 h-4" />
                {busy === 'png' ? 'Renderlanmoqda...' : `PNG yuklab olish (${scale}x HD)`}
              </button>

              <button
                type="button"
                disabled={busy !== null}
                onClick={handleSvg}
                className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <FileCode2 className="w-4 h-4 text-sky-400" />
                SVG vektor sifatida yuklab olish
              </button>

              <button
                type="button"
                onClick={handleJson}
                className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <FileJson className="w-4 h-4 text-pink-400" />
                JSON loyiha faylini saqlash
              </button>
            </div>
          </div>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
            <Download className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
};
