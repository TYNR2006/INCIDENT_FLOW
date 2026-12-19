import mongoose from 'mongoose';
import { Incident } from '../models/Incident.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { recordActivity } from './activityService.js';

/**
 * Builds MongoDB access filter based on user role.
 * ADMIN sees all incidents; ENGINEER sees team incidents, reported, or assigned.
 */
export const buildAccessFilter = (user) => {
  if (user.role === 'ADMIN') {
    return {};
  }
  return {
    $or: [
      { team: user.team },
      { reporter: user._id },
      { assignedTo: user._id },
    ],
  };
};

export const canAccessIncident = (incident, user) => {
  if (user.role === 'ADMIN') return true;
  const reporterId = incident.reporter?._id?.toString() || incident.reporter?.toString();
  const assignedId = incident.assignedTo?._id?.toString() || incident.assignedTo?.toString();
  return (
    incident.team === user.team ||
    reporterId === user._id.toString() ||
    assignedId === user._id.toString()
  );
};

export const canModifyIncident = (incident, user) => {
  if (user.role === 'ADMIN') return true;
  const reporterId = incident.reporter?._id?.toString() || incident.reporter?.toString();
  const assignedId = incident.assignedTo?._id?.toString() || incident.assignedTo?.toString();
  return reporterId === user._id.toString() || assignedId === user._id.toString();
};

const findAssignableEngineer = async (assignedTo) => {
  if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
    throw new ApiError(400, 'Invalid assigned engineer ID');
  }
  const engineer = await User.findById(assignedTo);
  if (!engineer) {
    throw new ApiError(404, 'Assigned engineer not found');
  }
  if (engineer.role !== 'ENGINEER' || !engineer.isActive) {
    throw new ApiError(400, 'Assigned user must be an active engineer');
  }
  return engineer;
};

export const createIncidentRecord = async (payload, user) => {
  let assignedUser = null;
  if (payload.assignedTo) {
    if (user.role !== 'ADMIN') {
      throw new ApiError(403, 'Only administrators can assign engineers on creation');
    }
    assignedUser = await findAssignableEngineer(payload.assignedTo);
  }

  const incident = await Incident.create({
    title: payload.title,
    description: payload.description,
    severity: payload.severity || 'MEDIUM',
    category: payload.category || 'APPLICATION',
    team: user.role === 'ADMIN' ? payload.team || user.team || 'Platform' : user.team || 'Platform',
    reporter: user._id,
    assignedTo: assignedUser ? assignedUser._id : null,
  });

  await recordActivity({
    incidentId: incident._id,
    userId: user._id,
    action: 'INCIDENT_CREATED',
    newValue: incident.incidentId,
    details: `Created with severity ${incident.severity} in ${incident.category}`,
  });

  if (assignedUser) {
    await recordActivity({
      incidentId: incident._id,
      userId: user._id,
      action: 'ENGINEER_ASSIGNED',
      previousValue: 'Unassigned',
      newValue: assignedUser.name,
    });
  }

  return Incident.findById(incident._id)
    .populate('reporter', 'name email role team')
    .populate('assignedTo', 'name email role team');
};

export const listIncidentRecords = async (queryParams, user) => {
  const {
    search,
    severity,
    status,
    category,
    assignedToMe,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
  } = queryParams;

  const accessFilter = buildAccessFilter(user);
  const filters = [accessFilter];

  if (severity && severity !== 'ALL') {
    filters.push({ severity });
  }
  if (status && status !== 'ALL') {
    filters.push({ status });
  }
  if (category && category !== 'ALL') {
    filters.push({ category });
  }
  if (assignedToMe === 'true' || assignedToMe === true) {
    filters.push({ assignedTo: user._id });
  }
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filters.push({
      $or: [{ title: regex }, { description: regex }, { incidentId: regex }],
    });
  }

  const finalFilter = filters.length > 1 ? { $and: filters } : accessFilter;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const allowedSortFields = new Set(['createdAt', 'updatedAt', 'severity', 'status', 'title']);
  const sortField = allowedSortFields.has(sortBy) ? sortBy : 'createdAt';
  const sortDir = sortOrder === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Incident.find(finalFilter)
      .populate('reporter', 'name email role team')
      .populate('assignedTo', 'name email role team')
      .sort({ [sortField]: sortDir })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Incident.countDocuments(finalFilter),
  ]);

  return {
    items,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
};

