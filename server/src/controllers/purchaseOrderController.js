const asyncHandler = require('../utils/asyncHandler');
const PurchaseOrder = require('../models/PurchaseOrder');
const {
  createPurchaseOrder,
  placePurchaseOrder,
  receivePurchaseOrder,
  cancelPurchaseOrder
} = require('../services/purchaseOrderService');
const AppError = require('../utils/AppError');
const { validatePageLimit, buildSort, sanitizeSearch, isValidObjectId } = require('../utils/validators');

const getPurchaseOrders = asyncHandler(async (req, res) => {
  const { page, limit, status, supplier, warehouse, startDate, endDate, search, sortBy } = req.query;
  const { page: p, limit: l } = validatePageLimit(page, limit);

  const query = {};

  if (status) query.status = status;
  if (supplier && isValidObjectId(supplier)) query.supplier = supplier;
  if (warehouse && isValidObjectId(warehouse)) query.warehouse = warehouse;

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  if (search) {
    query.purchaseOrderNumber = { $regex: sanitizeSearch(search), $options: 'i' };
  }

  const sort = buildSort(sortBy, ['purchaseOrderNumber', 'status', 'createdAt', 'orderedAt']);

  const [orders, total] = await Promise.all([
    PurchaseOrder.find(query)
      .populate('supplier', 'name email')
      .populate('warehouse', 'name code')
      .populate('createdBy', 'name')
      .populate('items.product', 'name sku')
      .sort(sort)
      .skip((p - 1) * l)
      .limit(l)
      .lean(),
    PurchaseOrder.countDocuments(query)
  ]);

  const ordersWithTotals = orders.map(order => ({
    ...order,
    itemCount: order.items.length,
    totalValue: order.items.reduce((sum, item) => sum + item.orderedQuantity * item.unitCost, 0),
    totalReceived: order.items.reduce((sum, item) => sum + item.receivedQuantity, 0)
  }));

  res.json({
    purchaseOrders: ordersWithTotals,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l)
    }
  });
});

const createPurchaseOrderController = asyncHandler(async (req, res) => {
  const { supplier, warehouse, items, notes } = req.body;

  const purchaseOrder = await createPurchaseOrder({ supplier, warehouse, items, notes }, req.user._id);

  res.status(201).json({
    message: 'Purchase order created',
    purchaseOrder
  });
});

const getPurchaseOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid purchase order ID', 400);
  }

  const purchaseOrder = await PurchaseOrder.findById(id)
    .populate('supplier', 'name email phone address city')
    .populate('warehouse', 'name code address city state')
    .populate('createdBy', 'name')
    .populate('items.product', 'name sku');

  if (!purchaseOrder) {
    throw new AppError('Purchase order not found', 404);
  }

  const itemsWithRemaining = purchaseOrder.items.map(item => ({
    ...item.toObject(),
    remainingQuantity: item.orderedQuantity - item.receivedQuantity
  }));

  res.json({
    purchaseOrder: {
      ...purchaseOrder.toObject(),
      items: itemsWithRemaining,
      totalValue: itemsWithRemaining.reduce((sum, item) => sum + item.orderedQuantity * item.unitCost, 0)
    }
  });
});

const updatePurchaseOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { supplier, warehouse, items, notes } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid purchase order ID', 400);
  }

  const purchaseOrder = await PurchaseOrder.findById(id);
  if (!purchaseOrder) {
    throw new AppError('Purchase order not found', 404);
  }

  if (purchaseOrder.status !== 'DRAFT') {
    throw new AppError('Only draft orders can be updated', 400);
  }

  if (supplier || warehouse || items) {
    const Product = require('../models/Product');
    const Supplier = require('../models/Supplier');
    const Warehouse = require('../models/Warehouse');

    if (supplier) {
      if (!isValidObjectId(supplier)) throw new AppError('Invalid supplier ID', 400);
      const s = await Supplier.findById(supplier);
      if (!s || !s.isActive) throw new AppError('Supplier not found or inactive', 404);
      purchaseOrder.supplier = supplier;
    }

    if (warehouse) {
      if (!isValidObjectId(warehouse)) throw new AppError('Invalid warehouse ID', 400);
      const w = await Warehouse.findById(warehouse);
      if (!w || !w.isActive) throw new AppError('Warehouse not found or inactive', 404);
      purchaseOrder.warehouse = warehouse;
    }

    if (items) {
      const productIds = items.map(item => item.product);
      const uniqueProductIds = [...new Set(productIds)];
      if (productIds.length !== uniqueProductIds.length) {
        throw new AppError('Duplicate products in purchase order', 400);
      }

      const products = await Product.find({ _id: { $in: uniqueProductIds }, isActive: true });
      if (products.length !== uniqueProductIds.length) {
        throw new AppError('One or more products not found or inactive', 404);
      }

      for (const item of items) {
        if (item.orderedQuantity < 1) throw new AppError('Ordered quantity must be positive', 400);
        if (item.unitCost < 0) throw new AppError('Unit cost cannot be negative', 400);
      }

      purchaseOrder.items = items;
    }
  }

  if (notes !== undefined) purchaseOrder.notes = notes;

  await purchaseOrder.save();

  res.json({ purchaseOrder });
});

const placeOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid purchase order ID', 400);
  }

  const purchaseOrder = await placePurchaseOrder(id, req.user._id);

  res.json({ message: 'Purchase order placed', purchaseOrder });
});

const receiveOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { items } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid purchase order ID', 400);
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new AppError('At least one item must be received', 400);
  }

  for (const item of items) {
    if (!item.product || !item.quantity) {
      throw new AppError('Each receive item must have product and quantity', 400);
    }
    if (!isValidObjectId(item.product)) {
      throw new AppError('Invalid product ID in receive items', 400);
    }
  }

  const purchaseOrder = await receivePurchaseOrder(id, items, req.user._id);

  res.json({ message: 'Stock received', purchaseOrder });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid purchase order ID', 400);
  }

  const purchaseOrder = await cancelPurchaseOrder(id, req.user._id);

  res.json({ message: 'Purchase order cancelled', purchaseOrder });
});

module.exports = {
  getPurchaseOrders,
  createPurchaseOrder: createPurchaseOrderController,
  getPurchaseOrder,
  updatePurchaseOrder,
  placeOrder,
  receiveOrder,
  cancelOrder
};
