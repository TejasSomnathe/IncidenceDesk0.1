require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Warehouse = require('../src/models/Warehouse');
const Product = require('../src/models/Product');
const Supplier = require('../src/models/Supplier');
const Inventory = require('../src/models/Inventory');
const PurchaseOrder = require('../src/models/PurchaseOrder');
const SalesOrder = require('../src/models/SalesOrder');
const StockMovement = require('../src/models/StockMovement');
const Counter = require('../src/models/Counter');
const { runTransaction } = require('../src/utils/transaction');
const { receivePurchaseStock, reserveStock, fulfillOrder } = require('../src/services/inventoryService');
const { generateOrderNumber } = require('../src/services/counterService');

const seedDemoData = async () => {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('MONGODB_URI not defined');
    }

    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      throw new Error('Admin user not found. Run seedAdmin first.');
    }

    console.log('Seeding demo data...');

    await Counter.deleteMany({});

    const warehouses = await Warehouse.insertMany([
      { name: 'Main Warehouse', code: 'WH-MAIN', address: '100 Industrial Blvd', city: 'Pune', state: 'Maharashtra', isActive: true },
      { name: 'Pune Distribution Center', code: 'WH-PUNE', address: '50 Tech Park Rd', city: 'Pune', state: 'Maharashtra', isActive: true },
      { name: 'Mumbai Storage Facility', code: 'WH-MUM', address: '200 Logistics Way', city: 'Mumbai', state: 'Maharashtra', isActive: true },
      { name: 'Nagpur Regional Warehouse', code: 'WH-NAG', address: '10 Commerce St', city: 'Nagpur', state: 'Maharashtra', isActive: true }
    ]);
    console.log('Warehouses created');

    const suppliers = await Supplier.insertMany([
      { name: 'Global Supply Co', email: 'orders@globalsupply.com', phone: '+91-20-5555-1000', address: '10 Supplier Ave', city: 'Pune', isActive: true },
      { name: 'Metro Wholesale Ltd', email: 'sales@metrowholesale.com', phone: '+91-22-5555-2000', address: '200 Business Park', city: 'Mumbai', isActive: true },
      { name: 'North India Distributors', email: 'contact@northdist.com', phone: '+91-712-5555-3000', address: '50 Industrial Estate', city: 'Nagpur', isActive: true },
      { name: 'Quality Parts Inc', email: 'info@qualityparts.com', phone: '+91-20-5555-4000', address: '15 Component Lane', city: 'Pune', isActive: true }
    ]);
    console.log('Suppliers created');

    const products = await Product.insertMany([
      { name: 'Wireless Keyboard', sku: 'KB-WL-001', description: 'Bluetooth mechanical keyboard', category: 'Electronics', unitPrice: 2999, costPrice: 1800, reorderLevel: 10, isActive: true },
      { name: 'USB-C Hub', sku: 'HB-UC-002', description: '7-port USB-C hub with HDMI', category: 'Electronics', unitPrice: 1499, costPrice: 900, reorderLevel: 15, isActive: true },
      { name: 'Monitor Stand', sku: 'MS-ADJ-003', description: 'Adjustable aluminum monitor stand', category: 'Accessories', unitPrice: 1999, costPrice: 1200, reorderLevel: 8, isActive: true },
      { name: 'Mechanical Switches', sku: 'SW-MX-004', description: 'Cherry MX Brown switches (pack of 70)', category: 'Components', unitPrice: 899, costPrice: 550, reorderLevel: 20, isActive: true },
      { name: 'Desk Mat XL', sku: 'DM-XL-005', description: 'Large leather desk mat 900x400mm', category: 'Accessories', unitPrice: 799, costPrice: 450, reorderLevel: 12, isActive: true },
      { name: 'Webcam 1080p', sku: 'CAM-HD-006', description: 'Full HD webcam with privacy cover', category: 'Electronics', unitPrice: 2499, costPrice: 1500, reorderLevel: 10, isActive: true },
      { name: 'Mechanical Keyboard', sku: 'KB-MK-007', description: 'RGB mechanical keyboard with hot-swap', category: 'Electronics', unitPrice: 4999, costPrice: 3000, reorderLevel: 5, isActive: true },
      { name: 'Cable Management Kit', sku: 'CM-KIT-008', description: 'Complete cable organizer set', category: 'Accessories', unitPrice: 599, costPrice: 350, reorderLevel: 25, isActive: true },
      { name: 'Laptop Stand', sku: 'LS-AL-009', description: 'Aluminum foldable laptop stand', category: 'Accessories', unitPrice: 1299, costPrice: 750, reorderLevel: 10, isActive: true },
      { name: 'Trackball Mouse', sku: 'MS-TB-010', description: 'Ergonomic wireless trackball', category: 'Electronics', unitPrice: 3499, costPrice: 2100, reorderLevel: 8, isActive: true }
    ]);
    console.log('Products created');

    const productMap = new Map(products.map(p => [p.sku, p._id]));
    const warehouseMap = new Map(warehouses.map(w => [w.code, w._id]));

    const inventoryData = [];
    for (const wh of warehouses) {
      for (const prod of products) {
        let qty = 0;
        if (wh.code === 'WH-MAIN') {
          qty = Math.floor(Math.random() * 50) + 30;
        } else if (wh.code === 'WH-PUNE') {
          qty = Math.floor(Math.random() * 30) + 10;
        } else if (wh.code === 'WH-MUM') {
          qty = Math.floor(Math.random() * 20) + 5;
        } else {
          qty = Math.floor(Math.random() * 15) + 3;
        }
        inventoryData.push({
          warehouse: wh._id,
          product: prod._id,
          quantityOnHand: qty,
          quantityReserved: 0
        });
      }
    }

    await Inventory.insertMany(inventoryData);
    console.log('Inventory created');

    const po1 = await PurchaseOrder.create({
      purchaseOrderNumber: await generateOrderNumber('PO'),
      supplier: suppliers[0]._id,
      warehouse: warehouses[0]._id,
      items: [
        { product: productMap.get('KB-WL-001'), orderedQuantity: 50, receivedQuantity: 50, unitCost: 1800 },
        { product: productMap.get('HB-UC-002'), orderedQuantity: 30, receivedQuantity: 30, unitCost: 900 },
        { product: productMap.get('MS-ADJ-003'), orderedQuantity: 20, receivedQuantity: 20, unitCost: 1200 }
      ],
      status: 'RECEIVED',
      notes: 'Initial stock receipt',
      createdBy: admin._id,
      orderedAt: new Date('2026-01-15'),
      completedAt: new Date('2026-01-15')
    });

    const po2 = await PurchaseOrder.create({
      purchaseOrderNumber: await generateOrderNumber('PO'),
      supplier: suppliers[1]._id,
      warehouse: warehouses[1]._id,
      items: [
        { product: productMap.get('KB-MK-007'), orderedQuantity: 25, receivedQuantity: 25, unitCost: 3000 },
        { product: productMap.get('CAM-HD-006'), orderedQuantity: 15, receivedQuantity: 15, unitCost: 1500 }
      ],
      status: 'RECEIVED',
      notes: 'Electronics restock',
      createdBy: admin._id,
      orderedAt: new Date('2026-02-10'),
      completedAt: new Date('2026-02-10')
    });

    const po3 = await PurchaseOrder.create({
      purchaseOrderNumber: await generateOrderNumber('PO'),
      supplier: suppliers[2]._id,
      warehouse: warehouses[2]._id,
      items: [
        { product: productMap.get('SW-MX-004'), orderedQuantity: 100, receivedQuantity: 60, unitCost: 550 },
        { product: productMap.get('DM-XL-005'), orderedQuantity: 40, receivedQuantity: 40, unitCost: 450 }
      ],
      status: 'PARTIALLY_RECEIVED',
      notes: 'Components order',
      createdBy: admin._id,
      orderedAt: new Date('2026-03-01')
    });

    const po4 = await PurchaseOrder.create({
      purchaseOrderNumber: await generateOrderNumber('PO'),
      supplier: suppliers[3]._id,
      warehouse: warehouses[3]._id,
      items: [
        { product: productMap.get('LS-AL-009'), orderedQuantity: 30, receivedQuantity: 0, unitCost: 750 },
        { product: productMap.get('MS-TB-010'), orderedQuantity: 20, receivedQuantity: 0, unitCost: 2100 }
      ],
      status: 'ORDERED',
      notes: 'New accessories line',
      createdBy: admin._id,
      orderedAt: new Date('2026-03-15')
    });

    console.log('Purchase orders created');

    const now = new Date();
    const staff = await User.findOne({ role: 'staff' });
    const manager = await User.findOne({ role: 'manager' });

    if (!staff) {
      const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
      const passwordHash = await bcrypt.hash('staff123', saltRounds);
      await User.create({
        name: 'Demo Staff',
        email: 'staff@example.com',
        passwordHash,
        role: 'staff',
        isActive: true
      });
    }

    if (!manager) {
      const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
      const passwordHash = await bcrypt.hash('manager123', saltRounds);
      await User.create({
        name: 'Demo Manager',
        email: 'manager@example.com',
        passwordHash,
        role: 'manager',
        isActive: true
      });
    }

    const creatorStaff = await User.findOne({ email: 'staff@example.com' });
    const creatorManager = await User.findOne({ email: 'manager@example.com' });

    const so1 = await SalesOrder.create({
      salesOrderNumber: await generateOrderNumber('SO'),
      customerName: 'Acme Corp',
      customerEmail: 'procurement@acme.com',
      customerPhone: '+91-20-5555-5000',
      warehouse: warehouses[0]._id,
      items: [
        { product: productMap.get('KB-WL-001'), quantity: 5, unitPrice: 2999 },
        { product: productMap.get('HB-UC-002'), quantity: 3, unitPrice: 1499 }
      ],
      subtotal: 5 * 2999 + 3 * 1499,
      status: 'FULFILLED',
      notes: 'Office equipment order',
      createdBy: creatorManager._id,
      confirmedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
      fulfilledAt: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000)
    });

    const so2 = await SalesOrder.create({
      salesOrderNumber: await generateOrderNumber('SO'),
      customerName: 'TechStart Inc',
      customerEmail: 'orders@techstart.com',
      customerPhone: '+91-22-5555-6000',
      warehouse: warehouses[1]._id,
      items: [
        { product: productMap.get('KB-MK-007'), quantity: 2, unitPrice: 4999 }
      ],
      subtotal: 2 * 4999,
      status: 'CONFIRMED',
      notes: 'Keyboard order',
      createdBy: creatorStaff._id,
      confirmedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
    });

    const so3 = await SalesOrder.create({
      salesOrderNumber: await generateOrderNumber('SO'),
      customerName: 'Digital Solutions',
      customerEmail: 'purchase@digitalsol.com',
      customerPhone: '+91-712-5555-7000',
      warehouse: warehouses[0]._id,
      items: [
        { product: productMap.get('MS-ADJ-003'), quantity: 4, unitPrice: 1999 },
        { product: productMap.get('DM-XL-005'), quantity: 5, unitPrice: 799 }
      ],
      subtotal: 4 * 1999 + 5 * 799,
      status: 'DRAFT',
      notes: 'Accessories order',
      createdBy: creatorStaff._id
    });

    console.log('Sales orders created');

    await runTransaction(async (session) => {
      for (const item of so1.items) {
        await fulfillOrder(
          session,
          so1.warehouse,
          item.product,
          item.quantity,
          so1._id,
          creatorManager._id,
          `Fulfilled ${so1.salesOrderNumber}`
        );
      }
    });

    await runTransaction(async (session) => {
      for (const item of so2.items) {
        await reserveStock(
          session,
          so2.warehouse,
          item.product,
          item.quantity,
          so2._id,
          creatorManager._id,
          `Reserved for ${so2.salesOrderNumber}`
        );
      }
    });

    console.log('Stock movements processed');

    console.log('Demo data seeding completed successfully!');
    await mongoose.disconnect();
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

const bcrypt = require('bcryptjs');
seedDemoData();
