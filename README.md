# MartOS

Multi-tenant retail ERP, POS, and CRM SaaS built with the MERN stack (MongoDB, Express, React, Node.js).

---

## Features

- **Point of Sale (POS)** — Fast checkout workflow with cart management, billing, and invoice generation.
- **Inventory Management** — Track products, SKUs, stock levels, and low-stock alerts.
- **Sales & Purchases** — Manage sales history, purchase orders, and supplier restocking.
- **CRM & Customers** — Maintain customer profiles, purchase history, and balances.
- **Suppliers & Expenses** — Track vendor relationships and operational expenses.
- **Staff & Role Management** — Manage store team members and access within each tenant.
- **Analytics Dashboard** — Interactive revenue, sales, and inventory charts powered by Recharts.
- **Multi-Tenant Authentication** — JWT access & refresh token authentication with bcrypt password hashing, CORS allow-listing, Helmet security headers, and API rate limiting.
- **Subscriptions & Settings** — Tenant-level store configuration and subscription plan management (with Razorpay integration support).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, React Hook Form, Axios, Recharts, Lucide Icons, React Hot Toast |
| **Backend** | Node.js (>=18), Express, Mongoose (MongoDB), JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit`, Morgan |
| **Deployment** | Vercel (`vercel.json` + Serverless `/api`), Render Blueprint (`render.yaml`) |

---

## Project Structure

```text
martos-saas/
├── api/
│   └── index.js          # Vercel serverless entrypoint wrapping the Express app
├── client/               # React + Vite SPA
│   ├── src/
│   │   ├── lib/          # Axios API client (VITE_API_URL or /api proxy)
│   │   └── pages/        # Landing, Auth, Dashboard, POS, Inventory, CRM, etc.
│   ├── .env.example
│   └── vite.config.js    # Proxies /api to http://localhost:5000 in local dev
├── server/               # Express + Mongoose API
│   ├── scripts/          # Demo seeder and test scripts
│   ├── src/
│   │   ├── config/       # MongoDB connection helper
│   │   ├── modules/      # auth, dashboard, inventory, pos, customers, sales,
│   │   │                 # suppliers, purchases, expenses, staff, subscription, settings
│   │   ├── app.js        # Express app configuration & routes
│   │   └── server.js     # HTTP server entrypoint
│   ├── .env.example
│   └── SCHEMA.md         # Database schema documentation
├── DEPLOY.md             # Render deployment guide
├── render.yaml           # Render Blueprint configuration
└── vercel.json           # Vercel monorepo build & rewrite configuration
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### 1. Clone the repository

```bash
git clone https://github.com/ankurr034/MartOS.git
cd MartOS
```

### 2. Configure environment variables

Create `server/.env` from `server/.env.example`:

```bash
cp server/.env.example server/.env
```

Update `server/.env` with your values:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=
MONGO_URI=mongodb://127.0.0.1:27017/martos_saas
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d
```

For local development, leave `VITE_API_URL` unset in `client/` so Vite proxies `/api` requests to `http://localhost:5000`.

### 3. Install dependencies

```bash
npm install --prefix server
npm install --prefix client
```

### 4. Seed demo data (optional)

```bash
npm run seed:demo --prefix server
```

Creates a demo tenant account (`demo@martos.com` / `demo1234`).

### 5. Run the application

Start the backend API (`http://localhost:5000`):

```bash
npm run dev --prefix server
```

In a separate terminal, start the frontend (`http://localhost:5173`):

```bash
npm run dev --prefix client
```

Verify the API is healthy at `http://localhost:5000/api/health`.

---

## Available Scripts

### Server (`server/package.json`)

| Command | Description |
| --- | --- |
| `npm run dev --prefix server` | Start the API with `nodemon` |
| `npm start --prefix server` | Start the API with `node` |
| `npm run seed:demo --prefix server` | Seed a demo tenant and sample data |
| `npm run test:models --prefix server` | Run Mongoose model checks |
| `npm run test:auth --prefix server` | Run authentication checks |

### Client (`client/package.json`)

| Command | Description |
| --- | --- |
| `npm run dev --prefix client` | Start the Vite development server |
| `npm run build --prefix client` | Build production assets to `client/dist` |
| `npm run preview --prefix client` | Preview the production build locally |

---

## API Routes

All API routes are mounted under `/api`:

- `GET /api/health` — Service and database connection status
- `/api/auth` — Registration, login, token refresh, and session management
- `/api/dashboard` — Store KPIs and analytics
- `/api/inventory` — Product catalog and stock management
- `/api/pos` — Point-of-sale checkout and billing
- `/api/customers` — Customer directory and CRM
- `/api/sales` — Sales records and invoices
- `/api/suppliers` — Supplier directory
- `/api/purchases` — Purchase orders and stock intake
- `/api/expenses` — Store expense tracking
- `/api/staff` — Team members and roles
- `/api/subscription` — Plan and billing management
- `/api/settings` — Store and tenant preferences

---

## Deployment

### Vercel

The repository includes [vercel.json](vercel.json) and [api/index.js](api/index.js) to deploy both the Vite frontend and Express API from the repository root:

1. Import the repository in Vercel with **Root Directory** left empty (`.`).
2. Add `MONGO_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET` in **Project Settings → Environment Variables** (leave `VITE_API_URL` unset).
3. Deploy — Vercel builds `client/dist` and routes `/api/*` requests to `api/index.js`.

### Render

See [DEPLOY.md](DEPLOY.md) for step-by-step instructions using the [render.yaml](render.yaml) Blueprint.
