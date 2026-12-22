const express = require('express');
const { getProducts, createProduct, getProduct, updateProduct } = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, getProducts);
router.get('/:id', authenticate, getProduct);

router.post('/', authenticate, authorize('admin', 'manager'), createProduct);
router.patch('/:id', authenticate, authorize('admin', 'manager'), updateProduct);

module.exports = router;
