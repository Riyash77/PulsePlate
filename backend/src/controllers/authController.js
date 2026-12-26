const pool = require('../db/pool');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const signIn = async (req, res, studentPortal) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const address = email.toLowerCase().trim();
    const result = studentPortal
      ? await pool.query(
        `SELECT u.id, u.password_hash, u.role, u.name, u.phone, s.portal_email AS email, s.local_test
         FROM students s JOIN users u ON u.id = s.user_id
         WHERE (s.portal_email = $1 OR s.roll_number = $2) AND s.portal_email IS NOT NULL
           AND u.role = 'STUDENT' AND u.is_active`, [address, address.toUpperCase()])
      : await pool.query(
        `SELECT u.id, u.password_hash, u.role, u.name, u.phone,
                COALESCE(u.driver_account, u.email) AS email,
                (u.driver_code IS NOT NULL AND u.driver_local_test) AS local_test
         FROM users u WHERE u.role <> 'STUDENT' AND u.is_active AND
          ((u.driver_code IS NULL AND u.email = $1) OR
           (u.role = 'DRIVER' AND (u.driver_account = $1 OR u.driver_code = $2)
            AND EXISTS (SELECT 1 FROM drivers d WHERE d.user_id = u.id AND d.is_active)))`,
        [address, address.toUpperCase()]);

    if (result.rows.length !== 1) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    if (user.local_test && (process.env.NODE_ENV === 'production' ||
        !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
        req.headers['x-forwarded-for'])) {
      return res.status(403).json({ error: 'Test accounts are available only on localhost' });
    }
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Get additional info based on role
    let additionalInfo = {};
    if (user.role === 'DRIVER') {
      const driverResult = await pool.query(
        'SELECT d.*, b.bus_number, b.vehicle_number FROM drivers d LEFT JOIN buses b ON d.assigned_bus_id = b.id WHERE d.user_id = $1',
        [user.id]
      );
      additionalInfo.driver = driverResult.rows[0] || null;
    } else if (user.role === 'STUDENT') {
      const studentResult = await pool.query(
        'SELECT s.*, b.bus_number FROM students s LEFT JOIN buses b ON s.selected_bus_id = b.id WHERE s.user_id = $1',
        [user.id]
      );
      additionalInfo.student = studentResult.rows[0] || null;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        phone: user.phone,
        ...additionalInfo,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

const login = (req, res) => signIn(req, res, false);
const studentLogin = (req, res) => signIn(req, res, true);

const getMe = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, COALESCE(s.portal_email, u.driver_account, u.email) AS email, u.role, u.name, u.phone, u.created_at
       FROM users u LEFT JOIN students s ON s.user_id = u.id WHERE u.id = $1 AND u.is_active`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { login, studentLogin, getMe };
