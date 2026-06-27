const { query } = require('./db');

const createTables = async () => {
  // Enable pgcrypto for UUID generation if desired (optional)
  // We use SERIAL for simplicity as per req

  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'member' CHECK (role IN ('librarian', 'member')),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;

  const createRefreshTokensTable = `
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;

  const createBooksTable = `
    CREATE TABLE IF NOT EXISTS books (
      id SERIAL PRIMARY KEY,
      title VARCHAR(500) NOT NULL,
      author VARCHAR(255) NOT NULL,
      isbn VARCHAR(20) NOT NULL UNIQUE,
      category VARCHAR(100) NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity >= 0),
      available_quantity INTEGER NOT NULL CHECK (available_quantity >= 0),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;

  const createBorrowingsTable = `
    CREATE TABLE IF NOT EXISTS borrowings (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      borrowed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      returned_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
    );
  `;

  try {
    await query(createUsersTable);
    console.log('✅ users table created/verified');

    await query(createRefreshTokensTable);
    console.log('✅ refresh_tokens table created/verified');

    await query(createBooksTable);
    console.log('✅ books table created/verified');

    await query(createBorrowingsTable);
    console.log('✅ borrowings table created/verified');

    // Indexes — each must be a separate query() call (pg doesn't allow multi-statement)
    await query('CREATE INDEX IF NOT EXISTS idx_borrowings_user_id ON borrowings(user_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_borrowings_book_id ON borrowings(book_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_books_category ON books(category)');
    await query('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
    console.log('✅ Indexes created/verified');

    console.log('\n🎉 Database migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  }
};

require('dotenv').config();
createTables();
