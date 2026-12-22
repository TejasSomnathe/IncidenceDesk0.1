const SalesOrder = require('../models/SalesOrder');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const { runTransaction } = require('../utils/transaction');
const { generateOrderNumber } = require('./counterService');
const { reserveStock, releaseReservation, fulfillOrder } = require('./inventoryService');
const AppError = require('../utils/AppError');
const { isValidObjectId } = require('../utils/validators');

const createSalesOrder = async (data, userId) => {
  const { customerName, customerEmail, customerPhone, warehouse, items, notes } = data;

  if (!isValidObjectId(warehouse)) {
    throw new AppError('Invalid warehouse ID', 400);
  }

  const warehouseDoc = await Warehouse.findById(warehouse);
  if (!warehouseDoc || !warehouseDoc.isActive) {
    throw new AppError('Warehouse not found or inactive', 404);
  }

  const productIds = items.map(item => item.product);
  const uniqueProductIds = [...new Set(productIds)];
  if (productIds.length !== uniqueProductIds.length) {
    throw new AppError('Duplicate products in sales order', 400);
  }

  const products = await Product.find({ _id: { $in: uniqueProductIds }, isActive: true });
  if (products.length !== uniqueProductIds.length) {
    throw new AppError('One or more products not found or inactive', 404);
  }

  const productMap = new Map(products.map(p => [p._id.toString(), p]));

  let subtotal = 0;
  const orderItems = [];

  for (const item of items) {
    const product = productMap.get(item.product);
    if (item.quantity < 1) {
      throw new AppError('Quantity must be positive', 400);
    }
    const unitPrice = product.unitPrice;
    orderItems.push({
      product: item.product,
      quantity: item.quantity,
      unitPrice
    });
    subtotal += unitPrice * item.quantity;
  }

  const salesOrderNumber = await generateOrderNumber('SO');

  const salesOrder = await SalesOrder.create({
    salesOrderNumber,
    customerName,
    customerEmail,
    customerPhone,
    warehouse,
    items: orderItems,
    subtotal,
    notes,
    createdBy: userId,
    status: 'DRAFT'
  });

  return salesOrder;
};

const updateDraftSalesOrder = async (id, data, userId, userRole) => {
  const salesOrder = await SalesOrder.findById(id);
  if (!salesOrder) {
    throw new AppError('Sales order not found', 404);
  }

  if (salesOrder.status !== 'DRAFT') {
    throw new AppError('Only draft orders can be edited', 400);
  }

  if (userRole === 'staff' && salesOrder.createdBy.toString() !== userId) {
    throw new AppError('Cannot edit another user\'s draft', 403);
  }

  const { customerName, customerEmail, customerPhone, warehouse, items, notes } = data;

  if (warehouse) {
    if (!isValidObjectId(warehouse)) {
      throw new AppError('Invalid warehouse ID', 400);
    }
    const warehouseDoc = await Warehouse.findById(warehouse);
    if (!warehouseDoc || !warehouseDoc.isActive) {
      throw new AppError('Warehouse not found or inactive', 404);
    }
    salesOrder.warehouse = warehouse;
  }

  if (items) {
    const productIds = items.map(item => item.product);
    const uniqueProductIds = [...new Set(productIds)];
    if (productIds.length !== uniqueProductIds.length) {
      throw new AppError('Duplicate products in sales order', 400);
    }

    const products = await Product.find({ _id: { $in: uniqueProductIds }, isActive: true });
    if (products.length !== uniqueProductIds.length) {
      throw new AppError('One or more products not found or inactive', 404);
    }

    const productMap = new Map(products.map(p => [p._id.toString(), p]));

    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const product = productMap.get(item.product);
      if (item.quantity < 1) {
        throw new AppError('Quantity must be positive', 400);
      }
      const unitPrice = product.unitPrice;
      orderItems.push({
        product: item.product,
        quantity: item.quantity,
        unitPrice
      });
      subtotal += unitPrice * item.quantity;
    }

    salesOrder.items = orderItems;
    salesOrder.subtotal = subtotal;
  }

  if (customerName) salesOrder.customerName = customerName;
  if (customerEmail) salesOrder.customerEmail = customerEmail;
  if (customerPhone !== undefined) salesOrder.customerPhone = customerPhone;
  if (notes !== undefined) salesOrder.notes = notes;

  await salesOrder.save();

  return salesOrder;
};

const confirmSalesOrder = async (id, userId) => {
  return runTransaction(async (session) => {
    const salesOrder = await SalesOrder.findById(id).session(session);
    if (!salesOrder) {
      throw new AppError('Sales order not found', 404);
    }

    if (salesOrder.status !== 'DRAFT') {
      throw new AppError('Only draft orders can be confirmed', 400);
    }

    for (const item of salesOrder.items) {
      await reserveStock(
        session,
        salesOrder.warehouse,
        item.product,
        item.quantity,
        salesOrder._id,
        userId,
        `Reserved for sales order ${salesOrder.salesOrderNumber}`
      );
    }

    salesOrder.status = 'CONFIRMED';
    salesOrder.confirmedAt = new Date();
    await salesOrder.save({ session });

    return salesOrder;
  });
};

const fulfillSalesOrder = async (id, userId) => {
  return runTransaction(async (session) => {
    const salesOrder = await SalesOrder.findById(id).session(session);
    if (!salesOrder) {
      throw new AppError('Sales order not found', 404);
    }

    if (salesOrder.status !== 'CONFIRMED') {
      throw new AppError('Only confirmed orders can be fulfilled', 400);
    }

    for (const item of salesOrder.items) {
      await fulfillOrder(
        session,
        salesOrder.warehouse,
        item.product,
        item.quantity,
        salesOrder._id,
        userId,
        `Fulfilled sales order ${salesOrder.salesOrderNumber}`
      );
    }

    salesOrder.status = 'FULFILLED';
    salesOrder.fulfilledAt = new Date();
    await salesOrder.save({ session });

    return salesOrder;
  });
};

const cancelSalesOrder = async (id, userId, userRole) => {
  const salesOrder = await SalesOrder.findById(id);
  if (!salesOrder) {
    throw new AppError('Sales order not found', 404);
  }

  if (!['DRAFT', 'CONFIRMED'].includes(salesOrder.status)) {
    throw new AppError('Cannot cancel order in current status', 400);
  }

  if (userRole === 'staff') {
    if (salesOrder.createdBy.toString() !== userId) {
      throw new AppError('Cannot cancel another user\'s order', 403);
    }
    if (salesOrder.status !== 'DRAFT') {
      throw new AppError('Staff can only cancel draft orders', 403);
    }
  }

  if (salesOrder.status === 'DRAFT') {
    salesOrder.status = 'CANCELLED';
    salesOrder.cancelledAt = new Date();
    await salesOrder.save();
    return salesOrder;
  }

  return runTransaction(async (session) => {
    const so = await SalesOrder.findById(id).session(session);
    for (const item of so.items) {
      await releaseReservation(
        session,
        so.warehouse,
        item.product,
        item.quantity,
        so._id,
        userId,
        `Released reservation from cancellation`
      );
    }
    so.status = 'CANCELLED';
    so.cancelledAt = new Date();
    await so.save({ session });
    return so;
  });
};

module.exports = {
  createSalesOrder,
  updateDraftSalesOrder,
  confirmSalesOrder,
  fulfillSalesOrder,
  cancelSalesOrder
};
