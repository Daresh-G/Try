import {
  AnalysisResult,
  CategoryWeight,
  ClarificationEntry,
  ExtractedRequirement,
  PriorityLevel,
  RequirementCategory,
} from '../types/brief';
import { detectAmbiguities } from './ambiguity';
import { generateClarificationQuestions } from './briefGenerator';
import { detectConflicts } from './conflicts';
import { buildVerifiedEvidence, enforceEvidenceIntegrity } from './evidence';
import { sanitizeClientRequest } from './sanitizer';
import { analyzeScopeGaps, detectProjectType } from './scopeGaps';
import { calculateReadinessScore, DEFAULT_CATEGORY_WEIGHTS } from './scoring';

interface PatternExtractor {
  id: string;
  regex: RegExp;
  category: RequirementCategory;
  titleBuilder: (match: RegExpExecArray) => string;
  description: string;
  priority?: PriorityLevel;
}

function titleCase(str: string): string {
  const trimmed = str.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

const KNOWN_DELIVERABLE_PATTERNS: PatternExtractor[] = [
  {
    id: 'deliv-ecommerce',
    regex: /\b(e-?commerce\s+(?:website|site|platform|store|storefront)|online\s+store)\b/gi,
    category: 'deliverable',
    titleBuilder: (m) => `Deliverable: ${titleCase(m[1])}`,
    description: 'Primary storefront web deliverable explicitly requested by the client.',
  },
  {
    id: 'deliv-webapp',
    regex: /\b((?:saas|web)\s+(?:application|app|platform|portal)|customer\s+portal|admin\s+(?:portal|dashboard|panel)|internal\s+(?:tool|dashboard|portal))\b/gi,
    category: 'deliverable',
    titleBuilder: (m) => `Deliverable: ${titleCase(m[1])}`,
    description: 'Explicit web application or portal deliverable.',
  },
  {
    id: 'deliv-mobile',
    regex: /\b((?:ios|android|cross-platform|mobile)\s+(?:app|application))\b/gi,
    category: 'deliverable',
    titleBuilder: (m) => `Deliverable: ${titleCase(m[1])}`,
    description: 'Explicit mobile application deliverable.',
  },
  {
    id: 'deliv-site',
    regex: /\b((?:marketing|company|corporate|brand)\s+(?:website|site)|landing\s+page)\b/gi,
    category: 'deliverable',
    titleBuilder: (m) => `Deliverable: ${titleCase(m[1])}`,
    description: 'Explicit marketing or informational website deliverable.',
  },
  {
    id: 'deliv-api',
    regex: /\b((?:rest|graphql)\s+api|api\s+integration|webhook\s+service|backend\s+service)\b/gi,
    category: 'deliverable',
    titleBuilder: (m) => `Deliverable: ${titleCase(m[1])}`,
    description: 'Explicit backend or API deliverable.',
  },
];

const KNOWN_FEATURE_PATTERNS: PatternExtractor[] = [
  {
    id: 'feat-product-listings',
    regex: /\b(product\s+(?:listings?|catalog|pages?))\b/gi,
    category: 'feature',
    titleBuilder: (m) => `Feature: ${titleCase(m[1])}`,
    description: 'Client explicitly requested product listing functionality.',
  },
  {
    id: 'feat-shopping-cart',
    regex: /\b(shopping\s+cart|cart\s+(?:functionality|drawer|page))\b/gi,
    category: 'feature',
    titleBuilder: (m) => `Feature: ${titleCase(m[1])}`,
    description: 'Client explicitly requested shopping cart functionality.',
  },
  {
    id: 'feat-contact-form',
    regex: /\b(contact\s+form|inquiry\s+form|lead\s+capture\s+form)\b/gi,
    category: 'feature',
    titleBuilder: (m) => `Feature: ${titleCase(m[1])}`,
    description: 'Client explicitly requested a contact or inquiry form.',
  },
  {
    id: 'feat-checkout',
    regex: /\b(checkout\s+(?:flow|process|page)|stripe\s+checkout|paypal\s+checkout)\b/gi,
    category: 'feature',
    titleBuilder: (m) => `Feature: ${titleCase(m[1])}`,
    description: 'Explicitly requested checkout capability.',
  },
  {
    id: 'feat-auth',
    regex: /\b(user\s+authentication|single\s+sign-on|sso(?:\s+with\s+[a-z0-9]+)?|role-based\s+access(?:\s+control)?|member\s+login|user\s+accounts?)\b/gi,
    category: 'feature',
    titleBuilder: (m) => `Feature: ${titleCase(m[1])}`,
    description: 'Explicitly requested authentication or access control capability.',
  },
  {
    id: 'feat-search-filter',
    regex: /\b(search\s+(?:and\s+)?filter(?:ing)?|faceted\s+search|keyword\s+search)\b/gi,
    category: 'feature',
    titleBuilder: (m) => `Feature: ${titleCase(m[1])}`,
    description: 'Explicitly requested search and filtering capability.',
  },
  {
    id: 'feat-dashboard-reports',
    regex: /\b(analytics\s+dashboard|reporting\s+dashboard|csv\s+export|pdf\s+export|invoice\s+generation|email\s+notifications?)\b/gi,
    category: 'feature',
    titleBuilder: (m) => `Feature: ${titleCase(m[1])}`,
    description: 'Explicitly requested reporting, export, or notification feature.',
  },
  {
    id: 'feat-inventory-orders',
    regex: /\b(inventory\s+(?:management|tracking)|order\s+(?:tracking|management)|cms\s+editing)\b/gi,
    category: 'feature',
    titleBuilder: (m) => `Feature: ${titleCase(m[1])}`,
    description: 'Explicitly requested management workflow feature.',
  },
  {
    id: 'feat-payment-confirmed',
    regex: /\b(stripe\s+payments?|paypal\s+integration|credit\s+card\s+payments?\s+via\s+[a-z0-9]+)\b/gi,
    category: 'technical',
    titleBuilder: (m) => `Payment requirement: ${titleCase(m[1])}`,
    description: 'Explicit payment provider stated by the client.',
  },
];

const STRUCTURED_EXTRACTORS: PatternExtractor[] = [
  // Explicit numeric dates or schedules
  {
    id: 'date-explicit',
    regex:
      /\b((?:by|before|on|due|target\s+(?:launch|date)\s*(?:is|:)?)\s+(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4}|Q[1-4]\s+\d{4})|(?:within|in)\s+\d+\s+(?:days?|weeks?|months?)|(?:\d+-(?:week|month|day)\s+(?:timeline|schedule|sprint)))\b/gi,
    category: 'date',
    titleBuilder: (m) => `Confirmed timeline: ${m[1].trim()}`,
    description: 'Concrete calendar date or bounded numeric duration stated by the client.',
  },
  // Explicit numeric budgets
  {
    id: 'budget-explicit',
    regex:
      /\b((?:budget\s*(?:is|of|:|range)?\s*(?:between\s+)?)?(?:\$|USD\s*|EUR\s*|€|GBP\s*|£)\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s*k)?(?:\s*(?:to|-|–|and)\s*(?:\$|USD\s*|EUR\s*|€|GBP\s*|£)?\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s*k)?)?)\b/gi,
    category: 'budget',
    titleBuilder: (m) => `Confirmed budget: ${m[1].trim()}`,
    description: 'Explicit numeric budget or range stated by the client.',
  },
  // Explicit project objectives
  {
    id: 'obj-explicit',
    regex:
      /\b((?:objective|goal|purpose)\s*(?:is|:)\s*[^.!?\n]{8,140}|(?:in\s+order\s+to|to\s+(?:increase|reduce|automate|streamline|replace|launch|improve))\s+[^.!?\n]{8,110})/gi,
    category: 'objective',
    titleBuilder: (m) => `Objective: ${titleCase(m[1])}`,
    description: 'Explicit project objective or measurable goal stated in the request.',
  },
  // Explicit target audience
  {
    id: 'aud-explicit',
    regex:
      /\b((?:target\s+(?:audience|users?|customers?)\s*(?:is|are|:)\s*[^.!?\n]{4,100})|(?:designed\s+for|built\s+for|used\s+by|for\s+(?:b2b|b2c|enterprise|small\s+business|retail|internal|medical|student|warehouse|finance|sales)\s+(?:users|teams|buyers|customers|staff|clients|shoppers|patients|students)[^.!?\n]{0,60}))/gi,
    category: 'target_audience',
    titleBuilder: (m) => `Target audience: ${titleCase(m[1])}`,
    description: 'Explicitly identified user group or customer segment.',
  },
  // Explicit responsibilities & ownership
  {
    id: 'resp-explicit',
    regex:
      /\b((?:client|our\s+team|we|marketing\s+team|internal\s+team|vendor|your\s+team)\s+(?:will|shall|handles?|owns?|provides?|supplies?)\s+[^.!?\n]{6,120}|(?:product\s+(?:data|catalog|copy|photos)|branding\s+assets?|copywriting)\s+(?:will\s+be\s+)?(?:provided|supplied|owned)\s+by\s+[^.!?\n]{3,60}|(?:post-launch\s+(?:maintenance|support)|maintenance\s+and\s+support|sla)\s*(?:is|:|\s+handled\s+by)\s*[^.!?\n]{4,100})/gi,
    category: 'responsibility',
    titleBuilder: (m) => `Responsibility: ${titleCase(m[1])}`,
    description: 'Explicit allocation of content, data, approval, or maintenance ownership.',
  },
  // Explicit technical constraints
  {
    id: 'tech-explicit',
    regex:
      /\b((?:built\s+with|using|tech\s+stack\s*(?:is|:)|hosted\s+on|deployed\s+on|must\s+(?:integrate\s+with|comply\s+with|support))\s+[^.!?\n]{4,100}|(?:wcag\s+2\.[01]\s+aa|gdpr|hipaa|soc\s*2|oauth\s*2\.0|postgresql|mysql|aws|gcp|azure|react|typescript|next\.js|shopify|stripe|salesforce)(?:\s+(?:compliance|integration|hosting|database|frontend|backend))?)/gi,
    category: 'technical',
    titleBuilder: (m) => `Technical constraint: ${titleCase(m[1])}`,
    description: 'Explicit technology, hosting, integration, or compliance constraint.',
  },
  // Explicit acceptance criteria
  {
    id: 'acc-explicit',
    regex:
      /\b((?:acceptance\s+criteria|sign-off\s+criteria)\s*(?:is|are|:)\s*[^.!?\n]{6,140}|must\s+(?:load\s+in\s+under|load\s+under|support\s+at\s+least|pass\s+uat|achieve\s+\d+%)\s+[^.!?\n]{4,90}|\d{2,3}(?:\.\d+)?%\s+uptime)/gi,
    category: 'acceptance_criteria',
    titleBuilder: (m) => `Acceptance criteria: ${titleCase(m[1])}`,
    description: 'Explicit measurable acceptance or testing requirement.',
  },
];

