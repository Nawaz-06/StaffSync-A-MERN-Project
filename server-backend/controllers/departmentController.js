import Department from '../models/Department.js';
import Employee from '../models/Employee.js';

export const getDepartments = async (req, res, next) => {
  try {
    const filter = req.user.role === 'Admin' || req.user.role === 'HR'
      ? {}
      : { isActive: true };
    const departments = await Department.find(filter)
      .populate('manager', 'name employeeId')
      .sort({ name: 1 });
    res.json({
      success: true,
      message: 'Departments retrieved successfully',
      data: departments
    });
  } catch (error) {
    next(error);
  }
};

export const getDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id)
      .populate('manager', 'name employeeId');
    if (!department || (!department.isActive && !['Admin', 'HR'].includes(req.user.role))) {
      res.status(404);
      throw new Error('Department not found');
    }
    res.json({
      success: true,
      message: 'Department retrieved successfully',
      data: department
    });
  } catch (error) {
    next(error);
  }
};

export const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description = '', manager = null } = req.body;
    if (!name?.trim() || !code?.trim()) {
      res.status(400);
      throw new Error('Department name and code are required');
    }
    if (manager) {
      const managerEmployee = await Employee.findById(manager).populate('user', 'role');
      if (!managerEmployee || managerEmployee.status !== 'Active' || managerEmployee.user?.role !== 'Manager') {
        res.status(400);
        throw new Error('Selected department manager is invalid');
      }
    }
    const department = await Department.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description,
      manager
    });
    res.status(201).json({
      success: true,
      message: 'Department created successfully',
      data: department
    });
  } catch (error) {
    if (error.code === 11000) res.status(409);
    next(error);
  }
};

export const updateDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      res.status(404);
      throw new Error('Department not found');
    }
    for (const field of ['name', 'code', 'description', 'manager', 'isActive']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) department[field] = req.body[field];
    }
    if (department.manager) {
      const managerEmployee = await Employee.findById(department.manager).populate('user', 'role');
      if (!managerEmployee || managerEmployee.status !== 'Active' || managerEmployee.user?.role !== 'Manager') {
        res.status(400);
        throw new Error('Selected department manager is invalid');
      }
    }
    if (department.name) department.name = department.name.trim();
    if (department.code) department.code = department.code.trim().toUpperCase();
    await department.save();
    res.json({
      success: true,
      message: 'Department updated successfully',
      data: department
    });
  } catch (error) {
    if (error.code === 11000) res.status(409);
    next(error);
  }
};

export const deleteDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      res.status(404);
      throw new Error('Department not found');
    }
    const assignedEmployees = await Employee.exists({ department: department._id });
    if (assignedEmployees) {
      department.isActive = false;
      await department.save();
      return res.json({
        success: true,
        message: 'Department has employees assigned and was deactivated instead',
        data: department
      });
    }
    await department.deleteOne();
    res.json({
      success: true,
      message: 'Department deleted successfully',
      data: null
    });
  } catch (error) {
    next(error);
  }
};
