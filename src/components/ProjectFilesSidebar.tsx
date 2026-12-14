import {
  Check,
  FileCode2,
  FilePlus2,
  FolderOpen,
  ImagePlus,
  Images,
  Link2,
  Pencil,
  Play,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  type DiwaProjectAsset,
  type DiwaProjectFile,
  PRO_SPRITE_PRESETS,
  type ProSpritePreset,
} from "../compiler/projects";
import { getAppCopy } from "../i18n/translations";
import type { AppLanguage } from "../settings/preferences";

interface ProjectFilesSidebarProps {
  files: DiwaProjectFile[];
  assets?: DiwaProjectAsset[];
  activeFileId: string;
  entryFileId: string;
  appLanguage: AppLanguage;
  onSelectFile: (fileId: string) => void;
  onCreateFile: (filename: string) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onDeleteFile: (fileId: string) => void;
  onSetEntryFile: (fileId: string) => void;
  onInsertImportInEntry: (filename: string) => void;
  onUploadFileToProject: (file: File) => void;
  onAddAssetFile?: (file: File) => void;
  onAddPresetAsset?: (preset: ProSpritePreset) => void;
  onDeleteAsset?: (assetId: string) => void;
  onInsertAssetUri?: (assetName: string) => void;
}

export function ProjectFilesSidebar({
  files,
  assets = [],
  activeFileId,
  entryFileId,
  appLanguage,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDeleteFile,
  onSetEntryFile,
  onInsertImportInEntry,
  onUploadFileToProject,
  onAddAssetFile,
  onAddPresetAsset,
  onDeleteAsset,
  onInsertAssetUri,
}: ProjectFilesSidebarProps) {
  const copy = getAppCopy(appLanguage);
  const [sidebarTab, setSidebarTab] = useState<"files" | "assets">("files");
  const [creating, setCreating] = useState(false);
  const [newFilename, setNewFilename] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const assetInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFilename.trim();
    if (!trimmed) return;
    onCreateFile(trimmed);
    setNewFilename("");
    setCreating(false);
  };

  const commitRename = (fileId: string) => {
    const trimmed = renameText.trim();
    if (trimmed) {
      onRenameFile(fileId, trimmed);
    }
    setRenamingId(null);
    setRenameText("");
  };

  return (
    <aside
      aria-label={copy.projectFiles.title}
      className="w-full lg:w-[238px] flex-1 lg:flex-none shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] min-h-0"
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]">
        <div className="flex items-center gap-1.5 min-w-0">
          {sidebarTab === "files" ? (
            <FolderOpen
              className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0"
              aria-hidden="true"
            />
          ) : (
            <Images
              className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
            {sidebarTab === "files" ? copy.projectFiles.title : copy.projectFiles.assetsTab}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[var(--text-faint)] shrink-0">
            {sidebarTab === "files" ? files.length : assets.length}
          </span>
        </div>

        {sidebarTab === "files" ? (
          <div className="flex items-center gap-1 shrink-0">
            <input
              ref={uploadInputRef}
              type="file"
              accept=".diwa,.txt,text/plain"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) onUploadFileToProject(f);
              }}
            />
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              title={copy.projectFiles.importIntoProject}
              aria-label={copy.projectFiles.importIntoProject}
              className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-2 lg:p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rounded transition-colors"
            >
              <Upload className="w-4 h-4 lg:w-3.5 lg:h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating((prev) => !prev);
                setNewFilename("");
              }}
              title={copy.projectFiles.newFile}
              aria-label={copy.projectFiles.newFile}
              className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-2 lg:p-1 text-[var(--accent-text)] hover:bg-[var(--accent-subtle)] rounded transition-colors"
            >
              <FilePlus2 className="w-4 h-4 lg:w-3.5 lg:h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 shrink-0">
            <input
              ref={assetInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg,.png,.jpg,.jpeg,.webp,.gif"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) onAddAssetFile?.(f);
              }}
            />
            <button
              type="button"
              onClick={() => assetInputRef.current?.click()}
              title={copy.projectFiles.uploadAsset}
              aria-label={copy.projectFiles.uploadAsset}
              className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-2 lg:p-1 text-[var(--accent-text)] hover:bg-[var(--accent-subtle)] rounded transition-colors"
            >
              <ImagePlus className="w-4 h-4 lg:w-3.5 lg:h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Files / Assets Tab Switcher */}
      <div className="shrink-0 grid grid-cols-2 gap-1 px-2 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-header)]">
        <button
          type="button"
          data-testid="sidebar-files-tab"
          aria-pressed={sidebarTab === "files"}
          onClick={() => setSidebarTab("files")}
          className={`px-2 py-1 text-[11px] font-medium rounded transition-colors truncate ${
            sidebarTab === "files"
              ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)] border border-[var(--accent-border)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent"
          }`}
        >
          {copy.projectFiles.filesTab} ({files.length})
        </button>
        <button
          type="button"
          data-testid="sidebar-assets-tab"
          aria-pressed={sidebarTab === "assets"}
          onClick={() => setSidebarTab("assets")}
          className={`px-2 py-1 text-[11px] font-medium rounded transition-colors truncate ${
            sidebarTab === "assets"
              ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)] border border-[var(--accent-border)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent"
          }`}
        >
          {copy.projectFiles.assetsTab} ({assets.length})
        </button>
      </div>

      {sidebarTab === "files" ? (
        <>
          {/* Inline New File Creator */}
          {creating && (
            <form
              onSubmit={handleCreateSubmit}
              className="shrink-0 p-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] space-y-1.5"
            >
              <input
                type="text"
                value={newFilename}
                onChange={(e) => setNewFilename(e.target.value)}
                placeholder={copy.projectFiles.fileNamePlaceholder}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setCreating(false);
                    setNewFilename("");
                  }
                }}
                className="w-full bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded px-2.5 py-2 lg:px-2 lg:py-1 text-xs font-mono text-[var(--text-primary)] focus:outline-none"
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setNewFilename("");
                  }}
                  className="min-h-[34px] lg:min-h-0 px-2.5 lg:px-2 py-1 lg:py-0.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                >
                  {copy.projectFiles.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={!newFilename.trim()}
                  className="min-h-[34px] lg:min-h-0 px-3 lg:px-2.5 py-1 lg:py-0.5 text-[11px] font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded transition-colors"
                >
                  {copy.projectFiles.addBtn}
                </button>
              </div>
            </form>
          )}

          {/* File List */}
          <div className="flex-1 overflow-y-auto py-1 divide-y divide-transparent">
            {files.map((file) => {
              const isActive = file.id === activeFileId;
              const isEntry = file.id === entryFileId;
              const isRenaming = renamingId === file.id;

              if (isRenaming) {
                return (
                  <div
                    key={file.id}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-[var(--bg-active-tab)]"
                  >
                    <input
                      type="text"
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          commitRename(file.id);
                        } else if (e.key === "Escape") {
                          setRenamingId(null);
                          setRenameText("");
                        }
                      }}
                      className="flex-1 min-w-0 bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded px-1.5 py-0.5 text-xs font-mono text-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(file.id)}
                      className="p-1 text-[var(--text-status-ok)] hover:bg-[var(--bg-hover)] rounded"
                      aria-label={copy.projectFiles.renameFile}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(null);
                        setRenameText("");
                      }}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                      aria-label={copy.projectFiles.cancelBtn}
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={file.id}
                  className={`group flex items-center justify-between gap-1 px-2.5 min-h-[46px] lg:min-h-[34px] text-xs transition-colors ${
                    isActive
                      ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)] font-medium"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectFile(file.id)}
                    className="flex-1 min-w-0 flex items-center gap-2 lg:gap-1.5 py-2.5 lg:py-1.5 text-left"
                  >
                    <FileCode2
                      className={`w-4 h-4 lg:w-3.5 lg:h-3.5 shrink-0 ${
                        isActive ? "text-[var(--accent-text)]" : "text-[var(--text-faint)]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-mono truncate">{file.name}</span>
                    {isEntry && (
                      <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                        · {copy.projectFiles.mainTag}
                      </span>
                    )}
                  </button>

                  <div
                    className={`flex items-center gap-0.5 shrink-0 ${
                      isActive
                        ? "opacity-100"
                        : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-within:opacity-100"
                    } transition-opacity`}
                  >
                    {!isEntry && (
                      <>
                        <button
                          type="button"
                          onClick={() => onInsertImportInEntry(file.name)}
                          title={copy.projectFiles.insertImport}
                          aria-label={copy.projectFiles.insertImport}
                          className="p-2 lg:p-1 text-[var(--text-muted)] hover:text-[var(--accent-text)] rounded transition-colors"
                        >
                          <Link2 className="w-3.5 h-3.5 lg:w-3 lg:h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetEntryFile(file.id)}
                          title={copy.projectFiles.setAsMain}
                          aria-label={copy.projectFiles.setAsMain}
                          className="p-2 lg:p-1 text-[var(--text-muted)] hover:text-[var(--text-status-ok)] rounded transition-colors"
                        >
                          <Play className="w-3.5 h-3.5 lg:w-3 lg:h-3" aria-hidden="true" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(file.id);
                        setRenameText(file.name);
                      }}
                      title={copy.projectFiles.renameFile}
                      aria-label={copy.projectFiles.renameFile}
                      className="p-2 lg:p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 lg:w-3 lg:h-3" aria-hidden="true" />
                    </button>

                    {files.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteFile(file.id)}
                        title={copy.projectFiles.deleteFile}
                        aria-label={copy.projectFiles.deleteFile}
                        className="p-2 lg:p-1 text-[var(--text-muted)] hover:text-[var(--text-danger)] rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 lg:w-3 lg:h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quiet Helper Tip */}
          <div className="shrink-0 px-3 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[11px] text-[var(--text-muted)] space-y-0.5">
            <div>{copy.projectFiles.tipPrefix}</div>
            <div className="font-mono text-[var(--syn-keyword)] truncate">
              gamitin &quot;{files.find((f) => f.id !== entryFileId)?.name ?? "module.diwa"}&quot;
            </div>
          </div>
        </>
      ) : (
        /* Offline Assets Tab */
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-y-auto p-2 space-y-3">
            {assets.length === 0 ? (
              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed p-1">
                {copy.projectFiles.noAssetsHint}
              </p>
            ) : (
              <div className="space-y-1.5">
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={asset.dataUrl}
                        alt={asset.name}
                        className="w-7 h-7 rounded border border-[var(--border-subtle)] bg-[#090d16] object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-[var(--text-primary)] truncate">
                          {asset.name}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--text-faint)]">
                          {(asset.sizeBytes / 1024).toFixed(1)} KB
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        data-testid={`asset-insert-${asset.name}`}
                        onClick={() => onInsertAssetUri?.(asset.name)}
                        title={copy.projectFiles.insertAssetUri}
                        aria-label={copy.projectFiles.insertAssetUri}
                        className="p-1.5 text-[var(--accent-text)] hover:bg-[var(--accent-subtle)] rounded transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        data-testid={`asset-delete-${asset.name}`}
                        onClick={() => onDeleteAsset?.(asset.id)}
                        title={copy.projectFiles.deleteAsset}
                        aria-label={copy.projectFiles.deleteAsset}
                        className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-danger)] rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] px-0.5">
                {copy.projectFiles.presetsTitle}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {PRO_SPRITE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`asset-preset-${preset.id}`}
                    onClick={() => onAddPresetAsset?.(preset)}
                    title={preset.label}
                    className="flex flex-col items-center gap-1 p-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] transition-colors"
                  >
                    <img
                      src={preset.dataUrl}
                      alt={preset.label}
                      className="w-7 h-7 object-contain"
                    />
                    <span className="text-[10px] font-mono text-[var(--text-secondary)] truncate w-full text-center">
                      {preset.name.replace(/\.svg$/i, "")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="shrink-0 px-3 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[11px] text-[var(--text-muted)] font-mono truncate">
            iguhit_sprite &quot;asset:coin.svg&quot;
          </div>
        </div>
      )}
    </aside>
  );
}
