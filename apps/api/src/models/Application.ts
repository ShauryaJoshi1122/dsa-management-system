import mongoose, { Schema, Document } from 'mongoose';
import { IApplication, ApplicationStatus, StatusChange } from '../shared/types';

export interface IApplicationDocument extends Omit<IApplication, '_id' | 'leadId' | 'productId' | 'institutionId' | 'submittedBy' | 'assignedTo'>, Document {
  leadId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  institutionId: mongoose.Types.ObjectId;
  submittedBy: mongoose.Types.ObjectId;
  assignedTo?: mongoose.Types.ObjectId;
}

const StatusChangeSchema = new Schema<StatusChange>(
  {
    status: {
      type: String,
      enum: ['draft', 'submitted', 'in_process', 'under_review', 'approved', 'rejected', 'disbursed'],
      required: true,
    },
    changedBy: { type: String, required: true },
    changedByName: { type: String, required: true },
    comment: { type: String },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ApplicationSchema = new Schema<IApplicationDocument>(
  {
    applicationId: {
      type: String,
      unique: true,
      index: true,
    },
    leadId: {
      type: Schema.Types.ObjectId,
      ref: 'Lead',
      required: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    institutionId: {
      type: Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    formData: {
      type: Schema.Types.Mixed,
      default: {},
    },
    documents: [
      {
        _id: { type: String, required: true },
        name: { type: String, required: true },
        type: { type: String, required: true },
        url: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ['draft', 'submitted', 'in_process', 'under_review', 'approved', 'rejected', 'disbursed'],
      default: 'draft',
    },
    statusHistory: [StatusChangeSchema],
    approvedAmount: { type: Number },
    interestRate: { type: Number },
    tenureApproved: { type: Number },
    disbursedAmount: { type: Number },
    disbursedDate: { type: Date },
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Generate application ID before saving
ApplicationSchema.pre('save', async function(next) {
  if (!this.applicationId) {
    const date = new Date();
    const prefix = 'APP';
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const count = await mongoose.model('Application').countDocuments({
      createdAt: {
        $gte: new Date(date.getFullYear(), date.getMonth(), 1),
        $lt: new Date(date.getFullYear(), date.getMonth() + 1, 1),
      },
    });
    const sequence = (count + 1).toString().padStart(4, '0');
    this.applicationId = `${prefix}${year}${month}${sequence}`;
  }
  next();
});

// Add status change to history when status is modified
ApplicationSchema.pre('save', function(next) {
  if (this.isModified('status') && this.statusHistory) {
    // Status history is managed by the controller/service
  }
  next();
});

// Index for faster queries
ApplicationSchema.index({ applicationId: 1 });
ApplicationSchema.index({ leadId: 1 });
ApplicationSchema.index({ status: 1 });
ApplicationSchema.index({ institutionId: 1 });
ApplicationSchema.index({ submittedBy: 1 });
ApplicationSchema.index({ assignedTo: 1 });
ApplicationSchema.index({ createdAt: -1 });

const Application = mongoose.model<IApplicationDocument>('Application', ApplicationSchema);

export default Application;
