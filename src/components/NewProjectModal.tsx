import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { buildMultiFileStarter, type DiwaProject } from "../compiler/projects";
import { getAppCopy } from "../i18n/translations";
import type { AppLanguage } from "../settings/preferences";

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (project: DiwaProject) => void;
  appLanguage?: AppLanguage;
}

export function NewProjectModal({
  open,
  onClose,
  onCreate,
  appLanguage = "en",
}: NewProjectModalProps) {
  const copy = getAppCopy(appLanguage);
  const [name, setName] = useState(copy.newProject.defaultName);
  const [dialect, setDialect] = useState<DiwaProject["dialect"]>("Tagalog");
  const [entryFilename, setEntryFilename] = useState<"main.diwa" | "app.diwa">("main.diwa");
  const [includeModule, setIncludeModule] = useState(true);

  useEffect(() => {
    if (open) {
      setName(copy.newProject.defaultName);
    }
  }, [open, copy.newProject.defaultName]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim() || copy.newProject.defaultName;
    const starter = buildMultiFileStarter(
      dialect,
      trimmed,
      includeModule,
      entryFilename
    );
    const project: DiwaProject = {
      id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      dialect,
      code: starter.code,
      files: starter.files,
      entryFileId: starter.entryFileId,
      activeFileId: starter.activeFileId,
      updatedAt: Date.now(),
    };
    onCreate(project);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <h2
            id="new-project-title"
            className="text-base font-semibold text-[var(--text-primary)]"
          >
            {copy.newProject.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded"
            aria-label={copy.newProject.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <div>
            <label
              htmlFor="project-name-input"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              {copy.newProject.nameLabel}
            </label>
            <input
              id="project-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={copy.newProject.namePlaceholder}
              autoFocus
              className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-md px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label
              htmlFor="project-dialect-select"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              {copy.newProject.dialectLabel}
            </label>
            <select
              id="project-dialect-select"
              value={dialect}
              onChange={(e) =>
                setDialect(e.target.value as DiwaProject["dialect"])
              }
              className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-md px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="Tagalog">
                Tagalog (baryabol, ipakita, kung)
              </option>
              <option value="Taglish">Taglish (Tagalog + English)</option>
              <option value="English">English (let, print, if)</option>
              <option value="Español">Español (variable, mostrar, si)</option>
              <option value="日本語">日本語 (hensu, hyouji, moshi)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="project-entry-format-select"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              {copy.newProject.entryFormatLabel}
            </label>
            <select
              id="project-entry-format-select"
              value={entryFilename}
              onChange={(e) =>
                setEntryFilename(e.target.value as "main.diwa" | "app.diwa")
              }
              className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-md px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="main.diwa">{copy.newProject.entryMainOption}</option>
              <option value="app.diwa">{copy.newProject.entryAppOption}</option>
            </select>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeModule}
              onChange={(e) => setIncludeModule(e.target.checked)}
              className="mt-0.5 rounded border-[var(--border-strong)] accent-[var(--accent)]"
            />
            <span>{copy.newProject.includeModuleLabel}</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] sm:min-h-0 px-4 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md whitespace-nowrap shrink-0"
            >
              {copy.newProject.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[40px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {copy.newProject.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
