import { ActivityLog } from '../models/ActivityLog.js';
import { Incident } from '../models/Incident.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildAccessFilter, canAccessIncident } from '../services/incidentService.js';
import { getActivitiesForIncident } from '../services/activityService.js';

export const getIncidentActivity = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  if (!canAccessIncident(incident, req.user)) {
    throw new ApiError(403, 'You do not have permission to view this activity history');
  }

  const activities = await getActivitiesForIncident(incident._id);
  res.status(200).json({
    success: true,
    data: { activities },
  });
});

export const getAllActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 25));

  let query = {};
  if (req.user.role !== 'ADMIN') {
    const accessibleIds = await Incident.find(buildAccessFilter(req.user)).distinct('_id');
    query = { incident: { $in: accessibleIds } };
  }

  const activities = await ActivityLog.find(query)
    .populate('user', 'name email role')
    .populate('incident', 'incidentId title severity status')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  res.status(200).json({
    success: true,
    data: { activities },
  });
});
