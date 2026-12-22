const express = require('express');
const { getDashboard } = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/summary', authenticate, getDashboard);

module.exports = router;
