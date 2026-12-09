import {
  BriefSectionKey,
  CategoryWeight,
  ChecklistItem,
  ClarificationQuestion,
  ProjectRecord,
  ProjectVersion,
  StructuredBrief,
} from '../types/brief';
import { analyzeProjectRequest } from './analyzer';
import { buildClientMessage, generateChecklist, generateStructuredBrief } from './briefGenerator';
import { escapePlainText } from './sanitizer';
import { DEFAULT_CATEGORY_WEIGHTS } from './scoring';

export const STORAGE_KEY_PROJECTS = 'briefready_ai_projects_v1';
export const STORAGE_KEY_ACTIVE_ID = 'briefready_ai_active_project_v1';
export const STORAGE_KEY_THEME = 'briefready_ai_theme_v1';

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function computeVersionChanges(
  previous: ProjectVersion | undefined,
  currentScore: number,
  confirmedCount: number,
  unclearCount: number,
  missingCount: number,
  currentBrief: StructuredBrief
): string[] {
  if (!previous) {
    return ['Initial analysis snapshot created'];
  }

  const changes: string[] = [];
  const scoreDiff = currentScore - previous.readinessScore;
  if (scoreDiff !== 0) {
    changes.push(
      `Readiness score ${scoreDiff > 0 ? '+' : ''}${scoreDiff}% (${previous.readinessScore}% → ${currentScore}%)`
    );
  }
  if (confirmedCount !== previous.confirmedCount) {
    const d = confirmedCount - previous.confirmedCount;
    changes.push(`Confirmed requirements ${d > 0 ? '+' : ''}${d} (${confirmedCount} total)`);
  }
  if (unclearCount !== previous.unclearCount) {
    const d = unclearCount - previous.unclearCount;
    changes.push(`Unclear phrases ${d > 0 ? '+' : ''}${d} (${unclearCount} remaining)`);
  }
  if (missingCount !== previous.missingCount) {
    const d = missingCount - previous.missingCount;
    changes.push(`Missing decisions ${d > 0 ? '+' : ''}${d} (${missingCount} remaining)`);
  }

  (Object.keys(currentBrief) as BriefSectionKey[]).forEach((key) => {
    const prevField = previous.briefSnapshot[key];
    const currField = currentBrief[key];
    if (prevField && currField && prevField.value !== currField.value) {
      changes.push(`Updated "${currField.label}"`);
    }
  });

  if (changes.length === 0) {
    changes.push('Saved snapshot (no structural changes)');
  }
  return changes;
}

export function createProjectRecord(
  name: string,
  rawRequest: string,
  weights: CategoryWeight[] = DEFAULT_CATEGORY_WEIGHTS
): ProjectRecord {
  const now = new Date().toISOString();
  const analysis = analyzeProjectRequest(rawRequest, [], weights);
  const brief = generateStructuredBrief(
    analysis.requirements,
    analysis.conflicts,
    analysis.projectTypeLabel
  );
  const checklist = generateChecklist(analysis.requirements, analysis.detectedProjectType);

  const confirmedCount = analysis.requirements.filter((r) => r.status === 'confirmed').length;
  const unclearCount = analysis.requirements.filter((r) => r.status === 'unclear').length;
  const missingCount = analysis.requirements.filter((r) => r.status === 'missing').length;

  const initialVersion: ProjectVersion = {
    id: createId('ver'),
    versionNumber: 1,
    timestamp: now,
    summary: 'Initial request analysis',
    readinessScore: analysis.readiness.totalScore,
    confirmedCount,
    unclearCount,
    missingCount,
    conflictCount: analysis.conflicts.length,
    rawRequestSnapshot: rawRequest,
    briefSnapshot: brief,
    changes: ['Initial analysis created'],
  };

  return {
    id: createId('proj'),
    name: name.trim() || 'Untitled Project Brief',
    createdAt: now,
    updatedAt: now,
    rawRequest,
    clarifications: [],
    analysis,
    brief,
    checklist,
    weights,
    versions: [initialVersion],
    providerMode: 'deterministic',
  };
}

