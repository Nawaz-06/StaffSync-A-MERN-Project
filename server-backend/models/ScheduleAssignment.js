import mongoose from 'mongoose';

const scheduleAssignmentSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    shift: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', required: true },
    startDate: { type: Date, required: true },
    endDate: {
      type: Date,
      default: null,
      validate: {
        validator(value) {
          return !value || !this.startDate || value >= this.startDate;
        },
        message: 'Schedule end date cannot be before its start'
      }
    },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

export default mongoose.model('ScheduleAssignment', scheduleAssignmentSchema);
