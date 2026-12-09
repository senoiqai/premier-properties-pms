# Premier Properties PMS — Local Setup Guide

Backend = **Next.js 16 Route Handlers** (`src/app/api/v1/**`) + **Prisma 6** + **PostgreSQL 16**.
Frontend and API run in the **same Next.js server** on `http://localhost:3000`, so there is no separate backend process.

---

## 1. Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | **20.19+** (20.11 works, upgrade recommended) | `node -v` |
| PostgreSQL | **16** (15+ OK) | Native Windows installer **or** Docker |
| pgAdmin 4 | Latest | Bundled with the PostgreSQL Windows installer |
| Git | any | |

---

## 2. Install PostgreSQL + pgAdmin 4 (Windows)

### Option A — Native installer (recommended if Docker isn't running)
1. Download: https://www.postgresql.org/download/windows/ (EDB installer, v16).
2. In the installer, tick **PostgreSQL Server**, **pgAdmin 4**, **Command Line Tools**.
3. Set the superuser (`postgres`) password — remember it.
4. Port: **5432**. Locale: default.
5. Finish. Make sure the Windows service `postgresql-x64-16` is **Running** (`services.msc`).

### Option B — Docker
```powershell
# Start Docker Desktop first
docker compose -f docker/docker-compose.yml up -d postgres redis
```
This creates user `premier` / password `premier_dev_password` / db `premier_properties` automatically → skip to **Step 4**.

---

## 3. Create the database & app user in pgAdmin 4

1. Open **pgAdmin 4** → enter the master password.
2. Left panel → **Servers → PostgreSQL 16** → enter the `postgres` password.
   - If no server is listed: right-click **Servers → Register → Server…**
     - *General* → Name: `Local PG16`
     - *Connection* → Host: `localhost`, Port: `5432`, Maintenance DB: `postgres`, Username: `postgres`, Password: *(yours)*, tick **Save password** → **Save**.
3. Create the login role:
   - Right-click **Login/Group Roles → Create → Login/Group Role…**
   - *General* → Name: `premier`
   - *Definition* → Password: `premier_dev_password`
   - *Privileges* → enable **Can login?** and **Create databases?** (needed by Prisma shadow DB for `migrate dev`)
   - **Save**.
4. Create the database:
   - Right-click **Databases → Create → Database…**
   - Database: `premier_properties`, Owner: `premier` → **Save**.

Or do it all in **Tools → Query Tool** (connected to `postgres` DB):
```sql
CREATE ROLE premier WITH LOGIN PASSWORD 'premier_dev_password' CREATEDB;
CREATE DATABASE premier_properties OWNER premier;
GRANT ALL PRIVILEGES ON DATABASE premier_properties TO premier;
```

---

## 4. Configure environment

In the project root (`d:\Senoiq\New folder\premier-properties-pms`):

```powershell
Copy-Item .env.example .env
```

Edit **`.env`** (Prisma reads `.env`; Next.js reads both `.env` and `.env.local`):

```env
DATABASE_URL=postgresql://premier:premier_dev_password@localhost:5432/premier_properties?schema=public

# Use the real backend instead of mock data
NEXT_PUBLIC_API_BASE_URL=/api/v1
NEXT_PUBLIC_USE_MOCK_DATA=false

# Generate secrets: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
AUTH_SECRET=<paste-64-hex-chars>
DATA_ENCRYPTION_KEY=<paste-another-64-hex-chars>

APP_BASE_URL=http://localhost:3000
```

> [!IMPORTANT]
> `NEXT_PUBLIC_*` values are baked in at build/dev start. Restart `npm run dev` after changing them.
> Keep `NEXT_PUBLIC_USE_MOCK_DATA=true` if you want the UI to run without a database.

---

## 5. Install, migrate, seed, run

```powershell
cd "d:\Senoiq\New folder\premier-properties-pms"

npm install --legacy-peer-deps      # install dependencies
npx prisma generate                 # generate Prisma Client
npx prisma migrate deploy           # creates all 48 tables from prisma/migrations
npm run db:seed                     # branches, roles, permissions, 7 staff users, demo data
npm run dev                         # start frontend + API on http://localhost:3000
```

Open:
- App / login: http://localhost:3000/login
- API health: http://localhost:3000/api/v1/health → `{"success":true,"data":{"status":"healthy",...}}`

### Seeded logins (password for all: `PremierProps2026!`)

| Role | Email | Branch scope |
|---|---|---|
| Director | eleanor.vance@premierproperties.co.uk | All branches |
| Branch Manager | marcus.sterling@premierproperties.co.uk | East London |
| Compliance Officer | priya.patel@premierproperties.co.uk | All |
| Property Officer | daniel.okafor@premierproperties.co.uk | North London |
| Finance / Accountant | hannah.reid@premierproperties.co.uk | All |
| Maintenance Coordinator | callum.hughes@premierproperties.co.uk | East London |
| HR | sophie.bennett@premierproperties.co.uk | All |

