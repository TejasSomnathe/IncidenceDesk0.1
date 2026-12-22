const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const bcrypt = require('bcryptjs');

let adminToken;

beforeAll(async () => {
  const hash = await bcrypt.hash('password123', 4);
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin', isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
  adminToken = res.body.token;
});

describe('Products API', () => {
  describe('POST /api/products', () => {
    test('should create a product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Product',
          sku: 'TST-001',
          category: 'Electronics',
          unitPrice: 2999,
          costPrice: 1800,
          reorderLevel: 10
        });

      expect(res.status).toBe(201);
      expect(res.body.product.name).toBe('Test Product');
      expect(res.body.product.sku).toBe('TST-001');
    });

    test('should reject duplicate SKU', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Another Product',
          sku: 'TST-001',
          category: 'Electronics',
          unitPrice: 100,
          costPrice: 50,
          reorderLevel: 5
        });

      expect(res.status).toBe(409);
    });

    test('should reject negative unit price', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Bad Product',
          sku: 'BAD-001',
          category: 'Electronics',
          unitPrice: -100,
          costPrice: 50,
          reorderLevel: 5
        });

      expect(res.status).toBe(400);
    });

    test('should reject negative cost price', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Bad Product',
          sku: 'BAD-002',
          category: 'Electronics',
          unitPrice: 100,
          costPrice: -50,
          reorderLevel: 5
        });

      expect(res.status).toBe(400);
    });

    test('should reject negative reorder level', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Bad Product',
          sku: 'BAD-003',
          category: 'Electronics',
          unitPrice: 100,
          costPrice: 50,
          reorderLevel: -5
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/products', () => {
    test('should list products with pagination', async () => {
      const res = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.products).toBeDefined();
      expect(res.body.pagination).toBeDefined();
    });

    test('should filter by category', async () => {
      const res = await request(app)
        .get('/api/products?category=Electronics')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      for (const product of res.body.products) {
        expect(product.category).toBe('Electronics');
      }
    });

    test('should search by name', async () => {
      const res = await request(app)
        .get('/api/products?search=Test')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
    });
  });

  describe('GET /api/products/:id', () => {
    test('should return product by ID', async () => {
      const product = await Product.findOne({ sku: 'TST-001' });
      const res = await request(app)
        .get(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.product.sku).toBe('TST-001');
    });

    test('should return 404 for invalid ID', async () => {
      const res = await request(app)
        .get('/api/products/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /api/products/:id', () => {
    test('should update product', async () => {
      const product = await Product.findOne({ sku: 'TST-001' });
      const res = await request(app)
        .patch(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Product', unitPrice: 3499 });

      expect(res.status).toBe(200);
      expect(res.body.product.name).toBe('Updated Product');
      expect(res.body.product.unitPrice).toBe(3499);
    });

    test('should reject duplicate SKU on update', async () => {
      const product1 = await Product.findOne({ sku: 'TST-001' });
      const product2 = await Product.create({ name: 'P2', sku: 'P2-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 5 });

      const res = await request(app)
        .patch(`/api/products/${product2._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ sku: 'TST-001' });

      expect(res.status).toBe(409);
    });

    test('should deactivate product', async () => {
      const product = await Product.findOne({ sku: 'TST-001' });
      const res = await request(app)
        .patch(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.product.isActive).toBe(false);
    });
  });
});
