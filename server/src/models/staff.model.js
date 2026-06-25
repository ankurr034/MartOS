/**
 * STAFF = an HR record (salary, attendance, payments).
 * Optionally linked to a User if this person also logs into the system.
 *
 * Attendance and salary payments are embedded for simplicity (easy to read for
 * a small shop). If a tenant grows huge, move `attendance` to its own
 * collection keyed by { tenantId, staff, date } — the rest of the model stays.
 */
const { Schema, model } = require('mongoose');
const {
  ATTENDANCE_STATUS,
  ATTENDANCE_METHODS,
  PAYMENT_MODE_VALUES,
} = require('../config/constants');

const attendanceSchema = new Schema(
  {
    date: { type: Date, required: true },
    status: { type: String, enum: ATTENDANCE_STATUS, default: 'present' },
    checkIn: { type: Date },
    checkOut: { type: Date },
    method: { type: String, enum: ATTENDANCE_METHODS, default: 'manual' },
    notes: { type: String, trim: true },
  },
  { _id: true }
);

const salaryPaymentSchema = new Schema(
  {
    // Period the salary is for, e.g. "2026-06".
    period: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    paidOn: { type: Date, default: Date.now },
    mode: { type: String, enum: PAYMENT_MODE_VALUES, default: 'cash' },
    notes: { type: String, trim: true },
  },
  { _id: true }
);

const staffSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null }, // login link (optional)

    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    designation: { type: String, trim: true }, // e.g. "Cashier", "Helper"

    monthlySalary: { type: Number, default: 0, min: 0 },
    joiningDate: { type: Date },

    attendance: { type: [attendanceSchema], default: [] },
    salaryPayments: { type: [salaryPaymentSchema], default: [] },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

staffSchema.index({ tenantId: 1, name: 1 });
staffSchema.index({ tenantId: 1, user: 1 });

module.exports = model('Staff', staffSchema);
