# Neon PostgreSQL and Prisma setup

The backend uses Prisma 7 with Neon PostgreSQL. Use the pooled Neon connection string in `DATABASE_URL` for application queries and the direct (unpooled) Neon connection string in `DIRECT_URL` for Prisma migrations. The runtime PostgreSQL adapter prefers `DATABASE_URL` and falls back to `DIRECT_URL` when the pooled URL is unset; using the direct URL at runtime may use database connections less efficiently. Prisma CLI reads `DIRECT_URL` from `prisma.config.ts`. Get both URLs from the Neon dashboard; never commit either value.

## Configure the backend

1. In Neon, create or select a PostgreSQL project and database.
2. Copy `.env.example` to `.env` in this directory.
3. Copy the pooled connection string into `DATABASE_URL` and the direct connection string into `DIRECT_URL` in `backend/.env`. If you only have the direct URL, the backend can use it for runtime as a fallback, but configure the pooled URL when available.
4. Set a private `JWT_SECRET` of at least 32 characters. Configure `ADMIN_NAME`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_PHONE` for the administrator; `OWNER_NAME`, `OWNER_USERNAME`, `OWNER_EMAIL`, `OWNER_PASSWORD`, and `OWNER_PHONE` for the single seller/owner; and `AGENT_NAME`, `AGENT_USERNAME`, `AGENT_EMAIL`, `AGENT_PASSWORD`, and `AGENT_PHONE` for the staff agent. Use a different email, username, and unique password for each account. Usernames are 3–40 letters, numbers, dots, underscores, or hyphens. Passwords must be at least 8 characters, include uppercase and lowercase letters, a number, and a symbol, and fit within bcrypt's 72-byte limit. Longer passwords are strongly recommended. Do not commit `.env` or send passwords in chat. If a password has been shared, replace it with a new one.
5. For email delivery, set `RESEND_API_KEY` from Resend. `EMAIL_FROM` defaults to `Hamdail Real Estate <onboarding@resend.dev>`; configure a sender address verified with Resend for production. If `RESEND_API_KEY` is not set, the backend falls back to SMTP and requires `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `EMAIL_FROM`. Port 587 with `SMTP_SECURE=false` uses required STARTTLS; port 465 normally uses `SMTP_SECURE=true`.

The connection URLs must include `sslmode=require`. If a connection string was exposed, rotate its password in Neon and use the replacement. Prisma 7 no longer accepts connection URL properties in `schema.prisma`; keep database URLs in environment variables and `prisma.config.ts`.

## Create the schema and run the backend

From the repository root:

```powershell
npm install --prefix backend
npm --prefix backend run db:generate
npm --prefix backend run dev
```

The development and start commands automatically apply pending committed migrations before starting the server. This ensures database changes such as the listing-intent/payment-history migration are present before property routes query them. To apply them manually, run `npm --prefix backend run db:deploy`. When changing the schema locally, use `npm --prefix backend run db:migrate` to create and apply a migration. The schema source is `prisma/schema.prisma`.

Registration now requires a unique username and email verification before sign-in. New accounts remain unverified until the single-use email link is opened; links expire after 10 minutes and are stored as keyed hashes. Password-reset codes are six digits, expire after 10 minutes, and are stored as keyed hashes. Credential requests have a resend cooldown, verification attempts are limited, and authentication/email endpoints are rate-limited. Users can sign in with either their username or email. Existing accounts receive a generated username during the username migration. Password reset invalidates existing JWT sessions. The built-in IP rate limiter uses in-memory counters; configure a shared rate-limit store before running multiple backend instances. Configure and test Resend or SMTP delivery before enabling public registration. In local non-production runs, verification links are printed to the backend console for testing.

The configured administrator, owner, and agent accounts are provisioned as active and email-verified at server startup. Their configured profile and password are applied on every startup, so changing one requires changing the matching secret in `.env` or your deployment secret manager before restart. Keep these values private. Public registration is buyer-only; seller/owner, agent, and admin accounts are provisioned from private environment configuration.

Check the database connection at `http://localhost:5000/health`. Run the frontend with `npm --prefix frontend run dev`. Set `VITE_API_URL` in `frontend/.env` only if the backend is not at `http://localhost:5000`.

## Backend CI/CD

The GitHub Actions workflow at `.github/workflows/backend-ci-cd.yml` runs the backend tests for pull requests to `main` or `tenant-dashboard-profile`, and for backend changes pushed to `tenant-dashboard-profile`. Pushes and manual runs on that branch also deploy to Vercel when the deployment settings are configured.

In the repository's **Settings → Secrets and variables → Actions**, add `VERCEL_TOKEN` as a secret and `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as variables. The Vercel project must use `backend` as its root directory. Configure application settings, including `RESEND_API_KEY`, in the Vercel project's environment variables; do not put application credentials in the workflow or commit them.

Uploaded images are stored locally in `uploads/`; use persistent storage in production.

## API used by the frontend

- `POST /api/auth/register` creates buyer accounts only; owner, agent, and admin accounts are provisioned through environment variables.
- `POST /api/auth/verify-email` verifies the single-use token in the emailed link; `POST /api/auth/resend-verification` requests another link.
- `POST /api/auth/login` returns the user and a bearer token only after email verification.
- `POST /api/auth/forgot-password` requests a reset code; `POST /api/auth/reset-password` consumes the code and changes the password.
- `GET /api/properties` lists public properties; authenticated sellers receive their own listings.
- `GET /api/properties/:id`, `POST /api/properties`, `PUT /api/properties/:id`, and `DELETE /api/properties/:id` provide listing detail and seller management.
- Tenant accounts can apply to rental listings with `POST /api/tenants/applications`, and use `GET /api/tenants/dashboard` to view applications, leases, and requests. Lease endpoints create renewal, demo rent, maintenance, and appointment requests.
- Admins review tenant workflows through `GET /api/tenants/admin/dashboard` and the `/api/tenants/admin/...` review endpoints. Rent approvals are demo records only and do not collect funds.
- `GET /api/payments/config` reports whether Chapa online payments are enabled, the VAT rate (`15%`), and currency (`ETB`).
- `POST /api/payments/initialize` creates a pending Chapa payment for a verified listing, adding 15% VAT to the listing price and returning Chapa's hosted HTTPS checkout URL; `POST /api/payments/verify` confirms the transaction server-side and atomically marks the listing as `sold` or `rented`.
- `POST /api/payments/webhook` verifies Chapa HMAC-SHA256 webhook signatures (`CHAPA_WEBHOOK_SECRET`) and reconciles pending payments idempotently.
- `POST /api/payments/request` submits an offline/demo approval request for admin review (`GET /api/payments/admin/requests` and `PATCH /api/payments/admin/:txRef/review`) when paying offline or when Chapa keys are not configured.
- `GET /api/users/profile` and `PUT /api/users/profile` provide profile access and updates.
- `POST /api/contact` stores contact messages in PostgreSQL.
- `GET /api/admin/stats` and `/api/admin/users` plus admin user status/delete routes require an admin token.

Chat messaging is not configured yet.
