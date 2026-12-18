export const StatCard = ({ title, value, icon: Icon, accentClass = 'text-indigo-600 bg-indigo-50', subtitle }) => (
  <div className="bg-gradient-to-br from-white to-slate-50/80 border border-slate-200 rounded-xl p-5 shadow-xs hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      {Icon && (
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${accentClass}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
    <p className="mt-2 text-3xl font-bold text-slate-900 tracking-tight">{value}</p>
    {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
  </div>
);
