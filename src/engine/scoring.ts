import {
  CategoryScoreDetail,
  CategoryWeight,
  ExtractedRequirement,
  ProjectType,
  ReadinessBreakdown,
  RequirementCategory,
} from '../types/brief';

export const DEFAULT_CATEGORY_WEIGHTS: CategoryWeight[] = [
  { category: 'objective', label: 'Project Objective', weight: 10 },
  { category: 'target_audience', label: 'Target Audience', weight: 10 },
  { category: 'deliverable', label: 'Deliverables', weight: 15 },
  { category: 'feature', label: 'Core Features', weight: 15 },
  { category: 'date', label: 'Timeline & Deadlines', weight: 12 },
  { category: 'budget', label: 'Budget & Ceiling', weight: 12 },
  { category: 'responsibility', label: 'Responsibilities & Ownership', weight: 10 },
  { category: 'technical', label: 'Technical Constraints', weight: 8 },
  { category: 'acceptance_criteria', label: 'Acceptance Criteria', weight: 8 },
];

export function getApplicableCategories(projectType: ProjectType): Set<RequirementCategory> {
  const base = new Set<RequirementCategory>([
    'objective',
    'target_audience',
    'deliverable',
    'feature',
    'date',
    'budget',
    'responsibility',
    'technical',
    'acceptance_criteria',
  ]);
  if (projectType === 'api_integration') {
    base.delete('target_audience');
  }
  return base;
}

export function calculateReadinessScore(
  requirements: ExtractedRequirement[],
  weights: CategoryWeight[] = DEFAULT_CATEGORY_WEIGHTS,
  projectType: ProjectType = 'general'
): ReadinessBreakdown {
  const applicableSet = getApplicableCategories(projectType);
  const categories: CategoryScoreDetail[] = [];

  let earnedWeight = 0;
  let totalApplicableWeight = 0;

  for (const w of weights) {
    const applicable = applicableSet.has(w.category);
    const items = requirements.filter((r) => r.category === w.category);

    const confirmedCount = items.filter((r) => r.status === 'confirmed').length;
    const unclearCount = items.filter((r) => r.status === 'unclear').length;
    const missingCount = items.filter((r) => r.status === 'missing').length;

    let status: 'confirmed' | 'unclear' | 'missing' = 'missing';
    if (confirmedCount > 0 && unclearCount === 0 && missingCount === 0) {
      status = 'confirmed';
    } else if (unclearCount > 0 || (confirmedCount > 0 && missingCount > 0)) {
      status = 'unclear';
    } else {
      status = 'missing';
    }

    const earned = applicable && status === 'confirmed' ? w.weight : 0;

    if (applicable) {
      totalApplicableWeight += w.weight;
      earnedWeight += earned;
    }

    categories.push({
      category: w.category,
      label: w.label,
      weight: w.weight,
      applicable,
      status,
      earned,
      confirmedCount,
      unclearCount,
      missingCount,
    });
  }

  const totalScore =
    totalApplicableWeight > 0
      ? Math.round((earnedWeight / totalApplicableWeight) * 100)
      : 0;

  return {
    totalScore,
    earnedWeight,
    totalApplicableWeight,
    formulaLabel: `${earnedWeight} / ${totalApplicableWeight} applicable weight pts = ${totalScore}% (Confirmed = full weight; Unclear or Missing = 0 until clarified)`,
    categories,
  };
}
