import mongoose from 'mongoose';

const shiftSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Start time must use HH:mm format']
    },
    endTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'End time must use HH:mm format']
    },
    daysOfWeek: {
      type: [Number],
      required: true,
      validate: {
        validator: (days) => days.length > 0 && days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6),
        message: 'Choose at least one valid day of the week'
      }
    },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('Shift', shiftSchema);
