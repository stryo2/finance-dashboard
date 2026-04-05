const express = require('express');
const pool = require('../db/pool');
const { authenticate } = require('../middleware/auth');
const { adminOnly, analystOrAbove, anyRole } = require('../middleware/rbac');
const { validate, recordSchema } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

// GET /api/records - List records with filtering, pagination, and search
// Viewers and above can read; only non-deleted records shown
router.get('/', anyRole, async (req, res) => {
  try {
    const { type, category, date_from, date_to, search, page = 1, limit = 20, sort_by = 'date', sort_order = 'DESC' } = req.query;

    const conditions = ['r.is_deleted = false'];
    const values = [];
    let idx = 1;

    if (type) {
      conditions.push(`r.type = $${idx++}`);
      values.push(type);
    }
    if (category) {
      conditions.push(`r.category ILIKE $${idx++}`);
      values.push(`%${category}%`);
    }
    if (date_from) {
      conditions.push(`r.date >= $${idx++}`);
      values.push(date_from);
    }
    if (date_to) {
      conditions.push(`r.date <= $${idx++}`);
      values.push(date_to);
    }
    if (search) {
      conditions.push(`(r.description ILIKE $${idx} OR r.category ILIKE $${idx})`);
      values.push(`%${search}%`);
      idx++;
    }

    const where = conditions.join(' AND ');

    // Validate sort
    const allowedSorts = ['date', 'amount', 'category', 'type', 'created_at'];
    const safeSort = allowedSorts.includes(sort_by) ? sort_by : 'date';
    const safeOrder = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Pagination
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (pageNum - 1) * limitNum;

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM financial_records r WHERE ${where}`, values
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT r.*, u.name as created_by
       FROM financial_records r
       JOIN users u ON r.user_id = u.id
       WHERE ${where}
       ORDER BY r.${safeSort} ${safeOrder}
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limitNum, offset]
    );

    res.json({
      records: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch records', message: err.message });
  }
});

// GET /api/records/:id - Get single record
router.get('/:id', anyRole, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, u.name as created_by
       FROM financial_records r
       JOIN users u ON r.user_id = u.id
       WHERE r.id = $1 AND r.is_deleted = false`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.json({ record: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch record', message: err.message });
  }
});

// POST /api/records - Create record (admin only)
router.post('/', adminOnly, validate(recordSchema), async (req, res) => {
  try {
    const { amount, type, category, date, description } = req.body;
    const result = await pool.query(
      `INSERT INTO financial_records (user_id, amount, type, category, date, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user.id, amount, type, category, date, description || null]
    );
    res.status(201).json({ record: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create record', message: err.message });
  }
});

// PUT /api/records/:id - Update record (admin only)
router.put('/:id', adminOnly, validate(recordSchema), async (req, res) => {
  try {
    const { amount, type, category, date, description } = req.body;
    const result = await pool.query(
      `UPDATE financial_records
       SET amount = $1, type = $2, category = $3, date = $4, description = $5, updated_at = NOW()
       WHERE id = $6 AND is_deleted = false
       RETURNING *`,
      [amount, type, category, date, description || null, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.json({ record: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update record', message: err.message });
  }
});

// DELETE /api/records/:id - Soft delete record (admin only)
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE financial_records SET is_deleted = true, updated_at = NOW()
       WHERE id = $1 AND is_deleted = false
       RETURNING id`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.json({ message: 'Record deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete record', message: err.message });
  }
});

module.exports = router;
