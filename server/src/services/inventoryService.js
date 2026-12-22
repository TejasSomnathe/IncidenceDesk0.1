const Inventory = require('../models/Inventory');
const StockMovement = require('../models/StockMovement');
const { runTransaction } = require('../utils/transaction');
const AppError = require('../utils/AppError');

const MOVEMENT_TYPES = {
  PURCHASE_RECEIPT: 'PURCHASE_RECEIPT',
  ORDER_RESERVATION: 'ORDER_RESERVATION',
  ORDER_RELEASE: 'ORDER_RELEASE',
  ORDER_FULFILLMENT: 'ORDER_FULFILLMENT',
  ADJUSTMENT_IN: 'ADJUSTMENT_IN',
  ADJUSTMENT_OUT: 'ADJUSTMENT_OUT'
};

const createMovement = async (session, data) => {
  const movement = new StockMovement(data);
  await movement.save({ session });
  return movement;
};

const receivePurchaseStock = async (session, warehouse, product, quantity, referenceId, performedBy, note) => {
  const inventory = await Inventory.findOne({ warehouse, product }).session(session);
  if (!inventory) {
    throw new AppError('Inventory record not found', 404);
  }

  inventory.quantityOnHand += quantity;
  await inventory.save({ session });

  await createMovement(session, {
    warehouse,
    product,
    movementType: MOVEMENT_TYPES.PURCHASE_RECEIPT,
    quantity,
    referenceType: 'PurchaseOrder',
    referenceId,
    note: note || 'Purchase order receipt',
    performedBy
  });

  return inventory;
};

const reserveStock = async (session, warehouse, product, quantity, referenceId, performedBy, note) => {
  const inventory = await Inventory.findOne({ warehouse, product }).session(session);
  if (!inventory) {
    throw new AppError('Inventory record not found', 404);
  }

  const available = inventory.quantityOnHand - inventory.quantityReserved;
  if (available < quantity) {
    throw new AppError(`Insufficient stock: available ${available}, requested ${quantity}`, 409);
  }

  inventory.quantityReserved += quantity;
  await inventory.save({ session });

  await createMovement(session, {
    warehouse,
    product,
    movementType: MOVEMENT_TYPES.ORDER_RESERVATION,
    quantity,
    referenceType: 'SalesOrder',
    referenceId,
    note: note || 'Sales order confirmation - stock reserved',
    performedBy
  });

  return inventory;
};

const releaseReservation = async (session, warehouse, product, quantity, referenceId, performedBy, note) => {
  const inventory = await Inventory.findOne({ warehouse, product }).session(session);
  if (!inventory) {
    throw new AppError('Inventory record not found', 404);
  }

  if (inventory.quantityReserved < quantity) {
    throw new AppError('Cannot release more than reserved', 409);
  }

  inventory.quantityReserved -= quantity;
  await inventory.save({ session });

  await createMovement(session, {
    warehouse,
    product,
    movementType: MOVEMENT_TYPES.ORDER_RELEASE,
    quantity,
    referenceType: 'SalesOrder',
    referenceId,
    note: note || 'Sales order cancellation - reservation released',
    performedBy
  });

  return inventory;
};

const fulfillOrder = async (session, warehouse, product, quantity, referenceId, performedBy, note) => {
  const inventory = await Inventory.findOne({ warehouse, product }).session(session);
  if (!inventory) {
    throw new AppError('Inventory record not found', 404);
  }

  if (inventory.quantityReserved < quantity || inventory.quantityOnHand < quantity) {
    throw new AppError('Insufficient reserved stock for fulfillment', 409);
  }

  inventory.quantityOnHand -= quantity;
  inventory.quantityReserved -= quantity;
  await inventory.save({ session });

  await createMovement(session, {
    warehouse,
    product,
    movementType: MOVEMENT_TYPES.ORDER_FULFILLMENT,
    quantity,
    referenceType: 'SalesOrder',
    referenceId,
    note: note || 'Sales order fulfillment',
    performedBy
  });

  return inventory;
};

const adjustInventory = async (session, warehouse, product, quantity, type, referenceId, performedBy, note) => {
  if (quantity <= 0) {
    throw new AppError('Adjustment quantity must be positive', 400);
  }

  const inventory = await Inventory.findOne({ warehouse, product }).session(session);
  if (!inventory) {
    throw new AppError('Inventory record not found', 404);
  }

  const movementType = type === 'IN' ? MOVEMENT_TYPES.ADJUSTMENT_IN : MOVEMENT_TYPES.ADJUSTMENT_OUT;

  if (type === 'OUT') {
    if (inventory.quantityOnHand - quantity < inventory.quantityReserved) {
      throw new AppError('Cannot reduce below reserved quantity', 409);
    }
    inventory.quantityOnHand -= quantity;
  } else {
    inventory.quantityOnHand += quantity;
  }

  await inventory.save({ session });

  await createMovement(session, {
    warehouse,
    product,
    movementType,
    quantity,
    referenceType: 'ManualAdjustment',
    referenceId,
    note: note || `Manual ${type === 'IN' ? 'increase' : 'decrease'}`,
    performedBy
  });

  return inventory;
};

const getOrCreateInventory = async (session, warehouse, product) => {
  let inventory = await Inventory.findOne({ warehouse, product }).session(session);
  if (!inventory) {
    inventory = new Inventory({ warehouse, product, quantityOnHand: 0, quantityReserved: 0 });
    await inventory.save({ session });
  }
  return inventory;
};

module.exports = {
  receivePurchaseStock,
  reserveStock,
  releaseReservation,
  fulfillOrder,
  adjustInventory,
  getOrCreateInventory,
  MOVEMENT_TYPES
};
