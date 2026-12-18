import { Incident, INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../models/Incident.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildAccessFilter } from '../services/incidentService.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const accessFilter = buildAccessFilter(req.user);

  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [
    total,
    open,
    investigating,
    resolved,
    critical,
    assignedToMe,
    severityAgg,
    statusAgg,
    createdTrendsAgg,
    resolvedTrendsAgg,
    recentIncidents,
    recentlyResolved,
    criticalAlerts,
    myAssignedIncidents,
  ] = await Promise.all([
    Incident.countDocuments(accessFilter),
    Incident.countDocuments({ ...accessFilter, status: 'OPEN' }),
    Incident.countDocuments({ ...accessFilter, status: 'INVESTIGATING' }),
    Incident.countDocuments({ ...accessFilter, status: 'RESOLVED' }),
    Incident.countDocuments({ ...accessFilter, severity: 'CRITICAL', status: { $ne: 'RESOLVED' } }),
    Incident.countDocuments({
      ...accessFilter,
      assignedTo: req.user._id,
      status: { $ne: 'RESOLVED' },
    }),
    Incident.aggregate([
      { $match: accessFilter },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: accessFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: { ...accessFilter, createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Incident.aggregate([
      {
        $match: {
          ...accessFilter,
          resolvedAt: { $ne: null, $gte: fourteenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Incident.find(accessFilter)
      .populate('reporter', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Incident.find({ ...accessFilter, status: 'RESOLVED' })
      .populate('assignedTo', 'name email')
      .sort({ resolvedAt: -1, updatedAt: -1 })
      .limit(5)
      .lean(),
    Incident.find({
      ...accessFilter,
      severity: 'CRITICAL',
      status: { $ne: 'RESOLVED' },
    })
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Incident.find({
      ...accessFilter,
      assignedTo: req.user._id,
      status: { $ne: 'RESOLVED' },
    })
      .populate('reporter', 'name email')
      .sort({ severity: 1, createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const severityMap = Object.fromEntries(severityAgg.map((s) => [s._id, s.count]));
  const bySeverity = INCIDENT_SEVERITIES.map((sev) => ({
    severity: sev,
    count: severityMap[sev] || 0,
  }));

  const statusMap = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]));
  const byStatus = INCIDENT_STATUSES.map((st) => ({
    status: st,
    count: statusMap[st] || 0,
  }));

  const createdMap = Object.fromEntries(createdTrendsAgg.map((t) => [t._id, t.count]));
  const resolvedMap = Object.fromEntries(resolvedTrendsAgg.map((t) => [t._id, t.count]));
  const trends = [];
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(fourteenDaysAgo);
    d.setDate(fourteenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    trends.push({
      date: key.slice(5),
      created: createdMap[key] || 0,
      resolved: resolvedMap[key] || 0,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      summary: {
        total,
        open,
        investigating,
        resolved,
        critical,
        assignedToMe,
      },
      bySeverity,
      byStatus,
      trends,
      recentIncidents,
      recentlyResolved,
      criticalAlerts,
      myAssignedIncidents,
    },
  });
});
