const asyncHandler = require('../utils/asyncHandler');
const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const StockMovement = require('../models/StockMovement');
const { adjustInventory } = require('../services/inventoryService');
const AppError = require('../utils/AppError');
const { validatePageLimit, buildSort, sanitizeSearch, isValidObjectId } = require('../utils/validators');
const { runTransaction } = require('../utils/transaction');

const getInventory = asyncHandler(async (req, res) => {
  const { page, limit, warehouse, product, category, lowStock, sortBy } = req.query;
  const { page: p, limit: l } = validatePageLimit(page, limit);

  const matchStage = {};

  if (warehouse && isValidObjectId(warehouse)) matchStage['inventory.warehouse'] = warehouse;
  if (product && isValidObjectId(product)) matchStage['inventory.product'] = product;

  const pipeline = [
    {
      $lookup: {
        from: 'products',
        localField: 'product',
        foreignField: '_id',
        as: 'product'
      }
    },
    { $unwind: '$product' },
    {
      $lookup: {
        from: 'warehouses',
        localField: 'warehouse',
        foreignField: '_id',
        as: 'warehouse'
      }
    },
    { $unwind: '$warehouse' }
  ];

  if (category) pipeline.push({ $match: { 'product.category': category } });
  if (lowStock === 'true') {
    pipeline.push({
      $match: {
        $expr: { $lte: [{ $subtract: ['$quantityOnHand', '$quantityReserved'] }, '$product.reorderLevel'] }
      }
    });
  }

  const totalPipeline = [...pipeline, { $count: 'total' }];
  const totalResult = await Inventory.aggregate(totalPipeline);
  const total = totalResult[0]?.total || 0;

  const sort = buildSort(sortBy, ['availableQuantity', 'quantityOnHand', 'quantityReserved', 'product.name', 'warehouse.name']);
  const sortStage = { $sort: sort };
  pipeline.push(sortStage);
  pipeline.push({ $skip: (p - 1) * l });
  pipeline.push({ $limit: l });

  pipeline.push({
    $project: {
      productName: '$product.name',
      sku: '$product.sku',
      category: '$product.category',
      warehouseName: '$warehouse.name',
      warehouseCode: '$warehouse.code',
      quantityOnHand: 1,
      quantityReserved: 1,
      availableQuantity: { $subtract: ['$quantityOnHand', '$quantityReserved'] },
      reorderLevel: '$product.reorderLevel',
      costPrice: '$product.costPrice',
      inventoryValue: { $multiply: ['$quantityOnHand', '$product.costPrice'] },
      stockStatus: {
        $cond: {
          if: { $lte: [{ $subtract: ['$quantityOnHand', '$quantityReserved'] }, '$product.reorderLevel'] },
          then: 'LOW_STOCK',
          else: 'OK'
        }
      }
    }
  });

  const inventory = await Inventory.aggregate(pipeline);

  res.json({
    inventory,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l)
    }
  });
});

const getInventoryById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid inventory ID', 400);
  }

  const inventory = await Inventory.findById(id)
    .populate('product', 'name sku category unitPrice costPrice reorderLevel')
    .populate('warehouse', 'name code');

  if (!inventory) {
    throw new AppError('Inventory record not found', 404);
  }

  const result = inventory.toObject();
  result.availableQuantity = result.quantityOnHand - result.quantityReserved;
  result.stockStatus = result.availableQuantity <= result.product.reorderLevel ? 'LOW_STOCK' : 'OK';
  result.inventoryValue = result.quantityOnHand * result.product.costPrice;

  res.json({ inventory: result });
});

const adjustStock = asyncHandler(async (req, res) => {
  const { warehouse, product, quantity, type, reason } = req.body;

  if (!isValidObjectId(warehouse) || !isValidObjectId(product)) {
    throw new AppError('Invalid warehouse or product ID', 400);
  }

  if (!['IN', 'OUT'].includes(type)) {
    throw new AppError('Type must be IN or OUT', 400);
  }

  if (!reason || !reason.trim()) {
    throw new AppError('Reason is required', 400);
  }

  const referenceId = new (require('mongoose').Types.ObjectId)();

  const result = await runTransaction(async (session) => {
    return adjustInventory(
      session,
      warehouse,
      product,
      quantity,
      type,
      referenceId,
      req.user._id,
      reason
    );
  });

  res.json({
    message: `Stock ${type === 'IN' ? 'increased' : 'decreased'} successfully`,
    inventory: {
      ...result.toObject(),
      availableQuantity: result.quantityOnHand - result.quantityReserved
    }
  });
});

const getStockMovements = asyncHandler(async (req, res) => {
  const { page, limit, movementType, warehouse, product, startDate, endDate, referenceId, sortBy } = req.query;
  const { page: p, limit: l } = validatePageLimit(page, limit);

  const query = {};

  if (movementType) query.movementType = movementType;
  if (warehouse && isValidObjectId(warehouse)) query.warehouse = warehouse;
  if (product && isValidObjectId(product)) query.product = product;
  if (referenceId && isValidObjectId(referenceId)) query.referenceId = referenceId;

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const sort = buildSort(sortBy, ['createdAt', 'movementType', 'quantity']);

  const [movements, total] = await Promise.all([
    StockMovement.find(query)
      .populate('product', 'name sku')
      .populate('warehouse', 'name code')
      .populate('performedBy', 'name')
      .sort(sort)
      .skip((p - 1) * l)
      .limit(l)
      .lean(),
    StockMovement.countDocuments(query)
  ]);

  res.json({
    movements,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l)
    }
  });
});

module.exports = { getInventory, getInventoryById, adjustStock, getStockMovements };
