import Department from '../models/Department.js';
import Shift from '../models/Shift.js';

export const getShifts = async (req, res, next) => {
  try {
    const filter = ['Admin', 'HR'].includes(req.user.role) ? {} : { isActive: true };
    const shifts = await Shift.find(filter).populate('department', 'name code').sort({ name: 1 });
    res.json({ success: true, message: 'Shifts retrieved successfully', data: shifts });
  } catch (error) {
    next(error);
  }
};

export const createShift = async (req, res, next) => {
  try {
    const { name, startTime, endTime, daysOfWeek, department = null } = req.body;
    if (!name?.trim() || !startTime || !endTime || !Array.isArray(daysOfWeek) || !daysOfWeek.length) {
      res.status(400);
      throw new Error('Shift name, start/end time, and working days are required');
    }
    if (department && !(await Department.exists({ _id: department, isActive: true }))) {
      res.status(400);
      throw new Error('Select an active department');
    }
    const shift = await Shift.create({ name: name.trim(), startTime, endTime, daysOfWeek, department });
    await shift.populate('department', 'name code');
    res.status(201).json({ success: true, message: 'Shift created successfully', data: shift });
  } catch (error) {
    next(error);
  }
};

export const updateShift = async (req, res, next) => {
  try {
    const shift = await Shift.findById(req.params.id);
    if (!shift) {
      res.status(404);
      throw new Error('Shift not found');
    }
    for (const field of ['name', 'startTime', 'endTime', 'daysOfWeek', 'department', 'isActive']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) shift[field] = req.body[field];
    }
    if (shift.department && !(await Department.exists({ _id: shift.department, isActive: true }))) {
      res.status(400);
      throw new Error('Select an active department');
    }
    await shift.save();
    await shift.populate('department', 'name code');
    res.json({ success: true, message: 'Shift updated successfully', data: shift });
  } catch (error) {
    next(error);
  }
};

export const deleteShift = async (req, res, next) => {
  try {
    const shift = await Shift.findById(req.params.id);
    if (!shift) {
      res.status(404);
      throw new Error('Shift not found');
    }
    shift.isActive = false;
    await shift.save();
    res.json({ success: true, message: 'Shift deactivated successfully', data: shift });
  } catch (error) {
    next(error);
  }
};
