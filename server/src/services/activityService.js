import { ActivityLog } from '../models/ActivityLog.js';

/**
 * Records an immutable audit/activity log entry for an incident operation.
 */
export const recordActivity = async ({
  incidentId,
  userId,
  action,
  previousValue = null,
  newValue = null,
  details = null,
}) => {
  return ActivityLog.create({
    incident: incidentId,
    user: userId,
    action,
    previousValue: previousValue !== undefined && previousValue !== null ? String(previousValue) : null,
    newValue: newValue !== undefined && newValue !== null ? String(newValue) : null,
    details,
  });
};

export const getActivitiesForIncident = async (incidentId) => {
  return ActivityLog.find({ incident: incidentId })
    .populate('user', 'name email role team')
    .sort({ createdAt: -1 })
    .lean();
};
