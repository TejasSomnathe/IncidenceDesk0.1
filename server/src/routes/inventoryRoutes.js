const express = require('express');
const { getInventory, getInventoryById, adjustStock, getStockMovements } = require('../controllers/inventoryController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, getInventory);
router.get('/:id', authenticate, getInventoryById);
router.post('/adjustments', authenticate, authorize('admin', 'manager'), adjustStock);
router.get('/movements', authenticate, getStockMovements);

module.exports = router;
