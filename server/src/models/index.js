/**
 * Barrel file — import every model from one place:
 *   const { Product, Sale } = require('./models');
 *
 * Requiring this also guarantees all schemas are registered with Mongoose
 * before any populate() runs.
 */
module.exports = {
  Tenant: require('./tenant.model'),
  User: require('./user.model'),
  Category: require('./category.model'),
  Supplier: require('./supplier.model'),
  Product: require('./product.model'),
  Customer: require('./customer.model'),
  Sale: require('./sale.model'),
  Purchase: require('./purchase.model'),
  Expense: require('./expense.model'),
  Staff: require('./staff.model'),
  Notification: require('./notification.model'),
  Subscription: require('./subscription.model'),
  Counter: require('./counter.model'),
};
