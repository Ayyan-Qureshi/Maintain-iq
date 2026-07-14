interface StatusBadgeProps {
  status: string;
  variant?: 'status' | 'priority';
  className?: string;
}

export default function StatusBadge({ status, variant = 'status', className = '' }: StatusBadgeProps) {
  const statusStyles: Record<string, string> = {
    Operational: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    'Issue Reported': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    'Under Maintenance': 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    'Under Inspection': 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    'Out of Service': 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
    Reported: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  };

  const priorityStyles: Record<string, string> = {
    Low: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
    Medium: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    High: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
    Critical: 'bg-red-600 text-white dark:bg-red-500 dark:text-white',
  };

  const styles =
    variant === 'priority'
      ? priorityStyles[status] || 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
      : statusStyles[status] || 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300';

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles} ${className}`}>
      {status}
    </span>
  );
}
