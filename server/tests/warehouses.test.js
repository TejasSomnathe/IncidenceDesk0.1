const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Warehouse = require('../src/models/Warehouse');
const bcrypt = require('bcryptjs');

let adminToken;

beforeAll(async () => {
  const hash = await bcrypt.hash('password123', 4);
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin', isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
  adminToken = res.body.token;
});

describe('Warehouses API', () => {
  describe('POST /api/warehouses', () => {
    test('should create a warehouse', async () => {
      const res = await request(app)
        .post('/api/warehouses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Warehouse',
          code: 'WH-TEST',
          address: '123 Test St',
          city: 'Test City',
          state: 'Test State'
        });

      expect(res.status).toBe(201);
      expect(res.body.warehouse.name).toBe('Test Warehouse');
      expect(res.body.warehouse.code).toBe('WH-TEST');
    });

    test('should reject duplicate warehouse code', async () => {
      const res = await request(app)
        .post('/api/warehouses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Another Warehouse',
          code: 'WH-TEST',
          address: '456 Other St',
          city: 'Other City',
          state: 'Other State'
        });

      expect(res.status).toBe(409);
    });
  });

  describe('GET /api/warehouses', () => {
    test('should list warehouses with pagination', async () => {
      const res = await request(app)
        .get('/api/warehouses')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.warehouses).toBeDefined();
      expect(res.body.pagination).toBeDefined();
    });

    test('should filter by isActive', async () => {
      const res = await request(app)
        .get('/api/warehouses?isActive=true')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      for (const wh of res.body.warehouses) {
        expect(wh.isActive).toBe(true);
      }
    });
  });

  describe('GET /api/warehouses/:id', () => {
    test('should return warehouse by ID', async () => {
      const warehouse = await Warehouse.findOne({ code: 'WH-TEST' });
      const res = await request(app)
        .get(`/api/warehouses/${warehouse._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.warehouse.code).toBe('WH-TEST');
    });
  });

  describe('PATCH /api/warehouses/:id', () => {
    test('should update warehouse', async () => {
      const warehouse = await Warehouse.findOne({ code: 'WH-TEST' });
      const res = await request(app)
        .patch(`/api/warehouses/${warehouse._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Warehouse', city: 'New City' });

      expect(res.status).toBe(200);
      expect(res.body.warehouse.name).toBe('Updated Warehouse');
      expect(res.body.warehouse.city).toBe('New City');
    });

    test('should reject duplicate code on update', async () => {
      await Warehouse.create({ name: 'WH2', code: 'WH-002', address: '2 St', city: 'City', state: 'State' });
      const warehouse = await Warehouse.findOne({ code: 'WH-TEST' });

      const res = await request(app)
        .patch(`/api/warehouses/${warehouse._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ code: 'WH-002' });

      expect(res.status).toBe(409);
    });

    test('should deactivate warehouse', async () => {
      const warehouse = await Warehouse.findOne({ code: 'WH-TEST' });
      const res = await request(app)
        .patch(`/api/warehouses/${warehouse._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.warehouse.isActive).toBe(false);
    });
  });
});
