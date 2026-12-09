import { ExtractedRequirement, PriorityLevel, RequirementCategory } from '../types/brief';
import { buildVerifiedEvidence } from './evidence';

interface AmbiguityRule {
  id: string;
  pattern: RegExp;
  label: string;
  category: RequirementCategory;
  priority: PriorityLevel;
  reason: string;
  question: string;
}

const AMBIGUITY_RULES: AmbiguityRule[] = [
  {
    id: 'amb-modern',
    pattern: /\b(modern|sleek|contemporary|fresh|cutting-edge|trendy)\b/gi,
    label: 'Subjective visual style',
    category: 'constraint',
    priority: 'important',
    reason:
      'Subjective design adjectives do not define layout density, visual references, brand palette, or component styling.',
    question:
      'Can you share 2–3 reference websites or brand guidelines that illustrate what "modern" means for your visual direction?',
  },
  {
    id: 'amb-attractive',
    pattern: /\b(attractive|beautiful|nice|pretty|stunning|eye-catching|clean look|professional)\b/gi,
    label: 'Subjective aesthetic expectation',
    category: 'constraint',
    priority: 'optional',
    reason:
      'Aesthetic quality is interpreted differently by stakeholders unless anchored to concrete brand standards or examples.',
    question:
      'What specific brand assets, typography, or example interfaces reflect the look and feel you expect?',
  },
  {
    id: 'amb-simple',
    pattern: /\b(simple|minimal|basic|lightweight|straightforward|easy)\b/gi,
    label: 'Undefined complexity boundary',
    category: 'feature',
    priority: 'important',
    reason:
      '"Simple" could refer to minimal visual UI, fewer user steps, or reduced backend features—each implies very different engineering scope.',
    question:
      'When you describe the solution as "simple", does that refer to the visual interface, fewer features in Phase 1, or simplified admin management?',
  },
  {
    id: 'amb-user-friendly',
    pattern: /\b(user-friendly|user friendly|intuitive|seamless|smooth)\b/gi,
    label: 'Unmeasured usability goal',
    category: 'acceptance_criteria',
    priority: 'important',
    reason:
      'Usability terms lack measurable acceptance criteria such as target user proficiency, accessibility standard, or task completion flow.',
    question:
      'Who are the primary users, and are there specific accessibility (e.g., WCAG AA) or usability benchmarks required for sign-off?',
  },
  {
    id: 'amb-asap',
    pattern: /\b(asap|as soon as possible|soon|quickly|fast|urgent|urgently|right away|immediately|timely)\b/gi,
    label: 'Unbounded delivery timeframe',
    category: 'date',
    priority: 'critical',
    reason:
      'Urgency phrases do not specify a calendar target date, milestone schedule, or external launch event.',
    question:
      'What is your exact target launch date or hard external deadline, and is a phased MVP release acceptable?',
  },
  {
    id: 'amb-affordable',
    pattern: /\b(affordable|cheap|inexpensive|low-cost|low cost|budget-friendly|cost-effective|reasonable price|not too expensive)\b/gi,
    label: 'Unbounded budget expectation',
    category: 'budget',
    priority: 'critical',
    reason:
      'Relative cost descriptors do not establish a numeric budget range or spending cap needed to size scope.',
    question:
      'What approved budget range or ceiling have you allocated for this project?',
  },
  {
    id: 'amb-scalable',
    pattern: /\b(scalable|enterprise-grade|high-performance|high performance|fast-loading|robust|future-proof|secure)\b/gi,
    label: 'Unquantified non-functional requirement',
    category: 'technical',
    priority: 'important',
    reason:
      'Performance, scale, and security adjectives cannot be engineered or tested without numeric targets (traffic volume, latency, or compliance standards).',
    question:
      'What concrete traffic volume, concurrent user count, uptime target, or security/compliance standards must the system support?',
  },
  {
    id: 'amb-open-ended',
    pattern: /\b(etc\.?|and more|and so on|similar features|things like that|various)\b/gi,
    label: 'Open-ended scope phrasing',
    category: 'feature',
    priority: 'critical',
    reason:
      'Open-ended phrases leave deliverable boundaries undefined and create scope-creep risk during implementation.',
    question:
      'Please list the exact features intended by open-ended wording so they can be scoped and estimated accurately.',
  },
  {
    id: 'amb-ai-smart',
    pattern: /\b(ai-powered|smart|intelligent|automated)\b/gi,
    label: 'Unspecified automation or AI behavior',
    category: 'feature',
    priority: 'important',
    reason:
      'Terms like "smart" or "automated" do not clarify whether rule-based logic, third-party APIs, or human-in-the-loop review is expected.',
    question:
      'Which specific workflow steps should be automated, and what rules or approvals should govern the output?',
  },
];

export function detectAmbiguities(
  sourceText: string,
  options?: { sourceLabel?: string; clarificationId?: string; sourceRound?: number }
): ExtractedRequirement[] {
  if (!sourceText.trim()) return [];

  const results: ExtractedRequirement[] = [];
  const seenOffsets = new Set<string>();
  const sourceRound = options?.sourceRound ?? 0;

  for (const rule of AMBIGUITY_RULES) {
    rule.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.pattern.exec(sourceText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const offsetKey = `${start}:${end}`;
      if (seenOffsets.has(offsetKey)) continue;

      // Avoid matching "fast" inside "breakfast" etc. already protected by \b,
      // and avoid matching "simple" if preceded by "not " or negated context unless still ambiguous.
      const evidence = buildVerifiedEvidence(sourceText, start, end, {
        sourceLabel: options?.sourceLabel ?? 'Original Request',
        clarificationId: options?.clarificationId,
      });

      if (!evidence) continue;
      seenOffsets.add(offsetKey);

      const matchedTerm = evidence.quote;
      results.push({
        id: `unclear-${rule.id}-${sourceRound}-${start}`,
        title: `Unclear wording: "${matchedTerm}" (${rule.label})`,
        description: rule.reason,
        category: rule.category,
        status: 'unclear',
        evidence,
        ambiguityReason: rule.reason,
        clarificationQuestion: rule.question,
        priority: rule.priority,
        sourceRound,
      });
    }
  }

  return results.sort(
    (a, b) => (a.evidence?.startOffset ?? 0) - (b.evidence?.startOffset ?? 0)
  );
}
