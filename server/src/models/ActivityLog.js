import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = [
  'INCIDENT_CREATED',
  'INCIDENT_UPDATED',
  'SEVERITY_CHANGED',
  'STATUS_CHANGED',
  'ENGINEER_ASSIGNED',
  'COMMENT_ADDED',
  'INCIDENT_RESOLVED',
];

const activityLogSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
      immutable: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    action: {
      type: String,
      enum: ACTIVITY_ACTIONS,
      required: true,
      immutable: true,
    },
    previousValue: {
      type: String,
      default: null,
      immutable: true,
    },
    newValue: {
      type: String,
      default: null,
      immutable: true,
    },
    details: {
      type: String,
      default: null,
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

activityLogSchema.index({ incident: 1, createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
