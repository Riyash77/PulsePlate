const express = require('express');
const router = express.Router();
const { getAllDrivers, getDriverById, getVerificationLogs, logVerification } = require('../controllers/driverController');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate);

router.get('/', authorize('AO', 'ADMIN', 'DRIVER'), getAllDrivers); // Drivers receive only their own record
router.use(authorize('AO', 'ADMIN'));
router.get('/verification-logs', getVerificationLogs);
router.post('/verify', logVerification);
router.get('/:id', getDriverById);

module.exports = router;
