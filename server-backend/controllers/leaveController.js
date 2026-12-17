import Employee from '../models/Employee.js';
import LeaveRequest from '../models/LeaveRequest.js';
import User from '../models/User.js';
import createNotification from '../utils/createNotification.js';

const employeeForUser = (userId) => Employee.findOne({ user: userId });

const scopeForManager = async (userId) => {
  const manager = await employeeForUser(userId);
  return manager ? Employee.find({ manager: manager._id }).distinct('_id') : [];
};

const populateLeave = (query) => query
  .populate({
    path: 'employee',
    select: 'employeeId name department manager',
    populate: [{ path: 'department', select: 'name code' }, { path: 'manager', select: 'name employeeId' }]
  })
  .populate('decisionBy', 'name role')
  .sort({ createdAt: -1 });

export const createLeaveRequest = async (req, res, next) => {
  try {
    const employee = await employeeForUser(req.user._id);
    if (!employee || employee.status !== 'Active') {
      res.status(403);
      throw new Error('An active employee record is required to request leave');
    }

    const { type, startDate, endDate, reason } = req.body;
    if (!type || !startDate || !endDate || !reason?.trim()) {
      res.status(400);
      throw new Error('Leave type, dates, and reason are required');
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      res.status(400);
      throw new Error('Please provide a valid leave date range');
    }

    const conflictingRequest = await LeaveRequest.exists({
      employee: employee._id,
      status: { $in: ['Pending', 'Approved'] },
      startDate: { $lte: end },
      endDate: { $gte: start }
    });
    if (conflictingRequest) {
      res.status(409);
      throw new Error('A pending or approved leave request already overlaps these dates');
    }

    const leave = await LeaveRequest.create({
      employee: employee._id,
      type,
      startDate: start,
      endDate: end,
      reason: reason.trim()
    });
    await leave.populate([
      { path: 'employee', select: 'employeeId name department' },
      { path: 'decisionBy', select: 'name role' }
    ]);
    const manager = employee.manager
      ? await Employee.findById(employee.manager).populate('user', '_id')
      : null;
    let recipients = manager?.user?._id ? [manager.user._id] : [];
    if (!recipients.length) {
      recipients = await User.find({ role: { $in: ['HR', 'Admin'] }, isActive: true }).distinct('_id');
    }
    await Promise.all(recipients.map((recipient) =>
      createNotification(
        recipient,
        'New leave request',
        `${employee.name} submitted a ${type.toLowerCase()} leave request.`,
        'Leave',
        'LeaveRequest',
        leave._id
      )
    ));
    res.status(201).json({
      success: true,
      message: 'Leave request submitted successfully',
      data: leave
    });
  } catch (error) {
    next(error);
  }
};

export const getMyLeaveRequests = async (req, res, next) => {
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
      populateLeave(LeaveRequest.find(filter)).skip((page - 1) * limit).limit(limit),
      LeaveRequest.countDocuments(filter)
    ]);
    res.json({
      success: true,
      message: 'Leave requests retrieved successfully',
      data: { items, total, page, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

export const getLeaveRequests = async (req, res, next) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const filter = {};
    if (req.user.role === 'Manager') {
      filter.employee = { $in: await scopeForManager(req.user._id) };
    }
    if (req.query.status) filter.status = req.query.status;
    const [items, total] = await Promise.all([
      populateLeave(LeaveRequest.find(filter)).skip((page - 1) * limit).limit(limit),
      LeaveRequest.countDocuments(filter)
    ]);
    res.json({
      success: true,
      message: 'Leave requests retrieved successfully',
      data: { items, total, page, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

export const decideLeaveRequest = async (req, res, next) => {
  try {
    const { status, decisionNote = '' } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      res.status(400);
      throw new Error('Decision status must be Approved or Rejected');
    }
    const leave = await LeaveRequest.findById(req.params.id).populate('employee', 'manager');
    if (!leave) {
      res.status(404);
      throw new Error('Leave request not found');
    }
    if (leave.status !== 'Pending') {
      res.status(409);
      throw new Error('Only pending leave requests can be decided');
    }
    if (req.user.role === 'Manager') {
      const manager = await employeeForUser(req.user._id);
      if (!manager || leave.employee.manager?.toString() !== manager._id.toString()) {
        res.status(403);
        throw new Error('You can only decide leave requests for your team');
      }
    }
    leave.status = status;
    leave.decisionBy = req.user._id;
    leave.decisionNote = String(decisionNote).trim();
    await leave.save();
    await leave.populate([
      {
        path: 'employee',
        select: 'employeeId name department',
        populate: { path: 'department', select: 'name code' }
      },
      { path: 'decisionBy', select: 'name role' }
    ]);
    const employeeUser = await Employee.findById(leave.employee._id).select('user');
    if (employeeUser?.user) {
      await createNotification(
        employeeUser.user,
        `Leave request ${status.toLowerCase()}`,
        `Your leave request was ${status.toLowerCase()}.${leave.decisionNote ? ` ${leave.decisionNote}` : ''}`,
        'Leave',
        'LeaveRequest',
        leave._id
      );
    }
    res.json({
      success: true,
      message: `Leave request ${status.toLowerCase()} successfully`,
      data: leave
    });
  } catch (error) {
    next(error);
  }
};

export const cancelLeaveRequest = async (req, res, next) => {
  try {
    const employee = await employeeForUser(req.user._id);
    const leave = employee
      ? await LeaveRequest.findOne({ _id: req.params.id, employee: employee._id })
      : null;
    if (!leave) {
      res.status(404);
      throw new Error('Leave request not found');
    }
    if (leave.status !== 'Pending') {
      res.status(409);
      throw new Error('Only pending leave requests can be cancelled');
    }
    leave.status = 'Cancelled';
    await leave.save();
    res.json({
      success: true,
      message: 'Leave request cancelled successfully',
      data: leave
    });
  } catch (error) {
    next(error);
  }
};
