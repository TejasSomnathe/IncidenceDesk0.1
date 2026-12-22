const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Warehouse = require('../src/models/Warehouse');
const Product = require('../src/models/Product');
const Inventory = require('../src/models/Inventory');
const StockMovement = require('../src/models/StockMovement');
const bcrypt = require('bcryptjs');

let adminToken, managerToken, staffToken;
let warehouse, product1, product2;

beforeAll(async () => {
  const hash = await bcrypt.hash('password123', 4);
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin', isActive: true });
  const manager = await User.create({ name: 'Manager', email: 'manager@test.com', passwordHash: hash, role: 'manager', isActive: true });
  const staff = await User.create({ name: 'Staff', email: 'staff@test.com', passwordHash: hash, role: 'staff', isActive: true });

  const adminRes = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
  const mgrRes = await request(app).post('/api/auth/login').send({ email: 'manager@test.com', password: 'password123' });
  const staffRes = await request(app).post('/api/auth/login').send({ email: 'staff@test.com', password: 'password123' });

  adminToken = adminRes.body.token;
  managerToken = mgrRes.body.token;
  staffToken = staffRes.body.token;

  warehouse = await Warehouse.create({ name: 'Inv WH', code: 'WH-INV', address: '1 St', city: 'City', state: 'State' });
  product1 = await Product.create({ name: 'Product 1', sku: 'PRD-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 10 });
  product2 = await Product.create({ name: 'Product 2', sku: 'PRD-002', category: 'Test', unitPrice: 200, costPrice: 100, reorderLevel: 5 });

  await Inventory.create({ warehouse: warehouse._id, product: product1._id, quantityOnHand: 100, quantityReserved: 20 });
  await Inventory.create({ warehouse: warehouse._id, product: product2._id, quantityOnHand: 5, quantityReserved: 0 });
});

describe('Inventory API', () => {
  describe('GET /api/inventory', () => {
    test('should list inventory with available quantities', async () => {
      const res = await request(app)
        .get('/api/inventory')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
      expect(res.body.inventory).toBeDefined();
      const item = res.body.inventory.find(i => i.sku === 'PRD-001');
      expect(item.availableQuantity).toBe(80);
      expect(item.stockStatus).toBe('OK');
    });

    test('should calculate low stock correctly', async () => {
      const res = await request(app)
        .get('/api/inventory?lowStock=true')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
      const item = res.body.inventory.find(i => i.sku === 'PRD-002');
      expect(item).toBeDefined();
      expect(item.availableQuantity).toBe(5);
      expect(item.stockStatus).toBe('LOW_STOCK');
    });

    test('should filter by warehouse', async () => {
      const res = await request(app)
        .get(`/api/inventory?warehouse=${warehouse._id}`)
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
    });

    test('should sort by available quantity', async () => {
      const res = await request(app)
        .get('/api/inventory?sortBy=availableQuantity:asc')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
    });
  });

  describe('POST /api/inventory/adjustments', () => {
    test('admin can increase stock', async () => {
      const res = await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product1._id.toString(),
          quantity: 10,
          type: 'IN',
          reason: 'Test increase'
        });

      expect(res.status).toBe(200);
      expect(res.body.inventory.quantityOnHand).toBe(110);
    });

    test('admin can decrease stock', async () => {
      const res = await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product1._id.toString(),
          quantity: 5,
          type: 'OUT',
          reason: 'Test decrease'
        });

      expect(res.status).toBe(200);
      expect(res.body.inventory.quantityOnHand).toBe(105);
    });

    test('should reject decrease below reserved', async () => {
      const res = await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product1._id.toString(),
          quantity: 100,
          type: 'OUT',
          reason: 'Too much'
        });

      expect(res.status).toBe(409);
    });

    test('should reject staff adjustment', async () => {
      const res = await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product1._id.toString(),
          quantity: 10,
          type: 'IN',
          reason: 'Test'
        });

      expect(res.status).toBe(403);
    });

    test('should create stock movement record', async () => {
      await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product1._id.toString(),
          quantity: 10,
          type: 'IN',
          reason: 'Movement test'
        });

      const movements = await StockMovement.find({ movementType: 'ADJUSTMENT_IN' });
      expect(movements.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/inventory/movements', () => {
    test('should list stock movements with filters', async () => {
      const res = await request(app)
        .get('/api/inventory/movements')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
      expect(res.body.movements).toBeDefined();
    });

    test('should filter by movement type', async () => {
      const res = await request(app)
        .get('/api/inventory/movements?movementType=ADJUSTMENT_IN')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
    });
  });
});
