const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Supplier = require('../src/models/Supplier');
const bcrypt = require('bcryptjs');

let adminToken;

beforeAll(async () => {
  const hash = await bcrypt.hash('password123', 4);
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin', isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
  adminToken = res.body.token;
});

describe('Suppliers API', () => {
  describe('POST /api/suppliers', () => {
    test('should create a supplier', async () => {
      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Supplier',
          email: 'supplier@test.com',
          phone: '1234567890',
          address: '123 Supplier St',
          city: 'Supplier City'
        });

      expect(res.status).toBe(201);
      expect(res.body.supplier.name).toBe('Test Supplier');
    });

    test('should reject invalid email', async () => {
      const res = await request(app)
        .post('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Bad Supplier',
          email: 'invalid-email',
          city: 'City'
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/suppliers', () => {
    test('should list suppliers with pagination', async () => {
      const res = await request(app)
        .get('/api/suppliers')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.suppliers).toBeDefined();
      expect(res.body.pagination).toBeDefined();
    });
  });

  describe('GET /api/suppliers/:id', () => {
    test('should return supplier by ID', async () => {
      const supplier = await Supplier.findOne({ email: 'supplier@test.com' });
      const res = await request(app)
        .get(`/api/suppliers/${supplier._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.supplier.email).toBe('supplier@test.com');
    });
  });

  describe('PATCH /api/suppliers/:id', () => {
    test('should update supplier', async () => {
      const supplier = await Supplier.findOne({ email: 'supplier@test.com' });
      const res = await request(app)
        .patch(`/api/suppliers/${supplier._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Supplier', phone: '0987654321' });

      expect(res.status).toBe(200);
      expect(res.body.supplier.name).toBe('Updated Supplier');
    });

    test('should deactivate supplier', async () => {
      const supplier = await Supplier.findOne({ email: 'supplier@test.com' });
      const res = await request(app)
        .patch(`/api/suppliers/${supplier._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.supplier.isActive).toBe(false);
    });
  });
});
