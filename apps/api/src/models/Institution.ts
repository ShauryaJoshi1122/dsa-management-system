import mongoose, { Schema, Document } from 'mongoose';
import { IInstitution } from '../shared/types';

export interface IInstitutionDocument extends Omit<IInstitution, '_id'>, Document {}

const InstitutionSchema = new Schema<IInstitutionDocument>(
  {
    name: {
      type: String,
      required: [true, 'Institution name is required'],
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Institution code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['bank', 'nbfc', 'loan_provider'],
      required: [true, 'Institution type is required'],
    },
    logo: {
      type: String,
      default: null,
    },
    contactInfo: {
      email: {
        type: String,
        required: [true, 'Contact email is required'],
        lowercase: true,
        trim: true,
      },
      phone: {
        type: String,
        required: [true, 'Contact phone is required'],
        trim: true,
      },
      address: {
        type: String,
        required: [true, 'Address is required'],
        trim: true,
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
InstitutionSchema.index({ code: 1 });
InstitutionSchema.index({ type: 1 });
InstitutionSchema.index({ isActive: 1 });

const Institution = mongoose.model<IInstitutionDocument>('Institution', InstitutionSchema);

export default Institution;
