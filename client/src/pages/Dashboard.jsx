import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Search,
  UserCheck,
} from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { getErrorMessage } from '../services/api';
import { StatCard } from '../components/dashboard/StatCard';
import { IncidentCharts } from '../components/dashboard/IncidentCharts';
import { SeverityBadge, StatusBadge } from '../components/common/Badges';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/common/Feedback';

const IncidentMiniList = ({ title, items, emptyText, icon: Icon, iconColor }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col">
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        {Icon && <Icon className={`w-4 h-4 ${iconColor}`} />}
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      <Link to="/incidents" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
        View all
      </Link>
    </div>

    {items.length === 0 ? (
      <p className="text-sm text-slate-500 py-6 text-center">{emptyText}</p>
    ) : (
      <ul className="divide-y divide-slate-100">
        {items.map((inc) => (
          <li key={inc._id} className="py-3 first:pt-0 last:pb-0">
            <Link
              to={`/incidents/${inc._id}`}
              className="flex items-start justify-between gap-3 group"
            >
              <div className="min-w-0">
                <p className="text-xs font-mono text-slate-500">{inc.incidentId}</p>
                <p className="text-sm font-medium text-slate-900 group-hover:text-indigo-600 truncate">
                  {inc.title}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <SeverityBadge severity={inc.severity} />
                <StatusBadge status={inc.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </div>
);

export const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await incidentService.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard analytics'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner label="Loading incident telemetry..." />;
  if (error) return <ErrorBanner message={error} onRetry={loadDashboard} />;
  if (!stats) return <EmptyState title="No dashboard data available" />;

  const { summary } = stats;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-sm border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Operations Dashboard</h1>
            <p className="text-sm text-indigo-200/80 mt-0.5">
              Operational incident metrics, severity distribution, and active response queue.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Incidents"
          value={summary.total}
          icon={AlertOctagon}
          accentClass="text-slate-700 bg-slate-100"
        />
        <StatCard
          title="Open"
          value={summary.open}
          icon={Clock}
          accentClass="text-red-600 bg-red-50"
        />
        <StatCard
          title="Investigating"
          value={summary.investigating}
          icon={Search}
          accentClass="text-indigo-600 bg-indigo-50"
        />
        <StatCard
          title="Resolved"
          value={summary.resolved}
          icon={CheckCircle2}
          accentClass="text-emerald-600 bg-emerald-50"
        />
        <StatCard
          title="Active Critical"
          value={summary.critical}
          icon={Flame}
          accentClass="text-rose-600 bg-rose-50"
        />
        <StatCard
          title="Assigned to Me"
          value={summary.assignedToMe}
          icon={UserCheck}
          accentClass="text-amber-600 bg-amber-50"
        />
      </div>

      {/* Charts */}
      <IncidentCharts
        bySeverity={stats.bySeverity}
        byStatus={stats.byStatus}
        trends={stats.trends}
      />

      {/* Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <IncidentMiniList
          title="Critical Incident Alerts"
          items={stats.criticalAlerts}
          emptyText="No active critical incidents."
          icon={AlertTriangle}
          iconColor="text-rose-600"
        />
        <IncidentMiniList
          title="My Assigned Incidents"
          items={stats.myAssignedIncidents}
          emptyText="No open incidents assigned to you."
          icon={UserCheck}
          iconColor="text-indigo-600"
        />
        <IncidentMiniList
          title="Recent Incidents"
          items={stats.recentIncidents}
          emptyText="No incidents reported yet."
          icon={Clock}
          iconColor="text-slate-600"
        />
        <IncidentMiniList
          title="Recently Resolved"
          items={stats.recentlyResolved}
          emptyText="No resolved incidents yet."
          icon={CheckCircle2}
          iconColor="text-emerald-600"
        />
      </div>
    </div>
  );
};
