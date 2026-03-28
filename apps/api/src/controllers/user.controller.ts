import { Request, Response, NextFunction } from 'express';
import { User } from '../models';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { ActivityLogService } from '../services/activityLog.service';
import { sendWelcomeEmail } from '../utils/email';
import crypto from 'crypto';

export class UserController {
  private activityLogService = new ActivityLogService();

  getAllUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { page = 1, limit = 10, search, role, institutionId, isActive } = req.query;

    const query: any = {};
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    
    if (role) query.role = role;
    if (institutionId) query.institutionId = institutionId;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const skip = (Number(page) - 1) * Number(limit);

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password -refreshToken')
        .populate('institutionId', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: users,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  });

  getUserById = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const user = await User.findById(req.params.id)
      .select('-password -refreshToken')
      .populate('institutionId', 'name code');

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  });

  createUser = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { email, firstName, lastName, phone, role, permissions, institutionId, branchId } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new AppError('User with this email already exists', 400);
    }

    // Generate random password
    const tempPassword = crypto.randomBytes(8).toString('hex');

    const user = await User.create({
      email,
      password: tempPassword,
      firstName,
      lastName,
      phone,
      role,
      permissions,
      institutionId,
      branchId,
      isActive: true,
    });

    // Send welcome email
    try {
      await sendWelcomeEmail(email, `${firstName} ${lastName}`, tempPassword);
    } catch (error) {
      console.error('Failed to send welcome email:', error);
    }

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'USER_CREATED',
      entityType: 'user',
      entityId: user._id.toString(),
      newData: { email, firstName, lastName, role },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        _id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });
  });

  updateUser = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { firstName, lastName, phone, role, permissions, institutionId, branchId } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const oldData = { ...user.toObject() };

    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;
    if (role) user.role = role;
    if (permissions) user.permissions = permissions;
    if (institutionId !== undefined) user.institutionId = institutionId;
    if (branchId !== undefined) user.branchId = branchId;

    await user.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'USER_UPDATED',
      entityType: 'user',
      entityId: user._id.toString(),
      oldData,
      newData: { firstName, lastName, phone, role, permissions, institutionId, branchId },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: {
        _id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });
  });

  deleteUser = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Prevent deleting self
    if (user._id.toString() === req.user!.userId) {
      throw new AppError('Cannot delete your own account', 400);
    }

    await User.findByIdAndDelete(req.params.id);

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'USER_DELETED',
      entityType: 'user',
      entityId: user._id.toString(),
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  });

  toggleUserStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Prevent deactivating self
    if (user._id.toString() === req.user!.userId) {
      throw new AppError('Cannot deactivate your own account', 400);
    }

    user.isActive = !user.isActive;
    await user.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      entityType: 'user',
      entityId: user._id.toString(),
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { isActive: user.isActive },
    });
  });
}
