const express = require('express');
const pool = require('../db/pool');
const { authenticate } = require('../middleware/auth');
const { analystOrAbove } = require('../middleware/rbac');

const router = express.Router();
router.use(authenticate);
router.use(analystOrAbove);

// GET /api/dashboard/summary - Overall financial summary
router.get('/summary', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
        COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 0) AS net_balance,
        COUNT(*) AS total_records
      FROM financial_records
      WHERE is_deleted = false
    `);

    const row = result.rows[0];
    res.json({
      total_income:  parseFloat(row.total_income),
      total_expenses: parseFloat(row.total_expenses),
      net_balance:   parseFloat(row.net_balance),
      total_records: parseInt(row.total_records),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch summary', message: err.message });
  }
});

// GET /api/dashboard/category-breakdown - Totals per category
router.get('/category-breakdown', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT category, type,
        SUM(amount) AS total,
        COUNT(*) AS count
      FROM financial_records
      WHERE is_deleted = false
      GROUP BY category, type
      ORDER BY total DESC
    `);
    res.json({ breakdown: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch breakdown', message: err.message });
  }
});

// GET /api/dashboard/monthly-trends - Monthly income vs expense
router.get('/monthly-trends', async (req, res) => {
  try {
    const { months = 6 } = req.query;
    const result = await pool.query(`
      SELECT
        TO_CHAR(date, 'YYYY-MM') AS month,
        COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expenses
      FROM financial_records
      WHERE is_deleted = false
        AND date >= (CURRENT_DATE - ($1 || ' months')::INTERVAL)
      GROUP BY TO_CHAR(date, 'YYYY-MM')
      ORDER BY month ASC
    `, [parseInt(months)]);

    res.json({
      trends: result.rows.map(r => ({
        month: r.month,
        income: parseFloat(r.income),
        expenses: parseFloat(r.expenses),
        net: parseFloat(r.income) - parseFloat(r.expenses),
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch trends', message: err.message });
  }
});

// GET /api/dashboard/recent-activity - Last N records
router.get('/recent-activity', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const result = await pool.query(`
      SELECT r.*, u.name as created_by
      FROM financial_records r
      JOIN users u ON r.user_id = u.id
      WHERE r.is_deleted = false
      ORDER BY r.created_at DESC
      LIMIT $1
    `, [Math.min(50, Math.max(1, parseInt(limit)))]);

    res.json({ records: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch activity', message: err.message });
  }
});

// GET /api/dashboard/top-categories - Top expense/income categories
router.get('/top-categories', async (req, res) => {
  try {
    const { type = 'expense', limit = 5 } = req.query;
    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ error: 'Type must be income or expense' });
    }

    const result = await pool.query(`
      SELECT category, SUM(amount) AS total, COUNT(*) AS count
      FROM financial_records
      WHERE is_deleted = false AND type = $1
      GROUP BY category
      ORDER BY total DESC
      LIMIT $2
    `, [type, Math.min(20, Math.max(1, parseInt(limit)))]);

    res.json({ categories: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories', message: err.message });
  }
});

module.exports = router;