### Verify tables in pgAdmin 4
**premier_properties → Schemas → public → Tables** (right-click → Refresh). Expect 48 tables + `_prisma_migrations`.
Quick check in Query Tool:
```sql
SELECT code, name FROM branches;
SELECT email, full_name, status FROM users;
SELECT r.code, COUNT(*) FROM role_permissions rp JOIN roles r ON r.id = rp.role_id GROUP BY r.code;
```
You can also browse data with `npx prisma studio` (http://localhost:5555).

---

## 6. Useful commands

| Purpose | Command |
|---|---|
| Dev server (UI + API) | `npm run dev` |
| Production build / start | `npm run build` then `npm run start` |
| Typecheck | `npm run typecheck` |
| Unit tests | `npm run test` |
| Apply migrations | `npm run db:migrate` |
| Create new migration after editing schema | `npx prisma migrate dev --name <change_name>` |
| Re-seed (idempotent upserts) | `npm run db:seed` |
| Reset DB (**destroys all data**) | `npx prisma migrate reset` |
| DB GUI | `npx prisma studio` |
| Import Monday maintenance workbook (dry run) | `npx tsx scripts/import-maintenance-workbook.ts .\Maintenance_Board.xlsx --dry-run` |
| Import workbook (live) | `npx tsx scripts/import-maintenance-workbook.ts .\Maintenance_Board.xlsx` |
| Full stack in Docker | `docker compose -f docker/docker-compose.yml up -d --build` |

---

## 7. Testing the APIs (PowerShell)

Auth uses an **httpOnly `pp_session` cookie** (or `Authorization: Bearer <token>`).

```powershell
$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$base = "http://localhost:3000/api/v1"

# Sign in
Invoke-RestMethod "$base/auth/sign-in" -Method Post -WebSession $s -ContentType "application/json" `
  -Body '{"email":"eleanor.vance@premierproperties.co.uk","password":"PremierProps2026!"}'

# Authenticated calls
Invoke-RestMethod "$base/auth/session"      -WebSession $s
Invoke-RestMethod "$base/dashboard/summary" -WebSession $s
Invoke-RestMethod "$base/properties"        -WebSession $s
Invoke-RestMethod "$base/tenants?search=T-000101" -WebSession $s
Invoke-RestMethod "$base/maintenance/jobs"  -WebSession $s
```

All responses use the envelope `{ success, data, meta? }` or `{ success:false, error:{code,message,details}, requestId }`.
`src/lib/api-client.ts` unwraps `data` automatically, so the existing frontend services work unchanged.

---

## 8. API endpoint map (`/api/v1`)

**Auth**: `POST auth/sign-in`, `POST auth/sign-out`, `GET auth/session`, `GET|POST auth/2fa` (`?action=confirm` / verify), `POST auth/forgot-password`, `POST auth/reset-password`
**System**: `GET health`, `GET postcode/:postcode`
**Admin**: `GET|POST branches` (alias `admin/branches`), `GET|DELETE branches/:id`, `GET|POST users` (alias `admin/employees`), `GET|PATCH users/:id`, `GET|POST roles`, `GET|PATCH admin/settings`, `GET audit-logs` (Director)
**Portfolio**: `GET|POST properties`, `GET|PATCH|DELETE properties/:id`, `GET|POST properties/:id/units`, `GET|POST units`, `PATCH units/:id`, `GET|POST landlords`, `PATCH landlords/:id`
**Tenancy**: `GET|POST tenants`, `GET|POST leases`
**Finance**: `GET|POST invoices`, `GET invoices/:id/document`, `POST payments` (supports `Idempotency-Key`), `GET finance/rent-income`, `POST finance/rent-income/:id/payments`, `POST finance/rent-income/:id/reminder`, `GET finance/payouts`, `PATCH finance/payouts/:id/status`, `POST landlord-payouts/:id/approve`, `GET|POST finance/expenses`
**Maintenance**: `GET|POST maintenance/jobs` (alias `maintenance-jobs`), `PATCH maintenance/jobs/:id/status`, `GET|PATCH maintenance-jobs/:id`, `POST maintenance-jobs/:id/updates`, `POST maintenance-jobs/:id/quotes`, `POST maintenance-jobs/:id/approvals`, `GET maintenance-jobs/export` (XLSX), `GET|POST contractors`
**Compliance / Inspections / Keys**: `GET|POST compliance` (alias `compliance-records`), `POST compliance/sweep`, `GET|POST inspections`, `PATCH inspections/:id/status`, `GET|POST keys`, `POST keys/:id/sign-out`, `POST keys/:id/return`
**Documents**: `GET|POST files` (JSON metadata or `multipart/form-data`), `DELETE files/:id`, `POST documents/drive-upload-session`, `GET documents/:id/open`, `PATCH documents/:id/confidentiality` (Director), `POST documents/:id/link`
**Integrations**: `GET integrations/google-drive/auth-url`, `POST e-sign/agreements`, `GET e-sign/agreements/:id`, `GET|POST webhooks/adobe-sign`
**Reports & Notifications**: `GET reports/dashboard`, `POST exports`, `GET|PATCH notifications`, `POST notifications/:id/read`, `POST notifications/read-all`

---

## 9. Troubleshooting

| Symptom | Fix |
|---|---|
| `P1001: Can't reach database server` | PostgreSQL service not running, or wrong host/port in `DATABASE_URL` |
| `P1000: Authentication failed` | Password in `DATABASE_URL` doesn't match the `premier` role |
| `permission denied to create database` (migrate dev) | Give role `CREATEDB` (Step 3) |
| UI still shows mock data | `NEXT_PUBLIC_USE_MOCK_DATA=false` then restart `npm run dev` |
| 401 `UNAUTHENTICATED` | Sign in first; cookie `pp_session` must be sent |
| 401 `MFA_REQUIRED` | User has 2FA on → `POST /auth/2fa` with `{ "code": "123456" }` |
| 403 `FORBIDDEN` | Role lacks the permission or record belongs to another branch (by design) |
| Uploads go to `.local-storage/` | Expected until Google Drive OAuth is connected (`GOOGLE_*` env vars) |
