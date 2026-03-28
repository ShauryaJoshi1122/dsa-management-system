import nodemailer from 'nodemailer';
import { logger } from './logger';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

interface EmailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    path?: string;
    content?: Buffer;
    contentType?: string;
  }>;
}

export const sendEmail = async (options: EmailOptions): Promise<void> => {
  try {
    const from = `${process.env.FROM_NAME || 'DSA Management'} <${process.env.FROM_EMAIL || 'noreply@dsamanagement.com'}>`;
    
    await transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      attachments: options.attachments,
    });
    
    logger.info(`Email sent successfully to ${options.to}`);
  } catch (error) {
    logger.error('Failed to send email:', error);
    throw error;
  }
};

export const sendWelcomeEmail = async (to: string, name: string, password: string): Promise<void> => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Welcome to DSA Management System</h2>
      <p>Hello ${name},</p>
      <p>Your account has been created successfully. Here are your login credentials:</p>
      <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 8px 0;"><strong>Email:</strong> ${to}</p>
        <p style="margin: 8px 0;"><strong>Password:</strong> ${password}</p>
      </div>
      <p style="color: #dc2626;">Please change your password after your first login for security purposes.</p>
      <p>Best regards,<br>DSA Management Team</p>
    </div>
  `;
  
  await sendEmail({
    to,
    subject: 'Welcome to DSA Management System - Account Created',
    html,
  });
};

export const sendPasswordResetEmail = async (to: string, name: string, resetToken: string): Promise<void> => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Password Reset Request</h2>
      <p>Hello ${name},</p>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">Reset Password</a>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request this, please ignore this email.</p>
      <p>Best regards,<br>DSA Management Team</p>
    </div>
  `;
  
  await sendEmail({
    to,
    subject: 'Password Reset Request',
    html,
  });
};

export const sendLeadAssignmentEmail = async (to: string, agentName: string, leadDetails: { leadId: string; customerName: string }): Promise<void> => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">New Lead Assigned</h2>
      <p>Hello ${agentName},</p>
      <p>A new lead has been assigned to you:</p>
      <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 8px 0;"><strong>Lead ID:</strong> ${leadDetails.leadId}</p>
        <p style="margin: 8px 0;"><strong>Customer:</strong> ${leadDetails.customerName}</p>
      </div>
      <p>Please login to the system to view complete details and follow up.</p>
      <p>Best regards,<br>DSA Management Team</p>
    </div>
  `;
  
  await sendEmail({
    to,
    subject: `New Lead Assigned - ${leadDetails.leadId}`,
    html,
  });
};
