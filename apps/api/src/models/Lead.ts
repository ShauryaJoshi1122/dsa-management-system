import mongoose, { Schema, Document } from 'mongoose';
import { ILead, LeadStage, LeadSource, EmploymentType, LeadNote, Document as LeadDocument } from '../shared/types';

export interface ILeadDocument extends Omit<ILead, '_id' | 'institutionId' | 'assignedTo' | 'createdBy' | 'productId'>, Document {
  institutionId: mongoose.Types.ObjectId;
  assignedTo?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
}

const LeadNoteSchema = new Schema<LeadNote>(
  {
    _id: { type: String, required: true },
    content: { type: String, required: true },
    createdBy: { type: String, required: true },
    createdByName: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const DocumentSchema = new Schema<LeadDocument>(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    url: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: { type: String, required: true },
  },
  { _id: false }
);

const LeadSchema = new Schema<ILeadDocument>(
  {
    leadId: {
      type: String,
      unique: true,
      index: true,
    },
    customerInfo: {
      firstName: { type: String, required: true, trim: true },
      lastName: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, required: true, trim: true },
      alternatePhone: { type: String, trim: true },
      address: {
        street: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, required: true },
        pincode: { type: String, required: true },
      },
    },
    kycDetails: {
      panNumber: { type: String, required: true, uppercase: true, trim: true },
      aadharNumber: { type: String, required: true, trim: true },
      documents: [DocumentSchema],
    },
    incomeDetails: {
      employmentType: {
        type: String,
        enum: ['salaried', 'self_employed', 'business'],
        required: true,
      },
      monthlyIncome: { type: Number, required: true, min: 0 },
      companyName: { type: String, trim: true },
      workExperience: { type: Number, min: 0 },
    },
    loanRequirements: {
      productId: {
        type: Schema.Types.ObjectId,
        ref: 'Product',
        required: true,
      },
      loanAmount: { type: Number, required: true, min: 0 },
      tenure: { type: Number, required: true, min: 1 },
      purpose: { type: String, trim: true },
    },
    stage: {
      type: String,
      enum: ['new', 'contacted', 'interested', 'logged_in', 'approved', 'rejected', 'disbursed'],
      default: 'new',
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    institutionId: {
      type: Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    source: {
      type: String,
      enum: ['manual', 'api', 'upload', 'website', 'referral', 'walk_in'],
      default: 'manual',
    },
    notes: [LeadNoteSchema],
    followUpDate: { type: Date },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Generate lead ID before saving
LeadSchema.pre('save', async function(next) {
  if (!this.leadId) {
    const date = new Date();
    const prefix = 'LD';
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const count = await mongoose.model('Lead').countDocuments({
      createdAt: {
        $gte: new Date(date.getFullYear(), date.getMonth(), 1),
        $lt: new Date(date.getFullYear(), date.getMonth() + 1, 1),
      },
    });
    const sequence = (count + 1).toString().padStart(4, '0');
    this.leadId = `${prefix}${year}${month}${sequence}`;
  }
  next();
});

// Index for faster queries
LeadSchema.index({ leadId: 1 });
LeadSchema.index({ stage: 1 });
LeadSchema.index({ assignedTo: 1 });
LeadSchema.index({ institutionId: 1 });
LeadSchema.index({ source: 1 });
LeadSchema.index({ createdAt: -1 });
LeadSchema.index({ 'customerInfo.email': 1 });
LeadSchema.index({ 'customerInfo.phone': 1 });

const Lead = mongoose.model<ILeadDocument>('Lead', LeadSchema);

export default Lead;
