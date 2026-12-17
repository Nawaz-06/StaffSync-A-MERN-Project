import { randomBytes } from 'node:crypto';
import Employee from '../models/Employee.js';
import Payroll from '../models/Payroll.js';
import createNotification from '../utils/createNotification.js';

const employeeForUser = (userId) => Employee.findOne({ user: userId });
const populatePayroll = (query) => query
  .populate({
    path: 'employee',
    select: 'employeeId name email department',
    populate: { path: 'department', select: 'name code' }
  })
  .populate('createdBy', 'name');

const paginatedResult = async (filter, page, limit) => {
  const [items, total] = await Promise.all([
    populatePayroll(Payroll.find(filter).sort({ periodStart: -1 }))
      .skip((page - 1) * limit)
      .limit(limit),
    Payroll.countDocuments(filter)
  ]);
  return { items, total, page, pages: Math.ceil(total / limit) };
};

export const getMyPayroll = async (req, res, next) => {
  try {
    const employee = await employeeForUser(req.user._id);
    if (!employee) {
      res.status(404);
      throw new Error('Employee record not found');
    }
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const data = await paginatedResult({ employee: employee._id, status: { $ne: 'Draft' } }, page, limit);
    res.json({ success: true, message: 'Payroll records retrieved successfully', data });
  } catch (error) {
    next(error);
  }
};

export const getPayroll = async (req, res, next) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const filter = {};
    for (const field of ['employee', 'status']) {
      if (req.query[field]) filter[field] = req.query[field];
    }
    const data = await paginatedResult(filter, page, limit);
    res.json({ success: true, message: 'Payroll records retrieved successfully', data });
  } catch (error) {
    next(error);
  }
};

export const getPayrollRecord = async (req, res, next) => {
  try {
    let filter = { _id: req.params.id };
    if (req.user.role === 'Employee') {
      const employee = await employeeForUser(req.user._id);
      if (!employee) {
        res.status(404);
        throw new Error('Payroll record not found');
      }
      filter = { ...filter, employee: employee._id, status: { $ne: 'Draft' } };
    }
    const payroll = await populatePayroll(Payroll.findOne(filter));
    if (!payroll) {
      res.status(404);
      throw new Error('Payroll record not found');
    }
    res.json({ success: true, message: 'Payroll record retrieved successfully', data: payroll });
  } catch (error) {
    next(error);
  }
};

export const createPayroll = async (req, res, next) => {
  try {
    const { employee: employeeId, periodStart, periodEnd, basePay, allowances = 0, deductions = 0 } = req.body;
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      res.status(404);
      throw new Error('Employee not found');
    }
    const amounts = [basePay, allowances, deductions].map(Number);
    if (!periodStart || !periodEnd || amounts.some((amount) => !Number.isFinite(amount) || amount < 0)) {
      res.status(400);
      throw new Error('Provide valid payroll dates and non-negative amounts');
    }
    const netPay = amounts[0] + amounts[1] - amounts[2];
    if (netPay < 0) {
      res.status(400);
      throw new Error('Deductions cannot exceed base pay and allowances');
    }
    const payroll = await Payroll.create({
      employee: employee._id,
      periodStart,
      periodEnd,
      basePay: amounts[0],
      allowances: amounts[1],
      deductions: amounts[2],
      netPay,
      status: req.body.status === 'Published' ? 'Published' : 'Draft',
      createdBy: req.user._id
    });
    await payroll.populate([
      { path: 'employee', select: 'employeeId name email department' },
      { path: 'createdBy', select: 'name' }
    ]);
    if (payroll.status === 'Published' && employee.user) {
      await createNotification(
        employee.user,
        'New payroll statement',
        'A new payroll statement is available in your account.',
        'Payroll',
        'Payroll',
        payroll._id
      );
    }
    res.status(201).json({ success: true, message: 'Payroll record created successfully', data: payroll });
  } catch (error) {
    if (error.code === 11000) res.status(409);
    next(error);
  }
};

export const updatePayroll = async (req, res, next) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) {
      res.status(404);
      throw new Error('Payroll record not found');
    }
    if (payroll.status === 'Paid') {
      res.status(409);
      throw new Error('Paid payroll records cannot be edited');
    }
    for (const field of ['periodStart', 'periodEnd', 'basePay', 'allowances', 'deductions']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) payroll[field] = req.body[field];
    }
    payroll.netPay = Number(payroll.basePay) + Number(payroll.allowances) - Number(payroll.deductions);
    if (payroll.netPay < 0) {
      res.status(400);
      throw new Error('Deductions cannot exceed base pay and allowances');
    }
    await payroll.save();
    await payroll.populate('employee', 'employeeId name email');
    res.json({ success: true, message: 'Payroll record updated successfully', data: payroll });
  } catch (error) {
    if (error.code === 11000) res.status(409);
    next(error);
  }
};

export const markPayrollPaid = async (req, res, next) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) {
      res.status(404);
      throw new Error('Payroll record not found');
    }
    if (payroll.status !== 'Published') {
      res.status(409);
      throw new Error('Only published payroll records can be marked as paid');
    }
    payroll.status = 'Paid';
    payroll.paidAt = new Date();
    payroll.paymentReference = `MOCK-${randomBytes(6).toString('hex').toUpperCase()}`;
    await payroll.save();
    const employee = await Employee.findById(payroll.employee).select('user');
    if (employee?.user) {
      await createNotification(
        employee.user,
        'Payroll marked paid',
        'Your payroll record has been marked as paid.',
        'Payroll',
        'Payroll',
        payroll._id
      );
    }
    res.json({
      success: true,
      message: 'Payroll marked paid using the mock payment workflow',
      data: payroll
    });
  } catch (error) {
    next(error);
  }
};
