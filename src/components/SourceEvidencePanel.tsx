import { AlertCircle, Eraser, Eye, FileSearch, Play } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { SAMPLE_REQUESTS } from '../data/samples';
import { ConflictItem, ExtractedRequirement } from '../types/brief';

interface SourceEvidencePanelProps {
  rawRequest: string;
  sanitizedRequest: string;
  warnings: string[];
  selectedRequirement: ExtractedRequirement | null;
  selectedConflict: { conflict: ConflictItem; focusQuote: 'A' | 'B' } | null;
  onChangeRequest: (value: string) => void;
  onSelectSample: (sampleText: string, sampleTitle: string) => void;
  onClear: () => void;
  onAnalyze: () => void;
  onSelectSpanRequirement?: (reqId: string) => void;
}

export function SourceEvidencePanel({
  rawRequest,
  sanitizedRequest,
  warnings,
  selectedRequirement,
  selectedConflict,
  onChangeRequest,
  onSelectSample,
  onClear,
  onAnalyze,
}: SourceEvidencePanelProps) {
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (markRef.current && typeof markRef.current.scrollIntoView === 'function') {
      markRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedRequirement?.id, selectedConflict?.conflict.id, selectedConflict?.focusQuote]);

  const activeHighlight = (() => {
    if (selectedConflict) {
      const q =
        selectedConflict.focusQuote === 'A'
          ? selectedConflict.conflict.quoteA
          : selectedConflict.conflict.quoteB;
      if (q.sourceLabel === 'Original Request' && q.verified) {
        return {
          start: q.startOffset,
          end: q.endOffset,
          tone: 'conflict' as const,
          label: `Conflict Quote ${selectedConflict.focusQuote}`,
        };
      }
    }
    if (
      selectedRequirement?.evidence &&
      selectedRequirement.evidence.verified &&
      !selectedRequirement.evidence.clarificationId
    ) {
      return {
        start: selectedRequirement.evidence.startOffset,
        end: selectedRequirement.evidence.endOffset,
        tone: selectedRequirement.status,
        label: selectedRequirement.title,
      };
    }
    return null;
  })();

  const renderHighlightedSource = () => {
    const text = sanitizedRequest;
    if (!text.trim()) {
      return (
        <span className="text-slate-400 dark:text-slate-500">
          Analyzed text and verified evidence spans will appear here after running analysis.
        </span>
      );
    }

    if (!activeHighlight) {
      return <span>{text}</span>;
    }

    const { start, end, tone } = activeHighlight;
    if (start < 0 || end > text.length || start >= end) {
      return <span>{text}</span>;
    }

    const before = text.slice(0, start);
    const match = text.slice(start, end);
    const after = text.slice(end);

    const markStyle =
      tone === 'confirmed'
        ? 'bg-emerald-100 text-emerald-950 ring-2 ring-emerald-500/70 dark:bg-emerald-900/70 dark:text-emerald-50'
        : tone === 'unclear'
          ? 'bg-amber-100 text-amber-950 ring-2 ring-amber-500/70 dark:bg-amber-900/70 dark:text-amber-50'
          : 'bg-red-100 text-red-950 ring-2 ring-red-500/70 dark:bg-red-900/70 dark:text-red-50';

    return (
      <>
        <span>{before}</span>
        <mark ref={markRef} className={`rounded px-1 py-0.5 font-medium ${markStyle}`}>
          {match}
        </mark>
        <span>{after}</span>
      </>
    );
  };

  const charCount = rawRequest.length;

  return (
    <section
      aria-label="Original client request input and source evidence"
      className="flex h-full flex-col border-b border-slate-200 bg-white lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            01. Client Request Input
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Paste email, chat message, or discovery notes
          </p>
        </div>

        <label className="sr-only" htmlFor="sample-request-select">
          Load sample request
        </label>
        <select
          id="sample-request-select"
          value=""
          onChange={(e) => {
            const found = SAMPLE_REQUESTS.find((s) => s.id === e.target.value);
            if (found) onSelectSample(found.text, found.title);
          }}
          className="h-9 max-w-[170px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="" disabled>
            Load Sample...
          </option>
          {SAMPLE_REQUESTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </div>

      {/* Editable Request Area */}
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <label htmlFor="client-request-input" className="font-medium text-slate-700 dark:text-slate-300">
              Original Request (Editable)
            </label>
            <span className="font-mono tabular-nums">{charCount.toLocaleString()} chars</span>
          </div>
          <textarea
            id="client-request-input"
            value={rawRequest}
            onChange={(e) => onChangeRequest(e.target.value)}
            rows={7}
            placeholder="Paste an unstructured client request here (e.g., email or Slack message)..."
            className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClear}
              disabled={!rawRequest}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>

            <button
              type="button"
              onClick={onAnalyze}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Analyze Request</span>
            </button>
          </div>
        </div>

        {/* Security / Sanitization Warnings */}
        {warnings.length > 0 && (
          <div
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Input Sanitization Notice</span>
            </div>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Source Evidence Highlighting Viewer */}
        <div className="flex flex-1 flex-col border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Eye className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Source Evidence Highlighter</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Untrusted plain text
            </span>
          </div>

          {selectedRequirement?.status === 'missing' && (
            <div className="mt-2 rounded-lg border border-red-200 bg-red-50/70 p-2.5 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              <span className="font-semibold">Missing Decision Selected:</span> &ldquo;
              {selectedRequirement.title}&rdquo; has no source quotation in the client request.
            </div>
          )}

          {selectedRequirement?.evidence?.clarificationId && (
            <div className="mt-2 rounded-lg border border-blue-200 bg-blue-50/70 p-2.5 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
              <span className="font-semibold">
                {selectedRequirement.evidence.sourceLabel}:
              </span>{' '}
              &ldquo;{selectedRequirement.evidence.quote}&rdquo; (Chars{' '}
              {selectedRequirement.evidence.startOffset}–{selectedRequirement.evidence.endOffset})
            </div>
          )}

          <div
            aria-label="Source text with verified evidence highlight"
            className="mt-2 flex-1 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
          >
            {renderHighlightedSource()}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <FileSearch className="h-3 w-3 text-emerald-600" aria-hidden="true" />
              <span>Green: Confirmed</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <FileSearch className="h-3 w-3 text-amber-600" aria-hidden="true" />
              <span>Amber: Unclear</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <FileSearch className="h-3 w-3 text-red-600" aria-hidden="true" />
              <span>Red: Conflict / Missing</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
