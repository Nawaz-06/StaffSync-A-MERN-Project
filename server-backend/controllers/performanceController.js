import Employee from '../models/Employee.js';
import PerformanceReview from '../models/PerformanceReview.js';

const employeeForUser = (userId) => Employee.findOne({ user: userId });
const populateReview = (query) => query
  .populate({
    path: 'employee',
    select: 'employeeId name manager department',
    populate: [{ path: 'department', select: 'name code' }, { path: 'manager', select: 'name employeeId' }]
  })
  .populate('reviewer', 'name role')
  .sort({ periodEnd: -1 });

const reviewScope = async (req) => {
  if (['Admin', 'HR'].includes(req.user.role)) return null;
  const employee = await employeeForUser(req.user._id);
  if (!employee) return [];
  return req.user.role === 'Manager'
    ? Employee.find({ manager: employee._id }).distinct('_id')
    : [employee._id];
};

export const getMyReviews = async (req, res, next) => {
  try {
    const employee = await employeeForUser(req.user._id);
    if (!employee) {
      res.status(404);
      throw new Error('Employee record not found');
    }
    const reviews = await populateReview(PerformanceReview.find({
      employee: employee._id,
      status: 'Published'
    }));
    res.json({ success: true, message: 'Performance reviews retrieved successfully', data: reviews });
  } catch (error) {
    next(error);
  }
};

export const getReviews = async (req, res, next) => {
  try {
    const scope = await reviewScope(req);
    const filter = scope ? { employee: { $in: scope } } : {};
    if (!['Admin', 'HR'].includes(req.user.role)) filter.status = 'Published';
    const reviews = await populateReview(PerformanceReview.find(filter));
    res.json({ success: true, message: 'Performance reviews retrieved successfully', data: reviews });
  } catch (error) {
    next(error);
  }
};

export const getReview = async (req, res, next) => {
  try {
    const review = await populateReview(PerformanceReview.findById(req.params.id));
    if (!review) {
      res.status(404);
      throw new Error('Performance review not found');
    }
    const employee = await employeeForUser(req.user._id);
    const ownReview = employee && review.employee._id.toString() === employee._id.toString();
    if (req.user.role === 'Employee' && (!ownReview || review.status !== 'Published')) {
      res.status(404);
      throw new Error('Performance review not found');
    }
    if (req.user.role === 'Manager') {
      const manager = await employeeForUser(req.user._id);
      if (!manager || review.employee.manager?._id.toString() !== manager._id.toString()) {
        res.status(403);
        throw new Error('You can only view reviews for your team');
      }
    }
    res.json({ success: true, message: 'Performance review retrieved successfully', data: review });
  } catch (error) {
    next(error);
  }
};

export const createReview = async (req, res, next) => {
  try {
    const { employee: employeeId, periodStart, periodEnd, ratings, comments = '', goals = '' } = req.body;
    const employee = await Employee.findById(employeeId).populate('user', 'role');
    if (!employee || employee.status !== 'Active') {
      res.status(404);
      throw new Error('Active employee not found');
    }
    if (req.user.role === 'Manager') {
      const manager = await employeeForUser(req.user._id);
      if (!manager || employee.manager?.toString() !== manager._id.toString()) {
        res.status(403);
        throw new Error('You can only review employees on your team');
      }
    }
    if (!periodStart || !periodEnd || !ratings) {
      res.status(400);
      throw new Error('Review period and ratings are required');
    }
    const review = await PerformanceReview.create({
      employee: employee._id,
      reviewer: req.user._id,
      periodStart,
      periodEnd,
      ratings,
      comments,
      goals,
      status: 'Published'
    });
    await review.populate([
      { path: 'employee', select: 'employeeId name' },
      { path: 'reviewer', select: 'name role' }
    ]);
    res.status(201).json({ success: true, message: 'Performance review created successfully', data: review });
  } catch (error) {
    next(error);
  }
};

export const updateReview = async (req, res, next) => {
  try {
    const review = await PerformanceReview.findById(req.params.id).populate('employee', 'manager');
    if (!review) {
      res.status(404);
      throw new Error('Performance review not found');
    }
    if (req.user.role === 'Manager') {
      const manager = await employeeForUser(req.user._id);
      if (!manager || review.employee.manager?.toString() !== manager._id.toString()) {
        res.status(403);
        throw new Error('You can only update reviews for your team');
      }
      if (review.reviewer.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Only the review author can edit this review');
      }
    }
    for (const field of ['periodStart', 'periodEnd', 'ratings', 'comments', 'goals', 'status']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) review[field] = req.body[field];
    }
    await review.save();
    await review.populate('employee', 'employeeId name');
    res.json({ success: true, message: 'Performance review updated successfully', data: review });
  } catch (error) {
    next(error);
  }
};
