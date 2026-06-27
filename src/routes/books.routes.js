const express = require('express');
const router = express.Router();
const {
  getAllBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  borrowBook,
  returnBook,
} = require('../controllers/books.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const { validateCreateBook, validateUpdateBook } = require('../validators/book.validator');

/**
 * @route   GET /api/books
 * @desc    Get all books (librarian: all, member: only available)
 *          Supports: ?page=1&limit=10&search=gatsby&category=fiction
 * @access  Librarian + Member
 */
router.get('/', authenticate, getAllBooks);

/**
 * @route   GET /api/books/:id
 * @desc    Get book details by ID
 * @access  Librarian only
 */
router.get('/:id', authenticate, authorize('librarian'), getBookById);

/**
 * @route   POST /api/books
 * @desc    Add a new book
 * @access  Librarian only
 */
router.post('/', authenticate, authorize('librarian'), validateCreateBook, createBook);

/**
 * @route   PUT /api/books/:id
 * @desc    Update a book
 * @access  Librarian only
 */
router.put('/:id', authenticate, authorize('librarian'), validateUpdateBook, updateBook);

/**
 * @route   DELETE /api/books/:id
 * @desc    Delete a book
 * @access  Librarian only
 */
router.delete('/:id', authenticate, authorize('librarian'), deleteBook);

/**
 * @route   POST /api/books/:id/borrow
 * @desc    Borrow a book
 * @access  Member only
 */
router.post('/:id/borrow', authenticate, authorize('member'), borrowBook);

/**
 * @route   POST /api/books/:id/return
 * @desc    Return a borrowed book
 * @access  Member only
 */
router.post('/:id/return', authenticate, authorize('member'), returnBook);

module.exports = router;
