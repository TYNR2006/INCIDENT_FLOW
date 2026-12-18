const SEVERITY_STYLES = {
  CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
  LOW: 'bg-sky-50 text-sky-700 border-sky-200',
};

const STATUS_STYLES = {
  OPEN: 'bg-red-50 text-red-700 border-red-200',
  INVESTIGATING: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const SeverityBadge = ({ severity }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
      SEVERITY_STYLES[severity] || 'bg-slate-100 text-slate-700 border-slate-200'
    }`}
  >
    {severity}
  </span>
);

export const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
      STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
    }`}
  >
    {status}
  </span>
);

export const RoleBadge = ({ role }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
      role === 'ADMIN'
        ? 'bg-purple-50 text-purple-700 border-purple-200'
        : 'bg-slate-100 text-slate-700 border-slate-200'
    }`}
  >
    {role}
  </span>
);
