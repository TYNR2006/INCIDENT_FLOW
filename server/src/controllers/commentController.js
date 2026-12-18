import { Comment } from '../models/Comment.js';
import { Incident } from '../models/Incident.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { canAccessIncident } from '../services/incidentService.js';
import { recordActivity } from '../services/activityService.js';

export const getComments = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  if (!canAccessIncident(incident, req.user)) {
    throw new ApiError(403, 'You do not have permission to view comments for this incident');
  }

  const comments = await Comment.find({ incident: incident._id })
    .populate('author', 'name email role team')
    .sort({ createdAt: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: { comments },
  });
});

export const addComment = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  if (!canAccessIncident(incident, req.user)) {
    throw new ApiError(403, 'You do not have permission to comment on this incident');
  }

  const comment = await Comment.create({
    incident: incident._id,
    author: req.user._id,
    content: req.body.content,
  });

  await recordActivity({
    incidentId: incident._id,
    userId: req.user._id,
    action: 'COMMENT_ADDED',
    details: req.body.content.slice(0, 120),
  });

  const populated = await Comment.findById(comment._id)
    .populate('author', 'name email role team')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Comment added successfully',
    data: { comment: populated },
  });
});
