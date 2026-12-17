
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import generateToken from '../utils/generateToken.js';

// @desc Register a new user
// @route POST /api/auth/register
// @access Public
export const registerUser = async (req, res, next) => {
  const { name, email, password } = req.body;

  try {
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      res.status(400);
      throw new Error('Name, email, and password are required');
    }
    const normalizedEmail = email?.trim().toLowerCase();

    const userExists = await User.findOne({
      email: normalizedEmail
    });

    if (userExists) {
      res.status(400);
      throw new Error('User already exists');
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: 'User',
      isActive: true
    });

    if (user) {
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: generateToken(user._id)
        }
      });
    } else {
      res.status(400);
      throw new Error('Invalid user data');
    }
  } catch (error) {
    next(error);
  }
};

// @desc Login user
// @route POST /api/auth/login
// @access Public
export const loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      res.status(400);
      throw new Error('Please provide email and password');
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user || !(await user.comparePassword(password))) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    // Prevent deactivated accounts from logging in
    if (!user.isActive) {
      res.status(403);
      throw new Error('Your account has been deactivated. Contact your administrator.');
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get user profile
// @route GET /api/auth/me
// @access Private
export const getUserProfile = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: req.user
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserProfile = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400);
      throw new Error('Name is required');
    }

    req.user.name = name.trim();
    const user = await req.user.save();
    if (user.role === 'Employee') {
      await Employee.updateOne({ user: user._id }, { $set: { name: user.name } });
    }
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};
