import mongoose from 'mongoose';

const payrollSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true
    },
    periodStart: { type: Date, required: true },
    periodEnd: {
      type: Date,
      required: true,
      validate: {
        validator(value) {
          return !this.periodStart || value >= this.periodStart;
        },
        message: 'Payroll period end cannot be before its start'
      }
    },
    basePay: { type: Number, required: true, min: 0 },
    allowances: { type: Number, default: 0, min: 0 },
    deductions: { type: Number, default: 0, min: 0 },
    netPay: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Draft', 'Published', 'Paid'],
      default: 'Draft',
      index: true
    },
    paymentReference: { type: String, trim: true, default: '' },
    paidAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

payrollSchema.index({ employee: 1, periodStart: 1 }, { unique: true });

export default mongoose.model('Payroll', payrollSchema);
