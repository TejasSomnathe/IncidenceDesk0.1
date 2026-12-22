const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Warehouse = require('../src/models/Warehouse');
const Supplier = require('../src/models/Supplier');
const Product = require('../src/models/Product');
const PurchaseOrder = require('../src/models/PurchaseOrder');
const Inventory = require('../src/models/Inventory');
const StockMovement = require('../src/models/StockMovement');
const bcrypt = require('bcryptjs');

let adminToken, managerToken;
let warehouse, supplier, product1, product2;

beforeAll(async () => {
  const hash = await bcrypt.hash('password123', 4);
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin', isActive: true });
  const manager = await User.create({ name: 'Manager', email: 'manager@test.com', passwordHash: hash, role: 'manager', isActive: true });
  const adminRes = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
  const mgrRes = await request(app).post('/api/auth/login').send({ email: 'manager@test.com', password: 'password123' });
  adminToken = adminRes.body.token;
  managerToken = mgrRes.body.token;

  warehouse = await Warehouse.create({ name: 'Test WH', code: 'WH-TST', address: '1 St', city: 'City', state: 'State' });
  supplier = await Supplier.create({ name: 'Test Supplier', email: 'sup@test.com', phone: '123', city: 'City' });
  product1 = await Product.create({ name: 'Product 1', sku: 'PRD-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 5 });
  product2 = await Product.create({ name: 'Product 2', sku: 'PRD-002', category: 'Test', unitPrice: 200, costPrice: 100, reorderLevel: 5 });
});

describe('Purchase Orders API', () => {
  describe('POST /api/purchase-orders', () => {
    test('should create draft purchase order', async () => {
      const res = await request(app)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          supplier: supplier._id.toString(),
          warehouse: warehouse._id.toString(),
          items: [
            { product: product1._id.toString(), orderedQuantity: 10, unitCost: 50 },
            { product: product2._id.toString(), orderedQuantity: 5, unitCost: 100 }
          ],
          notes: 'Test order'
        });

      expect(res.status).toBe(201);
      expect(res.body.purchaseOrder.status).toBe('DRAFT');
      expect(res.body.purchaseOrder.items).toHaveLength(2);
    });

    test('should reject duplicate products in order', async () => {
      const res = await request(app)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          supplier: supplier._id.toString(),
          warehouse: warehouse._id.toString(),
          items: [
            { product: product1._id.toString(), orderedQuantity: 10, unitCost: 50 },
            { product: product1._id.toString(), orderedQuantity: 5, unitCost: 50 }
          ]
        });

      expect(res.status).toBe(400);
    });

    test('should reject negative unit cost', async () => {
      const res = await request(app)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          supplier: supplier._id.toString(),
          warehouse: warehouse._id.toString(),
          items: [{ product: product1._id.toString(), orderedQuantity: 10, unitCost: -50 }]
        });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/purchase-orders/:id/place', () => {
    test('should place draft order', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00010',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 10, receivedQuantity: 0, unitCost: 50 }],
        status: 'DRAFT',
        createdBy: adminToken
      });

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/place`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.purchaseOrder.status).toBe('ORDERED');
    });

    test('should reject placing non-draft order', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00011',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 10, receivedQuantity: 0, unitCost: 50 }],
        status: 'ORDERED',
        createdBy: adminToken
      });

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/place`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/purchase-orders/:id/receive', () => {
    test('should receive partial stock', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00012',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 10, receivedQuantity: 0, unitCost: 50 }],
        status: 'ORDERED',
        createdBy: adminToken
      });

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/receive`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ items: [{ product: product1._id.toString(), quantity: 5 }] });

      expect(res.status).toBe(200);
      expect(res.body.purchaseOrder.status).toBe('PARTIALLY_RECEIVED');
    });

    test('should complete order when all received', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00013',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 10, receivedQuantity: 5, unitCost: 50 }],
        status: 'PARTIALLY_RECEIVED',
        createdBy: adminToken
      });

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/receive`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ items: [{ product: product1._id.toString(), quantity: 5 }] });

      expect(res.status).toBe(200);
      expect(res.body.purchaseOrder.status).toBe('RECEIVED');
    });

    test('should reject receiving more than ordered', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00014',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 10, receivedQuantity: 0, unitCost: 50 }],
        status: 'ORDERED',
        createdBy: adminToken
      });

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/receive`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ items: [{ product: product1._id.toString(), quantity: 15 }] });

      expect(res.status).toBe(400);
    });

    test('should create stock movement records', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00015',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 10, receivedQuantity: 0, unitCost: 50 }],
        status: 'ORDERED',
        createdBy: adminToken
      });

      await request(app)
        .post(`/api/purchase-orders/${po._id}/receive`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ items: [{ product: product1._id.toString(), quantity: 10 }] });

      const movements = await StockMovement.find({ referenceId: po._id });
      expect(movements.length).toBeGreaterThan(0);
      expect(movements[0].movementType).toBe('PURCHASE_RECEIPT');
    });
  });

  describe('POST /api/purchase-orders/:id/cancel', () => {
    test('should cancel draft order', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00016',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 10, receivedQuantity: 0, unitCost: 50 }],
        status: 'DRAFT',
        createdBy: adminToken
      });

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.purchaseOrder.status).toBe('CANCELLED');
    });

    test('should reject cancel with received items', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00017',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product1._id, orderedQuantity: 10, receivedQuantity: 5, unitCost: 50 }],
        status: 'PARTIALLY_RECEIVED',
        createdBy: adminToken
      });

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
    });
  });
});
