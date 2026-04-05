require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./pool');

async function init() {
  const client = await pool.connect();
  try {
    // Run schema
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schema);
    console.log('Schema created successfully.');

    // Seed users with properly hashed passwords
    const hash = await bcrypt.hash('password123', 10);
    await client.query(`
      INSERT INTO users (name, email, password, role) VALUES
        ('Admin User',   'admin@example.com',   $1, 'admin'),
        ('Analyst User', 'analyst@example.com', $1, 'analyst'),
        ('Viewer User',  'viewer@example.com',  $1, 'viewer')
      ON CONFLICT (email) DO NOTHING
    `, [hash]);

    // Seed financial records
    const adminResult = await client.query(
      `SELECT id FROM users WHERE email = 'admin@example.com'`
    );
    if (adminResult.rows.length > 0) {
      const adminId = adminResult.rows[0].id;
      await client.query(`
        INSERT INTO financial_records (user_id, amount, type, category, date, description) VALUES
          ($1, 5000.00, 'income',  'Salary',        '2026-03-01', 'March salary'),
          ($1, 1200.00, 'expense', 'Rent',          '2026-03-02', 'Monthly rent'),
          ($1,  150.00, 'expense', 'Utilities',     '2026-03-05', 'Electric and water'),
          ($1,  300.00, 'expense', 'Groceries',     '2026-03-07', 'Weekly groceries'),
          ($1, 2000.00, 'income',  'Freelance',     '2026-03-10', 'Web project payment'),
          ($1,   80.00, 'expense', 'Entertainment', '2026-03-12', 'Movie and dinner'),
          ($1,  500.00, 'expense', 'Healthcare',    '2026-03-15', 'Insurance premium'),
          ($1, 5000.00, 'income',  'Salary',        '2026-04-01', 'April salary'),
          ($1,  250.00, 'expense', 'Groceries',     '2026-04-03', 'Weekly groceries'),
          ($1, 1200.00, 'expense', 'Rent',          '2026-04-02', 'Monthly rent')
      `, [adminId]);
    }

    console.log('Seed data inserted successfully.');
  } catch (err) {
    console.error('Database init failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

init();
