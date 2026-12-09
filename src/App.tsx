import { ArrowLeft, FolderKanban, History, Plus, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BriefOutputsPanel } from './components/BriefOutputsPanel';
import { IntelligencePanel } from './components/IntelligencePanel';
import { LandingPage } from './components/LandingPage';
import { PrintableBrief } from './components/PrintableBrief';
import { ProjectHistoryModal } from './components/ProjectHistoryModal';
import { SourceEvidencePanel } from './components/SourceEvidencePanel';
import { ThemeToggle } from './components/ThemeToggle';
import { SAMPLE_REQUESTS } from './data/samples';
import { analyzeProjectRequest } from './engine/analyzer';
import { generateChecklist, generateStructuredBrief } from './engine/briefGenerator';
import { calculateReadinessScore, DEFAULT_CATEGORY_WEIGHTS } from './engine/scoring';
import {
  clearAllLocalProjects,
  computeVersionChanges,
  createId,
  createProjectRecord,
  loadProjectsFromStorage,
  saveProjectsToStorage,
  STORAGE_KEY_ACTIVE_ID,
  STORAGE_KEY_THEME,
} from './engine/storage';
import {
  BriefSectionKey,
  CategoryWeight,
  ChecklistItem,
  ClarificationEntry,
  ConflictItem,
  ExtractedRequirement,
  ProjectRecord,
  ProjectVersion,
} from './types/brief';

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [view, setView] = useState<'landing' | 'workspace'>('landing');

  const [projects, setProjects] = useState<ProjectRecord[]>(() => {
    const existing = loadProjectsFromStorage();
    if (existing.length > 0) return existing;
    return [
      createProjectRecord(
        SAMPLE_REQUESTS[0].title,
        SAMPLE_REQUESTS[0].text,
        DEFAULT_CATEGORY_WEIGHTS
      ),
    ];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    try {
      const savedActive = window.localStorage.getItem(STORAGE_KEY_ACTIVE_ID);
      if (savedActive) return savedActive;
    } catch {
      // ignore
    }
    return '';
  });

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];

  const [selectedRequirement, setSelectedRequirement] =
    useState<ExtractedRequirement | null>(null);
  const [selectedConflict, setSelectedConflict] = useState<{
    conflict: ConflictItem;
    focusQuote: 'A' | 'B';
  } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'projects' | 'versions' | 'privacy'>(
    'projects'
  );

  // Sync theme to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist projects and active project ID to LocalStorage
  useEffect(() => {
    saveProjectsToStorage(projects);
  }, [projects]);

  useEffect(() => {
    if (activeProject?.id) {
      try {
        window.localStorage.setItem(STORAGE_KEY_ACTIVE_ID, activeProject.id);
      } catch {
        // ignore
      }
    }
  }, [activeProject?.id]);

  const updateProject = (
    updater: (proj: ProjectRecord) => ProjectRecord,
    versionSummary?: string
  ) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== activeProject.id) return p;
        const updated = updater(p);
        const now = new Date().toISOString();

        if (!versionSummary) {
          return { ...updated, updatedAt: now };
        }

        const prevVer = updated.versions[updated.versions.length - 1];
        const confirmedCount = updated.analysis.requirements.filter(
          (r) => r.status === 'confirmed'
        ).length;
        const unclearCount = updated.analysis.requirements.filter(
          (r) => r.status === 'unclear'
        ).length;
        const missingCount = updated.analysis.requirements.filter(
          (r) => r.status === 'missing'
        ).length;

        const changes = computeVersionChanges(
          prevVer,
          updated.analysis.readiness.totalScore,
          confirmedCount,
          unclearCount,
          missingCount,
          updated.brief
        );

        const nextVer: ProjectVersion = {
          id: createId('ver'),
          versionNumber: (prevVer?.versionNumber ?? 0) + 1,
          timestamp: now,
          summary: versionSummary,
          readinessScore: updated.analysis.readiness.totalScore,
          confirmedCount,
          unclearCount,
          missingCount,
          conflictCount: updated.analysis.conflicts.length,
          rawRequestSnapshot: updated.rawRequest,
          briefSnapshot: updated.brief,
          changes,
        };

        return {
          ...updated,
          updatedAt: now,
          versions: [...updated.versions, nextVer],
        };
      })
    );
  };

  const reanalyzeProject = (
    proj: ProjectRecord,
    nextRawRequest: string,
    nextClarifications: ClarificationEntry[],
    nextWeights: CategoryWeight[]
  ): ProjectRecord => {
    const nextAnalysis = analyzeProjectRequest(
      nextRawRequest,
      nextClarifications,
      nextWeights
    );
    const nextBrief = generateStructuredBrief(
      nextAnalysis.requirements,
      nextAnalysis.conflicts,
      nextAnalysis.projectTypeLabel,
      proj.brief
    );
    const nextChecklist = generateChecklist(
      nextAnalysis.requirements,
      nextAnalysis.detectedProjectType,
      proj.checklist
    );
    return {
      ...proj,
      rawRequest: nextRawRequest,
      clarifications: nextClarifications,
      weights: nextWeights,
      analysis: nextAnalysis,
      brief: nextBrief,
      checklist: nextChecklist,
    };
  };

  const handleStartAnalyzing = (sampleText?: string, sampleTitle?: string) => {
    if (sampleText) {
      const existingSame = projects.find(
        (p) => p.rawRequest.trim() === sampleText.trim()
      );
      if (existingSame) {
        setActiveProjectId(existingSame.id);
      } else {
        const created = createProjectRecord(
          sampleTitle || 'Analyzed Client Brief',
          sampleText,
          DEFAULT_CATEGORY_WEIGHTS
        );
        setProjects((prev) => [created, ...prev]);
        setActiveProjectId(created.id);
      }
    }
    setSelectedRequirement(null);
    setSelectedConflict(null);
    setView('workspace');
  };

  const handleAnalyzeClick = () => {
    setSelectedRequirement(null);
    setSelectedConflict(null);
    updateProject(
      (proj) =>
        reanalyzeProject(proj, proj.rawRequest, proj.clarifications, proj.weights),
      'Analyzed client request'
    );
  };

  const handleSelectSampleInWorkspace = (sampleText: string, sampleTitle: string) => {
    setSelectedRequirement(null);
    setSelectedConflict(null);
    updateProject(
      (proj) => {
        const fresh = reanalyzeProject(proj, sampleText, [], proj.weights);
        return {
          ...fresh,
          name: sampleTitle,
          brief: generateStructuredBrief(
            fresh.analysis.requirements,
            fresh.analysis.conflicts,
            fresh.analysis.projectTypeLabel
          ),
          checklist: generateChecklist(
            fresh.analysis.requirements,
            fresh.analysis.detectedProjectType
          ),
        };
      },
      `Loaded sample: ${sampleTitle}`
    );
  };

  const handleClearRequest = () => {
    setSelectedRequirement(null);
    setSelectedConflict(null);
    updateProject(
      (proj) => {
        const nextAnalysis = analyzeProjectRequest('', [], proj.weights);
        return {
          ...proj,
          rawRequest: '',
          clarifications: [],
          analysis: nextAnalysis,
          brief: generateStructuredBrief([], [], nextAnalysis.projectTypeLabel),
          checklist: [],
        };
      },
      'Cleared request'
    );
  };

  const handleAddClarification = (
    question: string,
    answer: string,
    questionId?: string
  ) => {
    const newEntry: ClarificationEntry = {
      id: createId('clar'),
      timestamp: new Date().toISOString(),
      questionId,
      question,
      answer,
      verifiedByHuman: false,
    };

    updateProject(
      (proj) =>
        reanalyzeProject(
          proj,
          proj.rawRequest,
          [...proj.clarifications, newEntry],
          proj.weights
        ),
      'Logged unverified client answer'
    );
  };

  const handleToggleVerifyClarification = (clarificationId: string) => {
    updateProject((proj) => {
      const nextClarifications = proj.clarifications.map((c) =>
        c.id === clarificationId
          ? {
              ...c,
              verifiedByHuman: !c.verifiedByHuman,
              appliedAt: !c.verifiedByHuman ? new Date().toISOString() : undefined,
            }
          : c
      );
      return reanalyzeProject(proj, proj.rawRequest, nextClarifications, proj.weights);
    }, 'Updated human verification on clarification');
  };

  const handleDeleteClarification = (clarificationId: string) => {
    updateProject((proj) => {
      const nextClarifications = proj.clarifications.filter(
        (c) => c.id !== clarificationId
      );
      return reanalyzeProject(proj, proj.rawRequest, nextClarifications, proj.weights);
    }, 'Removed clarification entry');
  };

  const handleUpdateBriefField = (key: BriefSectionKey, value: string) => {
    updateProject((proj) => {
      const current = proj.brief[key];
      const nextBrief = {
        ...proj.brief,
        [key]: {
          ...current,
          value,
          origin: 'user_edited' as const,
          lastEditedAt: new Date().toISOString(),
        },
      };
      return { ...proj, brief: nextBrief };
    }, `Edited brief section: ${activeProject.brief[key].label}`);
  };

  const handleResetBriefField = (key: BriefSectionKey) => {
    updateProject((proj) => {
      const regenerated = generateStructuredBrief(
        proj.analysis.requirements,
        proj.analysis.conflicts,
        proj.analysis.projectTypeLabel
      );
      return {
        ...proj,
        brief: {
          ...proj.brief,
          [key]: regenerated[key],
        },
      };
    }, `Reset brief section: ${activeProject.brief[key].label}`);
  };

  const handleUpdateWeights = (nextWeights: CategoryWeight[]) => {
    updateProject((proj) => {
      const nextReadiness = calculateReadinessScore(
        proj.analysis.requirements,
        nextWeights,
        proj.analysis.detectedProjectType
      );
      return {
        ...proj,
        weights: nextWeights,
        analysis: {
          ...proj.analysis,
          readiness: nextReadiness,
        },
      };
    });
  };

  const handleToggleChecklistItem = (id: string) => {
    updateProject((proj) => ({
      ...proj,
      checklist: proj.checklist.map((c) =>
        c.id === id ? { ...c, completed: !c.completed } : c
      ),
    }));
  };

  const handleEditChecklistItem = (id: string, title: string) => {
    updateProject((proj) => ({
      ...proj,
      checklist: proj.checklist.map((c) => (c.id === id ? { ...c, title } : c)),
    }));
  };

  const handleAddChecklistItem = (title: string) => {
    const item: ChecklistItem = {
      id: createId('chk-user'),
      title,
      completed: false,
      origin: 'user_added',
    };
    updateProject((proj) => ({
      ...proj,
      checklist: [...proj.checklist, item],
    }));
  };

  const handleDeleteChecklistItem = (id: string) => {
    updateProject((proj) => ({
      ...proj,
      checklist: proj.checklist.filter((c) => c.id !== id),
    }));
  };

  const handleToggleConflictResolved = (conflictId: string) => {
    updateProject((proj) => ({
      ...proj,
      analysis: {
        ...proj.analysis,
        conflicts: proj.analysis.conflicts.map((c) =>
          c.id === conflictId ? { ...c, resolved: !c.resolved } : c
        ),
      },
    }), 'Updated conflict resolution state');
  };

  const handleCreateNewProject = () => {
    const fresh = createProjectRecord('Untitled Project Brief', '', DEFAULT_CATEGORY_WEIGHTS);
    setProjects((prev) => [fresh, ...prev]);
    setActiveProjectId(fresh.id);
    setSelectedRequirement(null);
    setSelectedConflict(null);
  };

  const handleRenameProject = (id: string, newName: string) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: newName, updatedAt: new Date().toISOString() } : p))
    );
  };

  const handleDuplicateProject = (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (!target) return;
    const now = new Date().toISOString();
    const copy: ProjectRecord = {
      ...target,
      id: createId('proj'),
      name: `${target.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveProjectId(copy.id);
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (remaining.length === 0) {
        const blank = createProjectRecord('Untitled Project Brief', '', DEFAULT_CATEGORY_WEIGHTS);
        setActiveProjectId(blank.id);
        return [blank];
      }
      if (id === activeProject.id) {
        setActiveProjectId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleRestoreVersion = (version: ProjectVersion) => {
    updateProject(
      (proj) => {
        const nextAnalysis = analyzeProjectRequest(
          version.rawRequestSnapshot,
          proj.clarifications,
          proj.weights
        );
        return {
          ...proj,
          rawRequest: version.rawRequestSnapshot,
          analysis: nextAnalysis,
          brief: version.briefSnapshot,
          checklist: generateChecklist(
            nextAnalysis.requirements,
            nextAnalysis.detectedProjectType,
            proj.checklist
          ),
        };
      },
      `Restored snapshot v${version.versionNumber}`
    );
  };

  const handleDeleteAllLocalData = () => {
    clearAllLocalProjects();
    const fresh = createProjectRecord('Untitled Project Brief', '', DEFAULT_CATEGORY_WEIGHTS);
    setProjects([fresh]);
    setActiveProjectId(fresh.id);
    setSelectedRequirement(null);
    setSelectedConflict(null);
  };

  if (view === 'landing') {
    return (
      <LandingPage
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onStartAnalyzing={handleStartAnalyzing}
        savedProjectCount={projects.length}
      />
    );
  }

  return (
    <>
      <div className="no-print flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:h-screen lg:overflow-hidden dark:bg-slate-950 dark:text-slate-100">
        {/* Workspace Top Header (Breadcrumb + Primary Controls) */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setView('landing')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Home</span>
            </button>

            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="font-display font-bold text-slate-900 dark:text-white whitespace-nowrap shrink-0">
                BriefReady AI
              </span>
              <span className="text-slate-400" aria-hidden="true">
                /
              </span>
              <button
                type="button"
                onClick={() => {
                  setModalInitialTab('projects');
                  setModalOpen(true);
                }}
                className="truncate max-w-[240px] font-medium text-slate-700 underline-offset-2 hover:text-blue-600 hover:underline dark:text-slate-200 dark:hover:text-blue-400"
              >
                {activeProject.name}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setModalInitialTab('projects');
                setModalOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Projects ({projects.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalInitialTab('versions');
                setModalOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>v{activeProject.versions.length}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalInitialTab('privacy');
                setModalOpen(true);
              }}
              title="Privacy & Local Engine Controls"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Shield className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span>Local Privacy</span>
            </button>

            <ThemeToggle
              theme={theme}
              onToggle={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              compact
            />

            <button
              type="button"
              onClick={handleCreateNewProject}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Brief</span>
            </button>
          </div>
        </header>

        {/* Three-Panel Responsive Workspace */}
        <main className="grid flex-1 grid-cols-1 lg:grid-cols-12 lg:overflow-hidden">
          <div className="lg:col-span-4 lg:h-full lg:overflow-hidden">
            <SourceEvidencePanel
              rawRequest={activeProject.rawRequest}
              sanitizedRequest={activeProject.analysis.sanitizedRequest}
              warnings={activeProject.analysis.warnings}
              selectedRequirement={selectedRequirement}
              selectedConflict={selectedConflict}
              onChangeRequest={(val) =>
                updateProject((proj) => ({ ...proj, rawRequest: val }))
              }
              onSelectSample={handleSelectSampleInWorkspace}
              onClear={handleClearRequest}
              onAnalyze={handleAnalyzeClick}
            />
          </div>

          <div className="lg:col-span-4 lg:h-full lg:overflow-hidden">
            <IntelligencePanel
              analysis={activeProject.analysis}
              checklist={activeProject.checklist}
              clarifications={activeProject.clarifications}
              selectedRequirementId={selectedRequirement?.id ?? null}
              selectedConflict={selectedConflict}
              onSelectRequirement={(req) => {
                setSelectedConflict(null);
                setSelectedRequirement(req);
              }}
              onSelectConflict={(conflict, focusQuote) => {
                setSelectedRequirement(null);
                setSelectedConflict({ conflict, focusQuote });
              }}
              onToggleConflictResolved={handleToggleConflictResolved}
              onAddClarification={handleAddClarification}
              onToggleVerifyClarification={handleToggleVerifyClarification}
              onDeleteClarification={handleDeleteClarification}
            />
          </div>

          <div className="lg:col-span-4 lg:h-full lg:overflow-hidden">
            <BriefOutputsPanel
              project={activeProject}
              onUpdateBriefField={handleUpdateBriefField}
              onResetBriefField={handleResetBriefField}
              onToggleChecklistItem={handleToggleChecklistItem}
              onEditChecklistItem={handleEditChecklistItem}
              onAddChecklistItem={handleAddChecklistItem}
              onDeleteChecklistItem={handleDeleteChecklistItem}
              onUpdateWeights={handleUpdateWeights}
            />
          </div>
        </main>
      </div>

      {/* Print-Friendly PDF View */}
      <PrintableBrief project={activeProject} />

      {/* Project History, Version Diffs & Privacy Modal */}
      <ProjectHistoryModal
        isOpen={modalOpen}
        initialTab={modalInitialTab}
        projects={projects}
        activeProject={activeProject}
        onClose={() => setModalOpen(false)}
        onSelectProject={(id) => {
          setActiveProjectId(id);
          setSelectedRequirement(null);
          setSelectedConflict(null);
        }}
        onCreateNewProject={handleCreateNewProject}
        onRenameProject={handleRenameProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        onRestoreVersion={handleRestoreVersion}
        onDeleteAllLocalData={handleDeleteAllLocalData}
      />
    </>
  );
}
