const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const Supplier = require('../models/Supplier');
const Inventory = require('../models/Inventory');
const PurchaseOrder = require('../models/PurchaseOrder');
const SalesOrder = require('../models/SalesOrder');
const StockMovement = require('../models/StockMovement');

const getDashboardSummary = async () => {
  const [
    totalProducts,
    totalWarehouses,
    totalSuppliers,
    inventoryStats,
    lowStockCount,
    purchaseOrderStats,
    salesOrderStats,
    fulfilledThisMonth,
    salesValueThisMonth,
    inventoryByWarehouse,
    lowStockProducts,
    recentMovements,
    recentPurchaseOrders,
    recentSalesOrders,
    topSellingProducts
  ] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    Warehouse.countDocuments({ isActive: true }),
    Supplier.countDocuments({ isActive: true }),
    Inventory.aggregate([
      {
        $group: {
          _id: null,
          totalOnHand: { $sum: '$quantityOnHand' },
          totalReserved: { $sum: '$quantityReserved' }
        }
      }
    ]),
    Inventory.countDocuments({
      $expr: { $lte: [{ $subtract: ['$quantityOnHand', '$quantityReserved'] }, '$reorderLevel'] }
    }),
    PurchaseOrder.aggregate([
      { $match: { status: { $in: ['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED'] } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    SalesOrder.aggregate([
      { $match: { status: { $in: ['DRAFT', 'CONFIRMED'] } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    getFulfilledThisMonth(),
    getSalesValueThisMonth(),
    getInventoryByWarehouse(),
    getLowStockProducts(),
    getRecentMovements(),
    getRecentPurchaseOrders(),
    getRecentSalesOrders(),
    getTopSellingProducts()
  ]);

  const inventory = inventoryStats[0] || { totalOnHand: 0, totalReserved: 0 };
  const totalOnHand = inventory.totalOnHand || 0;
  const totalReserved = inventory.totalReserved || 0;
  const totalAvailable = totalOnHand - totalReserved;

  const pendingPurchases = purchaseOrderStats.find(s => s._id === 'ORDERED')?.count || 0;
  const partialPurchases = purchaseOrderStats.find(s => s._id === 'PARTIALLY_RECEIVED')?.count || 0;
  const draftSales = salesOrderStats.find(s => s._id === 'DRAFT')?.count || 0;
  const confirmedSales = salesOrderStats.find(s => s._id === 'CONFIRMED')?.count || 0;

  return {
    kpis: {
      totalProducts,
      totalWarehouses,
      totalSuppliers,
      totalOnHand,
      totalReserved,
      totalAvailable,
      lowStockCount,
      pendingPurchases,
      partialPurchases,
      draftSales,
      confirmedSales,
      fulfilledThisMonth,
      salesValueThisMonth,
      inventoryValue: await getInventoryValue()
    },
    inventoryByWarehouse,
    lowStockProducts,
    recentMovements,
    recentPurchaseOrders,
    recentSalesOrders,
    topSellingProducts
  };
};

const getInventoryValue = async () => {
  const result = await Inventory.aggregate([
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
      $match: { 'product.isActive': true }
    },
    {
      $project: {
        value: { $multiply: ['$quantityOnHand', '$product.costPrice'] }
      }
    },
    {
      $group: { _id: null, total: { $sum: '$value' } }
    }
  ]);
  return result[0]?.total || 0;
};

const getFulfilledThisMonth = async () => {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  return SalesOrder.countDocuments({
    status: 'FULFILLED',
    fulfilledAt: { $gte: startOfMonth }
  });
};

const getSalesValueThisMonth = async () => {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const result = await SalesOrder.aggregate([
    {
      $match: {
        status: 'FULFILLED',
        fulfilledAt: { $gte: startOfMonth }
      }
    },
    { $group: { _id: null, total: { $sum: '$subtotal' } } }
  ]);
  return result[0]?.total || 0;
};

const getInventoryByWarehouse = async () => {
  return Inventory.aggregate([
    {
      $lookup: {
        from: 'warehouses',
        localField: 'warehouse',
        foreignField: '_id',
        as: 'warehouse'
      }
    },
    { $unwind: '$warehouse' },
    { $match: { 'warehouse.isActive': true } },
    {
      $group: {
        _id: '$warehouse._id',
        warehouseName: { $first: '$warehouse.name' },
        warehouseCode: { $first: '$warehouse.code' },
        totalOnHand: { $sum: '$quantityOnHand' },
        totalReserved: { $sum: '$quantityReserved' },
        productCount: { $sum: 1 }
      }
    },
    {
      $project: {
        warehouseName: 1,
        warehouseCode: 1,
        totalOnHand: 1,
        totalReserved: 1,
        totalAvailable: { $subtract: ['$totalOnHand', '$totalReserved'] },
        productCount: 1
      }
    },
    { $sort: { warehouseName: 1 } }
  ]);
};

const getLowStockProducts = async () => {
  return Inventory.aggregate([
    {
      $lookup: {
        from: 'products',
        localField: 'product',
        foreignField: '_id',
        as: 'product'
      }
    },
    { $unwind: '$product' },
    { $match: { 'product.isActive': true } },
    {
      $lookup: {
        from: 'warehouses',
        localField: 'warehouse',
        foreignField: '_id',
        as: 'warehouse'
      }
    },
    { $unwind: '$warehouse' },
    { $match: { 'warehouse.isActive': true } },
    {
      $match: {
        $expr: { $lte: [{ $subtract: ['$quantityOnHand', '$quantityReserved'] }, '$product.reorderLevel'] }
      }
    },
    {
      $project: {
        productName: '$product.name',
        sku: '$product.sku',
        warehouseName: '$warehouse.name',
        quantityOnHand: 1,
        quantityReserved: 1,
        availableQuantity: { $subtract: ['$quantityOnHand', '$quantityReserved'] },
        reorderLevel: '$product.reorderLevel'
      }
    },
    { $sort: { availableQuantity: 1 } },
    { $limit: 20 }
  ]);
};

const getRecentMovements = async (limit = 10) => {
  return StockMovement.aggregate([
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
    { $unwind: '$warehouse' },
    {
      $lookup: {
        from: 'users',
        localField: 'performedBy',
        foreignField: '_id',
        as: 'performedBy'
      }
    },
    { $unwind: '$performedBy' },
    {
      $project: {
        productName: '$product.name',
        sku: '$product.sku',
        warehouseName: '$warehouse.name',
        movementType: 1,
        quantity: 1,
        referenceType: 1,
        referenceId: 1,
        note: 1,
        performedByName: '$performedBy.name',
        createdAt: 1
      }
    },
    { $sort: { createdAt: -1 } },
    { $limit: limit }
  ]);
};

const getRecentPurchaseOrders = async (limit = 5) => {
  return PurchaseOrder.find()
    .populate('supplier', 'name')
    .populate('warehouse', 'name')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

const getRecentSalesOrders = async (limit = 5) => {
  return SalesOrder.find()
    .populate('warehouse', 'name')
    .populate('createdBy', 'name')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

const getTopSellingProducts = async (limit = 10) => {
  return SalesOrder.aggregate([
    { $match: { status: 'FULFILLED' } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        totalQuantity: { $sum: '$items.quantity' },
        totalValue: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } }
      }
    },
    { $sort: { totalQuantity: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: 'products',
        localField: '_id',
        foreignField: '_id',
        as: 'product'
      }
    },
    { $unwind: '$product' },
    {
      $project: {
        productName: '$product.name',
        sku: '$product.sku',
        totalQuantity: 1,
        totalValue: 1
      }
    }
  ]);
};

module.exports = { getDashboardSummary };
