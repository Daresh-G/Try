import {
  BriefField,
  BriefSectionKey,
  ChecklistItem,
  ClarificationQuestion,
  ConflictItem,
  ExtractedRequirement,
  PriorityLevel,
  ProjectType,
  RequirementCategory,
  StructuredBrief,
} from '../types/brief';

const TBC = 'To be confirmed';

function formatConfirmedLines(items: ExtractedRequirement[]): string {
  if (items.length === 0) return TBC;
  return items
    .map((item) => {
      const ev = item.evidence ? ` [Evidence: "${item.evidence.quote}"]` : '';
      return `• ${item.title}${ev}`;
    })
    .join('\n');
}

function collectQuotes(items: ExtractedRequirement[]): string[] {
  return items
    .map((i) => i.evidence?.quote)
    .filter((q): q is string => Boolean(q));
}

function makeField(
  key: BriefSectionKey,
  label: string,
  items: ExtractedRequirement[],
  fallbackValue?: string
): BriefField {
  const confirmed = items.filter((i) => i.status === 'confirmed');
  if (confirmed.length > 0) {
    return {
      key,
      label,
      value: formatConfirmedLines(confirmed),
      origin: 'client_confirmed',
      evidenceQuotes: collectQuotes(confirmed),
    };
  }
  return {
    key,
    label,
    value: fallbackValue ?? TBC,
    origin: 'to_be_confirmed',
    evidenceQuotes: [],
  };
}

export function generateStructuredBrief(
  requirements: ExtractedRequirement[],
  conflicts: ConflictItem[],
  projectTypeLabel: string,
  previousBrief?: StructuredBrief
): StructuredBrief {
  const byCategory = (cat: RequirementCategory) =>
    requirements.filter((r) => r.category === cat);

  const deliverables = byCategory('deliverable');
  const confirmedDeliverables = deliverables.filter((d) => d.status === 'confirmed');
  const confirmedFeatures = byCategory('feature').filter((f) => f.status === 'confirmed');

  const inferredTitle =
    confirmedDeliverables.length > 0
      ? `${confirmedDeliverables[0].title.replace(/^Deliverable:\s*/i, '')} — Project Brief`
      : `${projectTypeLabel} — Project Brief`;

  const scopeParts: string[] = [];
  if (confirmedDeliverables.length > 0) {
    scopeParts.push(
      `Deliverables: ${confirmedDeliverables.map((d) => d.title.replace(/^Deliverable:\s*/i, '')).join(', ')}`
    );
  }
  if (confirmedFeatures.length > 0) {
    scopeParts.push(
      `Confirmed capabilities: ${confirmedFeatures.map((f) => f.title.replace(/^Feature:\s*/i, '')).join(', ')}`
    );
  }

  const openItems = requirements.filter(
    (r) => r.status === 'unclear' || r.status === 'missing'
  );
  const openDecisionLines = [
    ...openItems.map(
      (item) =>
        `• [${item.status === 'unclear' ? 'Unclear' : 'Missing'}] ${item.title}${
          item.evidence ? ` (Quoted: "${item.evidence.quote}")` : ''
        }`
    ),
    ...conflicts
      .filter((c) => !c.resolved)
      .map(
        (c) =>
          `• [Conflict] ${c.title} ("${c.quoteA.quote}" vs. "${c.quoteB.quote}")`
      ),
  ];

  const generated: StructuredBrief = {
    projectTitle: {
      key: 'projectTitle',
      label: 'Project Title',
      value: inferredTitle,
      origin: confirmedDeliverables.length > 0 ? 'client_confirmed' : 'to_be_confirmed',
      evidenceQuotes: collectQuotes(confirmedDeliverables),
    },
    projectObjective: makeField('projectObjective', 'Project Objective', byCategory('objective')),
    targetAudience: makeField('targetAudience', 'Target Audience', byCategory('target_audience')),
    projectScope: {
      key: 'projectScope',
      label: 'Project Scope (Confirmed Only)',
      value: scopeParts.length > 0 ? scopeParts.join('\n') : TBC,
      origin: scopeParts.length > 0 ? 'client_confirmed' : 'to_be_confirmed',
      evidenceQuotes: collectQuotes([...confirmedDeliverables, ...confirmedFeatures]),
    },
    confirmedFeatures: makeField('confirmedFeatures', 'Confirmed Features', byCategory('feature')),
    deliverables: makeField('deliverables', 'Deliverables', deliverables),
    timeline: makeField('timeline', 'Timeline & Deadlines', byCategory('date')),
    budget: makeField('budget', 'Budget', byCategory('budget')),
    responsibilities: makeField('responsibilities', 'Responsibilities & Ownership', byCategory('responsibility')),
    technicalConstraints: makeField(
      'technicalConstraints',
      'Technical Constraints',
      [...byCategory('technical'), ...byCategory('constraint').filter((c) => c.status === 'confirmed')]
    ),
    acceptanceCriteria: makeField('acceptanceCriteria', 'Acceptance Criteria', byCategory('acceptance_criteria')),
    openDecisions: {
      key: 'openDecisions',
      label: 'Open Decisions & Conflicts',
      value: openDecisionLines.length > 0 ? openDecisionLines.join('\n') : 'No unresolved decisions remaining.',
      origin: openDecisionLines.length > 0 ? 'to_be_confirmed' : 'client_confirmed',
      evidenceQuotes: [],
    },
  };

  // Preserve manual human edits made by the user across re-analysis!
  if (previousBrief) {
    (Object.keys(generated) as BriefSectionKey[]).forEach((key) => {
      if (previousBrief[key]?.origin === 'user_edited') {
        generated[key] = previousBrief[key];
      }
    });
  }

  return generated;
}

