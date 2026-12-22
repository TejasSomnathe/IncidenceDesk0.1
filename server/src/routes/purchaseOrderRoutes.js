const express = require('express');
const {
  getPurchaseOrders,
  createPurchaseOrder,
  getPurchaseOrder,
  updatePurchaseOrder,
  placeOrder,
  receiveOrder,
  cancelOrder
} = require('../controllers/purchaseOrderController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, getPurchaseOrders);
router.post('/', authenticate, authorize('admin', 'manager'), createPurchaseOrder);
router.get('/:id', authenticate, getPurchaseOrder);
router.patch('/:id', authenticate, authorize('admin', 'manager'), updatePurchaseOrder);

router.post('/:id/place', authenticate, authorize('admin', 'manager'), placeOrder);
router.post('/:id/receive', authenticate, authorize('admin', 'manager'), receiveOrder);
router.post('/:id/cancel', authenticate, authorize('admin', 'manager'), cancelOrder);

module.exports = router;
