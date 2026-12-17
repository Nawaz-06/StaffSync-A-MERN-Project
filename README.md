# StaffSync Human Resource Management System

StaffSync is a MERN application for employee records and common HR workflows. It uses a React/Vite frontend, an Express REST API, and MongoDB through Mongoose. Backend code follows MVC: Mongoose models describe data, controllers implement request workflows, and route files connect URLs to controllers.

## Features by role

- **Admin:** manage users and employees, departments, attendance, payroll, schedules, reviews, announcements, and organization-wide reports.
- **HR:** manage employee records and departments, process leave, payroll and schedules, publish announcements, and view reports.
- **Manager:** see their team, review team attendance and schedules, process team leave, create performance reviews, and view team reports.
- **Employee:** check in/out, request and track leave, view personal payroll, schedule, and published performance reviews.
- **User:** maintain a basic account, browse the permitted employee directory, read announcements, and manage notifications. HR can create a linked employee profile later.

Role and ownership restrictions are enforced by the API, not only by frontend navigation.

## Technology

- MongoDB and Mongoose
- Node.js and Express (ES modules)
- React 18, Vite, Tailwind CSS, React Router
- Axios, with all frontend requests using the shared API client
- JWT authentication and bcrypt password hashing

No additional npm packages are required for the implemented workflows. Payroll payment is a mock status update with a generated reference; notifications are in-app only.

## MVC structure

```text
server-backend/
  models/        Mongoose schemas and relationships
  controllers/   API workflow and validation logic
  routes/        URL-to-controller mappings and access middleware
  middleware/    Authentication, role authorization, and error handling
  config/        MongoDB connection
  scripts/       Data migration
  seed.js        Development sample data
client-frontend/
  src/services/  Axios-backed resource services
  src/pages/     React views for roles and HR workflows
  src/components/Reusable interface components
  src/context/   Authentication state
  src/layouts/   Authenticated dashboard shell
```

Employee department assignments use `Department` references. Run the provided migration if an older database contains department names as strings.

## Setup

### 1. Start MongoDB

Run a local MongoDB server or provide a MongoDB connection URI in the backend environment file. StaffSync does not replace MongoDB with an in-memory database.

### 2. Configure the backend

From `server-backend`, copy `.env.example` to `.env` and set:

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/staffsync
JWT_SECRET=<a-long-random-secret>
SEED_PASSWORD=<a-local-development-password-at-least-8-characters>
```

Use your own values; do not commit `.env`. The same `SEED_PASSWORD` is assigned to the local sample accounts. The existing `ADMIN_RESET_PASSWORD` variable is accepted as a fallback for the seed password.

### 3. Install, seed, and run the backend

```powershell
cd server-backend
npm install
npm run seed
npm run dev
```

The seed command creates sample accounts, linked HR data, and 20 additional demo employee profiles. It is idempotent and migrates legacy department strings. The 20 added profiles are directory-only and do not have login accounts. To run just the migration:

```powershell
npm run migrate:departments
```

### 4. Configure and run the frontend

In another terminal:

```powershell
cd client-frontend
npm install
npm run dev
```

`client-frontend/.env.example` sets `VITE_API_URL` to `http://localhost:5000/api`. Change it if the API runs elsewhere.

## Deploy online (Vercel + Render + MongoDB Atlas)

This deployment uses Vercel for the React/Vite client, Render for the Express API, and MongoDB Atlas for the database. You need a GitHub account and accounts on those providers. Do not commit `.env` files or put backend secrets in Vercel.

### 1. Put the project in GitHub

Create a **private** GitHub repository. This workspace is not currently a Git repository; from the project root, initialize and push it:

```powershell
git init
git add .
git status
# Confirm no .env files or node_modules are staged.
git commit -m "Prepare StaffSync deployment"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repository>.git
git push -u origin main
```

The root `.gitignore` excludes `.env`, `node_modules`, build output, and Vercel project metadata. Never commit secrets.

### 2. Create the production database

1. Create a MongoDB Atlas cluster and a database user with read/write access to the `staffsync` database.
2. In **Network Access**, allow connections from your Render service. Render's free instances may not have fixed outbound IPs; for a student demo, Atlas may require `0.0.0.0/0`. If you use that setting, protect the cluster with a unique, strong database password and restrict the database user's permissions. Prefer fixed-IP or private-network access for production systems.
3. Copy the Atlas connection string. Replace its username/password placeholders, URL-encode special characters in the password, and keep the URI private.

### 3. Create the frontend project on Vercel

1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `client-frontend`, framework to **Vite**, build command to `npm run build`, and output directory to `dist`.
3. Deploy once to obtain the stable production domain, for example `https://staffsync-example.vercel.app`. `client-frontend/vercel.json` sends client-side routes back to the app so refreshing a dashboard URL works.

### 4. Deploy the API on Render

1. Create a Render **Web Service** from the same GitHub repository.
2. Set **Root Directory** to `server-backend`, build command to `npm install`, and start command to `npm start`. Render supplies `PORT`; do not hard-code it.
3. Add these environment variables in Render's service settings:

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | Your private Atlas connection string |
   | `JWT_SECRET` | A new, long, randomly generated secret |
   | `CLIENT_ORIGIN` | The exact Vercel production origin, e.g. `https://staffsync-example.vercel.app` |

   Generate `JWT_SECRET` locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`; add the result only to Render's environment settings.
   For more than one approved frontend origin, set `CLIENT_ORIGIN` to a comma-separated list. The API rejects browser origins not on this list in production.
4. Wait for Render to finish deploying. Open the Render service URL (ending in `.onrender.com`); `/` should return the StaffSync API welcome JSON.

### 5. Connect and redeploy the frontend

1. In Vercel project settings, add `VITE_API_URL` with the Render API URL plus `/api`, e.g. `https://staffsync-api.onrender.com/api`.
2. Redeploy the Vercel project so the Vite build includes that API URL.
3. Open the Vercel site, sign in, and verify a dashboard, employee directory, and another protected route. Test refreshing a nested route such as `/hr/dashboard`.

