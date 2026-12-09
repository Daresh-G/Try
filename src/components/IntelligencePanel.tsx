import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  HelpCircle,
  MessageSquarePlus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import {
  AnalysisResult,
  ChecklistItem,
  ClarificationEntry,
  ConflictItem,
  ExtractedRequirement,
} from '../types/brief';

type MiddleTab = 'confirmed' | 'unclear' | 'missing' | 'conflicts' | 'clarify';

interface IntelligencePanelProps {
  analysis: AnalysisResult;
  checklist: ChecklistItem[];
  clarifications: ClarificationEntry[];
  selectedRequirementId: string | null;
  selectedConflict: { conflict: ConflictItem; focusQuote: 'A' | 'B' } | null;
  onSelectRequirement: (req: ExtractedRequirement | null) => void;
  onSelectConflict: (conflict: ConflictItem, focusQuote: 'A' | 'B') => void;
  onToggleConflictResolved: (conflictId: string) => void;
  onAddClarification: (question: string, answer: string, questionId?: string) => void;
  onToggleVerifyClarification: (clarificationId: string) => void;
  onDeleteClarification: (clarificationId: string) => void;
}

export function IntelligencePanel({
  analysis,
  checklist,
  clarifications,
  selectedRequirementId,
  selectedConflict,
  onSelectRequirement,
  onSelectConflict,
  onToggleConflictResolved,
  onAddClarification,
  onToggleVerifyClarification,
  onDeleteClarification,
}: IntelligencePanelProps) {
  const [activeTab, setActiveTab] = useState<MiddleTab>('confirmed');
  const [questionInput, setQuestionInput] = useState<string>('');
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('');
  const [answerInput, setAnswerInput] = useState<string>('');

  const confirmed = analysis.requirements.filter((r) => r.status === 'confirmed');
  const unclear = analysis.requirements.filter((r) => r.status === 'unclear');
  const missing = analysis.requirements.filter((r) => r.status === 'missing');
  const conflicts = analysis.conflicts;

  const completedChecklist = checklist.filter((c) => c.completed).length;

  const handleOpenClarifyWithQuestion = (questionText: string, qId?: string) => {
    setQuestionInput(questionText);
    setSelectedQuestionId(qId ?? '');
    setActiveTab('clarify');
  };

  const handleSubmitClarification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerInput.trim()) return;
    const q = questionInput.trim() || 'Client follow-up clarification';
    onAddClarification(q, answerInput.trim(), selectedQuestionId || undefined);
    setAnswerInput('');
    setQuestionInput('');
    setSelectedQuestionId('');
  };

  return (
    <section
      aria-label="Requirement intelligence dashboard"
      className="flex h-full flex-col border-b border-slate-200 bg-slate-50/50 lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-950/60"
    >
      {/* Compact Dashboard Analytics Strip */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              02. Requirement Intelligence
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {analysis.projectTypeLabel} · Verified evidence &amp; scope diagnostics
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Readiness Score
            </div>
            <div className="font-mono text-base font-bold text-blue-700 tabular-nums dark:text-blue-400">
              {analysis.readiness.totalScore}%
            </div>
          </div>
        </div>

        {/* Real Analytical Counts (No fabricated business stats) */}
        <dl className="mt-3 grid grid-cols-4 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950">
          <div className="px-2">
            <dt className="text-[11px] text-slate-500 dark:text-slate-400">Confirmed</dt>
            <dd className="font-mono text-sm font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
              {confirmed.length}
            </dd>
          </div>
          <div className="px-2">
            <dt className="text-[11px] text-slate-500 dark:text-slate-400">Unclear</dt>
            <dd className="font-mono text-sm font-semibold text-amber-700 tabular-nums dark:text-amber-400">
              {unclear.length}
            </dd>
          </div>
          <div className="px-2">
            <dt className="text-[11px] text-slate-500 dark:text-slate-400">Missing</dt>
            <dd className="font-mono text-sm font-semibold text-red-700 tabular-nums dark:text-red-400">
              {missing.length}
            </dd>
          </div>
          <div className="px-2">
            <dt className="text-[11px] text-slate-500 dark:text-slate-400">Checklist</dt>
            <dd className="font-mono text-sm font-semibold text-slate-800 tabular-nums dark:text-slate-200">
              {completedChecklist}/{checklist.length}
            </dd>
          </div>
        </dl>

        {/* Conflict & Human Review Alerts */}
        {conflicts.length > 0 && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
            <div className="flex items-center gap-1.5 font-medium">
              <GitCompare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {conflicts.filter((c) => !c.resolved).length} active conflict
                {conflicts.filter((c) => !c.resolved).length === 1 ? '' : 's'} detected
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('conflicts')}
              className="font-semibold underline underline-offset-2 whitespace-nowrap shrink-0"
            >
              Inspect
            </button>
          </div>
        )}

        {analysis.pendingHumanReviewCount > 0 && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-1.5 font-medium">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {analysis.pendingHumanReviewCount} clarification answer
                {analysis.pendingHumanReviewCount === 1 ? '' : 's'} awaiting human verification
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('clarify')}
              className="font-semibold underline underline-offset-2 whitespace-nowrap shrink-0"
            >
              Verify
            </button>
          </div>
        )}

        {/* Classification Tabs */}
        <div
          role="tablist"
          aria-label="Requirement classification tabs"
          className="mt-3 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950"
        >
          {(
            [
              { id: 'confirmed', label: `Confirmed (${confirmed.length})` },
              { id: 'unclear', label: `Unclear (${unclear.length})` },
              { id: 'missing', label: `Missing (${missing.length})` },
              { id: 'conflicts', label: `Conflicts (${conflicts.length})` },
              { id: 'clarify', label: `Clarify (${clarifications.length})` },
            ] as { id: MiddleTab; label: string }[]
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

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {!analysis.sanitizedRequest.trim() ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              No client request analyzed yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Paste a client email or select a sample on the left, then click Analyze Request.
            </p>
          </div>
        ) : (
          <>
            {activeTab === 'confirmed' && (
              <div className="space-y-3">
                {confirmed.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    No explicitly confirmed requirements could be verified in the current text.
                  </div>
                ) : (
                  confirmed.map((req) => {
                    const selected = selectedRequirementId === req.id;
                    return (
                      <div
                        key={req.id}
                        className={`rounded-xl border p-3.5 transition-colors ${
                          selected
                            ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/40'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectRequirement(selected ? null : req)}
                          className="w-full text-left"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Confirmed</span>
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {req.category.replace('_', ' ')} ·{' '}
                              {req.evidence?.sourceLabel ?? 'Original Request'}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                            {req.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                            {req.description}
                          </p>
                          {req.evidence && (
                            <div className="mt-2.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950">
                              <div className="font-mono text-slate-800 dark:text-slate-200">
                                &ldquo;{req.evidence.quote}&rdquo;
                              </div>
                              <div className="font-mono mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                Offsets {req.evidence.startOffset}–{req.evidence.endOffset} ·{' '}
                                {req.evidence.verified ? 'Verified verbatim' : 'Unverified'}
                              </div>
                            </div>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'unclear' && (
              <div className="space-y-3">
                {unclear.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    No ambiguous or subjective terms detected.
                  </div>
                ) : (
                  unclear.map((req) => {
                    const selected = selectedRequirementId === req.id;
                    return (
                      <div
                        key={req.id}
                        className={`rounded-xl border p-3.5 transition-colors ${
                          selected
                            ? 'border-amber-500 bg-amber-50/70 dark:border-amber-500 dark:bg-amber-950/40'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectRequirement(selected ? null : req)}
                          className="w-full text-left"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Unclear</span>
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {req.priority} · {req.category.replace('_', ' ')}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                            {req.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {req.ambiguityReason || req.description}
                          </p>
                          {req.evidence && (
                            <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950">
                              <div className="font-mono text-slate-800 dark:text-slate-200">
                                &ldquo;{req.evidence.quote}&rdquo;
                              </div>
                              <div className="font-mono mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                Offsets {req.evidence.startOffset}–{req.evidence.endOffset} ·{' '}
                                {req.evidence.sourceLabel ?? 'Original Request'}
                              </div>
                            </div>
                          )}
                        </button>

                        {req.clarificationQuestion && (
                          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-xs dark:border-slate-800">
                            <span className="text-slate-700 dark:text-slate-300">
                              Ask: {req.clarificationQuestion}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenClarifyWithQuestion(
                                  req.clarificationQuestion!,
                                  req.id
                                )
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
                            >
                              <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
                              <span>Log Answer</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'missing' && (
              <div className="space-y-3">
                {missing.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    All applicable scope gap checks are satisfied.
                  </div>
                ) : (
                  missing.map((req) => {
                    const selected = selectedRequirementId === req.id;
                    return (
                      <div
                        key={req.id}
                        className={`rounded-xl border p-3.5 transition-colors ${
                          selected
                            ? 'border-red-500 bg-red-50/70 dark:border-red-500 dark:bg-red-950/40'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectRequirement(selected ? null : req)}
                          className="w-full text-left"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-400">
                              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Missing Decision</span>
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {req.priority} · {req.category.replace('_', ' ')}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                            {req.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {req.description}
                          </p>
                          <div className="mt-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            No source quotation — not stated in request
                          </div>
                        </button>

                        {req.clarificationQuestion && (
                          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-xs dark:border-slate-800">
                            <span className="text-slate-700 dark:text-slate-300">
                              Ask: {req.clarificationQuestion}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenClarifyWithQuestion(
                                  req.clarificationQuestion!,
                                  req.id
                                )
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
                            >
                              <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
                              <span>Log Answer</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'conflicts' && (
              <div className="space-y-3">
                {conflicts.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    No contradictory timelines, architectures, budgets, or platform policies detected.
                  </div>
                ) : (
                  conflicts.map((conflict) => (
                    <div
                      key={conflict.id}
                      className="rounded-xl border border-red-200 bg-white p-3.5 dark:border-red-900/60 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-400">
                          <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{conflict.resolved ? 'Resolved by Human' : 'Conflict Detected'}</span>
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {conflict.category}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                        {conflict.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {conflict.description}
                      </p>

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => onSelectConflict(conflict, 'A')}
                          className={`rounded-lg border p-2 text-left text-xs transition-colors ${
                            selectedConflict?.conflict.id === conflict.id &&
                            selectedConflict.focusQuote === 'A'
                              ? 'border-red-500 bg-red-50 dark:bg-red-950/50'
                              : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Quote A · Offsets {conflict.quoteA.startOffset}–
                            {conflict.quoteA.endOffset}
                          </div>
                          <div className="font-mono mt-0.5 text-slate-900 dark:text-slate-100">
                            &ldquo;{conflict.quoteA.quote}&rdquo;
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectConflict(conflict, 'B')}
                          className={`rounded-lg border p-2 text-left text-xs transition-colors ${
                            selectedConflict?.conflict.id === conflict.id &&
                            selectedConflict.focusQuote === 'B'
                              ? 'border-red-500 bg-red-50 dark:bg-red-950/50'
                              : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Quote B · Offsets {conflict.quoteB.startOffset}–
                            {conflict.quoteB.endOffset}
                          </div>
                          <div className="font-mono mt-0.5 text-slate-900 dark:text-slate-100">
                            &ldquo;{conflict.quoteB.quote}&rdquo;
                          </div>
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-xs dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleOpenClarifyWithQuestion(conflict.clarificationQuestion)}
                          className="font-medium text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
                        >
                          Request Client Clarification
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleConflictResolved(conflict.id)}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
                        >
                          {conflict.resolved ? 'Reopen Conflict' : 'Mark Human-Resolved'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'clarify' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleSubmitClarification}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Log Client Clarification Answer
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Preserves the original client request verbatim. Answers require human
                    verification before updating Confirmed status and readiness score.
                  </p>

                  <div className="mt-3 space-y-2.5">
                    <div>
                      <label
                        htmlFor="clarify-question-select"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Question or Topic
                      </label>
                      <select
                        id="clarify-question-select"
                        value={questionInput}
                        onChange={(e) => setQuestionInput(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value="">Custom follow-up clarification...</option>
                        {analysis.questions.map((q) => (
                          <option key={q.id} value={q.question}>
                            [{q.priority.toUpperCase()}] {q.question}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="clarify-answer-input"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Client Answer
                      </label>
                      <textarea
                        id="clarify-answer-input"
                        rows={3}
                        value={answerInput}
                        onChange={(e) => setAnswerInput(e.target.value)}
                        placeholder="e.g., Budget is $18,000, launch target is June 30, 2026, and Stripe checkout is required. Our team will supply product catalog CSV and photos."
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!answerInput.trim()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Clarification (Pending Verification)</span>
                    </button>
                  </div>
                </form>

                {/* Clarification History */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Clarification History ({clarifications.length})
                  </h4>
                  {clarifications.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                      No client answers logged yet.
                    </div>
                  ) : (
                    clarifications.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            Round #{idx + 1} ·{' '}
                            {new Date(entry.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              entry.verifiedByHuman
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {entry.verifiedByHuman ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Human-Verified</span>
                              </>
                            ) : (
                              <>
                                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Needs Verification</span>
                              </>
                            )}
                          </span>
                        </div>
                        <div className="mt-1.5 font-medium text-slate-600 dark:text-slate-400">
                          Q: {entry.question}
                        </div>
                        <div className="mt-1 rounded-md bg-slate-50 p-2 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
                          A: {entry.answer}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleVerifyClarification(entry.id)}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              entry.verifiedByHuman
                                ? 'border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {entry.verifiedByHuman
                                ? 'Revoke Verification'
                                : 'Verify & Apply to Brief'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteClarification(entry.id)}
                            className="text-[11px] font-medium text-red-600 hover:underline dark:text-red-400"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
