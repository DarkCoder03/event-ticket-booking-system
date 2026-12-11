# Raw AI Prompts & Engineering Log

## 1. Architecture & Relational Schema Design
> "Design a PostgreSQL schema and modular Express backend architecture for an Event Ticket Booking System with RBAC (Admin/User), unique event codes, ticket price snapshots, and atomic seat locking."

- Added database-level CHECK constraints (`ticket_price >= 0`, `seats_available >= 0`, `tickets > 0`) and `ON DELETE CASCADE` foreign keys.

## 2. Test-Driven Development (Red-Green-Refactor)
> "Write Jest + Supertest integration tests first (RED) before implementing each module: Auth (register/login), Events (CRUD, RBAC, unique event_code, multi-filter search), and Bookings (atomic seat deduction, add-seats, user bookings, single-time cancellation)."

- Extracted `AppError` utility and `signToken` helpers during REFACTOR phases.
- Used `BEGIN` / `COMMIT` / `ROLLBACK` transactions with `SELECT ... FOR UPDATE` row locking to prevent concurrent overbooking.
- Verified all 24/24 integration tests pass against PostgreSQL.

## 3. CI/CD Pipeline & Frontend UI
> "Configure a GitHub Actions workflow with PostgreSQL 15 to run Jest on every push, add a database seed script, and build a React + Tailwind CSS UI for event discovery, booking, and admin seat management."
