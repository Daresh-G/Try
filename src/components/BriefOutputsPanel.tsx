import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  FileText,
  HelpCircle,
  Plus,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildClientMessage } from '../engine/briefGenerator';
import { DEFAULT_CATEGORY_WEIGHTS } from '../engine/scoring';
import {
  copyToClipboard,
  exportBriefAsMarkdown,
  exportBriefAsPlainText,
  exportChecklistAsText,
} from '../engine/storage';
import {
  BriefSectionKey,
  CategoryWeight,
  ChecklistItem,
  ProjectRecord,
} from '../types/brief';

type RightTab = 'brief' | 'readiness' | 'checklist' | 'questions';

interface BriefOutputsPanelProps {
  project: ProjectRecord;
  onUpdateBriefField: (key: BriefSectionKey, value: string) => void;
  onResetBriefField: (key: BriefSectionKey) => void;
  onToggleChecklistItem: (id: string) => void;
  onEditChecklistItem: (id: string, title: string) => void;
  onAddChecklistItem: (title: string) => void;
  onDeleteChecklistItem: (id: string) => void;
  onUpdateWeights: (weights: CategoryWeight[]) => void;
}

export function BriefOutputsPanel({
  project,
  onUpdateBriefField,
  onResetBriefField,
  onToggleChecklistItem,
  onEditChecklistItem,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onUpdateWeights,
}: BriefOutputsPanelProps) {
  const [activeTab, setActiveTab] = useState<RightTab>('brief');
  const [editingKey, setEditingKey] = useState<BriefSectionKey | null>(null);
  const [draftValue, setDraftValue] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [editingChkId, setEditingChkId] = useState<string | null>(null);
  const [editingChkTitle, setEditingChkTitle] = useState('');
  const [showWeightEditor, setShowWeightEditor] = useState(false);

  const clientMessageDefault = buildClientMessage(
    project.name,
    project.analysis.questions
  );
  const [clientMessage, setClientMessage] = useState(clientMessageDefault);

  useEffect(() => {
    setClientMessage(buildClientMessage(project.name, project.analysis.questions));
  }, [project.id, project.name, project.analysis.questions]);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }
  };

  const handleDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const { readiness, questions } = project.analysis;

  const confirmedChecklist = project.checklist.filter(
    (c) => c.origin === 'confirmed_deliverable'
  );
  const userChecklist = project.checklist.filter((c) => c.origin === 'user_added');
  const suggestedChecklist = project.checklist.filter((c) => c.origin === 'suggested');
  const completedCount = project.checklist.filter((c) => c.completed).length;

  return (
    <section
      aria-label="Structured brief, readiness breakdown, checklist, and client questionnaire"
      className="flex h-full flex-col bg-white dark:bg-slate-900"
    >
      {/* Header & Tabs */}
      <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              03. Structured Brief &amp; Outputs
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Editable sections, readiness breakdown, deliverables &amp; export
            </p>
          </div>
          <div className="font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
            {readiness.totalScore}% Complete
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Brief output tabs"
          className="mt-3 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950"
        >
          {(
            [
              { id: 'brief', label: 'Project Brief' },
              { id: 'readiness', label: `Readiness (${readiness.totalScore}%)` },
              { id: 'checklist', label: `Checklist (${completedCount}/${project.checklist.length})` },
              { id: 'questions', label: `Questions (${questions.length})` },
            ] as { id: RightTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'brief' && (
          <div className="space-y-4">
            {/* Export Toolbar */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleCopy('brief-md', exportBriefAsMarkdown(project))}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                {copiedId === 'brief-md' ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedId === 'brief-md' ? 'Copied Brief' : 'Copy Brief'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDownload(
                    `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-brief.md`,
                    exportBriefAsMarkdown(project),
                    'text/markdown;charset=utf-8'
                  )
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Markdown</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDownload(
                    `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-brief.txt`,
                    exportBriefAsPlainText(project),
                    'text/plain;charset=utf-8'
                  )
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Plain Text</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print / PDF</span>
              </button>
            </div>

            {/* 12 Editable Brief Sections */}
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {(Object.keys(project.brief) as BriefSectionKey[]).map((key) => {
                const field = project.brief[key];
                const isEditing = editingKey === key;

                const originText =
                  field.origin === 'user_edited'
                    ? 'User-edited'
                    : field.origin === 'client_confirmed'
                      ? 'Client-confirmed evidence'
                      : 'Unresolved · To be confirmed';

                const originColor =
                  field.origin === 'user_edited'
                    ? 'text-blue-700 dark:text-blue-400'
                    : field.origin === 'client_confirmed'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400';

                return (
                  <div key={key} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-xs font-semibold text-slate-900 dark:text-white">
                          {field.label}
                        </h3>
                        <p className={`text-[11px] font-medium ${originColor}`}>
                          {originText}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {field.origin === 'user_edited' && !isEditing && (
                          <button
                            type="button"
                            onClick={() => onResetBriefField(key)}
                            title="Reset to extracted value"
                            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>Reset</span>
                          </button>
                        )}
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingKey(key);
                              setDraftValue(field.value);
                            }}
                            aria-label={`Edit ${field.label}`}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="mt-2 space-y-2">
                        <textarea
                          rows={3}
                          value={draftValue}
                          onChange={(e) => setDraftValue(e.target.value)}
                          className="w-full rounded-lg border border-blue-500 bg-white p-2.5 text-xs leading-relaxed text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-slate-100"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateBriefField(key, draftValue);
                              setEditingKey(null);
                            }}
                            className="h-8 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Save Section
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="h-8 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 text-xs leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                        {field.value}
                      </div>
                    )}

                    {field.evidenceQuotes.length > 0 && (
                      <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Evidence:{' '}
                        <span className="font-mono">
                          {field.evidenceQuotes.map((q) => `"${q}"`).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'readiness' && (
          <div className="space-y-5">
            {/* Compact Visual Ring + Summary */}
            <div className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    className="text-slate-200 dark:text-slate-800"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 42}
                    strokeDashoffset={
                      2 * Math.PI * 42 * (1 - Math.min(100, readiness.totalScore) / 100)
                    }
                    className="text-blue-600 transition-all duration-300 dark:text-blue-500"
                  />
                </svg>
                <span className="font-mono absolute text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                  {readiness.totalScore}%
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Brief Completeness Score
                </h3>
                <p className="font-mono mt-1 text-xs text-slate-700 tabular-nums dark:text-slate-300">
                  {readiness.earnedWeight} / {readiness.totalApplicableWeight} applicable weight
                  points
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Deterministic rule-based completeness metric. Confirmed categories earn full
                  weight; Unclear or Missing categories earn 0 until clarified. Not AI confidence
                  or a project success guarantee.
                </p>
              </div>
            </div>

            {/* Category Calculation Breakdown */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Calculation Breakdown
                </h4>
                <button
                  type="button"
                  onClick={() => setShowWeightEditor((v) => !v)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                  <span>{showWeightEditor ? 'Hide Weights' : 'Configure Weights'}</span>
                </button>
              </div>

              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {readiness.categories.map((cat) => {
                  const statusText = !cat.applicable
                    ? 'Not applicable'
                    : cat.status === 'confirmed'
                      ? 'Confirmed'
                      : cat.status === 'unclear'
                        ? 'Unclear (0 pts)'
                        : 'Missing (0 pts)';

                  const statusClass = !cat.applicable
                    ? 'text-slate-400'
                    : cat.status === 'confirmed'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : cat.status === 'unclear'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-red-700 dark:text-red-400';

                  const currentWeightObj = project.weights.find(
                    (w) => w.category === cat.category
                  );

                  return (
                    <div key={cat.category} className="px-3 py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {cat.label}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className={`font-medium ${statusClass}`}>{statusText}</span>
                          <span className="font-mono w-16 text-right font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                            {cat.earned}/{cat.applicable ? cat.weight : 0}
                          </span>
                        </div>
                      </div>

                      {showWeightEditor && currentWeightObj && (
                        <div className="mt-2 flex items-center gap-3">
                          <label
                            htmlFor={`weight-${cat.category}`}
                            className="text-[11px] text-slate-500 dark:text-slate-400"
                          >
                            Weight:
                          </label>
                          <input
                            id={`weight-${cat.category}`}
                            type="range"
                            min={0}
                            max={30}
                            step={1}
                            value={currentWeightObj.weight}
                            onChange={(e) => {
                              const nextVal = parseInt(e.target.value, 10);
                              const updated = project.weights.map((w) =>
                                w.category === cat.category ? { ...w, weight: nextVal } : w
                              );
                              onUpdateWeights(updated);
                            }}
                            className="flex-1 accent-blue-600"
                          />
                          <span className="font-mono w-8 text-right text-[11px] tabular-nums text-slate-700 dark:text-slate-300">
                            {currentWeightObj.weight}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {showWeightEditor && (
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onUpdateWeights(DEFAULT_CATEGORY_WEIGHTS)}
                    className="text-[11px] font-medium text-blue-700 hover:underline dark:text-blue-400"
                  >
                    Reset to Default Weights
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'checklist' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Progress:{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                  {completedCount} / {project.checklist.length}
                </span>{' '}
                completed
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy('chk', exportChecklistAsText(project.checklist))
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                {copiedId === 'chk' ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedId === 'chk' ? 'Copied Checklist' : 'Copy Checklist'}</span>
              </button>
            </div>

            {/* Add Custom Item */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newChecklistTitle.trim()) return;
                onAddChecklistItem(newChecklistTitle.trim());
                setNewChecklistTitle('');
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="new-checklist-input" className="sr-only">
                Add deliverable checklist item
              </label>
              <input
                id="new-checklist-input"
                type="text"
                value={newChecklistTitle}
                onChange={(e) => setNewChecklistTitle(e.target.value)}
                placeholder="Add custom deliverable task..."
                className="h-9 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={!newChecklistTitle.trim()}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>

            {/* Group 1: Confirmed Client Deliverables */}
            <ChecklistGroup
              title="Confirmed Client Deliverables"
              subtitle="Derived strictly from verified client statements"
              items={confirmedChecklist}
              editingId={editingChkId}
              editingTitle={editingChkTitle}
              onStartEdit={(item) => {
                setEditingChkId(item.id);
                setEditingChkTitle(item.title);
              }}
              onChangeEditTitle={setEditingChkTitle}
              onSaveEdit={(id) => {
                if (editingChkTitle.trim()) onEditChecklistItem(id, editingChkTitle.trim());
                setEditingChkId(null);
              }}
              onCancelEdit={() => setEditingChkId(null)}
              onToggle={onToggleChecklistItem}
              onDelete={onDeleteChecklistItem}
            />

            {/* Group 2: Team-Added Items */}
            {userChecklist.length > 0 && (
              <ChecklistGroup
                title="Team-Added Deliverables"
                subtitle="Manually added by project team"
                items={userChecklist}
                editingId={editingChkId}
                editingTitle={editingChkTitle}
                onStartEdit={(item) => {
                  setEditingChkId(item.id);
                  setEditingChkTitle(item.title);
                }}
                onChangeEditTitle={setEditingChkTitle}
                onSaveEdit={(id) => {
                  if (editingChkTitle.trim()) onEditChecklistItem(id, editingChkTitle.trim());
                  setEditingChkId(null);
                }}
                onCancelEdit={() => setEditingChkId(null)}
                onToggle={onToggleChecklistItem}
                onDelete={onDeleteChecklistItem}
              />
            )}

            {/* Group 3: Suggested Deliverables (Kept Separate) */}
            {suggestedChecklist.length > 0 && (
              <ChecklistGroup
                title="Suggested Deliverables (Pending Confirmation)"
                subtitle="Recommended milestones — not stated by client"
                items={suggestedChecklist}
                editingId={editingChkId}
                editingTitle={editingChkTitle}
                onStartEdit={(item) => {
                  setEditingChkId(item.id);
                  setEditingChkTitle(item.title);
                }}
                onChangeEditTitle={setEditingChkTitle}
                onSaveEdit={(id) => {
                  if (editingChkTitle.trim()) onEditChecklistItem(id, editingChkTitle.trim());
                  setEditingChkId(null);
                }}
                onCancelEdit={() => setEditingChkId(null)}
                onToggle={onToggleChecklistItem}
                onDelete={onDeleteChecklistItem}
              />
            )}
          </div>
        )}

        {activeTab === 'questions' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                {questions.length} prioritized clarification question
                {questions.length === 1 ? '' : 's'}
              </div>
              <button
                type="button"
                disabled={questions.length === 0}
                onClick={() =>
                  handleCopy(
                    'all-q',
                    questions
                      .map(
                        (q, i) =>
                          `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`
                      )
                      .join('\n')
                  )
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                {copiedId === 'all-q' ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedId === 'all-q' ? 'Copied All' : 'Copy All Questions'}</span>
              </button>
            </div>

            {questions.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                No open clarification questions right now.
              </div>
            ) : (
              <ol className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {questions.map((q) => {
                  const pColor =
                    q.priority === 'critical'
                      ? 'text-red-700 dark:text-red-400'
                      : q.priority === 'important'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-600 dark:text-slate-400';

                  return (
                    <li key={q.id} className="p-3 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className={`font-semibold uppercase ${pColor}`}>
                              {q.priority}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {q.reason}
                            </span>
                          </div>
                          <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                            {q.question}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy(q.id, q.question)}
                          aria-label={`Copy question: ${q.question}`}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                        >
                          {copiedId === q.id ? (
                            <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{copiedId === q.id ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {/* Client-Ready Message Generator */}
            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-display text-xs font-semibold text-slate-900 dark:text-white">
                    Client-Ready Follow-Up Email
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Edit before sending to your client
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('client-msg', clientMessage)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
                >
                  {copiedId === 'client-msg' ? (
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{copiedId === 'client-msg' ? 'Copied Email' : 'Copy Message'}</span>
                </button>
              </div>
              <textarea
                aria-label="Client-ready follow-up message"
                rows={8}
                value={clientMessage}
                onChange={(e) => setClientMessage(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

interface ChecklistGroupProps {
  title: string;
  subtitle: string;
  items: ChecklistItem[];
  editingId: string | null;
  editingTitle: string;
  onStartEdit: (item: ChecklistItem) => void;
  onChangeEditTitle: (val: string) => void;
  onSaveEdit: (id: string) => void;
  onCancelEdit: () => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

function ChecklistGroup({
  title,
  subtitle,
  items,
  editingId,
  editingTitle,
  onStartEdit,
  onChangeEditTitle,
  onSaveEdit,
  onCancelEdit,
  onToggle,
  onDelete,
}: ChecklistGroupProps) {
  return (
    <div>
      <div className="mb-2">
        <h3 className="font-display text-xs font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          None extracted yet.
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <li key={item.id} className="flex items-start gap-2.5 p-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => onToggle(item.id)}
                  aria-label={
                    item.completed ? `Mark ${item.title} incomplete` : `Mark ${item.title} complete`
                  }
                  className="mt-0.5 text-slate-500 hover:text-blue-600 dark:text-slate-400"
                >
                  {item.completed ? (
                    <CheckSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="h-4 w-4" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => onChangeEditTitle(e.target.value)}
                        className="h-8 flex-1 rounded border border-blue-500 bg-white px-2 text-xs text-slate-900 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => onSaveEdit(item.id)}
                        className="h-8 rounded bg-blue-600 px-2 text-[11px] font-semibold text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={onCancelEdit}
                        className="h-8 rounded border border-slate-200 px-2 text-[11px] dark:border-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div
                        className={`font-medium ${
                          item.completed
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {item.title}
                      </div>
                      {item.evidenceQuote && (
                        <div className="font-mono mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          Evidence: &ldquo;{item.evidenceQuote}&rdquo;
                        </div>
                      )}
                    </>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onStartEdit(item)}
                      aria-label={`Edit ${item.title}`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
