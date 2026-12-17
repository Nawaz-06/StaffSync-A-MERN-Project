import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import LeaveRequest from '../models/LeaveRequest.js';
import Payroll from '../models/Payroll.js';

const employeeScope = async (req) => {
  if (req.user.role !== 'Manager') return null;
  const manager = await Employee.findOne({ user: req.user._id });
  return manager ? Employee.find({ manager: manager._id }).distinct('_id') : [];
};

const scopedEmployeeFilter = async (req) => {
  const scope = await employeeScope(req);
  return scope ? { employee: { $in: scope } } : {};
};

export const getSummaryReport = async (req, res, next) => {
  try {
    const employeeFilter = await scopedEmployeeFilter(req);
    const [employees, activeEmployees, attendanceToday, pendingLeaves, payrollRecords] = await Promise.all([
      Employee.countDocuments(employeeFilter),
      Employee.countDocuments({ ...employeeFilter, status: 'Active' }),
      Attendance.countDocuments({
        ...employeeFilter,
        date: new Date().toISOString().slice(0, 10)
      }),
      LeaveRequest.countDocuments({ ...employeeFilter, status: 'Pending' }),
      ['Admin', 'HR'].includes(req.user.role)
        ? Payroll.countDocuments({ status: { $ne: 'Draft' } })
        : Promise.resolve(null)
    ]);
    res.json({
      success: true,
      message: 'Summary report retrieved successfully',
      data: { employees, activeEmployees, attendanceToday, pendingLeaves, payrollRecords }
    });
  } catch (error) {
    next(error);
  }
};

export const getAttendanceReport = async (req, res, next) => {
  try {
    const filter = await scopedEmployeeFilter(req);
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = req.query.startDate;
      if (req.query.endDate) filter.date.$lte = req.query.endDate;
    }
    const report = await Attendance.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, message: 'Attendance report retrieved successfully', data: report });
  } catch (error) {
    next(error);
  }
};

export const getLeaveReport = async (req, res, next) => {
  try {
    const filter = await scopedEmployeeFilter(req);
    const report = await LeaveRequest.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, message: 'Leave report retrieved successfully', data: report });
  } catch (error) {
    next(error);
  }
};

export const getPayrollReport = async (req, res, next) => {
  try {
    const filter = { status: { $ne: 'Draft' } };
    if (req.query.periodStart) filter.periodStart = { $gte: new Date(req.query.periodStart) };
    const report = await Payroll.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          records: { $sum: 1 },
          totalNetPay: { $sum: '$netPay' }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, message: 'Payroll report retrieved successfully', data: report });
  } catch (error) {
    next(error);
  }
};
