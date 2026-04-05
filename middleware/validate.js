// Generic validation middleware factory
function validate(schema) {
  return (req, res, next) => {
    const errors = [];
    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`);
        continue;
      }

      if (value === undefined || value === null) continue;

      if (rules.type === 'number' && (typeof value !== 'number' || isNaN(value))) {
        errors.push(`${field} must be a number`);
      }
      if (rules.type === 'string' && typeof value !== 'string') {
        errors.push(`${field} must be a string`);
      }
      if (rules.enum && !rules.enum.includes(value)) {
        errors.push(`${field} must be one of: ${rules.enum.join(', ')}`);
      }
      if (rules.minLength && typeof value === 'string' && value.length < rules.minLength) {
        errors.push(`${field} must be at least ${rules.minLength} characters`);
      }
      if (rules.maxLength && typeof value === 'string' && value.length > rules.maxLength) {
        errors.push(`${field} must be at most ${rules.maxLength} characters`);
      }
      if (rules.min !== undefined && typeof value === 'number' && value < rules.min) {
        errors.push(`${field} must be at least ${rules.min}`);
      }
      if (rules.pattern && typeof value === 'string' && !rules.pattern.test(value)) {
        errors.push(`${field} has an invalid format`);
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    next();
  };
}

// Reusable schemas
const recordSchema = {
  amount:      { required: true, type: 'number', min: 0.01 },
  type:        { required: true, type: 'string', enum: ['income', 'expense'] },
  category:    { required: true, type: 'string', minLength: 1, maxLength: 50 },
  date:        { required: true, type: 'string', pattern: /^\d{4}-\d{2}-\d{2}$/ },
  description: { required: false, type: 'string', maxLength: 500 },
};

const userCreateSchema = {
  name:     { required: true, type: 'string', minLength: 1, maxLength: 100 },
  email:    { required: true, type: 'string', pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { required: true, type: 'string', minLength: 6 },
  role:     { required: false, type: 'string', enum: ['viewer', 'analyst', 'admin'] },
};

const loginSchema = {
  email:    { required: true, type: 'string' },
  password: { required: true, type: 'string' },
};

module.exports = { validate, recordSchema, userCreateSchema, loginSchema };
