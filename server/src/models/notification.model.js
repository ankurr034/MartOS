/**
 * NOTIFICATION = an alert/message, either shown in-app or dispatched over
 * WhatsApp/SMS/email (low stock, customer dues, daily summary, plan expiry).
 *
 * `relatedTo` is a soft polymorphic pointer so a notification can reference any
 * document (a product, a sale, a customer) without a hard ref per type.
 */
const { Schema, model } = require('mongoose');
const {
  NOTIFICATION_TYPES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUS,
} = require('../config/constants');

const notificationSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    channel: { type: String, enum: NOTIFICATION_CHANNELS, default: 'in_app' },

    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },

    // Who should see/receive it (any may be set depending on type).
    recipientUser: { type: Schema.Types.ObjectId, ref: 'User' },
    recipientCustomer: { type: Schema.Types.ObjectId, ref: 'Customer' },
    recipientRole: { type: String }, // e.g. 'owner' for daily summaries

    // Polymorphic source, e.g. { model: 'Product', id: <oid> }.
    relatedTo: {
      model: { type: String },
      id: { type: Schema.Types.ObjectId },
    },

    priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
    status: { type: String, enum: NOTIFICATION_STATUS, default: 'pending' },

    sentAt: { type: Date },
    readAt: { type: Date },

    // Channel-specific extras (whatsapp message id, error reason, etc.).
    metadata: { type: Map, of: String, default: {} },
  },
  { timestamps: true }
);

notificationSchema.index({ tenantId: 1, createdAt: -1 });
notificationSchema.index({ tenantId: 1, status: 1 });
notificationSchema.index({ tenantId: 1, recipientUser: 1, status: 1 });

module.exports = model('Notification', notificationSchema);
