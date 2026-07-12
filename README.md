# Clinic Website — Backend API

Production-ready REST API: **Node.js + Express + Prisma ORM + PostgreSQL + JWT + License Token + Nodemailer + Cloudinary**.

## Setup

```bash
cd backend
npm install
cp .env.example .env   # fill in your real values
npx prisma migrate dev --name init
npm run seed            # creates default super admin (admin@clinic.com / Admin@12345)
npm run dev
```

API base URL: `http://localhost:5000/api/v1`

## Key endpoints

| Resource  | Method(s) | Path                          | Auth |
|-----------|-----------|-------------------------------|------|
| Auth      | POST      | `/auth/login`                 | public |
| Auth      | GET       | `/auth/me`                    | Bearer |
| Services  | GET       | `/services`, `/services/:slug`| public |
| Services  | POST/PUT/DELETE | `/services[/:id]`       | Bearer (admin/editor) |
| Doctors   | GET       | `/doctors`, `/doctors/:slug`  | public |
| Doctors   | POST/PUT/DELETE | `/doctors[/:id]`         | Bearer |
| Articles  | GET       | `/articles`, `/articles/:slug`| public |
| Articles  | POST/PUT/DELETE | `/articles[/:id]`        | Bearer |
| Contacts  | POST      | `/contacts`                   | public |
| Contacts  | GET/PATCH/DELETE | `/contacts[/:id]`       | Bearer |
| Licenses  | POST/GET  | `/licenses`                   | Bearer (SUPERADMIN) |
| Licenses  | POST      | `/licenses/verify`             | public |
| Uploads   | POST/DELETE | `/uploads`                  | Bearer |

All responses follow: `{ success, message, data, meta? }`.

## Notes on the License system
Every deployment can be issued a `licenseKey` + signed JWT `token`, stored in the `licenses` table.
Attach `x-license-key` header and run requests through `checkLicense` middleware (see `src/middleware/license.middleware.js`) to gate access per client/domain — useful if you resell this app to multiple clinics.

## Production checklist
- Set strong random values for `JWT_SECRET`, `JWT_REFRESH_SECRET`, `LICENSE_SECRET`.
- Put behind HTTPS + a reverse proxy (Nginx) with gzip.
- Use managed Postgres (RDS/Neon/Supabase) and enable connection pooling (PgBouncer) for Prisma.
- Run `prisma migrate deploy` in CI/CD, not `migrate dev`.
- Configure Cloudinary upload presets & folder rules for production assets.
- Set up log aggregation and process manager (PM2 / Docker + systemd).
