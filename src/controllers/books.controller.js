const { query, pool } = require('../config/db');

/**
 * GET /api/books
 * Get all books with pagination, search, and category filter
 * Accessible by: librarian (all books) and member (available books)
 */
const getAllBooks = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      category,
    } = req.query;

    // Validate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    if (isNaN(pageNum) || pageNum < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page must be a positive number.',
      });
    }

    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be between 1 and 100.',
      });
    }

    const offset = (pageNum - 1) * limitNum;
    const params = [];
    let paramCount = 0;
    const conditions = [];

    // Members only see available books
    if (req.user.role === 'member') {
      conditions.push(`available_quantity > 0`);
    }

    // Search filter (title or author)
    if (search && search.trim()) {
      paramCount++;
      conditions.push(
        `(title ILIKE $${paramCount} OR author ILIKE $${paramCount})`
      );
      params.push(`%${search.trim()}%`);
    }

    // Category filter
    if (category && category.trim()) {
      paramCount++;
      conditions.push(`category ILIKE $${paramCount}`);
      params.push(`%${category.trim()}%`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count query
    const countResult = await query(
      `SELECT COUNT(*) FROM books ${whereClause}`,
      params
    );

    const totalItems = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalItems / limitNum);

    // Data query
    paramCount++;
    params.push(limitNum);
    paramCount++;
    params.push(offset);

    const result = await query(
      `SELECT id, title, author, isbn, category, quantity, available_quantity, created_at
       FROM books
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramCount - 1} OFFSET $${paramCount}`,
      params
    );

    return res.status(200).json({
      success: true,
      message: 'Books fetched successfully.',
      data: {
        books: result.rows,
        pagination: {
          totalItems,
          totalPages,
          currentPage: pageNum,
          limit: limitNum,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1,
        },
      },
    });
  } catch (err) {
    console.error('Get all books error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

/**
 * GET /api/books/:id
 * Get a single book by ID
 * Accessible by: librarian only
 */
const getBookById = async (req, res) => {
  try {
    const bookId = parseInt(req.params.id);

    if (isNaN(bookId) || bookId < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID.',
      });
    }

    const result = await query(
      `SELECT id, title, author, isbn, category, quantity, available_quantity, created_at, updated_at
       FROM books WHERE id = $1`,
      [bookId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Book not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Book fetched successfully.',
      data: { book: result.rows[0] },
    });
  } catch (err) {
    console.error('Get book by id error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

/**
 * POST /api/books
 * Add a new book
 * Accessible by: librarian only
 */
const createBook = async (req, res) => {
  try {
    const { title, author, isbn, category, quantity } = req.body;

    // Check for duplicate ISBN
    const existing = await query('SELECT id FROM books WHERE isbn = $1', [isbn]);

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'A book with this ISBN already exists.',
      });
    }

    const result = await query(
      `INSERT INTO books (title, author, isbn, category, quantity, available_quantity)
       VALUES ($1, $2, $3, $4, $5, $5)
       RETURNING id, title, author, isbn, category, quantity, available_quantity, created_at`,
      [title, author, isbn, category, quantity]
    );

    return res.status(201).json({
      success: true,
      message: 'Book added successfully.',
      data: { book: result.rows[0] },
    });
  } catch (err) {
    console.error('Create book error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

/**
 * PUT /api/books/:id
 * Update a book
 * Accessible by: librarian only
 */
const updateBook = async (req, res) => {
  try {
    const bookId = parseInt(req.params.id);

    if (isNaN(bookId) || bookId < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID.',
      });
    }

    // Fetch current book
    const current = await query('SELECT * FROM books WHERE id = $1', [bookId]);

    if (current.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Book not found.',
      });
    }

    const book = current.rows[0];
    const { title, author, isbn, category, quantity } = req.body;

    // If ISBN is being changed, check it's not taken by another book
    if (isbn && isbn !== book.isbn) {
      const isbnCheck = await query(
        'SELECT id FROM books WHERE isbn = $1 AND id != $2',
        [isbn, bookId]
      );
      if (isbnCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'A book with this ISBN already exists.',
        });
      }
    }

    // If quantity is being updated, adjust available_quantity accordingly
    let newAvailableQuantity = book.available_quantity;
    if (quantity !== undefined) {
      const borrowedCount = book.quantity - book.available_quantity;
      newAvailableQuantity = Math.max(0, quantity - borrowedCount);
    }

    const updatedTitle = title ?? book.title;
    const updatedAuthor = author ?? book.author;
    const updatedIsbn = isbn ?? book.isbn;
    const updatedCategory = category ?? book.category;
    const updatedQuantity = quantity ?? book.quantity;

    const result = await query(
      `UPDATE books
       SET title = $1, author = $2, isbn = $3, category = $4,
           quantity = $5, available_quantity = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING id, title, author, isbn, category, quantity, available_quantity, updated_at`,
      [
        updatedTitle,
        updatedAuthor,
        updatedIsbn,
        updatedCategory,
        updatedQuantity,
        newAvailableQuantity,
        bookId,
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Book updated successfully.',
      data: { book: result.rows[0] },
    });
  } catch (err) {
    console.error('Update book error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

/**
 * DELETE /api/books/:id
 * Delete a book
 * Accessible by: librarian only
 */
const deleteBook = async (req, res) => {
  try {
    const bookId = parseInt(req.params.id);

    if (isNaN(bookId) || bookId < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID.',
      });
    }

    // Check if book exists
    const book = await query('SELECT id FROM books WHERE id = $1', [bookId]);

    if (book.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Book not found.',
      });
    }

    // Check if book is currently borrowed by someone
    const activeBorrows = await query(
      `SELECT COUNT(*) FROM borrowings WHERE book_id = $1 AND returned_at IS NULL`,
      [bookId]
    );

    if (parseInt(activeBorrows.rows[0].count) > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete book that is currently borrowed by members.',
      });
    }

    await query('DELETE FROM books WHERE id = $1', [bookId]);

    return res.status(200).json({
      success: true,
      message: 'Book deleted successfully.',
    });
  } catch (err) {
    console.error('Delete book error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

/**
 * POST /api/books/:id/borrow
 * Borrow a book
 * Accessible by: member only
 */
const borrowBook = async (req, res) => {
  try {
    const bookId = parseInt(req.params.id);
    const userId = req.user.id;

    if (isNaN(bookId) || bookId < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID.',
      });
    }

    // Fetch book
    const bookResult = await query('SELECT * FROM books WHERE id = $1', [bookId]);

    if (bookResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Book not found.',
      });
    }

    const book = bookResult.rows[0];

    // Check availability
    if (book.available_quantity <= 0) {
      return res.status(409).json({
        success: false,
        message: 'Book is currently unavailable.',
      });
    }

    // Check if member already has this book borrowed
    const alreadyBorrowed = await query(
      `SELECT id FROM borrowings
       WHERE user_id = $1 AND book_id = $2 AND returned_at IS NULL`,
      [userId, bookId]
    );

    if (alreadyBorrowed.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'You have already borrowed this book. Return it before borrowing again.',
      });
    }

    // Create borrowing record and decrement available_quantity (atomic)
    const dbClient = await pool.connect();

    try {
      await dbClient.query('BEGIN');

      const borrowResult = await dbClient.query(
        `INSERT INTO borrowings (user_id, book_id)
         VALUES ($1, $2)
         RETURNING id, user_id, book_id, borrowed_at`,
        [userId, bookId]
      );

      await dbClient.query(
        `UPDATE books SET available_quantity = available_quantity - 1, updated_at = NOW()
         WHERE id = $1`,
        [bookId]
      );

      await dbClient.query('COMMIT');

      const borrowing = borrowResult.rows[0];

      return res.status(200).json({
        success: true,
        message: 'Book borrowed successfully.',
        data: {
          borrowing: {
            id: borrowing.id,
            bookId: borrowing.book_id,
            bookTitle: book.title,
            borrowedAt: borrowing.borrowed_at,
          },
        },
      });
    } catch (err) {
      await dbClient.query('ROLLBACK');
      throw err;
    } finally {
      dbClient.release();
    }
  } catch (err) {
    console.error('Borrow book error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

/**
 * POST /api/books/:id/return
 * Return a borrowed book
 * Accessible by: member only
 */
const returnBook = async (req, res) => {
  try {
    const bookId = parseInt(req.params.id);
    const userId = req.user.id;

    if (isNaN(bookId) || bookId < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID.',
      });
    }

    // Check if book exists
    const bookResult = await query('SELECT * FROM books WHERE id = $1', [bookId]);

    if (bookResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Book not found.',
      });
    }

    // Check if this member has this book borrowed
    const borrowing = await query(
      `SELECT id FROM borrowings
       WHERE user_id = $1 AND book_id = $2 AND returned_at IS NULL`,
      [userId, bookId]
    );

    if (borrowing.rows.length === 0) {
      return res.status(409).json({
        success: false,
        message: 'You have not borrowed this book.',
      });
    }

    // Return book (atomic)
    const dbClient = await pool.connect();

    try {
      await dbClient.query('BEGIN');

      await dbClient.query(
        `UPDATE borrowings SET returned_at = NOW()
         WHERE id = $1`,
        [borrowing.rows[0].id]
      );

      await dbClient.query(
        `UPDATE books SET available_quantity = available_quantity + 1, updated_at = NOW()
         WHERE id = $1`,
        [bookId]
      );

      await dbClient.query('COMMIT');

      return res.status(200).json({
        success: true,
        message: 'Book returned successfully.',
        data: {
          bookId,
          bookTitle: bookResult.rows[0].title,
          returnedAt: new Date(),
        },
      });
    } catch (err) {
      await dbClient.query('ROLLBACK');
      throw err;
    } finally {
      dbClient.release();
    }
  } catch (err) {
    console.error('Return book error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

module.exports = {
  getAllBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  borrowBook,
  returnBook,
};
