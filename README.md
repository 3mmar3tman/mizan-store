# MIZAN Store

A full-stack e-commerce application for specialty coffee, matcha, and brewing equipment, with a bilingual customer storefront and an administrator dashboard.

## Table of Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
  - [Customer Features](#customer-features)
  - [Admin Features](#admin-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Overview](#api-overview)
- [Authentication and Security](#authentication-and-security)
- [Localization](#localization)
- [Testing and Build](#testing-and-build)
- [Future Improvements](#future-improvements)
- [License](#license)
- [Author](#author)

## Overview

MIZAN Store is a full-stack e-commerce application built with a Next.js frontend and an Express/MongoDB backend. It combines a polished, bilingual customer storefront with a protected administration area for running the store.

Customers can browse the catalog, filter products, manage a persistent cart, and place Cash on Delivery orders. Administrators can manage products and image uploads, review and advance orders, inspect customer activity, and configure store settings from a protected dashboard.

The project is organized as two independent applications in one repository:

- `backend/` — REST API, authentication, database models, validation, and tests.
- `frontend/` — Next.js App Router storefront and admin dashboard with English/Arabic localization.

## Screenshots

The screenshots below were captured from the running application. All image files are stored in `docs/screenshots/`. The authentication-aware navigation views reflect the current behavior; earlier screenshots are preserved as historical references.

### Public Store

The public Navbar and Footer remain visible on storefront pages. For guests, their navigation links include **Sign In** and **Register**.

#### Guest — Desktop

![MIZAN public store for a guest on desktop, with Sign In and Register in the Navbar and Footer](docs/screenshots/public-store-guest-desktop.png)

#### Home — Previous Capture

![MIZAN storefront home page with hero banner, collections, and featured products](docs/screenshots/home-page.png)

### Products and Product Details

#### Product Catalog

![MIZAN products page with search, category filters, and product grid](docs/screenshots/products-page.png)

#### Product Details

![MIZAN product detail page with product image, description, and add-to-cart action](docs/screenshots/product-details.png)

### Cart and Checkout

#### Shopping Cart

![MIZAN shopping cart with selected items, quantity controls, and order summary](docs/screenshots/cart.png)

#### Order Confirmation

![MIZAN order confirmation page showing a successful order and its total](docs/screenshots/success-order.png)

### Customer Authentication

After customer login, **Logout** replaces **Sign In** and **Register** in the public navigation. The standard public Navbar and Footer remain visible.

#### Authenticated Customer — Desktop

![MIZAN public store for an authenticated customer on desktop, with Logout in the Navbar and Footer](docs/screenshots/public-store-customer-desktop.png)

#### Sign In

![MIZAN customer login page](docs/screenshots/login-page.png)

#### Create Account

![MIZAN customer registration page](docs/screenshots/register-page.png)

### Admin Dashboard

Protected admin pages use a dedicated layout without the public Navbar or Footer. On desktop, the admin sidebar contains the management links and a **Logout** action at the bottom.

#### Updated Dashboard — Desktop

![MIZAN admin dashboard on desktop with no public Navbar or Footer, and Logout at the bottom of the admin sidebar](docs/screenshots/admin-dashboard-desktop.png)

#### Dashboard Overview — Before Navigation Update

![MIZAN admin dashboard with store statistics, revenue, and recent orders](docs/screenshots/admin-dashboard.png)

#### Admin Sign In

![MIZAN admin login page](docs/screenshots/login-admin.png)

### Admin Management Pages

#### Product Management

![MIZAN admin products list with search, category filter, and product actions](docs/screenshots/admin-products.png)

#### Add Product

![MIZAN add product form with name, description, price, category, and stock fields](docs/screenshots/admi-addProducts.png)

#### Customer Management

![MIZAN admin customers list with search and customer summary](docs/screenshots/admin-customers.png)

#### Store Settings

![MIZAN admin store settings form for store details, support contacts, and stock threshold](docs/screenshots/admin-settings.png)

### Responsive Mobile Views

On mobile, the public navigation collapses into a menu while retaining the appropriate authentication action and public Footer. The admin dashboard replaces its desktop sidebar with a responsive navigation drawer that includes **Logout**.

#### Public Store — Guest

![MIZAN mobile public store for a guest, with Sign In and Register in the open navigation menu and the public Footer](docs/screenshots/public-store-guest-mobile.png)

#### Public Store — Authenticated Customer

![MIZAN mobile public store for an authenticated customer, with Logout in the open navigation menu and the public Footer](docs/screenshots/public-store-customer-mobile.png)

#### Admin Dashboard — Navigation Drawer

![MIZAN mobile admin dashboard with the responsive navigation drawer open and Logout at the bottom](docs/screenshots/admin-dashboard-mobile.png)

The image files in `frontend/public/` are hero and category artwork used by the storefront, not documentation screenshots.

## Features

### Customer Features

- **Customer registration and login** at localized `/register` and `/login` routes.
  - Registration validates name, email, password, and password confirmation.
  - New accounts are always created with the `customer` role.
  - Duplicate emails are rejected with a clear error.
  - Registration does not automatically sign the user in; the user is directed to sign in afterward.
  - The public Navbar and Footer show Sign In and Register to guests, and replace them with Logout for authenticated customers.
- **Product browsing** with a paginated catalog and dedicated product detail pages.
- **Product filtering and sorting** by search term, category (`coffee`, `matcha`, `equipment`), minimum/maximum price, and sort order (`newest`, `oldest`, `price_asc`, `price_desc`).
- **Persistent shopping cart** for authenticated customers.
  - Add products, update quantities, remove items, and clear the cart.
  - Stock is checked when adding or updating items.
  - Guests see a sign-in prompt instead of a broken cart.
- **Checkout and order creation** with a shipping address (full name, phone, city, street).
  - Cash on Delivery is the only payment method.
  - Product stock is validated and decremented during checkout.
  - The cart is cleared after a successful order.
  - Failed checkouts roll back stock changes and any created order.
- **Order retrieval APIs** for the signed-in customer's own orders (`GET /api/orders/my-orders` and `GET /api/orders/:id`).
- **Bilingual storefront** with English and Arabic content and RTL layout for Arabic.
- **Public store pages**: home, about, contact, and product catalog, with store name and contact details sourced from public store settings.

### Admin Features

- **Admin authentication and protected dashboard.**
  - Admin login at `/admin/login` verifies the credentials and requires the `admin` role.
  - Admin pages are wrapped by a client-side authorization guard that redirects non-admins to the admin login.
  - Every admin API route is also protected and role-checked on the server.
  - The dedicated admin layout hides the public Navbar and Footer, with a desktop sidebar and responsive mobile drawer that both provide Logout.
- **Dashboard statistics and low-stock monitoring.**
  - Total active products, low-stock products, and out-of-stock products.
  - Total, pending, delivered, and cancelled orders.
  - Total revenue based on delivered orders.
  - Weekly revenue for the last seven days.
  - Five most recent orders.
  - Low-stock threshold is configurable through store settings.
- **Product management.**
  - List, search, filter, create, edit, and soft-delete products.
  - Manage name, description, price, category, stock, and active status.
  - Upload up to five product images per product through Cloudinary.
  - Accepted image types: JPEG, PNG, and WEBP, up to 5 MB per file.
- **Order management.**
  - Paginated order listing with status filtering and order-ID search.
  - Order detail view with customer, items, shipping address, and totals.
  - Forward-only status transitions: `pending → confirmed → processing → shipped → delivered`.
  - Dedicated cancellation flow for cancellable orders that restores product stock.
  - Delivered orders cannot be cancelled.
- **Customer management.**
  - Paginated customer listing with name/email search.
  - Customer detail view with order count, delivered orders, total spent, and last order date.
- **Store settings.**
  - Store name.
  - Localized store description (English and Arabic).
  - Support email and phone.
  - Low-stock threshold used by the dashboard.

## Tech Stack

### Frontend

- [Next.js](https://nextjs.org/) 16.4.6 (App Router, Turbopack)
- [React](https://react.dev/) 19.3.0
- TypeScript 5
- [Tailwind CSS](https://tailwindcss.com/) 4.3.3
- [next-intl](https://next-intl.dev/) 4.16.3 for localization and localized navigation
- [Lucide React](https://lucide.dev/) for icons
- ESLint with `eslint-config-next`

### Backend

- Node.js
- [Express](https://expressjs.com/) 5.3.0
- [MongoDB](https://www.mongodb.com/) with [Mongoose](https://mongoosejs.com/) 9.13.2
- [Upstash Redis](https://upstash.com/) over its REST API for shared rate-limit counters
- JSON Web Tokens (`jsonwebtoken` 9)
- `bcryptjs` 3 for password hashing
- [Zod](https://zod.dev/) 4.6.7 for request validation
- [Cloudinary](https://cloudinary.com/) 2.11 for image storage
- `multer` 2.5 for multipart image uploads
- `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `morgan`, and `dotenv`
- Node.js built-in test runner (`node:test`)

## Project Structure

```text
mizan-store/
├── backend/
│   ├── src/
│   │   ├── config/          # Database and Cloudinary configuration
│   │   ├── controllers/     # Auth, cart, customer, dashboard, order, product, settings
│   │   ├── middlewares/     # Auth, role checks, validation, uploads, rate limits, errors
│   │   ├── models/          # User, Product, Cart, Order, Settings
│   │   ├── routes/          # /api route definitions
│   │   ├── utils/           # Validation schemas, pagination, order status, helpers
│   │   └── server.js        # Express app entry point
│   ├── tests/               # node:test suites
│   ├── package.json
│   └── .env                 # Local environment variables (gitignored)
├── frontend/
│   ├── src/
│   │   ├── app/             # App Router pages and layouts
│   │   │   └── [locale]/    # Localized route tree
│   │   │       ├── (admin)/ # Protected admin layout and pages
│   │   │       ├── (auth)/  # Customer and admin login/register pages
│   │   │       └── ...      # Storefront pages (products, cart, checkout, ...)
│   │   ├── components/      # Layout, cart, product, home, and admin components
│   │   ├── i18n/            # next-intl routing, request config, and navigation
│   │   ├── lib/             # Shared client helpers
│   │   ├── proxy.ts         # next-intl middleware
│   │   └── services/        # API client services
│   ├── messages/            # en.json and ar.json translations
│   ├── public/              # Hero and category artwork
│   ├── package.json
│   └── .env.local           # Local frontend environment variables (gitignored)
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm
- A MongoDB database (local MongoDB or a MongoDB Atlas cluster)
- A Cloudinary account for product image uploads

### 1. Clone the repository

```bash
git clone https://github.com/3mmar3tman/mizan-store.git
cd mizan-store
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

Create `backend/.env` with the variables described in [Environment Variables](#environment-variables).

Start the backend in development mode:

```bash
npm run dev
```

The API listens on `http://localhost:5000` by default. You can verify it with:

```bash
curl http://localhost:5000/api/health
```

### 3. Install frontend dependencies

In a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env.local` with:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root redirects to a locale, and the storefront is available at `/en` and `/ar`.

## Environment Variables

Environment files are gitignored. Use the safe placeholders below and never commit real credentials.

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port. Defaults to `5000`. |
| `NODE_ENV` | No | Runtime environment (`development` or `production`). Controls secure cookies, error detail, production rate-limit requirements, and auth rate-limit thresholds. |
| `CLIENT_URL` | No | Exact frontend origin allowed by CORS and the CSRF origin check. Defaults to `http://localhost:3000`. Accepts a comma-separated list of exact origins (no wildcards). |
| `TRUST_PROXY` | No | Numeric proxy hop count. Defaults to `1` in production/Vercel and `false` locally. Do not use `true`. |
| `MONGO_URI` | Yes | MongoDB connection string used by Mongoose. |
| `JWT_SECRET` | Yes | Secret used to sign and verify JWTs (HS256). |
| `CLOUDINARY_CLOUD_NAME` | Yes* | Cloudinary cloud name. Required for product image uploads. |
| `CLOUDINARY_API_KEY` | Yes* | Cloudinary API key. Used by the admin signature endpoint and legacy server uploads. |
| `CLOUDINARY_API_SECRET` | Yes* | Cloudinary API secret. It is never sent to the browser. |
| `UPSTASH_REDIS_REST_URL` | Production | Upstash Redis REST URL for shared rate-limit counters. `KV_REST_API_URL` is accepted as a fallback alias. |
| `UPSTASH_REDIS_REST_TOKEN` | Production | Upstash Redis REST token. `KV_REST_API_TOKEN` is accepted as a fallback alias. |
| `RATE_LIMIT_STORE` | No | `redis` or `memory`. In production, Redis is required unless `memory` is set explicitly for a single-instance deployment. |

\* Authentication, catalog, cart, orders, customers, dashboard, and settings work without Cloudinary, but product image upload will fail until Cloudinary is configured.

Safe example:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
TRUST_PROXY=false
MONGO_URI=mongodb://localhost:27017/mizan
JWT_SECRET=replace-with-a-long-random-secret
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
# Needed in production:
# UPSTASH_REDIS_REST_URL=https://your-instance.upstash.io
# UPSTASH_REDIS_REST_TOKEN=replace-with-your-token
```

### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the backend API, including `/api`. |

Safe example:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## API Overview

All routes are served under the `/api` base path. Responses use a JSON envelope such as `{ "success": true, ... }` or `{ "success": false, "message": "..." }`.

| Group | Prefix | Access | Purpose |
| --- | --- | --- | --- |
| Authentication | `/api/auth` | Public / authenticated | Registration, login, logout, and current user |
| Products | `/api/products` | Public / admin | Catalog browsing and product management |
| Cart | `/api/cart` | Authenticated | Read and mutate the signed-in customer's cart |
| Orders | `/api/orders` | Authenticated / admin | Checkout, customer orders, and order management |
| Customers | `/api/customers` | Admin | Customer listing and details |
| Dashboard | `/api/dashboard` | Admin | Store statistics and recent orders |
| Settings | `/api/settings` | Public / admin | Public display settings and admin store configuration |
| Health | `/api/health` | Public | API liveness check |

### Main endpoints

**Authentication**

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `POST` | `/api/auth/logout` | Authenticated |
| `GET` | `/api/auth/me` | Authenticated |

**Products**

| Method | Path | Access |
| --- | --- | --- |
| `GET` | `/api/products` | Public |
| `GET` | `/api/products/:id` | Public |
| `GET` | `/api/products/admin/all` | Admin |
| `GET` | `/api/products/admin/:id` | Admin |
| `POST` | `/api/products` | Admin (multipart form) |
| `PATCH` | `/api/products/:id` | Admin (multipart form) |
| `DELETE` | `/api/products/:id` | Admin (soft delete) |

**Cart**

| Method | Path | Access |
| --- | --- | --- |
| `GET` | `/api/cart` | Authenticated |
| `POST` | `/api/cart` | Authenticated |
| `PATCH` | `/api/cart/update` | Authenticated |
| `DELETE` | `/api/cart/remove` | Authenticated |
| `DELETE` | `/api/cart/clear` | Authenticated |

**Orders**

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/api/orders/checkout` | Authenticated |
| `GET` | `/api/orders/my-orders` | Authenticated |
| `GET` | `/api/orders` | Admin |
| `GET` | `/api/orders/:id` | Owner or admin |
| `PATCH` | `/api/orders/:id/status` | Admin |
| `PATCH` | `/api/orders/:id/cancel` | Admin |

**Customers, dashboard, and settings**

| Method | Path | Access |
| --- | --- | --- |
| `GET` | `/api/customers` | Admin |
| `GET` | `/api/customers/:id` | Admin |
| `GET` | `/api/dashboard` | Admin |
| `GET` | `/api/settings/public` | Public |
| `GET` | `/api/settings` | Admin |
| `PUT` | `/api/settings` | Admin |

Query parameters for product listing include `page`, `limit`, `category`, `minPrice`, `maxPrice`, `search`, and `sort`. Order and customer listings support pagination, and orders additionally support `status` and an order-ID `search`.

## Authentication and Security

### Roles

The application has two roles, defined on the `User` model:

- `customer` — the default role for public registrations.
- `admin` — required for dashboard, product, order, customer, and settings management.

### Registration

`POST /api/auth/register` accepts only `name`, `email`, and `password`. The Zod schema strips unknown keys, so a client-supplied `role` cannot reach the controller. Passwords are hashed with bcrypt (cost factor 12), and the response contains only `id`, `name`, `email`, and `role`. Duplicate emails return HTTP `409`. Registration does **not** create a session; users sign in afterward.

### Login and cookies

`POST /api/auth/login` verifies the password and returns a signed JWT in an `httpOnly` cookie named `token`:

- Algorithm: `HS256`
- Expiry: 7 days
- `httpOnly: true`
- `sameSite: "lax"`
- `secure: true` when `NODE_ENV=production`
- `path: "/"`

Passwords are excluded from queries by default (`select: false`) and are never returned in API responses. Email input is trimmed and lowercased for both registration and login.

### Protected routes

The `protect` middleware reads the `token` cookie, verifies the JWT with `JWT_SECRET`, and loads the user before attaching it to the request. The `authorize("admin")` middleware then enforces role checks on admin-only routes. Customer order access is additionally checked so a customer can only read their own order.

On the frontend, the admin layout wraps dashboard pages in `AdminAuthGuard`, which calls `/api/auth/me` and redirects unauthorized users to the admin login. This is a usability guard; the backend remains the enforcement layer.

`POST /api/auth/logout` clears the authentication cookie.

### Other verified measures

- **Input validation** with Zod schemas for auth, products, cart, checkout, order status, and settings.
- **Rate limiting**: 100 requests per 15 minutes across `/api`, and stricter limits on `/api/auth` (50 in development, 10 otherwise).
- **Security headers** via `helmet`.
- **CORS allowlist** driven by `CLIENT_URL`, with credentials enabled.
- **Upload restrictions**: JPEG/PNG/WEBP only, 5 MB per file, maximum five files.
- **Soft deletion** for products (`isActive: false`) instead of destructive removal.
- **Stock-safe checkout** with rollback on failure, plus atomic order-status updates to avoid lost updates.
- **Forward-only admin status transitions** and a dedicated cancellation path that restores stock.

### Current limitations

- No email verification flow is implemented, although the `User` model includes an `isVerified` field.
- No password reset or "forgot password" flow.
- No refresh-token rotation or OAuth providers.

## Localization

The frontend uses [next-intl](https://next-intl.dev/) with two locales:

- `en` — English (default)
- `ar` — Arabic

The routing configuration uses `localePrefix: "always"`, so every storefront route is prefixed with a locale, for example:

- `/en`, `/en/products`, `/en/cart`, `/en/login`, `/en/register`
- `/ar`, `/ar/products`, `/ar/cart`, `/ar/login`, `/ar/register`

The root layout sets `<html lang="ar" dir="rtl">` for Arabic and `dir="ltr"` for English. The navbar includes a language switcher that preserves the current path.

Translations live in:

- `frontend/messages/en.json`
- `frontend/messages/ar.json`

Store name, store description, and support details can be edited through admin settings; the public settings endpoint exposes only display-safe fields.

Some administrator-facing strings (for example, parts of the admin layout and admin login page) are currently English-only.

## Testing and Build

### Backend tests

The backend uses the Node.js built-in test runner.

```bash
cd backend
npm test
```

Test files under `backend/tests/` cover:

- Customer order statistics.
- Order status transitions.
- Pagination parsing and clamping.
- Registration and login validation.
- Registration HTTP behavior, including duplicate emails, invalid input, role escalation attempts, cookie issuance, and protected cart access.

### Frontend checks

```bash
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

- `npm run lint` runs ESLint.
- `npx tsc --noEmit` type-checks the project.
- `npm run build` creates a production build with Next.js.

There is currently no automated frontend unit or end-to-end test runner configured.

### Current verification status

At the time of writing:

- Backend: **26 tests passed** (`node --test`).
- Frontend lint: **0 errors**; one pre-existing `@next/next/no-img-element` warning in `src/components/admin/ProductForm.tsx`.
- TypeScript: **passed** (`npx tsc --noEmit`).
- Production build: **passed** (`next build`).

### Manual QA checklist

1. Register a customer at `/en/register` and `/ar/register`, including duplicate-email and validation cases.
2. Sign in at `/en/login` and `/ar/login`, then add products to the cart and complete checkout.
3. Confirm that guests are prompted to sign in from the cart and checkout.
4. Sign in to `/en/admin/login` as an admin and confirm that non-admin sessions cannot access `/admin`.
5. Create, edit, and soft-delete products, including image uploads.
6. Advance an order through the allowed statuses and cancel a cancellable order; confirm stock is restored.
7. Browse and search customers, and open a customer detail page.
8. Update store settings and confirm the public storefront reflects the changes.
9. Switch between English and Arabic and verify RTL layout and localized copy.

## Future Improvements

These are not currently implemented:

- Customer order-history and profile pages in the storefront (the backend already exposes the customer's orders).
- Email verification and password reset flows.
- Online payment gateway integration (the current checkout supports Cash on Delivery only).
- Product reviews and ratings.
- Wishlist or saved-items functionality.
- Full localization of the admin panel.
- Automated frontend unit/end-to-end tests and a CI pipeline.
- Deployment configuration and operational documentation.

## License

No `LICENSE` file is present in this repository, so no project-wide license has been specified.

## Author

**Ammar Yasser** — Full-Stack Developer

- GitHub: [3mmar3tman](https://github.com/3mmar3tman)
