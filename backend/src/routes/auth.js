const express = require('express');
const router = express.Router();
const { login, studentLogin, getMe } = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');

router.post('/login', login);
router.post('/student-login', studentLogin);
router.get('/me', authenticate, getMe);

module.exports = router;
