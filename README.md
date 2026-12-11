# EventCraft — Event Ticket Booking System

Full-stack **Event Ticket Booking System** built with **Test-Driven Development (Red-Green-Refactor)**, PostgreSQL row-level locking, automated CI/CD, and React + Tailwind CSS.

## Live Deployment & Demo Credentials

- **Frontend (Vercel):** https://<your-vercel-app>.vercel.app
- **Backend API (Render):** https://<your-render-api>.onrender.com/api/health

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventcraft.in` | `Admin@123` |
| **User** | `anup@eventcraft.in` | `User@123` |

## Tech Stack

- **Backend:** Node.js, Express, PostgreSQL (Supabase), JWT, `bcryptjs`
- **Testing & CI:** Jest, Supertest, GitHub Actions (PostgreSQL 15 service container)
- **Frontend:** React, Vite, Tailwind CSS, Axios, Lucide Icons

## Key Engineering Highlights

- **Concurrency-Safe Bookings:** Uses PostgreSQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) and `SELECT ... FOR UPDATE` row locks to prevent overbooking and double-cancellation seat inflation.
- **Business Rules Enforced:** Unique uppercase `event_code` (`409 Conflict`), Admin-only event CRUD and seat additions (`403 Forbidden`), upcoming-only filtering, and booking-time `total_price` snapshots.
- **Strict Red-Green-Refactor Git History:** Every feature includes separate `test:` (RED), `feat:` (GREEN), and `refactor:` commits.

## Local Setup

1. **Backend:** `cd backend && npm install`, configure `.env` (`PORT`, `DATABASE_URL`, `JWT_SECRET`), run `psql "$DATABASE_URL" -f sql/schema.sql`, `npm run seed`, `npm test`, and `npm start`.
2. **Frontend:** `cd frontend && npm install`, configure `.env` (`VITE_API_URL=http://localhost:5000/api`), and run `npm run dev`.

## My AI Usage

- **AI Tool:** Gemini
- **How It Was Used:** Brainstormed relational schema constraints and concurrency edge cases, scaffolded Jest/Supertest suites across Red-Green-Refactor cycles, and generated React + Tailwind UI components.
- **Verification:** Validated every endpoint with 24 automated integration tests against PostgreSQL and manual end-to-end testing. Raw prompts are logged in `prompts/ai-prompts-log.md`.
