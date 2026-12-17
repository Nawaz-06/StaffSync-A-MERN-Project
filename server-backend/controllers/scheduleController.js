import Employee from '../models/Employee.js';
import ScheduleAssignment from '../models/ScheduleAssignment.js';
import Shift from '../models/Shift.js';

const employeeForUser = (userId) => Employee.findOne({ user: userId });
const populateSchedule = (query) => query
  .populate({
    path: 'employee',
    select: 'employeeId name manager department',
    populate: [{ path: 'department', select: 'name code' }, { path: 'manager', select: 'name employeeId' }]
  })
  .populate('shift', 'name startTime endTime daysOfWeek department')
  .populate('assignedBy', 'name')
  .sort({ startDate: -1 });

const permittedEmployeeIds = async (req) => {
  if (['Admin', 'HR'].includes(req.user.role)) return null;
  if (req.user.role === 'Manager') {
    const manager = await employeeForUser(req.user._id);
    if (!manager) return [];
    return Employee.find({ manager: manager._id }).distinct('_id');
  }
  const employee = await employeeForUser(req.user._id);
  return employee ? [employee._id] : [];
};

export const getMySchedule = async (req, res, next) => {
  try {
    const employee = await employeeForUser(req.user._id);
    if (!employee) {
      res.status(404);
      throw new Error('Employee record not found');
    }
    const schedules = await populateSchedule(ScheduleAssignment.find({ employee: employee._id }));
    res.json({ success: true, message: 'Schedule retrieved successfully', data: schedules });
  } catch (error) {
    next(error);
  }
};

export const getSchedules = async (req, res, next) => {
  try {
    const employeeIds = await permittedEmployeeIds(req);
    const filter = employeeIds ? { employee: { $in: employeeIds } } : {};
    if (req.query.employee && (!employeeIds || employeeIds.some((id) => id.toString() === req.query.employee))) {
      filter.employee = req.query.employee;
    } else if (req.query.employee && employeeIds) {
      return res.json({ success: true, message: 'Schedule retrieved successfully', data: [] });
    }
    const schedules = await populateSchedule(ScheduleAssignment.find(filter));
    res.json({ success: true, message: 'Schedules retrieved successfully', data: schedules });
  } catch (error) {
    next(error);
  }
};

const assertTeamPermission = async (req, employeeId) => {
  if (['Admin', 'HR'].includes(req.user.role)) return;
  if (req.user.role !== 'Manager') {
    const employee = await employeeForUser(req.user._id);
    if (employee && employee._id.toString() === employeeId.toString()) return;
  } else {
    const manager = await employeeForUser(req.user._id);
    if (manager && await Employee.exists({ _id: employeeId, manager: manager._id })) return;
  }
  const error = new Error('You do not have permission to manage this employee schedule');
  error.statusCode = 403;
  throw error;
};

export const assignSchedule = async (req, res, next) => {
  try {
    const { employee: employeeId, shift: shiftId, startDate, endDate = null } = req.body;
    if (!employeeId || !shiftId || !startDate) {
      res.status(400);
      throw new Error('Employee, shift, and start date are required');
    }
    await assertTeamPermission(req, employeeId);
    const [employee, shift] = await Promise.all([
      Employee.findById(employeeId),
      Shift.findOne({ _id: shiftId, isActive: true })
    ]);
    if (!employee || employee.status !== 'Active' || !shift) {
      res.status(400);
      throw new Error('Select an active employee and shift');
    }
    const assignment = await ScheduleAssignment.create({
      employee: employee._id,
      shift: shift._id,
      startDate,
      endDate,
      assignedBy: req.user._id
    });
    await assignment.populate([
      { path: 'employee', select: 'employeeId name' },
      { path: 'shift', select: 'name startTime endTime daysOfWeek' },
      { path: 'assignedBy', select: 'name' }
    ]);
    res.status(201).json({ success: true, message: 'Schedule assigned successfully', data: assignment });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

export const updateSchedule = async (req, res, next) => {
  try {
    const assignment = await ScheduleAssignment.findById(req.params.id);
    if (!assignment) {
      res.status(404);
      throw new Error('Schedule assignment not found');
    }
    await assertTeamPermission(req, assignment.employee);
    if (req.body.employee && req.body.employee.toString() !== assignment.employee.toString()) {
      await assertTeamPermission(req, req.body.employee);
    }
    for (const field of ['employee', 'shift', 'startDate', 'endDate']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) assignment[field] = req.body[field];
    }
    if (assignment.shift && !(await Shift.exists({ _id: assignment.shift, isActive: true }))) {
      res.status(400);
      throw new Error('Select an active shift');
    }
    await assignment.save();
    await assignment.populate([
      { path: 'employee', select: 'employeeId name' },
      { path: 'shift', select: 'name startTime endTime daysOfWeek' }
    ]);
    res.json({ success: true, message: 'Schedule updated successfully', data: assignment });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

export const deleteSchedule = async (req, res, next) => {
  try {
    const assignment = await ScheduleAssignment.findById(req.params.id);
    if (!assignment) {
      res.status(404);
      throw new Error('Schedule assignment not found');
    }
    await assertTeamPermission(req, assignment.employee);
    await assignment.deleteOne();
    res.json({ success: true, message: 'Schedule assignment deleted successfully', data: null });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};
