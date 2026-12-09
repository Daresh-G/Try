import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  GitCompare,
  HelpCircle,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { SAMPLE_REQUESTS } from '../data/samples';
import { analyzeProjectRequest } from '../engine/analyzer';
import { ExtractedRequirement } from '../types/brief';
import { ThemeToggle } from './ThemeToggle';

interface LandingPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartAnalyzing: (initialSampleText?: string, initialTitle?: string) => void;
  savedProjectCount: number;
}

export function LandingPage({
  theme,
  onToggleTheme,
  onStartAnalyzing,
  savedProjectCount,
}: LandingPageProps) {
  const [previewSampleId, setPreviewSampleId] = useState<string>(SAMPLE_REQUESTS[0].id);
  const [selectedPreviewReqId, setSelectedPreviewReqId] = useState<string | null>(null);

  const activeSample = useMemo(
    () => SAMPLE_REQUESTS.find((s) => s.id === previewSampleId) ?? SAMPLE_REQUESTS[0],
    [previewSampleId]
  );

  const previewAnalysis = useMemo(
    () => analyzeProjectRequest(activeSample.text),
    [activeSample.text]
  );

  const confirmed = previewAnalysis.requirements.filter((r) => r.status === 'confirmed');
  const unclear = previewAnalysis.requirements.filter((r) => r.status === 'unclear');
  const missing = previewAnalysis.requirements.filter((r) => r.status === 'missing');

  const selectedReq: ExtractedRequirement | undefined = previewAnalysis.requirements.find(
    (r) => r.id === selectedPreviewReqId
  );

  const renderHighlightedPreviewText = () => {
    const text = previewAnalysis.sanitizedRequest;
    const ev = selectedReq?.evidence;
    if (!ev || !ev.verified) {
      return <span>{text}</span>;
    }
    const before = text.slice(0, ev.startOffset);
    const match = text.slice(ev.startOffset, ev.endOffset);
    const after = text.slice(ev.endOffset);
    const markClass =
      selectedReq?.status === 'confirmed'
        ? 'bg-emerald-100 text-emerald-950 ring-1 ring-emerald-500/50 dark:bg-emerald-900/60 dark:text-emerald-100'
        : 'bg-amber-100 text-amber-950 ring-1 ring-amber-500/50 dark:bg-amber-900/60 dark:text-amber-100';

    return (
      <>
        <span>{before}</span>
        <mark className={`rounded px-1 py-0.5 font-medium ${markClass}`}>{match}</mark>
        <span>{after}</span>
      </>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            BriefReady AI
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex"
          >
            <a
              href="#capabilities"
              className="transition-colors hover:text-blue-600 hover:underline underline-offset-4 dark:hover:text-blue-400 whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="transition-colors hover:text-blue-600 hover:underline underline-offset-4 dark:hover:text-blue-400 whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#preview"
              className="transition-colors hover:text-blue-600 hover:underline underline-offset-4 dark:hover:text-blue-400 whitespace-nowrap shrink-0"
            >
              Live Preview
            </a>
            <a
              href="#privacy"
              className="transition-colors hover:text-blue-600 hover:underline underline-offset-4 dark:hover:text-blue-400 whitespace-nowrap shrink-0"
            >
              Privacy
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onStartAnalyzing(activeSample.text, activeSample.title)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <span>Start Analyzing</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="border-b border-slate-200 bg-gradient-to-b from-white via-slate-50 to-slate-50 dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950">
          <div className="mx-auto max-w-7xl px-6 py-16 lg:py-20">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl"
            >
              <p className="text-sm font-semibold tracking-wide text-teal-700 dark:text-teal-400">
                Project Brief Intelligence Platform
              </p>
              <h1 className="font-display mt-3 text-4xl font-bold tracking-tight text-slate-900 text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1] dark:text-white">
                From Vague Requests to Clear Project Plans.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Transform unstructured client emails and chat threads into structured,
                evidence-backed project briefs. BriefReady AI separates explicitly confirmed
                requirements from ambiguous wording and missing scope decisions without
                fabricating dates, budgets, or deliverables.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onStartAnalyzing(activeSample.text, activeSample.title)}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                >
                  <span>Start Analyzing</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#preview"
                  className="inline-flex h-11 items-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Inspect Interactive Demo
                </a>
                {savedProjectCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onStartAnalyzing()}
                    className="inline-flex h-11 items-center rounded-lg px-3 text-sm font-medium text-blue-700 underline-offset-4 hover:underline dark:text-blue-400 whitespace-nowrap shrink-0"
                  >
                    Open Saved Projects ({savedProjectCount})
                  </button>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Deterministic local NLP engine</span>
                <span aria-hidden="true">·</span>
                <span>Zero API keys required</span>
                <span aria-hidden="true">·</span>
                <span>Verbatim source offset verification</span>
                <span aria-hidden="true">·</span>
                <span>Markdown &amp; print-ready PDF export</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Interactive Dashboard Preview */}
        <section id="preview" className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                Interactive Intelligence Preview
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                See how evidence, ambiguity, and gaps are separated in real time
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="tablist"
                aria-label="Sample client requests"
                className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
              >
                {SAMPLE_REQUESTS.slice(0, 3).map((sample) => {
                  const active = sample.id === previewSampleId;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setPreviewSampleId(sample.id);
                        setSelectedPreviewReqId(null);
                      }}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {sample.title}
                    </button>
                  );
                })}
              </div>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            </div>
          </div>

          <div className="mt-8 grid gap-6 rounded-xl border border-slate-200 bg-white p-6 lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
            {/* Left: Source Request with Interactive Highlight */}
            <div className="flex flex-col justify-between border-b border-slate-200 pb-6 lg:col-span-5 lg:border-r lg:border-b-0 lg:pr-6 lg:pb-0 dark:border-slate-800">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Original Client Message
                  </span>
                  <span>{activeSample.category}</span>
                </div>
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {renderHighlightedPreviewText()}
                </div>
                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  Select any Confirmed or Unclear item on the right to highlight its exact
                  verified quotation in the original text.
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Rule-Based Readiness Score
                  </div>
                  <div className="font-mono mt-0.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                    {previewAnalysis.readiness.totalScore}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStartAnalyzing(activeSample.text, activeSample.title)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  <span>Open in Full Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Right: Live Classification Breakdown */}
            <div className="grid gap-6 sm:grid-cols-3 lg:col-span-7">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Confirmed ({confirmed.length})</span>
                </div>
                <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {confirmed.slice(0, 5).map((item) => {
                    const isSelected = selectedPreviewReqId === item.id;
                    return (
                      <li key={item.id} className="py-2 first:pt-0">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPreviewReqId(isSelected ? null : item.id)
                          }
                          className={`w-full rounded-md p-1.5 text-left text-xs transition-colors ${
                            isSelected
                              ? 'bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-100'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {item.title}
                          </div>
                          {item.evidence && (
                            <div className="font-mono mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                              &ldquo;{item.evidence.quote}&rdquo; · {item.evidence.startOffset}–
                              {item.evidence.endOffset}
                            </div>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Unclear ({unclear.length})</span>
                </div>
                <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {unclear.slice(0, 5).map((item) => {
                    const isSelected = selectedPreviewReqId === item.id;
                    return (
                      <li key={item.id} className="py-2 first:pt-0">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPreviewReqId(isSelected ? null : item.id)
                          }
                          className={`w-full rounded-md p-1.5 text-left text-xs transition-colors ${
                            isSelected
                              ? 'bg-amber-50 text-amber-950 dark:bg-amber-950/60 dark:text-amber-100'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {item.title}
                          </div>
                          {item.evidence && (
                            <div className="font-mono mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                              &ldquo;{item.evidence.quote}&rdquo; · {item.evidence.startOffset}–
                              {item.evidence.endOffset}
                            </div>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
                  <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Missing ({missing.length})</span>
                </div>
                <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {missing.slice(0, 5).map((item) => (
                    <li key={item.id} className="py-2 first:pt-0 text-xs">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        No source quote · To be confirmed
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {previewAnalysis.conflicts.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              <div className="flex items-center gap-2 font-medium">
                <GitCompare className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {previewAnalysis.conflicts.length} scope/timeline conflicts detected in this
                  sample — surfaced for human review instead of auto-resolving.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onStartAnalyzing(activeSample.text, activeSample.title)}
                className="font-semibold underline underline-offset-4 hover:text-red-700 dark:hover:text-white whitespace-nowrap shrink-0"
              >
                Review Conflicts
              </button>
            </div>
          )}
        </section>

        {/* Capabilities Bento Grid */}
        <section
          id="capabilities"
          className="border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50"
        >
          <div className="mx-auto max-w-7xl px-6 py-16">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-teal-700 dark:text-teal-400">
                Core Capabilities
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Built for project leads who cannot afford silent assumptions
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-400">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Verbatim Evidence Verification</span>
                </div>
                <h3 className="font-display mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                  Every confirmed requirement is anchored to exact character offsets
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Every Confirmed and Unclear item stores its exact verbatim substring and
                  character indices from the client request. Any ungrounded claim is rejected
                  or flagged for human verification, and Missing decisions never invent dates,
                  budgets, or payment gateways.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Ambiguity Detection</span>
                </div>
                <h3 className="font-display mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                  Flags subjective terms automatically
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Detects vague phrases such as modern, simple, ASAP, affordable, and scalable,
                  explains why each introduces delivery risk, and generates targeted client
                  questions.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-400">
                  <GitCompare className="h-4 w-4" aria-hidden="true" />
                  <span>Conflict Detection</span>
                </div>
                <h3 className="font-display mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                  Surfaces contradictions side by side
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Identifies conflicting launch dates, incompatible offline-vs-cloud
                  requirements, and contradicting platform scopes—presenting both quotes for
                  human resolution.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Clarification Loop &amp; Version History</span>
                </div>
                <h3 className="font-display mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                  Human-verified updates with transparent readiness scoring
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Enter client answers manually without altering the original request. Answers
                  require human verification before updating Confirmed classifications, brief
                  sections, deliverables checklist items, and the weighted readiness calculation.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="mx-auto max-w-7xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">
              Four-Stage Workflow
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              From unstructured email to sign-off ready specification
            </h2>
          </div>

          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01. Ingest & Sanitize',
                text: 'Paste raw email or chat text. Input is sanitized and treated strictly as untrusted data, never system instructions.',
              },
              {
                step: '02. Classify with Evidence',
                text: 'Deterministic NLP extracts Confirmed items with character offsets, flags Unclear phrasing, and isolates Missing decisions.',
              },
              {
                step: '03. Clarify & Verify',
                text: 'Copy prioritized client questions, log answers in the Clarification Loop, and verify each update manually.',
              },
              {
                step: '04. Edit & Export',
                text: 'Refine every brief section with clear human-vs-client provenance and export to Markdown, plain text, or print PDF.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="border-t border-slate-300 pt-5 dark:border-slate-700"
              >
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {item.step}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy & Security Section */}
        <section
          id="privacy"
          className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50"
        >
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-6 py-14 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Local-First Privacy &amp; Responsible Design</span>
              </div>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Your client requests stay in your browser by default
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                BriefReady AI executes its core extraction, ambiguity detection, conflict
                checks, and readiness scoring deterministically on your device using
                LocalStorage. No project text is transmitted externally, and you can permanently
                purge all local project data in one click from the workspace.
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onStartAnalyzing(activeSample.text, activeSample.title)}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <span className="font-display font-semibold text-slate-800 dark:text-slate-200">
              BriefReady AI
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>From Vague Requests to Clear Project Plans</span>
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </footer>
    </div>
  );
}