export function generateChecklist(
  requirements: ExtractedRequirement[],
  projectType: ProjectType,
  previousChecklist?: ChecklistItem[]
): ChecklistItem[] {
  const completionMap = new Map<string, boolean>();
  const userAdded: ChecklistItem[] = [];

  if (previousChecklist) {
    for (const item of previousChecklist) {
      completionMap.set(item.title.toLowerCase(), item.completed);
      if (item.origin === 'user_added') {
        userAdded.push(item);
      }
    }
  }

  const confirmedItems = requirements.filter(
    (r) => r.status === 'confirmed' && (r.category === 'deliverable' || r.category === 'feature')
  );

  const confirmedChecklist: ChecklistItem[] = confirmedItems.map((req, index) => {
    const cleanTitle = req.title.replace(/^(Deliverable|Feature):\s*/i, '').trim();
    const title = `Implement & verify: ${cleanTitle}`;
    return {
      id: `chk-conf-${index}-${req.id}`,
      title,
      completed: completionMap.get(title.toLowerCase()) ?? false,
      origin: 'confirmed_deliverable',
      evidenceQuote: req.evidence?.quote,
    };
  });

  // Suggested deliverables kept strictly separate from confirmed client requirements
  const suggestedTemplates: Record<ProjectType, string[]> = {
    ecommerce: [
      'Suggested: Storefront visual design wireframe sign-off',
      'Suggested: Payment & shipping configuration test checklist (pending client confirmation)',
      'Suggested: Launch readiness & mobile responsiveness QA pass',
    ],
    saas_web_app: [
      'Suggested: User flow & permission matrix specification',
      'Suggested: Staging environment deployment & UAT walkthrough',
    ],
    marketing_website: [
      'Suggested: Brand asset & copy collection checklist',
      'Suggested: Cross-browser & SEO metadata pre-launch check',
    ],
    mobile_app: [
      'Suggested: App store submission assets & test build distribution',
      'Suggested: Device compatibility test pass',
    ],
    internal_tool: [
      'Suggested: Role access & audit review with operations team',
      'Suggested: Data migration dry run & operator handoff guide',
    ],
    api_integration: [
      'Suggested: API contract & error-handling documentation',
      'Suggested: Sandbox integration verification suite',
    ],
    general: [
      'Suggested: Kickoff scope sign-off document',
      'Suggested: Staging UAT & handoff documentation',
    ],
  };

  const suggestedItems: ChecklistItem[] =
    confirmedChecklist.length > 0 || requirements.length > 0
      ? suggestedTemplates[projectType].map((title, idx) => ({
          id: `chk-sug-${projectType}-${idx}`,
          title,
          completed: completionMap.get(title.toLowerCase()) ?? false,
          origin: 'suggested',
        }))
      : [];

  return [...confirmedChecklist, ...suggestedItems, ...userAdded];
}

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  critical: 0,
  important: 1,
  optional: 2,
};

export function generateClarificationQuestions(
  requirements: ExtractedRequirement[],
  conflicts: ConflictItem[]
): ClarificationQuestion[] {
  const questions: ClarificationQuestion[] = [];
  const seenText = new Set<string>();

  for (const conflict of conflicts) {
    if (conflict.resolved) continue;
    const norm = conflict.clarificationQuestion.toLowerCase();
    if (!seenText.has(norm)) {
      seenText.add(norm);
      questions.push({
        id: `q-${conflict.id}`,
        question: conflict.clarificationQuestion,
        priority: 'critical',
        category: conflict.category === 'timeline' ? 'date' : conflict.category === 'budget' ? 'budget' : 'technical',
        reason: conflict.title,
      });
    }
  }

  const unresolved = requirements
    .filter((r) => (r.status === 'unclear' || r.status === 'missing') && r.clarificationQuestion)
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  for (const item of unresolved) {
    const qText = item.clarificationQuestion!;
    const norm = qText.toLowerCase();
    if (seenText.has(norm)) continue;
    seenText.add(norm);

    questions.push({
      id: `q-${item.id}`,
      question: qText,
      priority: item.priority,
      category: item.category,
      reason: item.title,
      relatedRequirementId: item.id,
    });
  }

  return questions.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
}

export function buildClientMessage(
  projectName: string,
  questions: ClarificationQuestion[]
): string {
  if (questions.length === 0) {
    return `Hi team,\n\nThank you for sharing the details for "${projectName}". All core requirements look clear and we have no open questions at this time.`;
  }

  const critical = questions.filter((q) => q.priority === 'critical');
  const important = questions.filter((q) => q.priority === 'important');
  const optional = questions.filter((q) => q.priority === 'optional');

  const lines: string[] = [
    `Hi team,`,
    ``,
    `Thank you for sending over your request for "${projectName}". To prepare an accurate scope, timeline, and estimate without making assumptions, could you please clarify the following points?`,
    ``,
  ];

  let idx = 1;
  if (critical.length > 0) {
    lines.push('Critical (Needed to define scope & schedule):');
    for (const q of critical) {
      lines.push(`${idx++}. ${q.question}`);
    }
    lines.push('');
  }
  if (important.length > 0) {
    lines.push('Important (Needed for technical & design alignment):');
    for (const q of important) {
      lines.push(`${idx++}. ${q.question}`);
    }
    lines.push('');
  }
  if (optional.length > 0) {
    lines.push('Optional / Planning Details:');
    for (const q of optional) {
      lines.push(`${idx++}. ${q.question}`);
    }
    lines.push('');
  }

  lines.push('Once confirmed, we will finalize the project brief and delivery plan right away.');
  lines.push('');
  lines.push('Best regards,');
  return lines.join('\n');
}
