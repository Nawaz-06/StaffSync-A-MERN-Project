import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';

const employeeForUser = (userId) => Employee.findOne({ user: userId });

const teamEmployeeIds = async (userId) => {
  const manager = await employeeForUser(userId);
  if (!manager) return [];
  return Employee.find({ manager: manager._id }).distinct('_id');
};

const populateAttendance = (query) => query
  .populate({
    path: 'employee',
    select: 'employeeId name email department position manager',
    populate: { path: 'department', select: 'name code' }
  })
  .sort({ date: -1, checkIn: -1 });

export const checkIn = async (req, res, next) => {
  try {
    const employee = await employeeForUser(req.user._id);
    if (!employee || employee.status !== 'Active') {
      res.status(403);
      throw new Error('An active employee record is required to check in');
    }

    const date = new Date().toISOString().slice(0, 10);
    const attendance = await Attendance.create({
      employee: employee._id,
      date,
      checkIn: new Date(),
      status: 'Present'
    });
    res.status(201).json({
      success: true,
      message: 'Check-in successful',
      data: attendance
    });
  } catch (error) {
    if (error.code === 11000) {
      res.status(409);
      error.message = 'You have already checked in today';
    }
    next(error);
  }
};

export const checkOut = async (req, res, next) => {
  try {
    const employee = await employeeForUser(req.user._id);
    if (!employee) {
      res.status(403);
      throw new Error('An employee record is required to check out');
    }
    const attendance = await Attendance.findOne({
      _id: req.params.id,
      employee: employee._id
    });
    if (!attendance) {
      res.status(404);
      throw new Error('Attendance record not found');
    }
    if (attendance.checkOut) {
      res.status(409);
      throw new Error('You have already checked out');
    }
    attendance.checkOut = new Date();
    await attendance.save();
    res.json({
      success: true,
      message: 'Check-out successful',
      data: attendance
    });
  } catch (error) {
    next(error);
  }
};

export const getMyAttendance = async (req, res, next) => {
  try {
    const employee = await employeeForUser(req.user._id);
    if (!employee) {
      res.status(404);
      throw new Error('Employee record not found');
    }
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const filter = { employee: employee._id };
    const [items, total] = await Promise.all([
      populateAttendance(Attendance.find(filter)).skip((page - 1) * limit).limit(limit),
      Attendance.countDocuments(filter)
    ]);
    res.json({
      success: true,
      message: 'Attendance retrieved successfully',
      data: { items, total, page, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

const getAttendancePage = async (req, dateOverride) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.user.role === 'Manager') {
    filter.employee = { $in: await teamEmployeeIds(req.user._id) };
  }
  const date = dateOverride || req.query.date;
  if (date) filter.date = date;
  if (req.query.employee) {
    if (filter.employee && !filter.employee.$in.some((id) => id.toString() === req.query.employee)) {
      return { items: [], total: 0, page, pages: 0 };
    }
    filter.employee = req.query.employee;
  }

  const [items, total] = await Promise.all([
    populateAttendance(Attendance.find(filter)).skip((page - 1) * limit).limit(limit),
    Attendance.countDocuments(filter)
  ]);
  return { items, total, page, pages: Math.ceil(total / limit) };
};

export const getAttendance = async (req, res, next) => {
  try {
    const data = await getAttendancePage(req);
    res.json({ success: true, message: 'Attendance retrieved successfully', data });
  } catch (error) {
    next(error);
  }
};

export const getTodayAttendance = async (req, res, next) => {
  try {
    const date = new Date().toISOString().slice(0, 10);
    const data = await getAttendancePage(req, date);
    res.json({ success: true, message: 'Attendance retrieved successfully', data });
  } catch (error) {
    next(error);
  }
};