function extractConfirmedFromText(
  text: string,
  options?: { sourceLabel?: string; clarificationId?: string; sourceRound?: number }
): ExtractedRequirement[] {
  if (!text.trim()) return [];
  const extracted: ExtractedRequirement[] = [];
  const seenKey = new Set<string>();
  const sourceRound = options?.sourceRound ?? 0;

  const allPatterns = [
    ...KNOWN_DELIVERABLE_PATTERNS,
    ...KNOWN_FEATURE_PATTERNS,
    ...STRUCTURED_EXTRACTORS,
  ];

  for (const pat of allPatterns) {
    pat.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = pat.regex.exec(text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      const evidence = buildVerifiedEvidence(text, start, end, options);
      if (!evidence) continue;

      const title = pat.titleBuilder(m);
      const dedupeKey = `${pat.category}:${title.toLowerCase()}`;
      if (seenKey.has(dedupeKey)) continue;
      seenKey.add(dedupeKey);

      extracted.push({
        id: `conf-${pat.id}-${sourceRound}-${start}`,
        title,
        description: pat.description,
        category: pat.category,
        status: 'confirmed',
        evidence,
        priority: pat.priority ?? 'important',
        sourceRound,
      });
    }
  }

  // Fallback clause extractor for explicit "with X, Y and Z" or bulleted features when not already matched
  const listClauseRegex = /\b(?:include|includes|including|features?\s*:|requirements?\s*:|must\s+have)\s+([^.!?\n]{6,160})/gi;
  let lm: RegExpExecArray | null;
  while ((lm = listClauseRegex.exec(text)) !== null) {
    const clause = lm[1];
    const clauseStart = lm.index + lm[0].indexOf(clause);
    const parts = clause.split(/,|\band\b|\n|•|-/i);
    let cursor = 0;
    for (const rawPart of parts) {
      const trimmed = rawPart.trim();
      if (trimmed.length < 4 || trimmed.length > 55) {
        cursor += rawPart.length + 1;
        continue;
      }
      // Skip vague adjectives alone
      if (/^(modern|simple|fast|asap|affordable|user-friendly|attractive|professional|scalable)$/i.test(trimmed)) {
        cursor += rawPart.length + 1;
        continue;
      }
      const localIdx = text.indexOf(trimmed, clauseStart + cursor);
      if (localIdx !== -1) {
        const alreadyCovered = extracted.some(
          (ex) =>
            ex.evidence &&
            ((localIdx >= ex.evidence.startOffset && localIdx <= ex.evidence.endOffset) ||
              ex.title.toLowerCase().includes(trimmed.toLowerCase()))
        );
        if (!alreadyCovered) {
          const ev = buildVerifiedEvidence(text, localIdx, localIdx + trimmed.length, options);
          if (ev) {
            extracted.push({
              id: `conf-clause-${sourceRound}-${localIdx}`,
              title: `Feature: ${titleCase(trimmed)}`,
              description: 'Explicit capability listed by the client.',
              category: 'feature',
              status: 'confirmed',
              evidence: ev,
              priority: 'important',
              sourceRound,
            });
          }
        }
      }
      cursor += rawPart.length + 1;
    }
  }

  return extracted;
}

