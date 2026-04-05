-- Seed data: passwords are bcrypt hash of "password123"
-- Admin user
INSERT INTO users (name, email, password, role) VALUES
  ('Admin User',   'admin@example.com',   '$2a$10$X7UrE2J3G0QF5q5K5Z5Z5OJ0J0J0J0J0J0J0J0J0J0J0J0J0J0J0', 'admin'),
  ('Analyst User', 'analyst@example.com', '$2a$10$X7UrE2J3G0QF5q5K5Z5Z5OJ0J0J0J0J0J0J0J0J0J0J0J0J0J0J0', 'analyst'),
  ('Viewer User',  'viewer@example.com',  '$2a$10$X7UrE2J3G0QF5q5K5Z5Z5OJ0J0J0J0J0J0J0J0J0J0J0J0J0J0J0', 'viewer')
ON CONFLICT (email) DO NOTHING;

-- Sample financial records (assigned to admin user id=1)
INSERT INTO financial_records (user_id, amount, type, category, date, description) VALUES
  (1, 5000.00, 'income',  'Salary',        '2026-03-01', 'March salary'),
  (1, 1200.00, 'expense', 'Rent',          '2026-03-02', 'Monthly rent'),
  (1,  150.00, 'expense', 'Utilities',     '2026-03-05', 'Electric and water'),
  (1,  300.00, 'expense', 'Groceries',     '2026-03-07', 'Weekly groceries'),
  (1, 2000.00, 'income',  'Freelance',     '2026-03-10', 'Web project payment'),
  (1,   80.00, 'expense', 'Entertainment', '2026-03-12', 'Movie and dinner'),
  (1,  500.00, 'expense', 'Healthcare',    '2026-03-15', 'Insurance premium'),
  (1, 5000.00, 'income',  'Salary',        '2026-04-01', 'April salary'),
  (1,  250.00, 'expense', 'Groceries',     '2026-04-03', 'Weekly groceries'),
  (1, 1200.00, 'expense', 'Rent',          '2026-04-02', 'Monthly rent');
