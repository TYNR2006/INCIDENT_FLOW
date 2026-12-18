import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-12 text-slate-500">
    <Loader2 className="w-7 h-7 animate-spin text-indigo-600 mb-2" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState = ({ title = 'No records found', description, action }) => (
  <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-white border border-slate-200 rounded-xl">
    <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
      <Inbox className="w-5 h-5" />
    </div>
    <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
    {description && <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBanner = ({ message, onRetry }) => (
  <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
    <div className="flex items-center gap-3 text-sm">
      <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
      <span>{message}</span>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
      >
        Retry
      </button>
    )}
  </div>
);
