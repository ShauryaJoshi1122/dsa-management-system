import mongoose, { Schema, Document } from 'mongoose';
import { IProduct, CommissionSlab, FormField } from '../shared/types';

export interface IProductDocument extends Omit<IProduct, '_id' | 'institutionId'>, Document {
  institutionId: mongoose.Types.ObjectId;
}

const CommissionSlabSchema = new Schema<CommissionSlab>(
  {
    minAmount: { type: Number, required: true },
    maxAmount: { type: Number, required: true },
    commissionValue: { type: Number, required: true },
  },
  { _id: false }
);

const FormFieldSchema = new Schema<FormField>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    label: { type: String, required: true },
    type: {
      type: String,
      enum: ['text', 'number', 'email', 'phone', 'select', 'radio', 'checkbox', 'date', 'file', 'textarea'],
      required: true,
    },
    required: { type: Boolean, default: false },
    placeholder: { type: String },
    options: [
      {
        label: { type: String, required: true },
        value: { type: String, required: true },
      },
    ],
    validation: {
      min: { type: Number },
      max: { type: Number },
      pattern: { type: String },
      message: { type: String },
    },
    conditional: {
      field: { type: String },
      value: { type: String },
    },
    order: { type: Number, required: true },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProductDocument>(
  {
    institutionId: {
      type: Schema.Types.ObjectId,
      ref: 'Institution',
      required: [true, 'Institution ID is required'],
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['home_loan', 'personal_loan', 'business_loan', 'vehicle_loan', 'gold_loan', 'education_loan', 'loan_against_property'],
      required: [true, 'Product type is required'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    eligibilityCriteria: {
      minIncome: { type: Number, default: 0 },
      minAge: { type: Number, default: 18 },
      maxAge: { type: Number, default: 65 },
      cibilScoreMin: { type: Number, default: 650 },
    },
    commissionStructure: {
      type: {
        type: String,
        enum: ['percentage', 'fixed'],
        required: true,
      },
      value: { type: Number, required: true },
      slabBased: [CommissionSlabSchema],
    },
    formSchema: [FormFieldSchema],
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
ProductSchema.index({ institutionId: 1 });
ProductSchema.index({ type: 1 });
ProductSchema.index({ isActive: 1 });

const Product = mongoose.model<IProductDocument>('Product', ProductSchema);

export default Product;
