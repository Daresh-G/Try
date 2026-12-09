import { ConflictItem, EvidenceQuote } from '../types/brief';
import { buildVerifiedEvidence } from './evidence';

interface SpanMatch {
  quote: EvidenceQuote;
  raw: string;
}

function findAllRegexMatches(
  text: string,
  regex: RegExp,
  options?: { sourceLabel?: string; clarificationId?: string }
): SpanMatch[] {
  const matches: SpanMatch[] = [];
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const r = new RegExp(regex.source, flags);
  let m: RegExpExecArray | null;
  while ((m = r.exec(text)) !== null) {
    const ev = buildVerifiedEvidence(text, m.index, m.index + m[0].length, options);
    if (ev) {
      matches.push({ quote: ev, raw: m[0] });
    }
  }
  return matches;
}

export function detectConflicts(
  sourceText: string,
  options?: { sourceLabel?: string; clarificationId?: string }
): ConflictItem[] {
  if (!sourceText.trim()) return [];
  const conflicts: ConflictItem[] = [];

  // 1. Conflicting explicit dates or deadlines (e.g., "by May 1" vs "by July 15", or "within 2 weeks" vs "in 3 months")
  const explicitDateRegex =
    /\b(?:by|before|launch(?:ing)?\s+on|deliver(?:ed)?\s+by|due)\s+(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4}|Q[1-4]\s+\d{4})/gi;
  const dateMatches = findAllRegexMatches(sourceText, explicitDateRegex, options);
  if (dateMatches.length >= 2) {
    const first = dateMatches[0];
    const second = dateMatches.find(
      (d) => d.raw.toLowerCase() !== first.raw.toLowerCase()
    );
    if (second) {
      conflicts.push({
        id: `conflict-dates-${first.quote.startOffset}-${second.quote.startOffset}`,
        title: 'Conflicting delivery dates detected',
        description: `Two different target dates ("${first.raw}" and "${second.raw}") appear in the request. Confirm which milestone or final launch date takes precedence.`,
        category: 'timeline',
        quoteA: first.quote,
        quoteB: second.quote,
        clarificationQuestion: `You mentioned both "${first.raw}" and "${second.raw}". Which date is the final launch target, and is the earlier date for a partial phase?`,
        resolved: false,
      });
    }
  }

  // 2. Conflicting numeric durations (e.g., "within 2 weeks" vs "8-week timeline" or "3 months")
  const durationRegex = /\b(?:within|in|takes?|timeline\s+of)\s+(\d+)\s+(days?|weeks?|months?)\b/gi;
  const durMatches: { span: SpanMatch; days: number }[] = [];
  let dm: RegExpExecArray | null;
  while ((dm = durationRegex.exec(sourceText)) !== null) {
    const ev = buildVerifiedEvidence(sourceText, dm.index, dm.index + dm[0].length, options);
    if (!ev) continue;
    const val = parseInt(dm[1], 10);
    const unit = dm[2].toLowerCase();
    const mult = unit.startsWith('month') ? 30 : unit.startsWith('week') ? 7 : 1;
    durMatches.push({ span: { quote: ev, raw: dm[0] }, days: val * mult });
  }
  if (durMatches.length >= 2) {
    const minD = durMatches.reduce((a, b) => (a.days <= b.days ? a : b));
    const maxD = durMatches.reduce((a, b) => (a.days >= b.days ? a : b));
    if (maxD.days - minD.days >= 14) {
      conflicts.push({
        id: `conflict-duration-${minD.span.quote.startOffset}-${maxD.span.quote.startOffset}`,
        title: 'Conflicting project timelines stated',
        description: `The request specifies "${minD.span.raw}" alongside "${maxD.span.raw}". Clarify whether these apply to separate phases or reflect conflicting expectations.`,
        category: 'timeline',
        quoteA: minD.span.quote,
        quoteB: maxD.span.quote,
        clarificationQuestion: `Please clarify the discrepancy between "${minD.span.raw}" and "${maxD.span.raw}".`,
        resolved: false,
      });
    }
  }

  // 3. Offline / no-backend / static-only vs cloud sync / backend / accounts / e-commerce cart
  const staticOrOffline = findAllRegexMatches(
    sourceText,
    /\b(?:strictly\s+offline|completely\s+offline|no\s+backend|static\s+(?:html\s+)?(?:site|website)|no\s+server|no\s+database)\b/gi,
    options
  );
  const requiresBackend = findAllRegexMatches(
    sourceText,
    /\b(?:real-time\s+cloud\s+sync|cloud\s+database|multi-tenant|user\s+accounts?|login\s+portal|live\s+chat|payment\s+processing|inventory\s+database)\b/gi,
    options
  );
  if (staticOrOffline.length > 0 && requiresBackend.length > 0) {
    conflicts.push({
      id: `conflict-arch-static-backend-${staticOrOffline[0].quote.startOffset}`,
      title: 'Incompatible architecture constraints (Offline/Static vs. Backend/Cloud)',
      description: `The request asks for "${staticOrOffline[0].raw}" while also requiring "${requiresBackend[0].raw}", which typically needs server-side infrastructure or cloud persistence.`,
      category: 'technical',
      quoteA: staticOrOffline[0].quote,
      quoteB: requiresBackend[0].quote,
      clarificationQuestion: `You requested "${staticOrOffline[0].raw}" as well as "${requiresBackend[0].raw}". Should backend persistence be included, or should that feature be deferred?`,
      resolved: false,
    });
  }

  // 4. "No login required" vs "User authentication / personal dashboard"
  const noAuth = findAllRegexMatches(
    sourceText,
    /\b(?:no\s+login(?:\s+required)?|without\s+authentication|no\s+user\s+accounts?)\b/gi,
    options
  );
  const needsAuth = findAllRegexMatches(
    sourceText,
    /\b(?:user\s+authentication|sso|single\s+sign-on|role-based\s+access|member\s+login|personal\s+dashboards?)\b/gi,
    options
  );
  if (noAuth.length > 0 && needsAuth.length > 0) {
    conflicts.push({
      id: `conflict-auth-${noAuth[0].quote.startOffset}`,
      title: 'Contradictory authentication requirements',
      description: `"${noAuth[0].raw}" conflicts with "${needsAuth[0].raw}".`,
      category: 'technical',
      quoteA: noAuth[0].quote,
      quoteB: needsAuth[0].quote,
      clarificationQuestion: `Should users access the system without logging in ("${noAuth[0].raw}"), or is "${needsAuth[0].raw}" required for specific roles?`,
      resolved: false,
    });
  }

  // 5. "No third-party integrations" vs explicit external services (Stripe, Salesforce, Shopify, Google, Slack, OAuth)
  const noThirdParty = findAllRegexMatches(
    sourceText,
    /\b(?:no\s+third-party\s+(?:integrations?|services?|apis?)|zero\s+external\s+dependencies)\b/gi,
    options
  );
  const externalService = findAllRegexMatches(
    sourceText,
    /\b(?:stripe|paypal|salesforce|hubspot|shopify|slack\s+integration|google\s+calendar|oauth|sendgrid|twilio)\b/gi,
    options
  );
  if (noThirdParty.length > 0 && externalService.length > 0) {
    conflicts.push({
      id: `conflict-integrations-${noThirdParty[0].quote.startOffset}`,
      title: 'Conflicting third-party integration policy',
      description: `"${noThirdParty[0].raw}" conflicts with the requested external service "${externalService[0].raw}".`,
      category: 'technical',
      quoteA: noThirdParty[0].quote,
      quoteB: externalService[0].quote,
      clarificationQuestion: `You noted "${noThirdParty[0].raw}" while also mentioning "${externalService[0].raw}". Is an exception approved for this integration?`,
      resolved: false,
    });
  }

  // 6. Platform exclusivity conflict (e.g. "iOS only" vs "Android app" or "web-only" vs "native mobile app")
  const iosOnly = findAllRegexMatches(sourceText, /\bios[\s-]+only\b/gi, options);
  const androidReq = findAllRegexMatches(sourceText, /\b(?:android\s+app|google\s+play|cross-platform)\b/gi, options);
  if (iosOnly.length > 0 && androidReq.length > 0) {
    conflicts.push({
      id: `conflict-platform-${iosOnly[0].quote.startOffset}`,
      title: 'Conflicting target platform scope',
      description: `"${iosOnly[0].raw}" contradicts "${androidReq[0].raw}".`,
      category: 'scope',
      quoteA: iosOnly[0].quote,
      quoteB: androidReq[0].quote,
      clarificationQuestion: `Please confirm whether Phase 1 targets iOS exclusively or requires Android/cross-platform support.`,
      resolved: false,
    });
  }

  // 7. Conflicting explicit budgets (e.g., "$2,000" and "$15,000")
  const budgetMatches: { span: SpanMatch; amount: number }[] = [];
  const budgetRegex = /(?:budget\s+(?:of|is|capped\s+at)?\s*)?(?:\$|USD\s*|EUR\s*|€)\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\s*k)?\b/gi;
  let bm: RegExpExecArray | null;
  while ((bm = budgetRegex.exec(sourceText)) !== null) {
    const ev = buildVerifiedEvidence(sourceText, bm.index, bm.index + bm[0].length, options);
    if (!ev) continue;
    let num = parseFloat(bm[1].replace(/,/g, ''));
    if (/k\b/i.test(bm[0])) num *= 1000;
    budgetMatches.push({ span: { quote: ev, raw: bm[0] }, amount: num });
  }
  if (budgetMatches.length >= 2) {
    const minB = budgetMatches.reduce((a, b) => (a.amount <= b.amount ? a : b));
    const maxB = budgetMatches.reduce((a, b) => (a.amount >= b.amount ? a : b));
    // Ignore if part of an explicit range like "between $5,000 and $8,000"
    const betweenText = sourceText.slice(
      Math.min(minB.span.quote.startOffset, maxB.span.quote.startOffset),
      Math.max(minB.span.quote.endOffset, maxB.span.quote.endOffset)
    );
    if (!/\b(?:to|and|-|–)\b/i.test(betweenText) && maxB.amount > minB.amount * 1.2) {
      conflicts.push({
        id: `conflict-budget-${minB.span.quote.startOffset}-${maxB.span.quote.startOffset}`,
        title: 'Multiple conflicting budget figures stated',
        description: `Two distinct budget figures ("${minB.span.raw}" and "${maxB.span.raw}") appear in the request.`,
        category: 'budget',
        quoteA: minB.span.quote,
        quoteB: maxB.span.quote,
        clarificationQuestion: `Which figure represents the approved project budget: "${minB.span.raw}" or "${maxB.span.raw}"?`,
        resolved: false,
      });
    }
  }

  // 8. Urgent / minimal timeline vs heavy enterprise scope
  const urgentSpan = findAllRegexMatches(
    sourceText,
    /\b(?:asap|within\s+(?:[1-7]\s+days|1\s+week|2\s+weeks)|by\s+next\s+week)\b/gi,
    options
  );
  const heavyScope = findAllRegexMatches(
    sourceText,
    /\b(?:enterprise\s+erp|custom\s+machine\s+learning|multi-tenant\s+saas|native\s+ios\s+and\s+android|full\s+marketplace\s+with\s+vendor\s+payouts)\b/gi,
    options
  );
  if (urgentSpan.length > 0 && heavyScope.length > 0) {
    conflicts.push({
      id: `conflict-scope-timeline-${urgentSpan[0].quote.startOffset}`,
      title: 'Timeline expectation conflicts with stated scope complexity',
      description: `The timeline "${urgentSpan[0].raw}" is paired with complex scope ("${heavyScope[0].raw}") that typically requires phased delivery.`,
      category: 'timeline',
      quoteA: urgentSpan[0].quote,
      quoteB: heavyScope[0].quote,
      clarificationQuestion: `Given the complexity of "${heavyScope[0].raw}", can we define a smaller Phase 1 MVP to meet "${urgentSpan[0].raw}" or adjust the launch schedule?`,
      resolved: false,
    });
  }

  return conflicts;
}
