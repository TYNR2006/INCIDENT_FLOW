import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';

const SEVERITY_COLORS = {
  CRITICAL: '#e11d48',
  HIGH: '#ea580c',
  MEDIUM: '#d97706',
  LOW: '#0284c7',
};

const STATUS_COLORS = {
  OPEN: '#ef4444',
  INVESTIGATING: '#6366f1',
  RESOLVED: '#10b981',
};

export const IncidentCharts = ({ bySeverity = [], byStatus = [], trends = [] }) => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
    {/* Severity Bar Chart */}
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <h3 className="text-sm font-semibold text-slate-900 mb-4">Incidents by Severity</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bySeverity}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="severity" tick={{ fontSize: 12, fill: '#64748b' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <Tooltip />
            <Bar dataKey="count" name="Incidents" radius={[6, 6, 0, 0]}>
              {bySeverity.map((entry) => (
                <Cell
                  key={entry.severity}
                  fill={SEVERITY_COLORS[entry.severity] || '#64748b'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>

    {/* Status Donut Chart */}
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <h3 className="text-sm font-semibold text-slate-900 mb-4">Incidents by Status</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={byStatus}
              dataKey="count"
              nameKey="status"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={3}
            >
              {byStatus.map((entry) => (
                <Cell
                  key={entry.status}
                  fill={STATUS_COLORS[entry.status] || '#64748b'}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend verticalAlign="bottom" height={36} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>

    {/* 14-Day Trend Area Chart */}
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <h3 className="text-sm font-semibold text-slate-900 mb-4">14-Day Incident Trend</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <Tooltip />
            <Legend verticalAlign="bottom" height={36} />
            <Area
              type="monotone"
              dataKey="created"
              name="Reported"
              stroke="#6366f1"
              fill="#6366f1"
              fillOpacity={0.18}
            />
            <Area
              type="monotone"
              dataKey="resolved"
              name="Resolved"
              stroke="#10b981"
              fill="#10b981"
              fillOpacity={0.18}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  </div>
);
