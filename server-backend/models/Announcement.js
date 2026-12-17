import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, trim: true, maxlength: 10000 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    audienceRoles: {
      type: [String],
      enum: ['Admin', 'User', 'HR', 'Manager', 'Employee'],
      default: ['Admin', 'User', 'HR', 'Manager', 'Employee']
    },
    departments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Department' }],
    status: { type: String, enum: ['Draft', 'Published'], default: 'Published' },
    publishAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export default mongoose.model('Announcement', announcementSchema);
