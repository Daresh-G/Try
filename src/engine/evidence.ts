import { EvidenceQuote, ExtractedRequirement } from '../types/brief';

/**
 * Validates that an evidence quotation exists verbatim inside the target source text
 * at the recorded character offsets.
 */
export function validateEvidenceQuote(
  sourceText: string,
  evidence?: EvidenceQuote
): boolean {
  if (!evidence || !evidence.quote || typeof sourceText !== 'string') {
    return false;
  }
  if (
    evidence.startOffset < 0 ||
    evidence.endOffset > sourceText.length ||
    evidence.startOffset >= evidence.endOffset
  ) {
    return false;
  }
  const sliced = sourceText.slice(evidence.startOffset, evidence.endOffset);
  return sliced === evidence.quote;
}

/**
 * Creates a verified EvidenceQuote by locating a phrase inside sourceText.
 * Returns undefined if the phrase cannot be grounded verbatim in sourceText.
 */
export function buildVerifiedEvidence(
  sourceText: string,
  startOffset: number,
  endOffset: number,
  options?: { sourceLabel?: string; clarificationId?: string }
): EvidenceQuote | undefined {
  if (
    startOffset < 0 ||
    endOffset > sourceText.length ||
    startOffset >= endOffset
  ) {
    return undefined;
  }
  const quote = sourceText.slice(startOffset, endOffset);
  if (!quote.trim()) {
    return undefined;
  }
  const evidence: EvidenceQuote = {
    quote,
    startOffset,
    endOffset,
    verified: true,
    sourceLabel: options?.sourceLabel ?? 'Original Request',
    clarificationId: options?.clarificationId,
  };
  return validateEvidenceQuote(sourceText, evidence) ? evidence : undefined;
}

/**
 * Searches for a substring inside sourceText (exact first, then case-insensitive)
 * and builds an offset-verified EvidenceQuote.
 */
export function findVerifiedEvidence(
  sourceText: string,
  phrase: string,
  searchFrom = 0,
  options?: { sourceLabel?: string; clarificationId?: string }
): EvidenceQuote | undefined {
  if (!phrase.trim() || !sourceText) return undefined;

  let idx = sourceText.indexOf(phrase, searchFrom);
  if (idx === -1) {
    idx = sourceText.toLowerCase().indexOf(phrase.toLowerCase(), searchFrom);
  }
  if (idx === -1) {
    return undefined;
  }
  return buildVerifiedEvidence(sourceText, idx, idx + phrase.length, options);
}

/**
 * Enforces evidence integrity across an array of extracted requirements.
 * - Missing items MUST NOT carry fabricated evidence quotes.
 * - Confirmed items whose evidence fails verbatim verification are downgraded
 *   to `unclear` and marked `humanReviewRequired: true`.
 */
export function enforceEvidenceIntegrity(
  requirements: ExtractedRequirement[],
  sourceTexts: Record<string, string> // key: 'original' or clarificationId
): ExtractedRequirement[] {
  return requirements.map((req) => {
    if (req.status === 'missing') {
      const { evidence: _removed, ...rest } = req;
      return rest;
    }

    const sourceKey = req.evidence?.clarificationId ?? 'original';
    const targetText = sourceTexts[sourceKey] ?? '';
    const isValid = validateEvidenceQuote(targetText, req.evidence);

    if (!isValid) {
      return {
        ...req,
        status: 'unclear',
        humanReviewRequired: true,
        evidence: req.evidence ? { ...req.evidence, verified: false } : undefined,
        ambiguityReason:
          req.ambiguityReason ||
          'Evidence quotation could not be verified against the source text. Human review required.',
        clarificationQuestion:
          req.clarificationQuestion ||
          `Please verify whether "${req.title}" is explicitly supported by the client's message.`,
      };
    }

    return {
      ...req,
      evidence: req.evidence ? { ...req.evidence, verified: true } : undefined,
    };
  });
}