export const updateIncidentRecord = async (id, updates, user) => {
  const incident = await Incident.findById(id).populate('assignedTo', 'name email');
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  if (!canModifyIncident(incident, user)) {
    throw new ApiError(403, 'You do not have permission to update this incident');
  }

  if (updates.assignedTo !== undefined && user.role !== 'ADMIN') {
    throw new ApiError(403, 'Only administrators can reassign incidents');
  }

  const activities = [];

  if (updates.title !== undefined && updates.title !== incident.title) {
    activities.push({
      action: 'INCIDENT_UPDATED',
      previousValue: incident.title,
      newValue: updates.title,
      details: 'Title updated',
    });
    incident.title = updates.title;
  }

  if (updates.description !== undefined && updates.description !== incident.description) {
    activities.push({
      action: 'INCIDENT_UPDATED',
      details: 'Description updated',
    });
    incident.description = updates.description;
  }

  if (updates.category !== undefined && updates.category !== incident.category) {
    activities.push({
      action: 'INCIDENT_UPDATED',
      previousValue: incident.category,
      newValue: updates.category,
      details: 'Category updated',
    });
    incident.category = updates.category;
  }

  if (updates.team !== undefined && updates.team !== incident.team) {
    if (user.role !== 'ADMIN') {
      throw new ApiError(403, 'Only administrators can change incident team');
    }
    activities.push({
      action: 'INCIDENT_UPDATED',
      previousValue: incident.team,
      newValue: updates.team,
      details: 'Team updated',
    });
    incident.team = updates.team;
  }

  if (updates.severity !== undefined && updates.severity !== incident.severity) {
    activities.push({
      action: 'SEVERITY_CHANGED',
      previousValue: incident.severity,
      newValue: updates.severity,
    });
    incident.severity = updates.severity;
  }

  if (updates.status !== undefined && updates.status !== incident.status) {
    const prevStatus = incident.status;
    incident.status = updates.status;

    if (updates.status === 'RESOLVED') {
      incident.resolvedAt = new Date();
      activities.push({
        action: 'INCIDENT_RESOLVED',
        previousValue: prevStatus,
        newValue: 'RESOLVED',
      });
    } else {
      incident.resolvedAt = null;
      activities.push({
        action: 'STATUS_CHANGED',
        previousValue: prevStatus,
        newValue: updates.status,
      });
    }
  }

  if (updates.assignedTo !== undefined) {
    const prevName = incident.assignedTo?.name || 'Unassigned';
    if (!updates.assignedTo) {
      if (incident.assignedTo) {
        incident.assignedTo = null;
        activities.push({
          action: 'ENGINEER_ASSIGNED',
          previousValue: prevName,
          newValue: 'Unassigned',
        });
      }
    } else {
      const engineer = await findAssignableEngineer(updates.assignedTo);
      if (incident.assignedTo?._id?.toString() !== engineer._id.toString()) {
        incident.assignedTo = engineer._id;
        activities.push({
          action: 'ENGINEER_ASSIGNED',
          previousValue: prevName,
          newValue: engineer.name,
        });
      }
    }
  }

  await incident.save();

  await Promise.all(
    activities.map((act) =>
      recordActivity({
        incidentId: incident._id,
        userId: user._id,
        ...act,
      })
    )
  );

  return Incident.findById(incident._id)
    .populate('reporter', 'name email role team')
    .populate('assignedTo', 'name email role team');
};
