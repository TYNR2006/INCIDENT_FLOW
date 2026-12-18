import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listUsers = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'ADMIN' ? {} : { isActive: true };
  const users = await User.find(filter)
    .select('name email role team isActive createdAt')
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: { users },
  });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role, team, isActive } = req.body;

  if (id === req.user._id.toString() && role && role !== 'ADMIN') {
    throw new ApiError(400, 'Administrators cannot demote their own account');
  }

  const user = await User.findById(id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (role !== undefined) user.role = role;
  if (team !== undefined) user.team = team;
  if (isActive !== undefined) user.isActive = isActive;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: { user },
  });
});
