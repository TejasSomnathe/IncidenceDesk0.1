const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Warehouse = require('../src/models/Warehouse');
const Product = require('../src/models/Product');
const SalesOrder = require('../src/models/SalesOrder');
const Inventory = require('../src/models/Inventory');
const StockMovement = require('../src/models/StockMovement');
const bcrypt = require('bcryptjs');

let adminToken, managerToken, staffToken;
let warehouse, product1, product2, staffUser;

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

  warehouse = await Warehouse.create({ name: 'Sales WH', code: 'WH-SLS', address: '1 St', city: 'City', state: 'State' });
  product1 = await Product.create({ name: 'Product 1', sku: 'PRD-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 5 });
  product2 = await Product.create({ name: 'Product 2', sku: 'PRD-002', category: 'Test', unitPrice: 200, costPrice: 100, reorderLevel: 5 });
  await Inventory.create({ warehouse: warehouse._id, product: product1._id, quantityOnHand: 100, quantityReserved: 0 });
  await Inventory.create({ warehouse: warehouse._id, product: product2._id, quantityOnHand: 50, quantityReserved: 0 });
});

describe('Sales Orders API', () => {
  describe('POST /api/sales-orders', () => {
    test('should create draft sales order with server-side pricing', async () => {
      const res = await request(app)
        .post('/api/sales-orders')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          customerName: 'Test Customer',
          customerEmail: 'customer@test.com',
          warehouse: warehouse._id.toString(),
          items: [
            { product: product1._id.toString(), quantity: 5 },
            { product: product2._id.toString(), quantity: 3 }
          ]
        });

      expect(res.status).toBe(201);
      expect(res.body.salesOrder.status).toBe('DRAFT');
      expect(res.body.salesOrder.subtotal).toBe(5 * 100 + 3 * 200);
      expect(res.body.salesOrder.items[0].unitPrice).toBe(100);
      expect(res.body.salesOrder.items[1].unitPrice).toBe(200);
    });

    test('should reject client-submitted prices', async () => {
      const res = await request(app)
        .post('/api/sales-orders')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          customerName: 'Test Customer',
          customerEmail: 'customer@test.com',
          warehouse: warehouse._id.toString(),
          items: [{ product: product1._id.toString(), quantity: 5, unitPrice: 1 }]
        });

      expect(res.status).toBe(201);
      expect(res.body.salesOrder.items[0].unitPrice).toBe(100);
    });
  });

  describe('PATCH /api/sales-orders/:id (draft only)', () => {
    test('should allow staff to edit own draft', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00100',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 5, unitPrice: 100 }],
        subtotal: 500,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .patch(`/api/sales-orders/${so._id}`)
        .set('Authorization', `Bearer ${staffToken}`)
        .send({ items: [{ product: product1._id.toString(), quantity: 10 }] });

      expect(res.status).toBe(200);
      expect(res.body.salesOrder.subtotal).toBe(1000);
    });

    test('should reject editing confirmed order', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00101',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 5, unitPrice: 100 }],
        subtotal: 500,
        status: 'CONFIRMED',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .patch(`/api/sales-orders/${so._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ items: [{ product: product1._id.toString(), quantity: 10 }] });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/sales-orders/:id/confirm', () => {
    test('should confirm order with sufficient stock', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00102',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 10, unitPrice: 100 }],
        subtotal: 1000,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/confirm`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.salesOrder.status).toBe('CONFIRMED');
    });

    test('should reject confirmation with insufficient stock', async () => {
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 5, quantityReserved: 0 }
      );

      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00103',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 10, unitPrice: 100 }],
        subtotal: 1000,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/confirm`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(409);
    });

    test('should reject if one of multiple items has insufficient stock', async () => {
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product2._id },
        { quantityOnHand: 2, quantityReserved: 0 }
      );

      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00104',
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

      expect(res.status).toBe(409);
    });

    test('should reserve inventory correctly', async () => {
      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 100, quantityReserved: 0 }
      );

      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00105',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 10, unitPrice: 100 }],
        subtotal: 1000,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      await request(app)
        .post(`/api/sales-orders/${so._id}/confirm`)
        .set('Authorization', `Bearer ${managerToken}`);

      const inventory = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      expect(inventory.quantityReserved).toBe(10);
      expect(inventory.quantityOnHand).toBe(100);
    });
  });

  describe('POST /api/sales-orders/:id/fulfill', () => {
    test('should fulfill confirmed order', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00106',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 10, unitPrice: 100 }],
        subtotal: 1000,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
        createdBy: staffUser._id
      });

      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 100, quantityReserved: 10 }
      );

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/fulfill`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.salesOrder.status).toBe('FULFILLED');
    });

    test('should decrease both on-hand and reserved', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00107',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 5, unitPrice: 100 }],
        subtotal: 500,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
        createdBy: staffUser._id
      });

      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 50, quantityReserved: 5 }
      );

      await request(app)
        .post(`/api/sales-orders/${so._id}/fulfill`)
        .set('Authorization', `Bearer ${managerToken}`);

      const inventory = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      expect(inventory.quantityOnHand).toBe(45);
      expect(inventory.quantityReserved).toBe(0);
    });

    test('should prevent double fulfillment', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00108',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 5, unitPrice: 100 }],
        subtotal: 500,
        status: 'FULFILLED',
        fulfilledAt: new Date(),
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/fulfill`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/sales-orders/:id/cancel', () => {
    test('should cancel draft order', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00109',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 5, unitPrice: 100 }],
        subtotal: 500,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/cancel`)
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
      expect(res.body.salesOrder.status).toBe('CANCELLED');
    });

    test('should release reserved stock on confirmed cancellation', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00110',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 10, unitPrice: 100 }],
        subtotal: 1000,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
        createdBy: staffUser._id
      });

      await Inventory.findOneAndUpdate(
        { warehouse: warehouse._id, product: product1._id },
        { quantityOnHand: 100, quantityReserved: 10 }
      );

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/cancel`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);

      const inventory = await Inventory.findOne({ warehouse: warehouse._id, product: product1._id });
      expect(inventory.quantityReserved).toBe(0);
      expect(inventory.quantityOnHand).toBe(100);
    });

    test('should reject staff cancelling confirmed order', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00111',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product1._id, quantity: 10, unitPrice: 100 }],
        subtotal: 1000,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/cancel`)
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(403);
    });
  });
});
