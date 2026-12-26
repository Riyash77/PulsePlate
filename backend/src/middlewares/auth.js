const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
require('dotenv').config();

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  if (req.user.role === 'ADMIN') {
    try {
      const result = await pool.query("SELECT 1 FROM users WHERE id = $1 AND role = 'ADMIN' AND is_active", [req.user.id]);
      if (!result.rows.length) return res.status(401).json({ error: 'Inactive account' });
    } catch (err) {
      return next(err);
    }
  }
  next();
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
};

module.exports = { authenticate, authorize };
