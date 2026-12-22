const PurchaseOrder = require('../models/PurchaseOrder');
const Supplier = require('../models/Supplier');
const Warehouse = require('../models/Warehouse');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const { runTransaction } = require('../utils/transaction');
const { generateOrderNumber } = require('./counterService');
const { receivePurchaseStock, getOrCreateInventory } = require('./inventoryService');
const AppError = require('../utils/AppError');
const { isValidObjectId } = require('../utils/validators');

const createPurchaseOrder = async (data, userId) => {
  const { supplier, warehouse, items, notes } = data;

  if (!isValidObjectId(supplier) || !isValidObjectId(warehouse)) {
    throw new AppError('Invalid supplier or warehouse ID', 400);
  }

  const supplierDoc = await Supplier.findById(supplier);
  if (!supplierDoc || !supplierDoc.isActive) {
    throw new AppError('Supplier not found or inactive', 404);
  }

  const warehouseDoc = await Warehouse.findById(warehouse);
  if (!warehouseDoc || !warehouseDoc.isActive) {
    throw new AppError('Warehouse not found or inactive', 404);
  }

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
    if (item.orderedQuantity < 1) {
      throw new AppError('Ordered quantity must be positive', 400);
    }
    if (item.unitCost < 0) {
      throw new AppError('Unit cost cannot be negative', 400);
    }
  }

  const purchaseOrderNumber = await generateOrderNumber('PO');

  const purchaseOrder = await PurchaseOrder.create({
    purchaseOrderNumber,
    supplier,
    warehouse,
    items,
    notes,
    createdBy: userId,
    status: 'DRAFT'
  });

  return purchaseOrder;
};

const placePurchaseOrder = async (id, userId) => {
  const purchaseOrder = await PurchaseOrder.findById(id);
  if (!purchaseOrder) {
    throw new AppError('Purchase order not found', 404);
  }

  if (purchaseOrder.status !== 'DRAFT') {
    throw new AppError('Only draft orders can be placed', 400);
  }

  const supplier = await Supplier.findById(purchaseOrder.supplier);
  if (!supplier || !supplier.isActive) {
    throw new AppError('Supplier is no longer active', 400);
  }

  const warehouse = await Warehouse.findById(purchaseOrder.warehouse);
  if (!warehouse || !warehouse.isActive) {
    throw new AppError('Warehouse is no longer active', 400);
  }

  purchaseOrder.status = 'ORDERED';
  purchaseOrder.orderedAt = new Date();
  await purchaseOrder.save();

  return purchaseOrder;
};

const receivePurchaseOrder = async (id, receiveItems, userId) => {
  return runTransaction(async (session) => {
    const purchaseOrder = await PurchaseOrder.findById(id).session(session);
    if (!purchaseOrder) {
      throw new AppError('Purchase order not found', 404);
    }

    if (!['ORDERED', 'PARTIALLY_RECEIVED'].includes(purchaseOrder.status)) {
      throw new AppError('Purchase order cannot be received in current status', 400);
    }

    for (const receiveItem of receiveItems) {
      const itemIndex = purchaseOrder.items.findIndex(
        item => item.product.toString() === receiveItem.product
      );
      if (itemIndex === -1) {
        throw new AppError(`Product ${receiveItem.product} not in purchase order`, 400);
      }

      const item = purchaseOrder.items[itemIndex];
      const remaining = item.orderedQuantity - item.receivedQuantity;
      if (receiveItem.quantity > remaining) {
        throw new AppError(`Cannot receive more than remaining (${remaining})`, 400);
      }
      if (receiveItem.quantity < 1) {
        throw new AppError('Received quantity must be positive', 400);
      }
    }

    for (const receiveItem of receiveItems) {
      const itemIndex = purchaseOrder.items.findIndex(
        item => item.product.toString() === receiveItem.product
      );
      const item = purchaseOrder.items[itemIndex];

      item.receivedQuantity += receiveItem.quantity;

      await receivePurchaseStock(
        session,
        purchaseOrder.warehouse,
        item.product,
        receiveItem.quantity,
        purchaseOrder._id,
        userId,
        `Received ${receiveItem.quantity} units`
      );
    }

    const allReceived = purchaseOrder.items.every(
      item => item.receivedQuantity >= item.orderedQuantity
    );
    const anyReceived = purchaseOrder.items.some(item => item.receivedQuantity > 0);

    if (allReceived) {
      purchaseOrder.status = 'RECEIVED';
      purchaseOrder.completedAt = new Date();
    } else if (anyReceived) {
      purchaseOrder.status = 'PARTIALLY_RECEIVED';
    }

    await purchaseOrder.save({ session });

    return purchaseOrder;
  });
};

const cancelPurchaseOrder = async (id, userId) => {
  const purchaseOrder = await PurchaseOrder.findById(id);
  if (!purchaseOrder) {
    throw new AppError('Purchase order not found', 404);
  }

  if (!['DRAFT', 'ORDERED'].includes(purchaseOrder.status)) {
    throw new AppError('Cannot cancel purchase order in current status', 400);
  }

  const hasReceived = purchaseOrder.items.some(item => item.receivedQuantity > 0);
  if (hasReceived) {
    throw new AppError('Cannot cancel purchase order with received items', 400);
  }

  purchaseOrder.status = 'CANCELLED';
  await purchaseOrder.save();

  return purchaseOrder;
};

module.exports = {
  createPurchaseOrder,
  placePurchaseOrder,
  receivePurchaseOrder,
  cancelPurchaseOrder
};
