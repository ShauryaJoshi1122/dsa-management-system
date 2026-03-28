import mongoose, { Schema, Document } from 'mongoose';
import { ICommission, CommissionStatus } from '../shared/types';

export interface ICommissionDocument extends Omit<ICommission, '_id' | 'agentId' | 'applicationId' | 'leadId' | 'institutionId' | 'productId' | 'paidBy'>, Document {
  agentId: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  leadId: mongoose.Types.ObjectId;
  institutionId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  paidBy?: mongoose.Types.ObjectId;
}

const CommissionSchema = new Schema<ICommissionDocument>(
  {
    agentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    leadId: {
      type: Schema.Types.ObjectId,
      ref: 'Lead',
      required: true,
    },
    institutionId: {
      type: Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    loanAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    commissionAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    commissionType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
    },
    commissionRate: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'paid'],
      default: 'pending',
    },
    paidAt: { type: Date },
    paidBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    transactionId: { type: String },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
CommissionSchema.index({ agentId: 1 });
CommissionSchema.index({ applicationId: 1 });
CommissionSchema.index({ institutionId: 1 });
CommissionSchema.index({ status: 1 });
CommissionSchema.index({ createdAt: -1 });

const Commission = mongoose.model<ICommissionDocument>('Commission', CommissionSchema);

export default Commission;
