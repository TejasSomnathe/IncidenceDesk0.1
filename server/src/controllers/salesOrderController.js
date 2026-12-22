const asyncHandler = require('../utils/asyncHandler');
const SalesOrder = require('../models/SalesOrder');
const {
  createSalesOrder,
  updateDraftSalesOrder,
  confirmSalesOrder,
  fulfillSalesOrder,
  cancelSalesOrder
} = require('../services/salesOrderService');
const AppError = require('../utils/AppError');
const { validatePageLimit, buildSort, sanitizeSearch, isValidObjectId } = require('../utils/validators');

const getSalesOrders = asyncHandler(async (req, res) => {
  const { page, limit, status, warehouse, startDate, endDate, search, sortBy } = req.query;
  const { page: p, limit: l } = validatePageLimit(page, limit);

  const query = {};

  if (req.user.role === 'staff') {
    query.createdBy = req.user._id;
  }

  if (status) query.status = status;
  if (warehouse && isValidObjectId(warehouse)) query.warehouse = warehouse;

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  if (search) {
    query.$or = [
      { salesOrderNumber: { $regex: sanitizeSearch(search), $options: 'i' } },
      { customerName: { $regex: sanitizeSearch(search), $options: 'i' } },
      { customerEmail: { $regex: sanitizeSearch(search), $options: 'i' } }
    ];
  }

  const sort = buildSort(sortBy, ['salesOrderNumber', 'status', 'createdAt', 'confirmedAt', 'customerName']);

  const [orders, total] = await Promise.all([
    SalesOrder.find(query)
      .populate('warehouse', 'name code')
      .populate('createdBy', 'name')
      .populate('items.product', 'name sku')
      .sort(sort)
      .skip((p - 1) * l)
      .limit(l)
      .lean(),
    SalesOrder.countDocuments(query)
  ]);

  res.json({
    salesOrders: orders,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l)
    }
  });
});

const createSalesOrderController = asyncHandler(async (req, res) => {
  const { customerName, customerEmail, customerPhone, warehouse, items, notes } = req.body;

  const salesOrder = await createSalesOrder({ customerName, customerEmail, customerPhone, warehouse, items, notes }, req.user._id);

  res.status(201).json({
    message: 'Sales order created',
    salesOrder
  });
});

const getSalesOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid sales order ID', 400);
  }

  const salesOrder = await SalesOrder.findById(id)
    .populate('warehouse', 'name code')
    .populate('createdBy', 'name')
    .populate('items.product', 'name sku unitPrice');

  if (!salesOrder) {
    throw new AppError('Sales order not found', 404);
  }

  if (req.user.role === 'staff' && salesOrder.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Permission denied', 403);
  }

  res.json({ salesOrder });
});

const updateSalesOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { customerName, customerEmail, customerPhone, warehouse, items, notes } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid sales order ID', 400);
  }

  const salesOrder = await updateDraftSalesOrder(id, { customerName, customerEmail, customerPhone, warehouse, items, notes }, req.user._id, req.user.role);

  res.json({ message: 'Sales order updated', salesOrder });
});

const confirmOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid sales order ID', 400);
  }

  const salesOrder = await confirmSalesOrder(id, req.user._id);

  res.json({ message: 'Sales order confirmed', salesOrder });
});

const fulfillOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid sales order ID', 400);
  }

  const salesOrder = await fulfillSalesOrder(id, req.user._id);

  res.json({ message: 'Sales order fulfilled', salesOrder });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid sales order ID', 400);
  }

  const salesOrder = await cancelSalesOrder(id, req.user._id, req.user.role);

  res.json({ message: 'Sales order cancelled', salesOrder });
});

module.exports = {
  getSalesOrders,
  createSalesOrder: createSalesOrderController,
  getSalesOrder,
  updateSalesOrder,
  confirmOrder,
  fulfillOrder,
  cancelOrder
};
