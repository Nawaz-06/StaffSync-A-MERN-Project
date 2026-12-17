import Employee from '../models/Employee.js';
import Announcement from '../models/Announcement.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

export const getAnnouncements = async (req, res, next) => {
  try {
    const filter = { publishAt: { $lte: new Date() } };
    if (!['Admin', 'HR'].includes(req.user.role)) {
      const employee = await Employee.findOne({ user: req.user._id });
      filter.status = 'Published';
      filter.audienceRoles = req.user.role;
      filter.$or = [
        { departments: { $size: 0 } },
        ...(employee ? [{ departments: employee.department }] : [])
      ];
    }
    const announcements = await Announcement.find(filter)
      .populate('author', 'name role')
      .populate('departments', 'name code')
      .sort({ publishAt: -1 });
    res.json({ success: true, message: 'Announcements retrieved successfully', data: announcements });
  } catch (error) {
    next(error);
  }
};

export const createAnnouncement = async (req, res, next) => {
  try {
    const { title, body, audienceRoles, departments = [], status = 'Published', publishAt } = req.body;
    if (!title?.trim() || !body?.trim()) {
      res.status(400);
      throw new Error('Announcement title and message are required');
    }
    const announcement = await Announcement.create({
      title: title.trim(),
      body: body.trim(),
      author: req.user._id,
      audienceRoles: audienceRoles?.length ? audienceRoles : undefined,
      departments,
      status,
      publishAt: publishAt || new Date()
    });
    await announcement.populate([
      { path: 'author', select: 'name role' },
      { path: 'departments', select: 'name code' }
    ]);
    let recipients = await User.find({
      role: { $in: announcement.audienceRoles },
      isActive: true
    }).distinct('_id');
    if (announcement.departments.length) {
      const departmentUsers = await Employee.find({
        department: { $in: announcement.departments.map((department) => department._id || department) },
        user: { $in: recipients },
        status: 'Active'
      }).distinct('user');
      recipients = departmentUsers;
    }
    if (recipients.length) {
      await Notification.insertMany(recipients.map((recipient) => ({
        recipient,
        title: announcement.title,
        message: announcement.body,
        type: 'Announcement',
        relatedResourceType: 'Announcement',
        relatedResourceId: announcement._id
      })));
    }
    res.status(201).json({ success: true, message: 'Announcement created successfully', data: announcement });
  } catch (error) {
    next(error);
  }
};

export const updateAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      res.status(404);
      throw new Error('Announcement not found');
    }
    for (const field of ['title', 'body', 'audienceRoles', 'departments', 'status', 'publishAt']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) announcement[field] = req.body[field];
    }
    await announcement.save();
    res.json({ success: true, message: 'Announcement updated successfully', data: announcement });
  } catch (error) {
    next(error);
  }
};

export const deleteAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      res.status(404);
      throw new Error('Announcement not found');
    }
    await announcement.deleteOne();
    res.json({ success: true, message: 'Announcement deleted successfully', data: null });
  } catch (error) {
    next(error);
  }
};
