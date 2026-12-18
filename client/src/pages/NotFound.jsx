import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export const NotFound = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center">
    <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
      <AlertTriangle className="w-6 h-6" />
    </div>
    <h1 className="text-3xl font-bold text-slate-900">404 — Page Not Found</h1>
    <p className="text-sm text-slate-500 mt-2 max-w-md">
      The requested route does not exist or has been moved.
    </p>
    <Link
      to="/dashboard"
      className="mt-6 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
    >
      Back to Dashboard
    </Link>
  </div>
);
