const bcrypt = require('bcryptjs');
const { query } = require('./db');

const seed = async () => {
  try {
    console.log('🌱 Seeding database...\n');

    // Check if librarian already exists
    const existing = await query(
      "SELECT id FROM users WHERE email = 'librarian@library.com'"
    );

    if (existing.rows.length > 0) {
      console.log('⚠️  Librarian account already exists. Skipping seed.');
      process.exit(0);
    }

    // Hash librarian password
    const hashedPassword = await bcrypt.hash('librarian123', 12);

    // Insert librarian account
    const result = await query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      ['Admin Librarian', 'librarian@library.com', hashedPassword, 'librarian']
    );

    console.log('✅ Librarian account created:');
    console.log('   Email   :', result.rows[0].email);
    console.log('   Password: librarian123');
    console.log('   Role    :', result.rows[0].role);

    // Insert some sample books
    const sampleBooks = [
      {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        isbn: '978-0-7432-7356-5',
        category: 'Fiction',
        quantity: 5,
      },
      {
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        isbn: '978-0-06-112008-4',
        category: 'Fiction',
        quantity: 3,
      },
      {
        title: 'Clean Code',
        author: 'Robert C. Martin',
        isbn: '978-0-13-235088-4',
        category: 'Technology',
        quantity: 4,
      },
      {
        title: 'The Pragmatic Programmer',
        author: 'Andrew Hunt',
        isbn: '978-0-20-161622-4',
        category: 'Technology',
        quantity: 2,
      },
      {
        title: 'Sapiens: A Brief History of Humankind',
        author: 'Yuval Noah Harari',
        isbn: '978-0-06-231609-7',
        category: 'History',
        quantity: 6,
      },
    ];

    for (const book of sampleBooks) {
      await query(
        `INSERT INTO books (title, author, isbn, category, quantity, available_quantity)
         VALUES ($1, $2, $3, $4, $5, $5)
         ON CONFLICT (isbn) DO NOTHING`,
        [book.title, book.author, book.isbn, book.category, book.quantity]
      );
    }

    console.log('\n✅ Sample books added:');
    sampleBooks.forEach((b) => console.log(`   - ${b.title} by ${b.author}`));

    console.log('\n🎉 Seeding completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
};

require('dotenv').config();
seed();
