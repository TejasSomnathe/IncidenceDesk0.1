const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Warehouse = require('../src/models/Warehouse');
const Product = require('../src/models/Product');
const Inventory = require('../src/models/Inventory');
const StockMovement = require('../src/models/StockMovement');
const bcrypt = require('bcryptjs');

let adminToken, managerToken, staffToken;
let warehouse, product;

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

  warehouse = await Warehouse.create({ name: 'Mov WH', code: 'WH-MOV', address: '1 St', city: 'City', state: 'State' });
  product = await Product.create({ name: 'Mov Product', sku: 'MOV-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 5 });
  await Inventory.create({ warehouse: warehouse._id, product: product._id, quantityOnHand: 100, quantityReserved: 0 });
});

describe('Stock Movements API', () => {
  describe('GET /api/inventory/movements', () => {
    test('should list movements with pagination', async () => {
      const res = await request(app)
        .get('/api/inventory/movements')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
      expect(res.data.movements).toBeDefined();
      expect(res.data.pagination).toBeDefined();
    });

    test('should filter by movement type', async () => {
      const res = await request(app)
        .get('/api/inventory/movements?movementType=ADJUSTMENT_IN')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
      for (const m of res.data.movements) {
        expect(m.movementType).toBe('ADJUSTMENT_IN');
      }
    });

    test('should filter by warehouse', async () => {
      const res = await request(app)
        .get(`/api/inventory/movements?warehouse=${warehouse._id}`)
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
    });

    test('should filter by product', async () => {
      const res = await request(app)
        .get(`/api/inventory/movements?product=${product._id}`)
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
    });

    test('should filter by date range', async () => {
      const start = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const end = new Date().toISOString();

      const res = await request(app)
        .get(`/api/inventory/movements?startDate=${start}&endDate=${end}`)
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
    });
  });
});