### 6. Seed a demo database (optional)

If this is a fresh demo database, configure `MONGO_URI` in `server-backend/.env` to the same Atlas database used by Render, set a unique `SEED_PASSWORD` of at least eight characters, then run `npm run seed` from `server-backend`. This creates demo role accounts and employee records, including the 20 extra profiles. The command is idempotent. Do not run it against a real organization's database, and change or remove demo account credentials before sharing a public deployment.

### Troubleshooting

- **CORS error:** make sure `CLIENT_ORIGIN` exactly matches the Vercel origin, including `https://` and without a trailing slash; then redeploy Render.
- **Requests go to localhost:** make sure Vercel has `VITE_API_URL` set to the deployed Render API URL and redeploy Vercel.
- **API cannot connect to MongoDB:** verify the Atlas URI, database user/password, and Atlas Network Access rule; check the Render logs.
- **Refreshing a nested page returns 404:** confirm `client-frontend/vercel.json` is present and redeploy Vercel.

### Seeded local accounts

| Role | Email |
|---|---|
| Admin | `admin@staffsync.local` |
| HR | `hr@staffsync.local` |
| Manager | `manager@staffsync.local` |
| Employee | `employee@staffsync.local` |
| User | `user@staffsync.local` |

Use the local `SEED_PASSWORD` value (or `ADMIN_RESET_PASSWORD` fallback) for these accounts. The seed script will not print passwords or reset existing account passwords.

## REST API

All API responses use `{ success, message, data }`. Paginated list data has `items`, `total`, `page`, and `pages`. Protected endpoints require a bearer token; role and ownership scopes are checked server-side.

| Method | URL | Access |
|---|---|---|
| POST | `/api/auth/register` | Public; registers a basic User |
| POST | `/api/auth/login` | Public |
| GET, PATCH | `/api/auth/me` | Logged-in; own account |
| GET, POST | `/api/employees` | Logged-in scoped directory; Admin/HR create |
| GET | `/api/employees/me` | Employee; own record |
| GET | `/api/employees/team` | Manager; own team |
| GET, PATCH | `/api/employees/:id` | Scoped read; Admin/HR update |
| DELETE | `/api/employees/:id` | Admin; deactivates and preserves history |
| GET, POST | `/api/departments` | Logged-in read; Admin/HR create |
| GET, PATCH, DELETE | `/api/departments/:id` | Scoped read; Admin/HR manage |
| POST | `/api/attendance/check-in` | Employee; own record |
| PATCH | `/api/attendance/:id/check-out` | Employee; own record |
| GET | `/api/attendance/me` | Employee; own records |
| GET | `/api/attendance`, `/api/attendance/today` | Admin/HR; Manager team |
| POST | `/api/leaves` | Employee; own request |
| GET | `/api/leaves/me` | Employee; own requests |
| GET | `/api/leaves` | Admin/HR; Manager team |
| PATCH | `/api/leaves/:id/decision` | Admin/HR; Manager team |
| PATCH | `/api/leaves/:id/cancel` | Employee; own pending request |
| GET | `/api/payroll/me` | Employee; own published records |
| GET, POST | `/api/payroll` | Admin/HR |
| GET | `/api/payroll/:id` | Admin/HR; Employee own published record |
| PATCH | `/api/payroll/:id` | Admin/HR; unpaid record |
| POST | `/api/payroll/:id/mark-paid` | Admin/HR; mock payment workflow |
| GET, POST | `/api/shifts` | Logged-in read; Admin/HR manage |
| PATCH, DELETE | `/api/shifts/:id` | Admin/HR |
| GET | `/api/schedules/me` | Employee; own schedule |
| GET, POST | `/api/schedules` | Admin/HR; Manager team; Employee scoped read |
| PATCH, DELETE | `/api/schedules/:id` | Admin/HR; Manager team |
| GET | `/api/performance/me` | Employee; own published reviews |
| GET, POST | `/api/performance` | Admin/HR; Manager team |
| GET, PATCH | `/api/performance/:id` | Scoped read; Admin/HR or review-author Manager update |
| GET | `/api/announcements` | Logged-in; audience-filtered |
| POST, PATCH, DELETE | `/api/announcements`, `/api/announcements/:id` | Admin/HR |
| GET | `/api/notifications` | Logged-in; own notifications |
| PATCH | `/api/notifications/:id/read`, `/api/notifications/read-all` | Logged-in; own notifications |
| GET | `/api/reports/summary`, `/api/reports/attendance`, `/api/reports/leaves` | Admin/HR; Manager team |
| GET | `/api/reports/payroll` | Admin/HR |
| GET, POST | `/api/users` | Admin |
| PATCH, DELETE | `/api/users/:id` | Admin; Admin accounts restricted to seed management |

## Screenshots

Add screenshots of the role dashboards, attendance, leave review, and payroll screens here.

## Manual walkthrough checklist

1. Register a basic User and confirm it cannot access Employee-only routes.
2. Log in using each seeded role and confirm it lands on the correct dashboard and sees only its permitted navigation.
3. As HR, create a department and employee; confirm the employee can log in.
4. As that employee, check in, check out, submit leave, and confirm only their own attendance/payroll is visible.
5. As the employee’s manager, approve/reject the leave request and create a performance review.
6. As HR, publish an announcement and payroll record; verify notifications appear for the intended user.
7. As Admin, deactivate an account and confirm it can no longer log in.
8. Try opening restricted API routes as another role and verify the API returns `403`.
