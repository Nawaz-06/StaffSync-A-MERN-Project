import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Announcement from './models/Announcement.js';
import Attendance from './models/Attendance.js';
import Department from './models/Department.js';
import Employee from './models/Employee.js';
import LeaveRequest from './models/LeaveRequest.js';
import Payroll from './models/Payroll.js';
import PerformanceReview from './models/PerformanceReview.js';
import ScheduleAssignment from './models/ScheduleAssignment.js';
import Shift from './models/Shift.js';
import User from './models/User.js';
import migrateLegacyDepartments from './utils/migrateLegacyDepartments.js';

dotenv.config();

const seed = async () => {
  const seedPassword = process.env.SEED_PASSWORD || process.env.ADMIN_RESET_PASSWORD;
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required. Set it in server-backend/.env.');
  }
  if (!seedPassword || seedPassword.length < 8) {
    throw new Error('Set SEED_PASSWORD to at least 8 characters in server-backend/.env.');
  }

  await mongoose.connect(process.env.MONGO_URI, { dbName: 'staffsync' });
  const migrated = await migrateLegacyDepartments();
  if (migrated) console.log(`Migrated ${migrated} legacy department assignment(s).`);

  const password = seedPassword;
  const accountSpecs = [
    { email: 'admin@staffsync.local', name: 'StaffSync Administrator', role: 'Admin' },
    { email: 'hr@staffsync.local', name: 'Jordan Lee', role: 'HR' },
    { email: 'manager@staffsync.local', name: 'Morgan Patel', role: 'Manager' },
    { email: 'employee@staffsync.local', name: 'Avery Shah', role: 'Employee' },
    { email: 'user@staffsync.local', name: 'Taylor Singh', role: 'User' }
  ];
  const accounts = {};
  for (const spec of accountSpecs) {
    let user = await User.findOne({ email: spec.email });
    if (!user) {
      user = await User.create({ ...spec, password });
    }
    accounts[spec.role] = user;
  }

  const engineering = await Department.findOneAndUpdate(
    { code: 'ENG' },
    { $setOnInsert: { name: 'Engineering', code: 'ENG', description: 'Product and platform engineering' } },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );
  const people = await Department.findOneAndUpdate(
    { code: 'PEO' },
    { $setOnInsert: { name: 'People Operations', code: 'PEO', description: 'People and workplace operations' } },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );
  const finance = await Department.findOneAndUpdate(
    { code: 'FIN' },
    { $setOnInsert: { name: 'Finance', code: 'FIN', description: 'Financial planning and payroll operations' } },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );
  const operations = await Department.findOneAndUpdate(
    { code: 'OPS' },
    { $setOnInsert: { name: 'Operations', code: 'OPS', description: 'Business and workplace operations' } },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );
  const customerSuccess = await Department.findOneAndUpdate(
    { code: 'CS' },
    { $setOnInsert: { name: 'Customer Success', code: 'CS', description: 'Customer support and account services' } },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );

  let managerEmployee = await Employee.findOne({ user: accounts.Manager._id });
  if (!managerEmployee) {
    managerEmployee = await Employee.create({
      employeeId: 'SS-MGR-001',
      name: accounts.Manager.name,
      email: accounts.Manager.email,
      department: engineering._id,
      position: 'Engineering Manager',
      salary: 95000,
      user: accounts.Manager._id,
      hireDate: new Date('2023-02-01')
    });
  }
  await Department.updateOne({ _id: engineering._id }, { $set: { manager: managerEmployee._id } });

  let employee = await Employee.findOne({ user: accounts.Employee._id });
  if (!employee) {
    employee = await Employee.create({
      employeeId: 'SS-EMP-001',
      name: accounts.Employee.name,
      email: accounts.Employee.email,
      department: engineering._id,
      position: 'Software Engineer',
      salary: 72000,
      manager: managerEmployee._id,
      user: accounts.Employee._id,
      hireDate: new Date('2024-06-10')
    });
  }
  await Employee.findOneAndUpdate(
    { employeeId: 'SS-EMP-002' },
    {
      $setOnInsert: {
        employeeId: 'SS-EMP-002',
        name: 'Jamie Chen',
        email: 'jamie.chen@staffsync.local',
        department: people._id,
        position: 'People Specialist',
        salary: 64000,
        manager: managerEmployee._id,
        status: 'Active',
        hireDate: new Date('2024-09-15')
      }
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  const seededDepartments = {
    ENG: engineering,
    PEO: people,
    FIN: finance,
    OPS: operations,
    CS: customerSuccess
  };
  const additionalEmployees = [
    { employeeId: 'SS-EMP-003', name: 'Casey Brooks', email: 'casey.brooks@staffsync.local', department: 'ENG', position: 'Product Designer', salary: 78000, hireDate: '2024-01-08' },
    { employeeId: 'SS-EMP-004', name: 'Quinn Nguyen', email: 'quinn.nguyen@staffsync.local', department: 'ENG', position: 'Frontend Developer', salary: 82000, hireDate: '2024-02-12' },
    { employeeId: 'SS-EMP-005', name: 'Ellis Carter', email: 'ellis.carter@staffsync.local', department: 'ENG', position: 'Backend Developer', salary: 86000, hireDate: '2024-03-04' },
    { employeeId: 'SS-EMP-006', name: 'Jordan Park', email: 'jordan.park@staffsync.local', department: 'ENG', position: 'QA Engineer', salary: 70000, hireDate: '2024-03-18' },
    { employeeId: 'SS-EMP-007', name: 'Rowan Kim', email: 'rowan.kim@staffsync.local', department: 'ENG', position: 'DevOps Engineer', salary: 91000, hireDate: '2024-04-15' },
    { employeeId: 'SS-EMP-008', name: 'Skyler Evans', email: 'skyler.evans@staffsync.local', department: 'ENG', position: 'Data Analyst', salary: 76000, hireDate: '2024-05-06' },
    { employeeId: 'SS-EMP-009', name: 'Harper Mills', email: 'harper.mills@staffsync.local', department: 'PEO', position: 'HR Coordinator', salary: 63000, hireDate: '2024-01-22' },
    { employeeId: 'SS-EMP-010', name: 'Cameron Diaz', email: 'cameron.diaz@staffsync.local', department: 'PEO', position: 'Recruiter', salary: 68000, hireDate: '2024-02-26' },
    { employeeId: 'SS-EMP-011', name: 'Reese Patel', email: 'reese.patel@staffsync.local', department: 'PEO', position: 'Learning Specialist', salary: 65000, hireDate: '2024-04-01' },
    { employeeId: 'SS-EMP-012', name: 'Blake Wilson', email: 'blake.wilson@staffsync.local', department: 'PEO', position: 'Benefits Specialist', salary: 66000, hireDate: '2024-06-03' },
    { employeeId: 'SS-EMP-013', name: 'Taylor Morgan', email: 'taylor.morgan@staffsync.local', department: 'FIN', position: 'Financial Analyst', salary: 74000, hireDate: '2024-01-15' },
    { employeeId: 'SS-EMP-014', name: 'Hayden Chen', email: 'hayden.chen@staffsync.local', department: 'FIN', position: 'Payroll Specialist', salary: 69000, hireDate: '2024-02-19' },
    { employeeId: 'SS-EMP-015', name: 'Avery Lewis', email: 'avery.lewis@staffsync.local', department: 'FIN', position: 'Accountant', salary: 72000, hireDate: '2024-03-25' },
    { employeeId: 'SS-EMP-016', name: 'Sage Turner', email: 'sage.turner@staffsync.local', department: 'FIN', position: 'Finance Associate', salary: 67000, hireDate: '2024-05-20' },
    { employeeId: 'SS-EMP-017', name: 'Elliot James', email: 'elliot.james@staffsync.local', department: 'OPS', position: 'Operations Coordinator', salary: 61000, hireDate: '2024-01-29' },
    { employeeId: 'SS-EMP-018', name: 'Riley Johnson', email: 'riley.johnson@staffsync.local', department: 'OPS', position: 'Supply Chain Analyst', salary: 73000, hireDate: '2024-03-11' },
    { employeeId: 'SS-EMP-019', name: 'Finley Davis', email: 'finley.davis@staffsync.local', department: 'OPS', position: 'Facilities Specialist', salary: 64000, hireDate: '2024-06-17' },
    { employeeId: 'SS-EMP-020', name: 'Dakota Moore', email: 'dakota.moore@staffsync.local', department: 'CS', position: 'Customer Success Manager', salary: 84000, hireDate: '2024-02-05' },
    { employeeId: 'SS-EMP-021', name: 'Charlie Bennett', email: 'charlie.bennett@staffsync.local', department: 'CS', position: 'Customer Support Specialist', salary: 56000, hireDate: '2024-04-22' },
    { employeeId: 'SS-EMP-022', name: 'Parker Ellis', email: 'parker.ellis@staffsync.local', department: 'CS', position: 'Account Manager', salary: 81000, hireDate: '2024-07-08' }
  ];

  for (const spec of additionalEmployees) {
    await Employee.findOneAndUpdate(
      { employeeId: spec.employeeId },
      {
        $setOnInsert: {
          ...spec,
          department: seededDepartments[spec.department]._id,
          hireDate: new Date(spec.hireDate),
          manager: spec.department === 'ENG' ? managerEmployee._id : null,
          status: 'Active'
        }
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
  }

  const shift = await Shift.findOneAndUpdate(
    { name: 'Standard Day Shift' },
    {
      $setOnInsert: {
        name: 'Standard Day Shift',
        startTime: '09:00',
        endTime: '17:00',
        daysOfWeek: [1, 2, 3, 4, 5],
        department: engineering._id
      }
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await ScheduleAssignment.findOneAndUpdate(
    { employee: employee._id, shift: shift._id },
    { $setOnInsert: { employee: employee._id, shift: shift._id, startDate: new Date(), assignedBy: accounts.HR._id } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  const today = new Date().toISOString().slice(0, 10);
  await Attendance.findOneAndUpdate(
    { employee: employee._id, date: today },
    { $setOnInsert: { employee: employee._id, date: today, checkIn: new Date(), status: 'Present' } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  const periodStart = new Date(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1);
  const periodEnd = new Date(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0);
  await Payroll.findOneAndUpdate(
    { employee: employee._id, periodStart },
    {
      $setOnInsert: {
        employee: employee._id,
        periodStart,
        periodEnd,
        basePay: 6000,
        allowances: 500,
        deductions: 350,
        netPay: 6150,
        status: 'Published',
        createdBy: accounts.HR._id
      }
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await LeaveRequest.findOneAndUpdate(
    { employee: employee._id, reason: 'Seeded sample leave request' },
    {
      $setOnInsert: {
        employee: employee._id,
        type: 'Annual',
        startDate: new Date(Date.now() + 14 * 86400000),
        endDate: new Date(Date.now() + 16 * 86400000),
        reason: 'Seeded sample leave request'
      }
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await PerformanceReview.findOneAndUpdate(
    { employee: employee._id, reviewer: accounts.Manager._id, comments: 'Seeded sample review' },
    {
      $setOnInsert: {
        employee: employee._id,
        reviewer: accounts.Manager._id,
        periodStart: new Date(new Date().getUTCFullYear(), 0, 1),
        periodEnd: new Date(),
        ratings: { communication: 4, teamwork: 5, quality: 4, reliability: 5 },
        comments: 'Seeded sample review',
        goals: 'Continue technical growth and knowledge sharing.'
      }
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await Announcement.findOneAndUpdate(
    { title: 'Welcome to StaffSync' },
    {
      $setOnInsert: {
        title: 'Welcome to StaffSync',
        body: 'Use StaffSync to find company updates and manage your HR workflows.',
        author: accounts.HR._id,
        status: 'Published'
      }
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  console.log('StaffSync sample data is ready.');
  console.log('20 additional demo employee profiles are ready (directory-only, no login accounts created).');
  for (const spec of accountSpecs) {
    console.log(`${spec.role}: ${spec.email}`);
  }
  console.log('All seeded accounts use the SEED_PASSWORD value from server-backend/.env.');
};

seed()
  .catch((error) => {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  });
