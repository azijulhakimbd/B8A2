# EventHive API — Event & Ticket Booking Platform

A scalable, modular backend REST API built with Node.js, TypeScript, Express 5, and native PostgreSQL (`pg`) for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

## Live Links & Submission

- **GitHub Repository:** [https://github.com/azijulhakimbd/B8A2](https://github.com/azijulhakimbd/B8A2)
- **Live Deployment:** [https://b8-a2-taupe.vercel.app/](https://b8-a2-taupe.vercel.app/)
- **Interview Video:** [https://drive.google.com/file/d/1EFUuH3Xot0-c7PH6zmN5e7X8jwuKzGE6/view?usp=sharing](https://drive.google.com/file/d/1EFUuH3Xot0-c7PH6zmN5e7X8jwuKzGE6/view?usp=sharing)

## Technology Stack

- **Runtime:** Node.js (v22.x LTS)
- **Language:** TypeScript (strict mode)
- **Framework:** Express.js v5
- **Database:** PostgreSQL with native `pg` (`Pool`) and parameterized raw SQL queries
- **Validation:** Zod
- **Authentication & Security:** `bcrypt` password hashing and `jsonwebtoken` (JWT)

## Project Structure

```text
├── README.md
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vercel.json
├── .env.example
├── sql/
│   └── schema.sql
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── error.middleware.ts
    │   ├── not-found.middleware.ts
    │   └── validate.middleware.ts
    ├── types/
    │   └── express.d.ts
    ├── utils/
    │   ├── app-error.ts
    │   ├── response.ts
    │   └── validation.ts
    └── modules/
        ├── auth/
        │   ├── auth.controller.ts
        │   ├── auth.repository.ts
        │   ├── auth.route.ts
        │   ├── auth.service.ts
        │   └── auth.validation.ts
        ├── event/
        │   ├── event.controller.ts
        │   ├── event.repository.ts
        │   ├── event.route.ts
        │   ├── event.service.ts
        │   └── event.validation.ts
        └── booking/
            ├── booking.controller.ts
            ├── booking.repository.ts
            ├── booking.route.ts
            ├── booking.service.ts
            └── booking.validation.ts
```

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and JWT secret:
   ```bash
   cp .env.example .env
   ```
   Variables:
   ```env
   NODE_ENV=development
   PORT=5000
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/eventhive
   JWT_SECRET=your_super_secret_jwt_key
   JWT_EXPIRES_IN=7d
   ```

3. **Initialize the PostgreSQL schema:**
   ```bash
   psql "$DATABASE_URL" -f sql/schema.sql
   ```

4. **Run the server:**
   - Development: `npm run dev`
   - Production build & start:
     ```bash
     npm run build
     npm start
     ```

## API Endpoints

Base URL: `/api/v1`

### Authentication

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/signup` | Public | Register a new `attendee` (default) or `organizer` |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and receive JWT token |

### Events

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/events` | Organizer | Create a new event (`available_seats` initialized to `total_seats`) |
| `GET` | `/api/v1/events` | Public | List all events (newest first) or filter via `?search=` |
| `GET` | `/api/v1/events/:id` | Public | Get single event details including `organizer` info |
| `PATCH` | `/api/v1/events/:id` | Organizer (owner) | Partially update an event and recalculate `available_seats` if `total_seats` changes |
| `DELETE` | `/api/v1/events/:id` | Organizer (owner) | Delete event if no `confirmed` bookings exist (cascade-deletes `cancelled` bookings) |

### Bookings

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/bookings` | Authenticated | Book tickets for a future event (organizers cannot book their own events) |
| `GET` | `/api/v1/bookings` | Authenticated | Get authenticated user's booking history (newest first) |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Booking Owner | Cancel a confirmed booking before the event starts and restore seats |

### Standard Response Format

- **Success:**
  ```json
  {
    "success": true,
    "message": "Operation description",
    "data": {}
  }
  ```
- **Error:**
  ```json
  {
    "success": false,
    "message": "Validation Error",
    "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
  }
  ```
