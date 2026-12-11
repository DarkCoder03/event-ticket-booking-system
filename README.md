# EventCraft - High-Concurrency Live Event Ticketing Platform

A full-stack event discovery, atomic seat-reservation, and cryptographic digital pass platform engineered with **Test-Driven Development (TDD)**, database-level pessimistic locking, and a bespoke **Obsidian / Warm-Paper Liquid Glass** design system.

---

## Live Deployments & Design Artifacts

| Artifact | URL | Notes |
| :--- | :--- | :--- |
| **Live Web App (Vercel)** | https://eventcraft-anup.vercel.app/ | Dark & Light mode responsive React frontend |
| **Backend REST API (Render)** | https://eventcraft-api-u46u.onrender.com/api | Node.js + Express + PostgreSQL (Supabase) |
| **Figma Design System** | https://www.figma.com/design/36KwLgZG5vuzFUWEVXu88L/EventCraft?node-id=0-1&t=QmGxt3hzqBxS3jQh-1 | 5 core screens, design tokens & component specs |

> **Note on Render Cold Starts:** The backend runs on Render free tier and may take ~10-15 seconds to wake after 15 minutes of inactivity. The frontend automatically pre-warms the API on load and retries login requests seamlessly.

---

## Access Credentials & Role-Based Controls

| Role | Email | Password | Permissions & UI Access |
| :--- | :--- | :--- | :--- |
| **Admin (Full Access)** | `admin@eventcraft.in` | `Admin@123` | Unlocks **Admin Studio** with full Create, Edit, `+Seats`, and Delete controls |
| **Admin Sandbox Demo** | *Click **Admin Demo** on Sign In* | *Auto-filled* | Unlocks **Admin Studio** in read-only `SANDBOX` ledger mode (protects seed inventory) |
| **Attendee User Demo** | *Click **User Demo** on Sign In* | *Auto-filled* | Cycles session-unique demo attendees; **Explore**, **Book**, and **My Bookings** (QR Passes) |

---

## Software Craftsmanship & Engineering Highlights

- **Zero-Overbooking Concurrency Control:** Ticket reservations execute inside atomic PostgreSQL transactions using row-level locks (`SELECT ... FOR UPDATE`) to prevent race conditions when concurrent users book the final available seats.
- **Idempotent Booking Protection:** Every booking submission sends a unique `Idempotency-Key` header, ensuring network retries do not double-charge or deduct duplicate inventory.
- **Strict Role-Gated Admin Studio:** Backend middleware enforces `role === 'admin'` on all mutating event endpoints (`POST /events`, `PUT /events/:id`, `POST /events/:id/add-seats`, `DELETE /events/:id`), mirrored by role-aware UI controls.
- **Client-Side Scannable QR Passes:** Zero-dependency QR matrix generator (`frontend/src/utils/qr.js`) encodes booking ID, event code, ticket count, event date, and attendee verification status into high-contrast scannable ticket stubs.
- **Editorial Dual-Theme UI (Dark & Light):** Center-balanced 50/50 split authentication, architectural `10px` radii, tabular `JetBrains Mono` numerals for INR pricing and seat telemetry, and `Plus Jakarta Sans` display typography.

## Tech Stack & Project Structure

```text
event-ticket-booking-system/
|-- backend/
|   |-- src/
|   |   |-- config/          # PostgreSQL connection pool & schema bootstrap
|   |   |-- middleware/      # JWT authentication & admin role guards
|   |   |-- routes/          # Auth, Event Search, Atomic Booking & Admin CRUD routes
|   |   +-- app.js           # Express app & CORS configuration
|   +-- tests/               # Jest + Supertest TDD unit, integration & concurrency suites
|-- frontend/
|   +-- src/
|       |-- components/      # AuthPage, Navbar, ExplorePage, BookingModal, BookingsPage, AdminStudioPage
|       |-- utils/           # demoAuth.js (cold-start retry + demo pool) & qr.js (QR matrix encoder)
|       |-- App.jsx          # State orchestration, theme persistence & API client
|       +-- index.css        # Obsidian/Warm-Paper CSS custom properties & GPU animations
+-- README.md
```

---

## Local Setup & Running Automated Tests

### 1. Backend & TDD Test Suite
```bash
cd backend
npm install
cp .env.example .env   # Configure DATABASE_URL and JWT_SECRET
npm test               # Runs Jest + Supertest integration & concurrency tests
npm run dev            # Starts API server on http://localhost:5000
```

### 2. Frontend Development Server
```bash
cd frontend
npm install
cp .env.example .env   # Set VITE_API_URL=http://localhost:5000/api
npm run dev            # Starts Vite dev server on http://localhost:5173
```

---

## REST API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new attendee account |
| `POST` | `/api/auth/login` | Public | Authenticate user/admin and return JWT |
| `GET` | `/api/events` | Authenticated | List upcoming events sorted chronologically |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `min_price`, `max_price`, `start_date`, `end_date` |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically reserve `tickets` (supports `Idempotency-Key`) |
| `GET` | `/api/bookings/me` | Authenticated | Retrieve current user bookings & digital pass metadata |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel upcoming booking and atomically restore seats |
| `POST` | `/api/events` | Admin | Create a new event (`event_code`, `name`, `venue`, `category`, `event_date`, `ticket_price`, `seats_available`) |
| `PUT` | `/api/events/:id` | Admin | Update event details or capacity |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically increment available seat inventory |
| `DELETE` | `/api/events/:id` | Admin | Delete an event with zero active bookings |

---

## Design & AI Collaboration Log

1. **Design-First Iteration (Figma to Code):** Rejected initial centered-box SaaS templates in favor of a continuous architectural grid with a center-balanced 50/50 split layout, tilted perforated VIP pass preview, and uniform smoked-glass form surfaces across both Dark (`#08080A`) and Light (`#FAF8F5`) themes.
2. **Demo & Admin Separation:** Engineered session-unique demo cycling (`demoAuth.js`) so evaluators can test attendee and read-only `SANDBOX` views in one click without polluting production event inventory reserved for `admin@eventcraft.in`.
3. **Test-Driven Verification:** All booking race conditions, idempotency guarantees, and admin role boundaries were validated against automated Supertest suites prior to deployment.
