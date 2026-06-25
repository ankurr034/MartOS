/**
 * EXPENSE = money going out that isn't a supplier purchase
 * (rent, electricity, salaries, misc). Feeds the profit-after-expenses report.
 */
const { Schema, model } = require('mongoose');
const { EXPENSE_CATEGORIES, PAYMENT_MODE_VALUES } = require('../config/constants');

const expenseSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    title: { type: String, required: true, trim: true },
    category: { type: String, enum: EXPENSE_CATEGORIES, default: 'misc' },
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, default: Date.now },

    paymentMode: { type: String, enum: PAYMENT_MODE_VALUES, default: 'cash' },
    attachmentUrl: { type: String, trim: true }, // receipt photo / bill
    notes: { type: String, trim: true },

    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

expenseSchema.index({ tenantId: 1, date: -1 });
expenseSchema.index({ tenantId: 1, category: 1 });

module.exports = model('Expense', expenseSchema);
