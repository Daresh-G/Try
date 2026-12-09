import {
  ExtractedRequirement,
  PriorityLevel,
  ProjectType,
  RequirementCategory,
} from '../types/brief';

export function detectProjectType(text: string): {
  type: ProjectType;
  label: string;
} {
  const lower = text.toLowerCase();

  const scores: Record<ProjectType, number> = {
    ecommerce: 0,
    saas_web_app: 0,
    marketing_website: 0,
    mobile_app: 0,
    internal_tool: 0,
    api_integration: 0,
    general: 0,
  };

  if (/\b(e-commerce|ecommerce|online store|shopping cart|product listings|checkout|sku|catalog|storefront)\b/i.test(lower)) {
    scores.ecommerce += 5;
  }
  if (/\b(saas|subscription|multi-tenant|billing|workspace|analytics dashboard|web app|web application|portal)\b/i.test(lower)) {
    scores.saas_web_app += 4;
  }
  if (/\b(landing page|marketing site|marketing website|brochure|portfolio|company website|brand website)\b/i.test(lower)) {
    scores.marketing_website += 4;
  }
  if (/\b(mobile app|ios|android|react native|flutter|app store|google play)\b/i.test(lower)) {
    scores.mobile_app += 4;
  }
  if (/\b(internal tool|back-office|back office|admin panel|employee|crm|erp|inventory tracker|hr portal)\b/i.test(lower)) {
    scores.internal_tool += 4;
  }
  if (/\b(api|webhook|microservice|integration|etl|sync service|backend service)\b/i.test(lower)) {
    scores.api_integration += 4;
  }

  let best: ProjectType = 'general';
  let bestScore = 0;
  for (const [key, val] of Object.entries(scores) as [ProjectType, number][]) {
    if (val > bestScore) {
      bestScore = val;
      best = key;
    }
  }

  const labels: Record<ProjectType, string> = {
    ecommerce: 'E-Commerce Platform',
    saas_web_app: 'SaaS / Web Application',
    marketing_website: 'Marketing & Content Website',
    mobile_app: 'Mobile Application',
    internal_tool: 'Internal Operations Tool',
    api_integration: 'API & System Integration',
    general: 'Custom Software Project',
  };

  return { type: best, label: labels[best] };
}

interface GapRule {
  id: string;
  category: RequirementCategory;
  title: string;
  description: string;
  question: string;
  priority: PriorityLevel;
  /** Optional predicate to skip irrelevant gaps for certain project types */
  appliesTo?: (projectType: ProjectType, text: string) => boolean;
  /** Keywords or confirmed category check indicating this gap is already addressed */
  satisfiedByText?: RegExp;
}

