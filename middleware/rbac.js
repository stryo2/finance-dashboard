// Role hierarchy: admin > analyst > viewer
const ROLE_LEVELS = { viewer: 1, analyst: 2, admin: 3 };

// Require a minimum role level
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `This action requires one of: ${allowedRoles.join(', ')}`
      });
    }
    next();
  };
}

// Convenience shortcuts
const adminOnly = requireRole('admin');
const analystOrAbove = requireRole('analyst', 'admin');
const anyRole = requireRole('viewer', 'analyst', 'admin');

module.exports = { requireRole, adminOnly, analystOrAbove, anyRole };