export function loadProjectsFromStorage(storage: Storage = window.localStorage): ProjectRecord[] {
  try {
    const raw = storage.getItem(STORAGE_KEY_PROJECTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectsToStorage(
  projects: ProjectRecord[],
  storage: Storage = window.localStorage
): boolean {
  try {
    storage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(projects));
    return true;
  } catch {
    return false;
  }
}

export function clearAllLocalProjects(storage: Storage = window.localStorage): void {
  try {
    storage.removeItem(STORAGE_KEY_PROJECTS);
    storage.removeItem(STORAGE_KEY_ACTIVE_ID);
  } catch {
    // ignore storage errors
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    }
  } catch {
    return false;
  }
  return false;
}

export function exportBriefAsMarkdown(project: ProjectRecord): string {
  const lines: string[] = [
    `# ${escapePlainText(project.brief.projectTitle.value)}`,
    ``,
    `- **Project Name:** ${escapePlainText(project.name)}`,
    `- **Project Type:** ${project.analysis.projectTypeLabel}`,
    `- **Brief Readiness Score:** ${project.analysis.readiness.totalScore}% (${project.analysis.readiness.earnedWeight}/${project.analysis.readiness.totalApplicableWeight} pts)`,
    `- **Generated:** ${new Date(project.updatedAt).toLocaleString()}`,
    ``,
    `---`,
    ``,
  ];

  (Object.keys(project.brief) as BriefSectionKey[]).forEach((key) => {
    const field = project.brief[key];
    const originTag =
      field.origin === 'user_edited'
        ? 'Human-Edited'
        : field.origin === 'client_confirmed'
          ? 'Client-Confirmed'
          : 'Unresolved / To Be Confirmed';
    lines.push(`## ${field.label} _(${originTag})_`);
    lines.push('');
    lines.push(escapePlainText(field.value));
    if (field.evidenceQuotes.length > 0) {
      lines.push('');
      lines.push(
        `> Evidence references: ${field.evidenceQuotes.map((q) => `"${escapePlainText(q)}"`).join('; ')}`
      );
    }
    lines.push('');
  });

  if (project.analysis.conflicts.length > 0) {
    lines.push(`## Detected Conflicts (Requires Human Clarification)`);
    lines.push('');
    project.analysis.conflicts.forEach((c, idx) => {
      lines.push(
        `${idx + 1}. **${escapePlainText(c.title)}**: "${escapePlainText(c.quoteA.quote)}" vs. "${escapePlainText(c.quoteB.quote)}"`
      );
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function exportBriefAsPlainText(project: ProjectRecord): string {
  const lines: string[] = [
    `${project.brief.projectTitle.value.toUpperCase()}`,
    `Project: ${project.name}`,
    `Readiness Score: ${project.analysis.readiness.totalScore}% (${project.analysis.readiness.earnedWeight}/${project.analysis.readiness.totalApplicableWeight} pts)`,
    `============================================================`,
    ``,
  ];

  (Object.keys(project.brief) as BriefSectionKey[]).forEach((key) => {
    const field = project.brief[key];
    const originLabel =
      field.origin === 'user_edited'
        ? '[Human-Edited]'
        : field.origin === 'client_confirmed'
          ? '[Client-Confirmed]'
          : '[To Be Confirmed]';
    lines.push(`${field.label} ${originLabel}`);
    lines.push(field.value);
    if (field.evidenceQuotes.length > 0) {
      lines.push(`Evidence: ${field.evidenceQuotes.map((q) => `"${q}"`).join('; ')}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

export function exportChecklistAsText(checklist: ChecklistItem[]): string {
  const confirmed = checklist.filter((c) => c.origin === 'confirmed_deliverable');
  const suggested = checklist.filter((c) => c.origin === 'suggested');
  const added = checklist.filter((c) => c.origin === 'user_added');

  const lines: string[] = ['DELIVERABLES CHECKLIST', ''];
  if (confirmed.length > 0) {
    lines.push('Confirmed Client Deliverables:');
    confirmed.forEach((item) => {
      lines.push(`[${item.completed ? 'x' : ' '}] ${item.title}${item.evidenceQuote ? ` (Evidence: "${item.evidenceQuote}")` : ''}`);
    });
    lines.push('');
  }
  if (added.length > 0) {
    lines.push('Team-Added Items:');
    added.forEach((item) => {
      lines.push(`[${item.completed ? 'x' : ' '}] ${item.title}`);
    });
    lines.push('');
  }
  if (suggested.length > 0) {
    lines.push('Suggested Deliverables (Pending Client Confirmation):');
    suggested.forEach((item) => {
      lines.push(`[${item.completed ? 'x' : ' '}] ${item.title}`);
    });
  }
  return lines.join('\n');
}

export function exportQuestionsAsText(
  projectName: string,
  questions: ClarificationQuestion[]
): string {
  return buildClientMessage(projectName, questions);
}
