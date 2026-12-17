import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    periodStart: { type: Date, required: true },
    periodEnd: {
      type: Date,
      required: true,
      validate: {
        validator(value) {
          return !this.periodStart || value >= this.periodStart;
        },
        message: 'Review period end cannot be before its start'
      }
    },
    ratings: {
      communication: { type: Number, min: 1, max: 5, required: true },
      teamwork: { type: Number, min: 1, max: 5, required: true },
      quality: { type: Number, min: 1, max: 5, required: true },
      reliability: { type: Number, min: 1, max: 5, required: true }
    },
    comments: { type: String, trim: true, maxlength: 3000, default: '' },
    goals: { type: String, trim: true, maxlength: 2000, default: '' },
    status: { type: String, enum: ['Draft', 'Published'], default: 'Published' }
  },
  { timestamps: true }
);

export default mongoose.model('PerformanceReview', reviewSchema);
