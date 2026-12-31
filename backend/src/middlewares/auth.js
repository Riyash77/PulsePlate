const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
require('dotenv').config();

const isActive = async (user) => {
  const result = await pool.query('SELECT 1 FROM users WHERE id = $1 AND role = $2 AND is_active', [user.id, user.role]);
  return result.rows.length > 0;
};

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
  try {
    if (!await isActive(req.user)) return res.status(401).json({ error: 'Inactive account' });
  } catch (err) {
    return next(err);
  }
  next();
};

const authenticateSocket = async (socket, next) => {
  try {
    const user = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
    if (!await isActive(user)) throw new Error('Inactive account');
    socket.join(`user:${user.id}`);
    if (['AO', 'ADMIN'].includes(user.role)) socket.join('staff');
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
};

module.exports = { authenticate, authenticateSocket, authorize };