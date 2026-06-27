require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Route imports
const authRoutes = require('./routes/auth.routes');
const booksRoutes = require('./routes/books.routes');
const membersRoutes = require('./routes/members.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ────────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging (development)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
  });
}

// ─── Health Check ──────────────────────────────────────────────────────────────

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: '📚 Library Management System API is running.',
    version: '1.0.0',
    docs: '/api',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Library Management System API',
    version: '1.0.0',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        refresh: 'POST /api/auth/refresh',
        logout: 'POST /api/auth/logout',
      },
      books: {
        getAll: 'GET /api/books?page=1&limit=10&search=...&category=...',
        getById: 'GET /api/books/:id [librarian]',
        create: 'POST /api/books [librarian]',
        update: 'PUT /api/books/:id [librarian]',
        delete: 'DELETE /api/books/:id [librarian]',
        borrow: 'POST /api/books/:id/borrow [member]',
        return: 'POST /api/books/:id/return [member]',
      },
      members: {
        getAll: 'GET /api/members [librarian]',
        delete: 'DELETE /api/members/:id [librarian]',
        myBooks: 'GET /api/members/me/books [member]',
      },
    },
  });
});

// ─── API Routes ────────────────────────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/books', booksRoutes);
app.use('/api/members', membersRoutes);

// ─── 404 Handler ──────────────────────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);

  // Postgres unique violation
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'A record with this value already exists.',
    });
  }

  // Postgres foreign key violation
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist.',
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error.',
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🚀 Library Management System API`);
  console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Server      : http://localhost:${PORT}`);
  console.log(`   API Docs    : http://localhost:${PORT}/api\n`);
});

module.exports = app;
