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
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: ACTIVITY_ACTIONS,
      required: true,
    },
    previousValue: {
      type: String,
      default: null,
    },
    newValue: {
      type: String,
      default: null,
    },
    details: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

activityLogSchema.index({ incident: 1, createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
