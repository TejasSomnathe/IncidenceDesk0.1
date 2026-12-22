const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Warehouse = require('../src/models/Warehouse');
const Supplier = require('../src/models/Supplier');
const Product = require('../src/models/Product');
const PurchaseOrder = require('../src/models/PurchaseOrder');
const SalesOrder = require('../src/models/SalesOrder');
const Inventory = require('../src/models/Inventory');
const StockMovement = require('../src/models/StockMovement');
const bcrypt = require('bcryptjs');

let adminToken, managerToken, staffToken;
let warehouse, supplier, product1, product2, staffUser;

beforeAll(async () => {
  const hash = await bcrypt.hash('password123', 4);
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin', isActive: true });
  const manager = await User.create({ name: 'Manager', email: 'manager@test.com', passwordHash: hash, role: 'manager', isActive: true });
  staffUser = await User.create({ name: 'Staff', email: 'staff@test.com', passwordHash: hash, role: 'staff', isActive: true });

  const adminRes = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
  const mgrRes = await request(app).post('/api/auth/login').send({ email: 'manager@test.com', password: 'password123' });
  const staffRes = await request(app).post('/api/auth/login').send({ email: 'staff@test.com', password: 'password123' });

  adminToken = adminRes.body.token;
  managerToken = mgrRes.body.token;
  staffToken = staffRes.body.token;

  warehouse = await Warehouse.create({ name: 'Txn WH', code: 'WH-TXN', address: '1 St', city: 'City', state: 'State' });
  supplier = await Supplier.create({ name: 'Txn Supplier', email: 'txn@test.com', phone: '123', city: 'City' });
  product1 = await Product.create({ name: 'Txn Product 1', sku: 'TXN-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 5 });
  product2 = await Product.create({ name: 'Txn Product 2', sku: 'TXN-002', category: 'Test', unitPrice: 200, costPrice: 100, reorderLevel: 5 });

  await Inventory.create({ warehouse: warehouse._id, product: product1._id, quantityOnHand: 100, quantityReserved: 0 });
  await Inventory.create({ warehouse: warehouse._id, product: product2._id, quantityOnHand: 50, quantityReserved: 0 });
});

describe('Transaction Tests', () => {
  describe('Purchase Order Receipt Transaction', () => {
    test('should update inventory and create movement together', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-TXN001',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 20, receivedQuantity: 0, unitCost: 50 }],
        status: 'ORDERED',
        createdBy: staffUser._id
      });

      await request(app)
        .post(`/api/purchase-orders/${po._id}/receive`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ items: [{ product: product1._id.toString(), quantity: 20 }] });

      const inventory = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      expect(inventory.quantityOnHand).toBe(120);

      const movements = await StockMovement.find({ referenceId: po._id });
      expect(movements.length).toBe(1);
      expect(movements[0].movementType).toBe('PURCHASE_RECEIPT');
    });

    test('should rollback on receiving failure', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-TXN002',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [
          { product: product1._id, orderedQuantity: 20, receivedQuantity: 0, unitCost: 50 },
          { product: product2._id, orderedQuantity: 20, receivedQuantity: 0, unitCost: 100 }
        ],
        status: 'ORDERED',
        createdBy: staffUser._id
      });

      await request(app)
        .post(`/api/purchase-orders/${po._id}/receive`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ items: [{ product: product1._id.toString(), quantity: 15 }] });

      const inventory1 = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      expect(inventory1.quantityOnHand).toBe(135);

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/receive`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ items: [{ product: product2._id.toString(), quantity: 25 }] });

      expect(res.status).toBe(400);

      const inventory2 = await Inventory.findOne({ warehouse: warehouse._id, product: product2._id });
      expect(inventory2.quantityOnHand).toBe(50);
    });
  });

  describe('Sales Order Confirmation Transaction', () => {
    test('should reserve all items or none', async () => {
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 100, quantityReserved: 0 }
      );
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product2._id },
        { quantityOnHand: 5, quantityReserved: 0 }
      );

      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-TXN001',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [
          { product: product1._id, quantity: 10, unitPrice: 100 },
          { product: product2._id, quantity: 10, unitPrice: 200 }
        ],
        subtotal: 3000,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/confirm`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(409);

      const inv1 = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      const inv2 = await Inventory.findOne({ warehouse: warehouse._id, product: product2._id });
      expect(inv1.quantityReserved).toBe(0);
      expect(inv2.quantityReserved).toBe(0);
    });

    test('should reserve correctly when all items available', async () => {
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 100, quantityReserved: 0 }
      );
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product2._id },
        { quantityOnHand: 50, quantityReserved: 0 }
      );

      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-TXN002',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [
          { product: product1._id, quantity: 10, unitPrice: 100 },
          { product: product2._id, quantity: 5, unitPrice: 200 }
        ],
        subtotal: 2000,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/confirm`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);

      const inv1 = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      const inv2 = await Inventory.findOne({ warehouse: warehouse._id, product: product2._id });
      expect(inv1.quantityReserved).toBe(10);
      expect(inv2.quantityReserved).toBe(5);

      const movements = await StockMovement.find({ referenceId: so._id });
      expect(movements.length).toBe(2);
    });
  });

  describe('Sales Order Fulfillment Transaction', () => {
    test('should decrease both on-hand and reserved together', async () => {
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 100, quantityReserved: 10 }
      );

      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-TXN003',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 10, unitPrice: 100 }],
        subtotal: 1000,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
        createdBy: staffUser._id
      });

      await request(app)
        .post(`/api/sales-orders/${so._id}/fulfill`)
        .set('Authorization', `Bearer ${managerToken}`);

      const inventory = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      expect(inventory.quantityOnHand).toBe(90);
      expect(inventory.quantityReserved).toBe(0);

      const movements = await StockMovement.find({ referenceId: so._id });
      expect(movements.length).toBe(1);
      expect(movements[0].movementType).toBe('ORDER_FULFILLMENT');
    });
  });

  describe('Sales Order Cancellation Transaction', () => {
    test('should release reservation and create movement', async () => {
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 100, quantityReserved: 10 }
      );

      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-TXN004',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 10, unitPrice: 100 }],
        subtotal: 1000,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
        createdBy: staffUser._id
      });

      await request(app)
        .post(`/api/sales-orders/${so._id}/cancel`)
        .set('Authorization', `Bearer ${managerToken}`);

      const inventory = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      expect(inventory.quantityReserved).toBe(0);
      expect(inventory.quantityOnHand).toBe(100);

      const movements = await StockMovement.find({ referenceId: so._id });
      expect(movements.length).toBe(1);
      expect(movements[0].movementType).toBe('ORDER_RELEASE');
    });
  });

  describe('Inventory Adjustment Transaction', () => {
    test('should update inventory and create movement together', async () => {
      await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product1._id.toString(),
          quantity: 15,
          type: 'IN',
          reason: 'Test adjustment'
        });

      const inventory = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      expect(inventory.quantityOnHand).toBe(115);

      const movements = await StockMovement.find({ movementType: 'ADJUSTMENT_IN' });
      expect(movements.length).toBeGreaterThan(0);
    });
  });
});
