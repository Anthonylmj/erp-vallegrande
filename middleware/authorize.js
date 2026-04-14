/**
 * Middleware to verify user has required role(s)
 * Must be used AFTER authenticate middleware
 * @param {string|string[]} requiredRole - Role or array of roles allowed
 * @returns {Function} Express middleware function
 */
const authorize = (requiredRole) => {
  return (req, res, next) => {
    try {
      // req.user should exist (set by authenticate middleware)
      if (!req.user) {
        return res.status(401).json({ error: 'Please login first' });
      }

      // Convert single role to array for uniform handling
      const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

      // Check if user's role is in allowed roles
      if (!allowedRoles.includes(req.user.rol)) {
        return res.status(403).json({
          error: 'Access denied - insufficient permissions',
          userRole: req.user.rol,
          requiredRoles: allowedRoles
        });
      }

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      res.status(500).json({ error: 'Authorization error' });
    }
  };
};

module.exports = authorize;
