export type RequirementCategory =
  | 'objective'
  | 'target_audience'
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'budget'
  | 'responsibility'
  | 'technical'
  | 'acceptance_criteria';

export type ClassificationStatus = 'confirmed' | 'unclear' | 'missing';

export type PriorityLevel = 'critical' | 'important' | 'optional';

export type ProjectType =
  | 'ecommerce'
  | 'saas_web_app'
  | 'marketing_website'
  | 'mobile_app'
  | 'internal_tool'
  | 'api_integration'
  | 'general';

export interface EvidenceQuote {
  quote: string;
  startOffset: number;
  endOffset: number;
  verified: boolean;
  sourceLabel?: string; // e.g., "Original Request" or "Clarification #1"
  clarificationId?: string;
}

export interface ExtractedRequirement {
  id: string;
  title: string;
  description: string;
  category: RequirementCategory;
  status: ClassificationStatus;
  evidence?: EvidenceQuote;
  ambiguityReason?: string;
  clarificationQuestion?: string;
  priority: PriorityLevel;
  humanReviewRequired?: boolean;
  sourceRound: number; // 0 = original request, >= 1 = verified clarification round
}

export interface ConflictItem {
  id: string;
  title: string;
  description: string;
  category: 'timeline' | 'technical' | 'scope' | 'budget';
  quoteA: EvidenceQuote;
  quoteB: EvidenceQuote;
  clarificationQuestion: string;
  resolved: boolean;
}

export interface CategoryWeight {
  category: RequirementCategory;
  label: string;
  weight: number;
}

export interface CategoryScoreDetail {
  category: RequirementCategory;
  label: string;
  weight: number;
  applicable: boolean;
  status: 'confirmed' | 'unclear' | 'missing';
  earned: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
}

export interface ReadinessBreakdown {
  totalScore: number; // 0-100 rounded
  earnedWeight: number;
  totalApplicableWeight: number;
  formulaLabel: string;
  categories: CategoryScoreDetail[];
}

export type BriefSectionKey =
  | 'projectTitle'
  | 'projectObjective'
  | 'targetAudience'
  | 'projectScope'
  | 'confirmedFeatures'
  | 'deliverables'
  | 'timeline'
  | 'budget'
  | 'responsibilities'
  | 'technicalConstraints'
  | 'acceptanceCriteria'
  | 'openDecisions';

export type BriefFieldOrigin = 'client_confirmed' | 'to_be_confirmed' | 'user_edited';

export interface BriefField {
  key: BriefSectionKey;
  label: string;
  value: string;
  origin: BriefFieldOrigin;
  evidenceQuotes: string[];
  lastEditedAt?: string;
}

export type StructuredBrief = Record<BriefSectionKey, BriefField>;

export interface ChecklistItem {
  id: string;
  title: string;
  completed: boolean;
  origin: 'confirmed_deliverable' | 'suggested' | 'user_added';
  evidenceQuote?: string;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  priority: PriorityLevel;
  category: RequirementCategory;
  reason: string;
  relatedRequirementId?: string;
}

export interface ClarificationEntry {
  id: string;
  timestamp: string;
  questionId?: string;
  question: string;
  answer: string;
  verifiedByHuman: boolean;
  appliedAt?: string;
}

export interface AnalysisResult {
  analyzedAt: string;
  sanitizedRequest: string;
  detectedProjectType: ProjectType;
  projectTypeLabel: string;
  requirements: ExtractedRequirement[];
  conflicts: ConflictItem[];
  readiness: ReadinessBreakdown;
  questions: ClarificationQuestion[];
  warnings: string[];
  pendingHumanReviewCount: number;
}

export interface ProjectVersion {
  id: string;
  versionNumber: number;
  timestamp: string;
  summary: string;
  readinessScore: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  conflictCount: number;
  rawRequestSnapshot: string;
  briefSnapshot: StructuredBrief;
  changes: string[];
}

export interface ProjectRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  rawRequest: string;
  clarifications: ClarificationEntry[];
  analysis: AnalysisResult;
  brief: StructuredBrief;
  checklist: ChecklistItem[];
  weights: CategoryWeight[];
  versions: ProjectVersion[];
  providerMode: 'deterministic' | 'optional_ai';
}
