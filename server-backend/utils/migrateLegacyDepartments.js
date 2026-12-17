import { createHash } from 'node:crypto';
import Department from '../models/Department.js';
import Employee from '../models/Employee.js';

const departmentCode = (name) => {
  const prefix = name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'DEPT';
  const suffix = createHash('sha1').update(name.toLowerCase()).digest('hex').slice(0, 4).toUpperCase();
  return `${prefix}-${suffix}`;
};

const migrateLegacyDepartments = async () => {
  const employees = await Employee.collection
    .find({ department: { $type: 'string' } })
    .toArray();
  const names = [...new Set(employees.map((employee) => employee.department.trim() || 'Unassigned'))];
  const departments = new Map();

  for (const name of names) {
    let department = await Department.findOne({ name });
    if (!department) {
      department = await Department.create({ name, code: departmentCode(name) });
    }
    departments.set(name, department._id);
  }

  let migrated = 0;
  for (const employee of employees) {
    const name = employee.department.trim() || 'Unassigned';
    const result = await Employee.collection.updateOne(
      { _id: employee._id, department: employee.department },
      { $set: { department: departments.get(name) } }
    );
    migrated += result.modifiedCount;
  }
  return migrated;
};

export default migrateLegacyDepartments;