const GAP_RULES: GapRule[] = [
  {
    id: 'gap-objective',
    category: 'objective',
    title: 'Missing measurable project objective',
    description:
      'No explicit business outcome, problem statement, or success goal was stated in the request.',
    question:
      'What primary business problem should this project solve, and how will you measure success after launch?',
    priority: 'important',
  },
  {
    id: 'gap-audience',
    category: 'target_audience',
    title: 'Missing target audience definition',
    description:
      'The intended end users, customer segments, or internal user roles are not specified.',
    question:
      'Who are the primary target users or customer segments (and what devices/languages do they use)?',
    priority: 'important',
  },
  {
    id: 'gap-deadline',
    category: 'date',
    title: 'Missing exact deadline or launch schedule',
    description:
      'No specific calendar date, milestone schedule, or numeric timeline constraint was provided.',
    question:
      'What is the exact target launch date or milestone schedule you are working toward?',
    priority: 'critical',
  },
  {
    id: 'gap-budget',
    category: 'budget',
    title: 'Missing approved budget or cost ceiling',
    description:
      'No numeric budget range, funding cap, or billing preference was stated.',
    question:
      'What is the approved budget range or cost ceiling for design, development, and launch?',
    priority: 'critical',
  },
  {
    id: 'gap-ecommerce-payment',
    category: 'technical',
    title: 'Missing payment & checkout requirements',
    description:
      'An e-commerce storefront was requested, but payment methods, currencies, tax rules, and shipping workflows are unstated.',
    question:
      'Which payment methods/gateways, currencies, tax calculations, and shipping workflows are required at checkout?',
    priority: 'critical',
    appliesTo: (type) => type === 'ecommerce',
    satisfiedByText: /\b(stripe|paypal|adyen|square|payment\s+(?:gateway|processing|methods?)|credit\s+card|checkout\s+flow|invoice\s+billing|cod|cash\s+on\s+delivery)\b/i,
  },
  {
    id: 'gap-ecommerce-catalog',
    category: 'responsibility',
    title: 'Missing product data & content ownership',
    description:
      'It is not stated who will supply product descriptions, SKUs, pricing, and photography, or how inventory is updated.',
    question:
      'Who owns preparing and uploading product catalog data, images, and pricing, and how many products will launch initially?',
    priority: 'critical',
    appliesTo: (type) => type === 'ecommerce',
    satisfiedByText: /\b(product\s+(?:data|copy|photos|catalog)\s+(?:provided|supplied|owned|managed)\s+by|csv\s+import|erp\s+inventory|we\s+will\s+provide\s+(?:all\s+)?product)\b/i,
  },
  {
    id: 'gap-content-ownership',
    category: 'responsibility',
    title: 'Missing content & asset ownership',
    description:
      'Responsibilities for copywriting, branding assets, photography, and stakeholder sign-off are not assigned.',
    question:
      'Who will provide final copywriting, branding assets, and legal/privacy policies, and who holds final approval?',
    priority: 'important',
    appliesTo: (type) => type !== 'ecommerce' && type !== 'api_integration',
  },
  {
    id: 'gap-technical-constraints',
    category: 'technical',
    title: 'Missing technical stack & hosting constraints',
    description:
      'Preferred tech stack, hosting environment, browser/device support, or compliance requirements are not specified.',
    question:
      'Are there required technologies, hosting environments, third-party integrations, or security/compliance standards (e.g., GDPR, SSO)?',
    priority: 'important',
  },
  {
    id: 'gap-acceptance-criteria',
    category: 'acceptance_criteria',
    title: 'Missing acceptance & sign-off criteria',
    description:
      'No objective test criteria, performance benchmarks, or UAT approval conditions were provided.',
    question:
      'What specific functional tests, performance targets, or UAT criteria must pass before final acceptance?',
    priority: 'important',
  },
  {
    id: 'gap-maintenance',
    category: 'responsibility',
    title: 'Missing post-launch maintenance & support plan',
    description:
      'Ongoing hosting management, bug fixes, content updates, and SLA expectations after launch are unstated.',
    question:
      'Who will handle hosting, monitoring, and ongoing maintenance or content updates after launch?',
    priority: 'optional',
  },
  {
    id: 'gap-deliverables',
    category: 'deliverable',
    title: 'Missing concrete deliverable artifacts',
    description:
      'No specific deliverable outputs (such as design mockups, source code repository, or documentation) were named.',
    question:
      'Which concrete deliverables do you expect at handoff (e.g., UI prototypes, deployed app, source code, admin guide)?',
    priority: 'critical',
  },
];

export function analyzeScopeGaps(
  sourceText: string,
  projectType: ProjectType,
  existingRequirements: ExtractedRequirement[]
): ExtractedRequirement[] {
  if (!sourceText.trim()) return [];

  const confirmedCategories = new Set(
    existingRequirements
      .filter((r) => r.status === 'confirmed')
      .map((r) => r.category)
  );

  const gaps: ExtractedRequirement[] = [];

  for (const rule of GAP_RULES) {
    if (rule.appliesTo && !rule.appliesTo(projectType, sourceText)) {
      continue;
    }

    if (rule.satisfiedByText) {
      if (rule.satisfiedByText.test(sourceText)) {
        continue;
      }
    } else if (confirmedCategories.has(rule.category)) {
      // Category already has at least one confirmed requirement.
      // For 'responsibility', still check if content ownership vs maintenance is covered cleanly:
      if (rule.id === 'gap-maintenance' && !/\b(maintenance|support|sla|post-launch|ongoing\s+updates)\b/i.test(sourceText)) {
        // still surface maintenance as optional gap
      } else {
        continue;
      }
    }

    // Missing requirements MUST NOT contain fabricated source quotations
    gaps.push({
      id: `missing-${rule.id}`,
      title: rule.title,
      description: rule.description,
      category: rule.category,
      status: 'missing',
      clarificationQuestion: rule.question,
      priority: rule.priority,
      sourceRound: 0,
    });
  }

  return gaps;
}
