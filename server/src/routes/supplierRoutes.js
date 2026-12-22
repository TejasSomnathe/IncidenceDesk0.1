const express = require('express');
const { getSuppliers, createSupplier, getSupplier, updateSupplier } = require('../controllers/supplierController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, getSuppliers);
router.get('/:id', authenticate, getSupplier);

router.post('/', authenticate, authorize('admin', 'manager'), createSupplier);
router.patch('/:id', authenticate, authorize('admin', 'manager'), updateSupplier);

module.exports = router;
