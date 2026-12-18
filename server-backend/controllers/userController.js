import User from '../models/User.js';
import Employee from '../models/Employee.js';

const publicUserFields = '_id name email role isActive createdAt';

export const getUsers = async (req, res, next) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.status === 'active') filter.isActive = true;
    if (req.query.status === 'inactive') filter.isActive = false;
    if (req.query.search) {
      const search = new RegExp(String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: search }, { email: search }];
    }
    const [items, total] = await Promise.all([
      User.find(filter, publicUserFields).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments(filter)
    ]);
    res.json({
      success: true,
      message: 'Users retrieved successfully',
      data: { items, total, page, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role = 'User' } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      res.status(400);
      throw new Error('Name, email, and password are required');
    }
    if (role === 'Admin' || !['User', 'HR', 'Manager'].includes(role)) {
      res.status(400);
      throw new Error('Create administrator accounts using the seed script');
    }
    const user = await User.create({ name: name.trim(), email: email.trim().toLowerCase(), password, role });
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    if (error.code === 11000) res.status(409);
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }
    if (user.role === 'Admin') {
      res.status(403);
      throw new Error('Administrator accounts cannot be changed here');
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'name')) user.name = req.body.name;
    if (Object.prototype.hasOwnProperty.call(req.body, 'email')) user.email = req.body.email;
    if (Object.prototype.hasOwnProperty.call(req.body, 'password')) {
      if (typeof req.body.password !== 'string' || req.body.password.length < 6) {
        res.status(400);
        throw new Error('Password must be at least 6 characters');
      }
      user.password = req.body.password;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'role')) {
      if (!['User', 'HR', 'Manager', 'Employee'].includes(req.body.role)) {
        res.status(400);
        throw new Error('Invalid role');
      }
      if (req.body.role === 'HR' && user.role !== 'Employee' && user.role !== 'HR') {
        res.status(400);
        throw new Error('Only employee accounts can be promoted to HR');
      }
      if (req.body.role === 'Employee' && !(await Employee.exists({ user: user._id }))) {
        res.status(400);
        throw new Error('Create or link an employee record before assigning the Employee role');
      }
      user.role = req.body.role;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'isActive')) user.isActive = Boolean(req.body.isActive);
    await user.save();
    res.json({
      success: true,
      message: 'User updated successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    if (error.code === 11000) res.status(409);
    next(error);
  }
};

export const deactivateUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot deactivate your own account');
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }
    if (user.role === 'Admin') {
      res.status(403);
      throw new Error('Administrator accounts cannot be deactivated here');
    }
    user.isActive = false;
    await user.save();
    res.json({
      success: true,
      message: 'User deactivated successfully',
      data: { _id: user._id, email: user.email, isActive: user.isActive }
    });
  } catch (error) {
    next(error);
  }
};
