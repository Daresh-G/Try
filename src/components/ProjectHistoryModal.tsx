import {
  Copy,
  Edit3,
  FolderOpen,
  History,
  Plus,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProjectRecord, ProjectVersion } from '../types/brief';

interface ProjectHistoryModalProps {
  isOpen: boolean;
  initialTab?: 'projects' | 'versions' | 'privacy';
  projects: ProjectRecord[];
  activeProject: ProjectRecord;
  onClose: () => void;
  onSelectProject: (id: string) => void;
  onCreateNewProject: () => void;
  onRenameProject: (id: string, newName: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onRestoreVersion: (version: ProjectVersion) => void;
  onDeleteAllLocalData: () => void;
}

export function ProjectHistoryModal({
  isOpen,
  initialTab = 'projects',
  projects,
  activeProject,
  onClose,
  onSelectProject,
  onCreateNewProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onRestoreVersion,
  onDeleteAllLocalData,
}: ProjectHistoryModalProps) {
  const [tab, setTab] = useState<'projects' | 'versions' | 'privacy'>(initialTab);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmPurge, setConfirmPurge] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setConfirmPurge(false);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Projects, version history, and local privacy controls"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Project History &amp; Data Controls
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Stored locally in browser LocalStorage · Zero external transmission
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-5 py-2 dark:border-slate-800 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => setTab('projects')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === 'projects'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saved Projects ({projects.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('versions')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === 'versions'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Version History ({activeProject.versions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('privacy')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === 'privacy'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Privacy &amp; Engine</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'projects' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Manage drafts saved in LocalStorage
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onCreateNewProject();
                    onClose();
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>New Blank Project</span>
                </button>
              </div>

              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {projects.map((p) => {
                  const isActive = p.id === activeProject.id;
                  const isRenaming = renamingId === p.id;
                  return (
                    <li
                      key={p.id}
                      className={`p-3.5 text-xs ${
                        isActive ? 'bg-blue-50/50 dark:bg-blue-950/30' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          {isRenaming ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={renameText}
                                onChange={(e) => setRenameText(e.target.value)}
                                className="h-8 flex-1 rounded border border-blue-500 bg-white px-2 text-xs text-slate-900 dark:bg-slate-950 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (renameText.trim()) onRenameProject(p.id, renameText.trim());
                                  setRenamingId(null);
                                }}
                                className="h-8 rounded bg-blue-600 px-2.5 text-[11px] font-semibold text-white"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingId(null)}
                                className="h-8 rounded border border-slate-200 px-2.5 text-[11px] dark:border-slate-700"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectProject(p.id);
                                  onClose();
                                }}
                                className="text-left font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                              >
                                {p.name} {isActive ? '(Active)' : ''}
                              </button>
                              <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                Readiness {p.analysis.readiness.totalScore}% ·{' '}
                                {p.versions.length} version
                                {p.versions.length === 1 ? '' : 's'} · Updated{' '}
                                {new Date(p.updatedAt).toLocaleDateString()}
                              </div>
                            </>
                          )}
                        </div>

                        {!isRenaming && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(p.id);
                                setRenameText(p.name);
                              }}
                              title="Rename project"
                              className="inline-flex h-8 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Edit3 className="h-3 w-3" aria-hidden="true" />
                              <span>Rename</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateProject(p.id)}
                              title="Duplicate project"
                              className="inline-flex h-8 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Duplicate</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProject(p.id)}
                              title="Delete project"
                              className="inline-flex h-8 items-center gap-1 rounded border border-red-200 px-2 text-[11px] text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/50"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {tab === 'versions' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Chronological version snapshots for <strong>{activeProject.name}</strong> showing
                measurable changes across re-analyses and brief edits.
              </p>

              <div className="space-y-3">
                {[...activeProject.versions].reverse().map((ver) => (
                  <div
                    key={ver.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          v{ver.versionNumber}
                        </span>
                        <span className="mx-2 text-slate-400">·</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {ver.summary}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {new Date(ver.timestamp).toLocaleString()} · {ver.readinessScore}%
                      </span>
                    </div>

                    <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-slate-600 dark:text-slate-300">
                      {ver.changes.map((chg, idx) => (
                        <li key={idx}>{chg}</li>
                      ))}
                    </ul>

                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] dark:border-slate-800">
                      <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                        Confirmed {ver.confirmedCount} · Unclear {ver.unclearCount} · Missing{' '}
                        {ver.missingCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreVersion(ver);
                          onClose();
                        }}
                        className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
                      >
                        Restore Snapshot
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Local-First Deterministic Architecture
                </h3>
                <p className="mt-1.5">
                  Active Engine:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    Local Deterministic Requirement Engine
                  </strong>
                  . All NLP segmentation, ambiguity checks, conflict detection, and readiness
                  scoring run locally in your browser without API keys or network calls.
                </p>
                <p className="mt-2">
                  An optional external AI provider adapter interface is included in the codebase
                  for extensibility, disabled by default so client messages are never transmitted
                  to third-party services automatically.
                </p>
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/60 p-4 dark:border-red-900/60 dark:bg-red-950/30">
                <h3 className="font-display text-sm font-semibold text-red-900 dark:text-red-200">
                  Permanent Local Data Deletion
                </h3>
                <p className="mt-1 text-red-800 dark:text-red-300">
                  Permanently remove all saved projects, clarification logs, and version history
                  from your browser&apos;s LocalStorage.
                </p>
                {!confirmPurge ? (
                  <button
                    type="button"
                    onClick={() => setConfirmPurge(true)}
                    className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-slate-900 dark:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear All Local Project Data</span>
                  </button>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteAllLocalData();
                        setConfirmPurge(false);
                        onClose();
                      }}
                      className="h-9 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Confirm Permanent Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmPurge(false)}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
