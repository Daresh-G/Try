import { BriefSectionKey, ProjectRecord } from '../types/brief';

interface PrintableBriefProps {
  project: ProjectRecord;
}

export function PrintableBrief({ project }: PrintableBriefProps) {
  return (
    <div className="hidden print:block p-8 text-slate-900">
      <div className="border-b border-slate-300 pb-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          BriefReady AI — Project Brief Specification
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold text-slate-900">
          {project.brief.projectTitle.value}
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Project: {project.name} · Type: {project.analysis.projectTypeLabel} · Readiness:{' '}
          {project.analysis.readiness.totalScore}% ({project.analysis.readiness.earnedWeight}/
          {project.analysis.readiness.totalApplicableWeight} pts) · Updated:{' '}
          {new Date(project.updatedAt).toLocaleString()}
        </p>
      </div>

      <div className="mt-6 space-y-4">
        {(Object.keys(project.brief) as BriefSectionKey[]).map((key) => {
          const field = project.brief[key];
          return (
            <div key={key} className="print-page-break border-b border-slate-200 pb-3">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900">
                  {field.label}
                </h2>
                <span className="text-[11px] text-slate-500">
                  {field.origin === 'user_edited'
                    ? 'Human-Edited'
                    : field.origin === 'client_confirmed'
                      ? 'Client-Confirmed'
                      : 'To Be Confirmed'}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed whitespace-pre-wrap text-slate-800">
                {field.value}
              </p>
              {field.evidenceQuotes.length > 0 && (
                <p className="font-mono mt-1 text-[10px] text-slate-500">
                  Evidence: {field.evidenceQuotes.map((q) => `"${q}"`).join('; ')}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {project.checklist.length > 0 && (
        <div className="print-page-break mt-6">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Deliverables Checklist
          </h2>
          <ul className="mt-2 space-y-1 text-xs">
            {project.checklist.map((item) => (
              <li key={item.id}>
                [{item.completed ? 'x' : ' '}] {item.title}{' '}
                <span className="text-[10px] text-slate-500">({item.origin.replace('_', ' ')})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
