import mongoose from 'mongoose';
import { User, Institution, Product } from '../models';
import { DEFAULT_PERMISSIONS } from '../shared/types';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dsa_management';

async function seed() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Institution.deleteMany({});
    await Product.deleteMany({});

    // Create Super Admin
    console.log('Creating Super Admin...');
    const superAdmin = await User.create({
      email: 'admin@dsamanagement.com',
      password: 'Admin@123',
      firstName: 'Super',
      lastName: 'Admin',
      phone: '9876543210',
      role: 'super_admin',
      permissions: DEFAULT_PERMISSIONS.super_admin,
      isActive: true,
    });
    console.log('Super Admin created:', superAdmin.email);

    // Create sample institutions
    console.log('Creating sample institutions...');
    const institutions = await Institution.insertMany([
      {
        name: 'HDFC Bank',
        code: 'HDFC',
        type: 'bank',
        contactInfo: {
          email: 'contact@hdfcbank.com',
          phone: '1800-123-4567',
          address: 'HDFC Bank House, Senapati Bapat Marg, Lower Parel, Mumbai',
        },
        isActive: true,
      },
      {
        name: 'ICICI Bank',
        code: 'ICICI',
        type: 'bank',
        contactInfo: {
          email: 'contact@icicibank.com',
          phone: '1800-1080',
          address: 'ICICI Bank Towers, Bandra Kurla Complex, Mumbai',
        },
        isActive: true,
      },
      {
        name: 'Bajaj Finserv',
        code: 'BAJAJ',
        type: 'nbfc',
        contactInfo: {
          email: 'contact@bajajfinserv.in',
          phone: '1800-103-3535',
          address: 'Bajaj Finserv Corporate Office, Pune',
        },
        isActive: true,
      },
    ]);
    console.log(`Created ${institutions.length} institutions`);

    // Create sample products
    console.log('Creating sample products...');
    const hdfc = institutions.find(i => i.code === 'HDFC');
    const icici = institutions.find(i => i.code === 'ICICI');

    if (hdfc) {
      await Product.create({
        institutionId: hdfc._id,
        name: 'HDFC Home Loan',
        type: 'home_loan',
        description: 'Affordable home loans with attractive interest rates',
        eligibilityCriteria: {
          minIncome: 25000,
          minAge: 21,
          maxAge: 65,
          cibilScoreMin: 650,
        },
        commissionStructure: {
          type: 'percentage',
          value: 0.5,
        },
        formSchema: [
          { id: '1', name: 'propertyType', label: 'Property Type', type: 'select', required: true, options: [{ label: 'Ready to Move', value: 'ready' }, { label: 'Under Construction', value: 'under_construction' }], order: 1 },
          { id: '2', name: 'propertyValue', label: 'Property Value', type: 'number', required: true, order: 2 },
          { id: '3', name: 'downPayment', label: 'Down Payment Amount', type: 'number', required: true, order: 3 },
        ],
        isActive: true,
      });

      await Product.create({
        institutionId: hdfc._id,
        name: 'HDFC Personal Loan',
        type: 'personal_loan',
        description: 'Quick personal loans for your needs',
        eligibilityCriteria: {
          minIncome: 20000,
          minAge: 21,
          maxAge: 60,
          cibilScoreMin: 700,
        },
        commissionStructure: {
          type: 'percentage',
          value: 1.0,
        },
        formSchema: [
          { id: '1', name: 'purpose', label: 'Loan Purpose', type: 'select', required: true, options: [{ label: 'Medical Emergency', value: 'medical' }, { label: 'Education', value: 'education' }, { label: 'Travel', value: 'travel' }, { label: 'Other', value: 'other' }], order: 1 },
          { id: '2', name: 'existingLoans', label: 'Existing Loans', type: 'checkbox', required: false, order: 2 },
        ],
        isActive: true,
      });
    }

    if (icici) {
      await Product.create({
        institutionId: icici._id,
        name: 'ICICI Business Loan',
        type: 'business_loan',
        description: 'Business loans for MSMEs and enterprises',
        eligibilityCriteria: {
          minIncome: 50000,
          minAge: 25,
          maxAge: 65,
          cibilScoreMin: 680,
        },
        commissionStructure: {
          type: 'percentage',
          value: 0.75,
        },
        formSchema: [
          { id: '1', name: 'businessType', label: 'Business Type', type: 'select', required: true, options: [{ label: 'Proprietorship', value: 'proprietorship' }, { label: 'Partnership', value: 'partnership' }, { label: 'Private Limited', value: 'pvt_ltd' }], order: 1 },
          { id: '2', name: 'businessAge', label: 'Business Age (Years)', type: 'number', required: true, order: 2 },
          { id: '3', name: 'annualTurnover', label: 'Annual Turnover', type: 'number', required: true, order: 3 },
        ],
        isActive: true,
      });
    }

    console.log('Created sample products');

    // Create a sample agent
    console.log('Creating sample agent...');
    const agent = await User.create({
      email: 'agent@dsamanagement.com',
      password: 'Agent@123',
      firstName: 'John',
      lastName: 'Doe',
      phone: '9876543211',
      role: 'dsa_agent',
      permissions: DEFAULT_PERMISSIONS.dsa_agent,
      isActive: true,
    });
    console.log('Sample agent created:', agent.email);

    console.log('\n✅ Seed completed successfully!');
    console.log('\nLogin credentials:');
    console.log('Super Admin: admin@dsamanagement.com / Admin@123');
    console.log('Agent: agent@dsamanagement.com / Agent@123');

  } catch (error) {
    console.error('Seed failed:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seed();
