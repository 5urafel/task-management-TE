# Smart Task Management Application

A secure personal productivity app for organizing tasks, tracking progress, planning work by date, and receiving automated email reminders before deadlines. Built as the TradeEthiopia Full-Stack Developer assessment.

|                      |                                                                            |
| -------------------- | -------------------------------------------------------------------------- |
| **Live application** | <https://task-management-te.vercel.app/>                                   |
| **Backend API**      | <https://task-management-te.onrender.com/health> (health check: `/health`) |
| **Repository**       | https://github.com/5urafel/task-management-TE                              |
|                      |

## Features

- **Authentication:** registration, login with email OTP, password reset by emailed code, logout, protected pages and endpoints.
- **Tasks:** create, view, edit, complete and delete tasks with title, description, priority, status, deadline, category and subtasks.
- **Organization:** personal categories (create, rename, delete with automatic unassignment), subtask checklists with "X of Y done", search by title, filters (status, category, priority) and sorting (deadline, priority).
- **Dashboard:** total, pending, in-progress, completed and overdue counts plus a completion percentage.
- **Date views:** week (Monday to Sunday), year, and specific date, all based on the task **deadline**.
- **Email reminders:** a server-side scheduled job emails the owner once per deadline when an incomplete task is due within 24 hours. It works while the user is logged out.
- **UX:** responsive layout, form validation, skeleton loaders, empty and error states, confirmation dialogs, toasts, overdue indicators.

## Tech stack

| Layer      | Technology                                                                   |
| ---------- | ---------------------------------------------------------------------------- |
| Frontend   | Next.js (App Router), TypeScript, Tailwind CSS, React Hook Form, Zod, Sonner |
| Backend    | Node.js, NestJS (separate REST API), TypeScript                              |
| Database   | MongoDB Atlas with Mongoose                                                  |
| Validation | Zod (every request body, query string and route parameter)                   |
| Email      | Nodemailer with Mailtrap SMTP (testing inbox)                                |
| Scheduling | `@nestjs/schedule` (cron job built from an environment variable)             |
| Hosting    | Vercel (frontend), Render (backend), MongoDB Atlas (database)                |

## Architecture

```
Browser ──► Next.js on Vercel ──(rewrite /api/*)──► NestJS API on Render ──► MongoDB Atlas
                                                         │
                                                         ├──► Mailtrap SMTP (OTP and reminder emails)
                                                         └──► Cron job (deadline reminders)
```

The browser only ever talks to the Next.js domain. Requests to `/api/*` are proxied to the backend by a Next.js rewrite, so the authentication cookie is **first-party** and avoids cross-site cookie blocking.

## Repository structure

```
.
├── backend/     NestJS REST API, scheduler, MongoDB models   (see backend/README.md)
├── frontend/    Next.js application                          (see frontend/README.md)
├── docs/
│   └── screenshots/
└── README.md
```

## Quick start (local)

**Prerequisites:** Node.js 20 or 22, a MongoDB Atlas cluster (or local MongoDB), and a Mailtrap account (Email Testing inbox).

```bash
git clone https://github.com/5urafel/task-management-TE.git
cd task-management-TE

# 1. Backend
cd backend
npm install
cp .env.example .env
npm run start:dev

# 2. Frontend (new terminal)
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>, register, and log in. The login code arrives in your Mailtrap inbox. Detailed setup, environment variables and endpoints are in the [backend](backend/README.md) and [frontend](frontend/README.md) READMEs.

## Time zone

The whole application uses one documented time zone: **`Africa/Addis_Ababa` (UTC+3, no daylight saving)**.

- Dates are stored in **UTC** in MongoDB.
- Week, year and day boundaries are computed in Addis Ababa time and converted to UTC for queries.
- Deadlines entered in the form are interpreted as Addis Ababa time and shown in Addis Ababa time.
- Ranges are half-open (`start <= deadline < end`), so a task at exactly midnight belongs to one period only.

## Email reminders

A task is eligible when **all** of these hold: status is not completed, the deadline is in the future and within 24 hours, and no reminder has been sent for the current deadline.

- **One reminder per deadline:** the job atomically claims a task (`reminderSentAt`) _before_ sending, so overlapping runs or multiple servers cannot send duplicates. If sending fails, the claim is released and the next run retries.
- **Deadline changes reset eligibility:** editing a task's deadline clears `reminderSentAt`.
- **Catch-up:** the job runs once at startup and then on the schedule, so downtime does not lose reminders whose deadline has not yet passed.
- **Schedule:** configured by `REMINDER_CRON` (default every 15 minutes).

### Testing reminders with a short interval

1. Set `REMINDER_CRON="* * * * *"` (every minute) and `REMINDER_ENABLED=true`, then restart the backend.
2. Create a task with status Pending or In progress, due in about 2 hours.
3. Within a minute the Mailtrap inbox receives one email with the title and deadline. Later ticks send no second email.
4. Log out and repeat to confirm reminders do not require a session.

> Local and deployed servers share the same database. When testing locally, disable the scheduler on the deployed server, or set `REMINDER_ENABLED=false` locally when not testing, so only one scheduler claims tasks.

## Security

- Passwords and OTP codes are hashed with bcrypt. OTPs are generated with `crypto.randomInt`.
- OTP rules: 6 digits, expire after 5 minutes, single use, 5 attempts, 60-second resend cooldown.
- Session is a JWT in an **httpOnly**, `SameSite=Lax` cookie (`Secure` in production).
- Every task and category query is filtered by the authenticated user's id taken from the token. Another user's resource returns 404.
- Responses to login failure, forgotten password and resend do not reveal whether an email is registered.
- Input validation with Zod on every endpoint, regex-escaped search, `helmet` headers, rate limiting, secrets only in environment variables.

## Deployment

| Service               | Setup                                                                                                                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MongoDB Atlas**     | Free M0 cluster, database user, network access `0.0.0.0/0`                                                                                                                                   |
| **Backend (Render)**  | Root directory `backend`; build `npm install --include=dev && npm run build`; start `npm run start:prod`; health check path `/health`; environment variables as listed in the backend README |
| **Frontend (Vercel)** | Root directory `frontend`; environment variable `BACKEND_URL=https://<backend-host>` (no trailing slash)                                                                                     |

After deploying the frontend, set the backend's `FRONTEND_URL` to the Vercel URL.

**Free-tier note:** a sleeping backend runs no scheduled jobs. Keep the service awake with an always-on instance or an uptime monitor (for example UptimeRobot) requesting `/health` every 5 minutes.

## Screenshots

|                                              |                                                        |
| -------------------------------------------- | ------------------------------------------------------ |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Tasks](docs/screenshots/tasks.png)                   |
| ![Mobile](docs/screenshots/mobile.png)       | ![Reminder email](docs/screenshots/reminder-email.png) |

## Author

**Surafel Destaw** — [@5urafel](https://github.com/5urafel)
