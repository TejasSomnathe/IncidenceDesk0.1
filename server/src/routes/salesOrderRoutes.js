const express = require('express');
const {
  getSalesOrders,
  createSalesOrder,
  getSalesOrder,
  updateSalesOrder,
  confirmOrder,
  fulfillOrder,
  cancelOrder
} = require('../controllers/salesOrderController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, getSalesOrders);
router.post('/', authenticate, authorize('admin', 'manager', 'staff'), createSalesOrder);
router.get('/:id', authenticate, getSalesOrder);
router.patch('/:id', authenticate, authorize('admin', 'manager', 'staff'), updateSalesOrder);

router.post('/:id/confirm', authenticate, authorize('admin', 'manager'), confirmOrder);
router.post('/:id/fulfill', authenticate, authorize('admin', 'manager'), fulfillOrder);
router.post('/:id/cancel', authenticate, authorize('admin', 'manager', 'staff'), cancelOrder);

module.exports = router;
