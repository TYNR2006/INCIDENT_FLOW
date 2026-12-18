import mongoose from 'mongoose';
import crypto from 'node:crypto';

export const INCIDENT_SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
export const INCIDENT_STATUSES = ['OPEN', 'INVESTIGATING', 'RESOLVED'];
export const INCIDENT_CATEGORIES = [
  'APPLICATION',
  'DATABASE',
  'NETWORK',
  'SECURITY',
  'INFRASTRUCTURE',
  'OTHER',
];

const generateIncidentCode = () => {
  const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const timestampPart = Date.now().toString().slice(-4);
  return `INC-${timestampPart}${randomSuffix}`;
};

const incidentSchema = new mongoose.Schema(
  {
    incidentId: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
      default: generateIncidentCode,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      default: 'MEDIUM',
      required: true,
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'OPEN',
      required: true,
    },
    category: {
      type: String,
      enum: INCIDENT_CATEGORIES,
      default: 'APPLICATION',
      required: true,
    },
    team: {
      type: String,
      trim: true,
      default: 'Platform',
      maxlength: [60, 'Team name cannot exceed 60 characters'],
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

incidentSchema.index({ status: 1, severity: 1, category: 1 });
incidentSchema.index({ assignedTo: 1, status: 1 });
incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ team: 1 });

export const Incident = mongoose.model('Incident', incidentSchema);
