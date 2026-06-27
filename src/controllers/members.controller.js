const { query } = require('../config/db');

/**
 * GET /api/members
 * Get all members with pagination
 * Accessible by: librarian only
 */
const getAllMembers = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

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

    // Count
    const countResult = await query(
      "SELECT COUNT(*) FROM users WHERE role = 'member'"
    );
    const totalItems = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalItems / limitNum);

    // Data
    const result = await query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.created_at,
         COUNT(b.id) FILTER (WHERE b.returned_at IS NULL) AS active_borrows,
         COUNT(b.id) AS total_borrows
       FROM users u
       LEFT JOIN borrowings b ON b.user_id = u.id
       WHERE u.role = 'member'
       GROUP BY u.id
       ORDER BY u.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limitNum, offset]
    );

    return res.status(200).json({
      success: true,
      message: 'Members fetched successfully.',
      data: {
        members: result.rows,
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
    console.error('Get all members error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

/**
 * DELETE /api/members/:id
 * Delete a member
 * Accessible by: librarian only
 */
const deleteMember = async (req, res) => {
  try {
    const memberId = parseInt(req.params.id);

    if (isNaN(memberId) || memberId < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid member ID.',
      });
    }

    // Check member exists and is not a librarian
    const member = await query(
      "SELECT id, role FROM users WHERE id = $1",
      [memberId]
    );

    if (member.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Member not found.',
      });
    }

    if (member.rows[0].role !== 'member') {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete a librarian account.',
      });
    }

    // Check for active borrows
    const activeBorrows = await query(
      `SELECT COUNT(*) FROM borrowings WHERE user_id = $1 AND returned_at IS NULL`,
      [memberId]
    );

    if (parseInt(activeBorrows.rows[0].count) > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete member with active borrowed books. They must return all books first.',
      });
    }

    await query('DELETE FROM users WHERE id = $1', [memberId]);

    return res.status(200).json({
      success: true,
      message: 'Member deleted successfully.',
    });
  } catch (err) {
    console.error('Delete member error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

/**
 * GET /api/members/me/books
 * Get currently logged-in member's borrowed books
 * Accessible by: member only
 */
const getMyBooks = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    if (isNaN(pageNum) || pageNum < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page must be a positive number.',
      });
    }

    const offset = (pageNum - 1) * limitNum;
    const params = [userId];
    let paramCount = 1;
    let statusCondition = '';

    // Filter by status: active | returned
    if (status === 'active') {
      statusCondition = 'AND br.returned_at IS NULL';
    } else if (status === 'returned') {
      statusCondition = 'AND br.returned_at IS NOT NULL';
    }

    const countResult = await query(
      `SELECT COUNT(*) FROM borrowings br WHERE br.user_id = $1 ${statusCondition}`,
      params
    );

    const totalItems = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalItems / limitNum);

    paramCount++;
    params.push(limitNum);
    paramCount++;
    params.push(offset);

    const result = await query(
      `SELECT
         br.id AS borrow_id,
         bk.id AS book_id,
         bk.title,
         bk.author,
         bk.isbn,
         bk.category,
         br.borrowed_at,
         br.returned_at,
         CASE WHEN br.returned_at IS NULL THEN 'active' ELSE 'returned' END AS status
       FROM borrowings br
       JOIN books bk ON br.book_id = bk.id
       WHERE br.user_id = $1 ${statusCondition}
       ORDER BY br.borrowed_at DESC
       LIMIT $2 OFFSET $3`,
      params
    );

    return res.status(200).json({
      success: true,
      message: 'Borrowed books fetched successfully.',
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
    console.error('Get my books error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
};

module.exports = { getAllMembers, deleteMember, getMyBooks };
