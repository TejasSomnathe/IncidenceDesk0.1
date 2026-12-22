const express = require('express');
const { getWarehouses, createWarehouse, getWarehouse, updateWarehouse } = require('../controllers/warehouseController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, getWarehouses);
router.get('/:id', authenticate, getWarehouse);

router.post('/', authenticate, authorize('admin'), createWarehouse);
router.patch('/:id', authenticate, authorize('admin'), updateWarehouse);

module.exports = router;
