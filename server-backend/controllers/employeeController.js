import mongoose from 'mongoose';
import Department from '../models/Department.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';

const employeePopulation = [
  { path: 'user', select: 'name email role isActive' },
  { path: 'department', select: 'name code' },
  { path: 'manager', select: 'name employeeId' }
];

const employeeData = (employee, includeSalary) => {
  const data = employee.toObject();
  if (!includeSalary) delete data.salary;
  return data;
};

const getManagerEmployee = (userId) => Employee.findOne({ user: userId });

export const getEmployees = async (req, res, next) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const filter = {};

    if (req.user.role === 'Manager') {
      const manager = await getManagerEmployee(req.user._id);
      if (!manager) {
        return res.json({
          success: true,
          message: 'No employee record is linked to this manager',
          data: { items: [], total: 0, page, pages: 0 }
        });
      }
      filter.manager = manager._id;
    } else if (!['Admin', 'HR'].includes(req.user.role)) {
      filter.status = 'Active';
    }

    if (req.query.department) filter.department = req.query.department;
    if (req.query.status && ['Admin', 'HR'].includes(req.user.role)) {
      filter.status = req.query.status;
    }
    if (req.query.search) {
      const search = new RegExp(String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: search }, { email: search }, { employeeId: search }, { position: search }];
    }

    const [employees, total] = await Promise.all([
      Employee.find(filter)
        .populate(employeePopulation)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Employee.countDocuments(filter)
    ]);

    const includeSalary = ['Admin', 'HR'].includes(req.user.role);
    res.json({
      success: true,
      message: 'Employees retrieved successfully',
      data: {
        items: employees.map((employee) => employeeData(employee, includeSalary)),
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getMyEmployeeRecord = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ user: req.user._id }).populate(employeePopulation);
    if (!employee) {
      res.status(404);
      throw new Error('Employee record not found');
    }

    res.json({
      success: true,
      message: 'Employee record retrieved successfully',
      data: employeeData(employee, false)
    });
  } catch (error) {
    next(error);
  }
};

export const getMyTeam = async (req, res, next) => {
  try {
    const manager = await getManagerEmployee(req.user._id);
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    if (!manager) {
      return res.json({
        success: true,
        message: 'No employee record is linked to this manager',
        data: { items: [], total: 0, page, pages: 0 }
      });
    }

    const filter = { manager: manager._id };
    const [employees, total] = await Promise.all([
      Employee.find(filter)
        .populate(employeePopulation)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Employee.countDocuments(filter)
    ]);
    res.json({
      success: true,
      message: 'Team retrieved successfully',
      data: {
        items: employees.map((employee) => employeeData(employee, false)),
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getEmployee = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400);
      throw new Error('Invalid employee ID');
    }

    const employee = await Employee.findById(req.params.id).populate(employeePopulation);
    if (!employee) {
      res.status(404);
      throw new Error('Employee not found');
    }

    const isOwnRecord = employee.user?._id.toString() === req.user._id.toString();
    if (!['Admin', 'HR'].includes(req.user.role) && !isOwnRecord) {
      if (req.user.role !== 'Manager') {
        res.status(403);
        throw new Error('You do not have permission to view this employee');
      }
      const manager = await getManagerEmployee(req.user._id);
      if (!manager || employee.manager?._id.toString() !== manager._id.toString()) {
        res.status(403);
        throw new Error('You do not have permission to view this employee');
      }
    }

    res.json({
      success: true,
      message: 'Employee retrieved successfully',
      data: employeeData(employee, ['Admin', 'HR'].includes(req.user.role))
    });
  } catch (error) {
    next(error);
  }
};

export const createEmployee = async (req, res, next) => {
  let createdUser;
  try {
    const {
      employeeId, name, email, password, department, position, salary,
      status, manager, phone, address, hireDate
    } = req.body;

    if (!employeeId || !name || !email || !password || !department || !position) {
      res.status(400);
      throw new Error('Please provide all required employee details');
    }
    if (password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters');
    }
    if (!Number.isFinite(Number(salary)) || Number(salary) < 0) {
      res.status(400);
      throw new Error('Please provide a valid salary');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [existingEmployee, existingUser, departmentRecord] = await Promise.all([
      Employee.findOne({ $or: [{ employeeId: employeeId.trim() }, { email: normalizedEmail }] }),
      User.findOne({ email: normalizedEmail }),
      Department.findById(department)
    ]);
    if (existingEmployee || existingUser) {
      res.status(409);
      throw new Error('Employee ID or email already exists');
    }
    if (!departmentRecord || !departmentRecord.isActive) {
      res.status(400);
      throw new Error('Select an active department');
    }

    let managerEmployee = null;
    if (manager) {
      managerEmployee = await Employee.findById(manager).populate('user', 'role');
      if (!managerEmployee || managerEmployee.user?.role !== 'Manager') {
        res.status(400);
        throw new Error('Selected manager is invalid');
      }
    }

    createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'Employee'
    });
    const employee = await Employee.create({
      employeeId: employeeId.trim(),
      name: name.trim(),
      email: normalizedEmail,
      phone,
      address,
      hireDate: hireDate || undefined,
      department: departmentRecord._id,
      position: position.trim(),
      salary: Number(salary),
      status: status || 'Active',
      manager: managerEmployee?._id || null,
      user: createdUser._id
    });

    await employee.populate(employeePopulation);
    res.status(201).json({
      success: true,
      message: 'Employee and login account created successfully',
      data: employeeData(employee, true)
    });
  } catch (error) {
    if (createdUser) await User.deleteOne({ _id: createdUser._id });
    if (error.code === 11000) res.status(409);
    next(error);
  }
};

export const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      res.status(404);
      throw new Error('Employee not found');
    }

    const fields = ['employeeId', 'name', 'email', 'phone', 'address', 'hireDate', 'position', 'salary', 'status', 'department', 'manager'];
    for (const field of fields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) employee[field] = req.body[field];
    }
    if (employee.salary < 0 || !Number.isFinite(Number(employee.salary))) {
      res.status(400);
      throw new Error('Please provide a valid salary');
    }
    if (employee.department && !(await Department.exists({ _id: employee.department, isActive: true }))) {
      res.status(400);
      throw new Error('Select an active department');
    }
    if (employee.manager) {
      const managerEmployee = await Employee.findById(employee.manager).populate('user', 'role');
      if (!managerEmployee || managerEmployee.status !== 'Active' || managerEmployee.user?.role !== 'Manager') {
        res.status(400);
        throw new Error('Selected manager is invalid');
      }
    }

    employee.name = employee.name.trim();
    employee.email = employee.email.trim().toLowerCase();
    employee.employeeId = employee.employeeId.trim();
    await employee.save();

    if (employee.user) {
      const user = await User.findById(employee.user);
      if (!user) {
        res.status(409);
        throw new Error('Linked user account not found');
      }
      user.name = employee.name;
      user.email = employee.email;
      user.isActive = employee.status === 'Active';
      await user.save();
    }

    await employee.populate(employeePopulation);
    res.json({
      success: true,
      message: 'Employee updated successfully',
      data: employeeData(employee, true)
    });
  } catch (error) {
    if (error.code === 11000) res.status(409);
    next(error);
  }
};

export const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      res.status(404);
      throw new Error('Employee not found');
    }

    employee.status = 'Inactive';
    await employee.save();
    if (employee.user) {
      await User.updateOne({ _id: employee.user }, { $set: { isActive: false } });
    }

    res.json({
      success: true,
      message: 'Employee deactivated; historical records were preserved',
      data: null
    });
  } catch (error) {
    next(error);
  }
};