export function analyzeProjectRequest(
  rawRequest: string,
  clarifications: ClarificationEntry[] = [],
  weights: CategoryWeight[] = DEFAULT_CATEGORY_WEIGHTS
): AnalysisResult {
  const sanitization = sanitizeClientRequest(rawRequest);
  const cleanOriginal = sanitization.cleanText;

  if (!cleanOriginal.trim()) {
    const emptyReadiness = calculateReadinessScore([], weights, 'general');
    return {
      analyzedAt: new Date().toISOString(),
      sanitizedRequest: '',
      detectedProjectType: 'general',
      projectTypeLabel: 'Awaiting Request',
      requirements: [],
      conflicts: [],
      readiness: emptyReadiness,
      questions: [],
      warnings: sanitization.warnings,
      pendingHumanReviewCount: 0,
    };
  }

  const sourceTexts: Record<string, string> = {
    original: cleanOriginal,
  };

  // Extract from original request
  const confirmedOriginal = extractConfirmedFromText(cleanOriginal, {
    sourceLabel: 'Original Request',
    sourceRound: 0,
  });
  const unclearOriginal = detectAmbiguities(cleanOriginal, {
    sourceLabel: 'Original Request',
    sourceRound: 0,
  });

  // Extract from human-verified clarifications ONLY; keep unverified ones pending human review
  const verifiedConfirmed: ExtractedRequirement[] = [];
  const verifiedUnclear: ExtractedRequirement[] = [];
  const unverifiedPending: ExtractedRequirement[] = [];
  let pendingHumanReviewCount = 0;

  const verifiedTextBlocks: string[] = [cleanOriginal];

  clarifications.forEach((entry, idx) => {
    const cleanAns = sanitizeClientRequest(entry.answer).cleanText.trim();
    if (!cleanAns) return;

    sourceTexts[entry.id] = cleanAns;
    const round = idx + 1;
    const label = `Clarification #${round}`;

    if (entry.verifiedByHuman) {
      verifiedTextBlocks.push(cleanAns);
      verifiedConfirmed.push(
        ...extractConfirmedFromText(cleanAns, {
          sourceLabel: label,
          clarificationId: entry.id,
          sourceRound: round,
        })
      );
      verifiedUnclear.push(
        ...detectAmbiguities(cleanAns, {
          sourceLabel: label,
          clarificationId: entry.id,
          sourceRound: round,
        })
      );
    } else {
      pendingHumanReviewCount += 1;
      const ev = buildVerifiedEvidence(cleanAns, 0, cleanAns.length, {
        sourceLabel: `${label} (Unverified)`,
        clarificationId: entry.id,
      });
      unverifiedPending.push({
        id: `pending-review-${entry.id}`,
        title: `Pending human verification: "${entry.question.slice(0, 60)}${entry.question.length > 60 ? '...' : ''}"`,
        description:
          'Client answer was entered manually and awaits human verification before being treated as a confirmed requirement.',
        category: 'constraint',
        status: 'unclear',
        evidence: ev,
        ambiguityReason: 'Manual clarification answers require human verification before upgrading readiness.',
        clarificationQuestion: 'Review and confirm this client answer in the Clarification Loop panel.',
        priority: 'important',
        humanReviewRequired: true,
        sourceRound: round,
      });
    }
  });

  const combinedVerifiedText = verifiedTextBlocks.join('\n');
  const { type: detectedProjectType, label: projectTypeLabel } =
    detectProjectType(combinedVerifiedText);

  // If a verified clarification directly confirms a previously unclear category (e.g., date/budget/complexity),
  // resolve matching unclear items from original text only when verified answer supplies concrete category info.
  const verifiedCategories = new Set(verifiedConfirmed.map((c) => c.category));
  const filteredUnclearOriginal = unclearOriginal.filter((u) => {
    if (u.category === 'date' && verifiedCategories.has('date')) return false;
    if (u.category === 'budget' && verifiedCategories.has('budget')) return false;
    if (
      u.id.includes('amb-simple') &&
      clarifications.some(
        (c) =>
          c.verifiedByHuman &&
          /\b(simple|phase\s*1|mvp|design|admin|scope|feature)\b/i.test(c.question + ' ' + c.answer)
      )
    ) {
      return false;
    }
    if (
      u.id.includes('amb-modern') &&
      clarifications.some(
        (c) =>
          c.verifiedByHuman &&
          /\b(modern|brand|palette|reference|style|design|minimalist)\b/i.test(c.question + ' ' + c.answer)
      )
    ) {
      return false;
    }
    return true;
  });

  const allConfirmed = [...confirmedOriginal, ...verifiedConfirmed];
  const allUnclear = [...filteredUnclearOriginal, ...verifiedUnclear, ...unverifiedPending];

  // Scope gaps evaluated against combined verified text + confirmed categories
  const missingGaps = analyzeScopeGaps(
    combinedVerifiedText,
    detectedProjectType,
    allConfirmed
  );

  // Enforce evidence integrity across every requirement
  const validatedRequirements = enforceEvidenceIntegrity(
    [...allConfirmed, ...allUnclear, ...missingGaps],
    sourceTexts
  );

  // Detect conflicts on original + verified text
  const conflicts = [
    ...detectConflicts(cleanOriginal, { sourceLabel: 'Original Request' }),
  ];

  const readiness = calculateReadinessScore(
    validatedRequirements,
    weights,
    detectedProjectType
  );
  const questions = generateClarificationQuestions(validatedRequirements, conflicts);

  return {
    analyzedAt: new Date().toISOString(),
    sanitizedRequest: cleanOriginal,
    detectedProjectType,
    projectTypeLabel,
    requirements: validatedRequirements,
    conflicts,
    readiness,
    questions,
    warnings: sanitization.warnings,
    pendingHumanReviewCount,
  };
}
