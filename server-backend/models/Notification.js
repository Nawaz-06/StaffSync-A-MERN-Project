import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Announcement', 'Leave', 'Payroll', 'Schedule', 'Performance', 'General'],
      default: 'General'
    },
    readAt: { type: Date, default: null },
    relatedResourceType: {
      type: String,
      enum: ['LeaveRequest', 'Payroll', 'ScheduleAssignment', 'PerformanceReview', 'Announcement', ''],
      default: ''
    },
    relatedResourceId: { type: mongoose.Schema.Types.ObjectId, default: null }
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
