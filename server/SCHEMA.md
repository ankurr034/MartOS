# MartOS SaaS — Database Schema (MongoDB / Mongoose)

This is the data layer for the MERN build. **Every business collection carries a
`tenantId`** so one shop can never read another shop's data — the cardinal rule
of the multi-tenant architecture.

## Folder layout

```
server/
├─ package.json
├─ .env.example
├─ SCHEMA.md                  ← you are here
├─ scripts/
│  └─ test-models.js          ← smoke test (npm run test:models)
└─ src/
   ├─ config/
   │  ├─ db.js                ← mongoose connection helper
   │  └─ constants.js         ← all enums + per-plan limits
   ├─ utils/
   │  └─ sequence.js          ← atomic per-tenant invoice/PO numbers
   └─ models/
      ├─ index.js             ← barrel export (require all models)
      ├─ subSchemas.js        ← reusable address/bank/discount sub-docs
      ├─ counter.model.js     ← sequence counters
      ├─ tenant.model.js
      ├─ user.model.js
      ├─ category.model.js
      ├─ supplier.model.js
      ├─ product.model.js
      ├─ customer.model.js
      ├─ sale.model.js
      ├─ purchase.model.js
      ├─ expense.model.js
      ├─ staff.model.js
      ├─ notification.model.js
      └─ subscription.model.js
```

## Collections at a glance

| Collection      | Purpose                                   | Key relations                          |
|-----------------|-------------------------------------------|----------------------------------------|
| `tenants`       | One shop. Root of multi-tenancy + settings| —                                      |
| `users`         | Login accounts + RBAC                      | → tenant                               |
| `categories`    | Product grouping                          | → tenant, → category (parent)          |
| `suppliers`     | Vendors + payables                        | → tenant                               |
| `products`      | Items, variants, batches, GST, stock      | → tenant, → category, → supplier       |
| `customers`     | CRM: loyalty points + khata/credit        | → tenant                               |
| `sales`         | POS bills (items snapshot, split payments)| → tenant, → customer, → user (cashier) |
| `purchases`     | Purchase orders + goods receipt           | → tenant, → supplier, → product        |
| `expenses`      | Non-purchase outgoings                     | → tenant, → user                       |
| `staff`         | HR: salary, attendance                     | → tenant, → user (optional)            |
| `notifications` | In-app + WhatsApp/SMS/email alerts        | → tenant, → user/customer (recipient)  |
| `subscriptions` | SaaS billing (source of truth for plan)   | → tenant (1:1)                         |
| `counters`      | Atomic sequence generator (invoice/PO)    | → tenant                               |

## Design decisions worth knowing

- **Tenant isolation:** `tenantId` + a compound index on every collection.
  All app queries must include `tenantId` (enforced later by middleware).
- **Plan = cache + truth:** `Subscription` is authoritative; `Tenant.plan` /
  `Tenant.subscriptionStatus` are cached copies so gating needs no extra query.
- **Snapshots in sales/purchases:** line items copy name/sku/price/cost at the
  time of the transaction, so editing a product later never rewrites history or
  corrupts profit reports.
- **Atomic numbering:** invoice & PO numbers come from `counters` via
  `$inc` (see `utils/sequence.js`) — safe under concurrent billing.
- **Users vs Staff:** `User` = can log in; `Staff` = HR record. A person who is
  both has `Staff.user` pointing at their `User`.
- **Passwords:** hashed with bcrypt in a `pre('save')` hook, `select:false`, and
  stripped from `toJSON()`. Refresh tokens are stored hashed.

## Environment variables

Copy `.env.example` → `.env` and set at least:

```
MONGO_URI=mongodb://127.0.0.1:27017/martos_saas
```

(JWT_* and RAZORPAY_* are placeholders used by later modules.)

## How to test

```bash
cd E:/portfolio/martos-saas/server
npm install
# make sure MongoDB is running locally (or point MONGO_URI at Atlas)
npm run test:models
```

Expected: it connects, syncs indexes, creates sample docs, prints PASS for the
isolation + duplicate-SKU checks, then cleans up everything it created.
