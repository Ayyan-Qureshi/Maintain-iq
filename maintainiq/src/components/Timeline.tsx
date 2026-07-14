import type { HistoryEntry } from '../types';

interface TimelineProps {
  entries: HistoryEntry[];
}

export default function Timeline({ entries }: TimelineProps) {
  if (entries.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">No activity recorded yet.</p>;
  }

  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {entries.map((entry, idx) => (
          <li key={entry.id}>
            <div className="relative pb-8">
              {idx < entries.length - 1 && (
                <span className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
              )}
              <div className="relative flex space-x-3">
                <div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/50 ring-8 ring-white dark:ring-slate-900">
                    <span className="text-xs font-medium text-blue-700 dark:text-blue-300">
                      {entry.action.charAt(0)}
                    </span>
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{entry.action}</p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      by {entry.performedBy}
                      {entry.details && (
                        <span className="block mt-0.5 text-slate-400 dark:text-slate-500">{entry.details}</span>
                      )}
                    </p>
                  </div>
                  <div className="whitespace-nowrap text-right text-xs text-slate-400 dark:text-slate-500">
                    {new Date(entry.date).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
