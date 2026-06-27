const express = require('express');
const router = express.Router();
const { getAllMembers, deleteMember, getMyBooks } = require('../controllers/members.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

/**
 * @route   GET /api/members/me/books
 * @desc    Get the authenticated member's borrowed books
 *          Supports: ?page=1&limit=10&status=active|returned
 * @access  Member only
 *
 * NOTE: This route MUST be defined BEFORE /:id routes to avoid
 *       "me" being treated as a numeric ID
 */
router.get('/me/books', authenticate, authorize('member'), getMyBooks);

/**
 * @route   GET /api/members
 * @desc    Get all members with pagination
 * @access  Librarian only
 */
router.get('/', authenticate, authorize('librarian'), getAllMembers);

/**
 * @route   DELETE /api/members/:id
 * @desc    Delete a member by ID
 * @access  Librarian only
 */
router.delete('/:id', authenticate, authorize('librarian'), deleteMember);

module.exports = router;
