# 📚 Library Management System API

A RESTful backend API for a Library Management System with role-based authentication (Librarian & Member).

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Database | PostgreSQL |
| Authentication | JWT (Access + Refresh Tokens) |
| Password Hashing | bcryptjs |
| Validation | Joi |
| Environment | dotenv |

---

## 🚀 Project Setup

### Prerequisites

- [Node.js](https://nodejs.org/) v16+
- [PostgreSQL](https://www.postgresql.org/) v13+

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd library-management-system

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your actual values (see Environment Variables section)

# 4. Create the PostgreSQL database
psql -U postgres -c "CREATE DATABASE library_db;"

# 5. Run migrations (creates all tables)
npm run migrate

# 6. Seed the database (creates librarian account + sample books)
npm run seed

# 7. Start the development server
npm run dev
```

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/library_db
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
JWT_REFRESH_SECRET=your_super_secret_refresh_key_here_change_in_production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
NODE_ENV=development
```

> **⚠️ Warning:** Never commit the `.env` file to version control. It is listed in `.gitignore`.

---

## 🗄 Database Setup

### Schema Overview

```sql
-- Users table (members & librarians)
users (id, name, email, password, role, created_at, updated_at)

-- Books table
books (id, title, author, isbn, category, quantity, available_quantity, created_at, updated_at)

-- Borrowing records
borrowings (id, user_id, book_id, borrowed_at, returned_at)

-- Refresh tokens (for bonus refresh token feature)
refresh_tokens (id, user_id, token, expires_at, created_at)
```

### Run Migrations

```bash
npm run migrate
```

### Seed Data

```bash
npm run seed
```

This creates:
- **Librarian account**: `librarian@library.com` / `librarian123`
- **5 sample books** across different categories

---

## ▶️ How to Run

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server will start at: `http://localhost:5000`  
API overview: `http://localhost:5000/api`

---

## 📖 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication Headers
```
Authorization: Bearer <accessToken>
```

---

### 🔐 Auth Endpoints

#### Register (Member only)
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Rohith Kumar",
  "email": "rohith@markanthony.com",
  "password": "password123"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Account created successfully.",
  "data": {
    "user": {
      "id": 1,
      "name": "Rohith Kumar",
      "email": "rohith@markanthony.com",
      "role": "member",
      "createdAt": "2026-06-27T00:00:00.000Z"
    }
  }
}
```

---

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "rohith@markanthony.com",
  "password": "password123"
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "user": { "id": 1, "name": "Rohith Kumar", "email": "...", "role": "member" },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

---

#### Refresh Access Token (Bonus)
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJ..."
}
```

---

#### Logout
```http
POST /api/auth/logout
Content-Type: application/json

{
  "refreshToken": "eyJ..."
}
```

---

### 📚 Books Endpoints

#### Get All Books
```http
GET /api/books?page=1&limit=10&search=gatsby&category=fiction
Authorization: Bearer <token>
```
- **Librarian**: sees all books (including unavailable)
- **Member**: sees only books with `available_quantity > 0`
- Query params: `page`, `limit`, `search` (title/author), `category`

---

#### Get Book by ID *(Librarian only)*
```http
GET /api/books/:id
Authorization: Bearer <librarianToken>
```

---

#### Add Book *(Librarian only)*
```http
POST /api/books
Authorization: Bearer <librarianToken>
Content-Type: application/json

{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": "978-0-13-235088-4",
  "category": "Technology",
  "quantity": 5
}
```

---

#### Update Book *(Librarian only)*
```http
PUT /api/books/:id
Authorization: Bearer <librarianToken>
Content-Type: application/json

{
  "title": "Clean Code (2nd Edition)",
  "quantity": 10
}
```

---

#### Delete Book *(Librarian only)*
```http
DELETE /api/books/:id
Authorization: Bearer <librarianToken>
```

---

#### Borrow Book *(Member only)*
```http
POST /api/books/:id/borrow
Authorization: Bearer <memberToken>
```

**Rules:**
- Book must be available
- Member cannot borrow the same book twice without returning

---

#### Return Book *(Member only)*
```http
POST /api/books/:id/return
Authorization: Bearer <memberToken>
```

---

### 👥 Members Endpoints

#### Get All Members *(Librarian only)*
```http
GET /api/members?page=1&limit=10
Authorization: Bearer <librarianToken>
```

---

#### Delete Member *(Librarian only)*
```http
DELETE /api/members/:id
Authorization: Bearer <librarianToken>
```

---

#### My Borrowed Books *(Member only)*
```http
GET /api/members/me/books?page=1&limit=10&status=active
Authorization: Bearer <memberToken>
```
- `status`: `active` | `returned` | (omit for all)

---

## 🚦 HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request / Invalid ID |
| 401 | Unauthorized / Token expired |
| 403 | Forbidden / Wrong role |
| 404 | Not Found |
| 409 | Conflict (duplicate, active borrows) |
| 422 | Validation Failed |
| 500 | Internal Server Error |

---

## 🌟 Bonus Features Implemented

- ✅ **Pagination** on all list endpoints (`?page=1&limit=10`)
- ✅ **Search** books by title or author (`?search=gatsby`)
- ✅ **Filter** books by category (`?category=fiction`)
- ✅ **Refresh Token Authentication** with token rotation
- ✅ **DB Transactions** for atomic borrow/return operations

---

## 📊 Evaluation Criteria

| Criteria | Marks |
|---|---|
| Project Structure | 10 |
| Database Design | 15 |
| REST API Design | 15 |
| Authentication & Authorization | 20 |
| Validation & Error Handling | 10 |
| Code Quality & Readability | 10 |
| API Testing | 10 |
| README | 5 |
| Deployment | 5 |
| **Total** | **100** |

---

## 📁 Project Structure

```
library-management-system/
├── src/
│   ├── config/
│   │   ├── db.js              # PostgreSQL connection pool
│   │   ├── migrate.js         # Database migration script
│   │   └── seed.js            # Database seeder
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── books.controller.js
│   │   └── members.controller.js
│   ├── middleware/
│   │   ├── auth.js            # JWT verification
│   │   └── authorize.js       # Role-based guard
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── books.routes.js
│   │   └── members.routes.js
│   ├── validators/
│   │   ├── auth.validator.js
│   │   └── book.validator.js
│   └── app.js                 # Entry point
├── .env.example
├── .gitignore
├── package.json
└── README.md
```
