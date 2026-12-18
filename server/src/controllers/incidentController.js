import { Incident } from '../models/Incident.js';
import { Comment } from '../models/Comment.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  canAccessIncident,
  createIncidentRecord,
  listIncidentRecords,
  updateIncidentRecord,
} from '../services/incidentService.js';

export const createIncident = asyncHandler(async (req, res) => {
  const incident = await createIncidentRecord(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'Incident created successfully',
    data: { incident },
  });
});

export const listIncidents = asyncHandler(async (req, res) => {
  const result = await listIncidentRecords(req.query, req.user);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('reporter', 'name email role team')
    .populate('assignedTo', 'name email role team');

  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  if (!canAccessIncident(incident, req.user)) {
    throw new ApiError(403, 'You do not have permission to view this incident');
  }

  res.status(200).json({
    success: true,
    data: { incident },
  });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await updateIncidentRecord(req.params.id, req.body, req.user);
  res.status(200).json({
    success: true,
    message: 'Incident updated successfully',
    data: { incident },
  });
});

export const assignIncident = asyncHandler(async (req, res) => {
  const incident = await updateIncidentRecord(
    req.params.id,
    { assignedTo: req.body.assignedTo },
    req.user
  );
  res.status(200).json({
    success: true,
    message: 'Incident assignment updated',
    data: { incident },
  });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  await Promise.all([
    Comment.deleteMany({ incident: incident._id }),
    ActivityLog.deleteMany({ incident: incident._id }),
    incident.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'Incident deleted successfully',
  });
});
