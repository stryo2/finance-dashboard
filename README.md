# FinDash - Finance Dashboard

A full-stack finance dashboard system built with Node.js, Express.js, PostgreSQL, and vanilla HTML/CSS/JavaScript.

## Features

- **JWT Authentication** with token-based sessions
- **Role-Based Access Control** (Viewer, Analyst, Admin)
- **Financial Records CRUD** with filtering, pagination, search, and soft delete
- **Dashboard Analytics** - summary stats, category breakdowns, monthly trends, recent activity
- **User Management** - create, update, deactivate, delete users (admin only)
- **Input Validation** and structured error handling
- **Rate Limiting** on all API endpoints
- **Responsive UI** with sidebar navigation

## Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Backend   | Node.js, Express.js 5             |
| Database  | PostgreSQL                        |
| Auth      | JWT (jsonwebtoken), bcryptjs      |
| Frontend  | HTML, CSS, Vanilla JavaScript     |

## Project Structure

```
finProject/
├── server.js                 # Express app entry point
├── db/
│   ├── pool.js               # PostgreSQL connection pool
│   ├── schema.sql            # Table definitions
│   ├── seed.sql              # Sample data (reference)
│   └── init.js               # DB initialization script
├── middleware/
│   ├── auth.js               # JWT authentication middleware
│   ├── rbac.js               # Role-based access control
│   └── validate.js           # Input validation middleware
├── routes/
│   ├── auth.js               # POST /api/auth/login, /register
│   ├── users.js              # GET/PATCH/DELETE /api/users
│   ├── records.js            # CRUD /api/records
│   └── dashboard.js          # GET /api/dashboard/*
└── public/
    ├── index.html            # Single-page application
    ├── css/style.css         # Styles
    └── js/
        ├── api.js            # HTTP client
        ├── app.js            # App controller & routing
        ├── dashboard.js      # Dashboard view
        ├── records.js        # Records view
        └── users.js          # Users view
```

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 14+

### 1. Clone and install

```bash
git clone <repo-url>
cd finProject
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials and a JWT secret
```

### 3. Create the database

```bash
createdb finance_dashboard
# Or via psql:
# CREATE DATABASE finance_dashboard;
```

### 4. Initialize schema and seed data

```bash
npm run db:init
```

This creates the tables and inserts three test users and sample financial records.

### 5. Start the server

```bash
npm start
```

Open http://localhost:3000 in your browser.

## Test Credentials

| Role    | Email               | Password    |
|---------|---------------------|-------------|
| Admin   | admin@example.com   | password123 |
| Analyst | analyst@example.com | password123 |
| Viewer  | viewer@example.com  | password123 |

## API Reference

### Authentication

| Method | Endpoint           | Body                              | Description       |
|--------|--------------------|-----------------------------------|--------------------|
| POST   | /api/auth/register | name, email, password, role?      | Register new user  |
| POST   | /api/auth/login    | email, password                   | Login, get JWT     |

### Users (Admin only, except /me)

| Method | Endpoint        | Description              |
|--------|-----------------|--------------------------|
| GET    | /api/users      | List all users           |
| GET    | /api/users/me   | Current user profile     |
| GET    | /api/users/:id  | Get user by ID           |
| PATCH  | /api/users/:id  | Update user fields       |
| DELETE | /api/users/:id  | Delete user              |

### Financial Records

| Method | Endpoint          | Access  | Description                          |
|--------|-------------------|---------|--------------------------------------|
| GET    | /api/records      | All     | List with filters & pagination       |
| GET    | /api/records/:id  | All     | Get single record                    |
| POST   | /api/records      | Admin   | Create record                        |
| PUT    | /api/records/:id  | Admin   | Update record                        |
| DELETE | /api/records/:id  | Admin   | Soft delete record                   |

**Query parameters for GET /api/records:**
- `type` - income or expense
- `category` - partial match
- `date_from`, `date_to` - date range
- `search` - searches description and category
- `page`, `limit` - pagination (default: page 1, limit 20)
- `sort_by` - date, amount, category, type, created_at
- `sort_order` - ASC or DESC

### Dashboard (Analyst & Admin)

| Method | Endpoint                        | Description                    |
|--------|---------------------------------|--------------------------------|
| GET    | /api/dashboard/summary          | Total income, expenses, net    |
| GET    | /api/dashboard/category-breakdown | Totals grouped by category   |
| GET    | /api/dashboard/monthly-trends   | Monthly income vs expenses     |
| GET    | /api/dashboard/recent-activity  | Last N records                 |
| GET    | /api/dashboard/top-categories   | Top categories by total amount |

## Role Permissions

| Action                  | Viewer | Analyst | Admin |
|-------------------------|--------|---------|-------|
| View records            | Yes    | Yes     | Yes   |
| View dashboard/analytics| No     | Yes     | Yes   |
| Create/edit/delete records | No  | No      | Yes   |
| Manage users            | No     | No      | Yes   |

## Assumptions & Design Decisions

1. **Soft delete for records** - Financial records use `is_deleted` flag instead of hard delete to preserve audit trail.
2. **Registration is open** - Any user can register (defaults to viewer role). In production, admin-only registration would be typical.
3. **JWT stored in localStorage** - Simplified for demo. Production apps should use httpOnly cookies.
4. **Single-page frontend** - Built with vanilla JS (no framework) to keep the focus on backend design.
5. **Password hashing** - Uses bcrypt with cost factor 10.
6. **Rate limiting** - 200 requests per 15-minute window per IP on all `/api` routes.

## Error Handling

All API errors return consistent JSON:

```json
{
  "error": "Short error description",
  "message": "Detailed message (when applicable)",
  "details": ["Field-level validation errors (when applicable)"]
}
```

HTTP status codes used: 200, 201, 400, 401, 403, 404, 409, 429, 500.
