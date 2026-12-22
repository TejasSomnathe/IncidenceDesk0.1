const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Warehouse = require('../src/models/Warehouse');
const Supplier = require('../src/models/Supplier');
const PurchaseOrder = require('../src/models/PurchaseOrder');
const Inventory = require('../src/models/Inventory');
const bcrypt = require('bcryptjs');

let adminToken, managerToken, staffToken;
let adminUser, managerUser, staffUser;

const getAuthToken = async (role) => {
  const email = `${role}@test.com`;
  const user = await User.findOne({ email });
  if (!user) {
    const hash = await bcrypt.hash('password123', 4);
    const newUser = await User.create({ name: role, email, passwordHash: hash, role, isActive: true });
    const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
    return { token: res.body.token, user: newUser };
  }
  const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
  return { token: res.body.token, user };
};

beforeAll(async () => {
  const admin = await getAuthToken('admin');
  const manager = await getAuthToken('manager');
  const staff = await getAuthToken('staff');
  adminToken = admin.token;
  managerToken = manager.token;
  staffToken = staff.token;
  adminUser = admin.user;
  managerUser = manager.user;
  staffUser = staff.user;
});

describe('Role-based Authorization', () => {
  describe('Products', () => {
    test('Admin can create product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Admin Product',
          sku: 'ADM-001',
          category: 'Electronics',
          unitPrice: 100,
          costPrice: 50,
          reorderLevel: 5
        });
      expect(res.status).toBe(201);
    });

    test('Manager can create product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Manager Product',
          sku: 'MGR-001',
          category: 'Electronics',
          unitPrice: 100,
          costPrice: 50,
          reorderLevel: 5
        });
      expect(res.status).toBe(201);
    });

    test('Staff cannot create product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          name: 'Staff Product',
          sku: 'STF-001',
          category: 'Electronics',
          unitPrice: 100,
          costPrice: 50,
          reorderLevel: 5
        });
      expect(res.status).toBe(403);
    });

    test('Staff can view products', async () => {
      const res = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${staffToken}`);
      expect(res.status).toBe(200);
    });
  });

  describe('Warehouses', () => {
    test('Admin can create warehouse', async () => {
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
    });

    test('Manager cannot create warehouse', async () => {
      const res = await request(app)
        .post('/api/warehouses')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Test Warehouse',
          code: 'WH-TEST2',
          address: '123 Test St',
          city: 'Test City',
          state: 'Test State'
        });
      expect(res.status).toBe(403);
    });

    test('Staff cannot create warehouse', async () => {
      const res = await request(app)
        .post('/api/warehouses')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          name: 'Test Warehouse',
          code: 'WH-TEST3',
          address: '123 Test St',
          city: 'Test City',
          state: 'Test State'
        });
      expect(res.status).toBe(403);
    });
  });

  describe('Purchase Orders', () => {
    let warehouse, supplier, product;

    beforeAll(async () => {
      warehouse = await Warehouse.create({ name: 'Test WH', code: 'WH-TST', address: '1 St', city: 'City', state: 'State' });
      supplier = await Supplier.create({ name: 'Test Supplier', email: 'sup@test.com', phone: '123', city: 'City' });
      product = await Product.create({ name: 'Test Product', sku: 'TST-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 5 });
    });

    test('Admin can create purchase order', async () => {
      const res = await request(app)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          supplier: supplier._id.toString(),
          warehouse: warehouse._id.toString(),
          items: [{ product: product._id.toString(), orderedQuantity: 10, unitCost: 50 }]
        });
      expect(res.status).toBe(201);
    });

    test('Manager can create purchase order', async () => {
      const res = await request(app)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          supplier: supplier._id.toString(),
          warehouse: warehouse._id.toString(),
          items: [{ product: product._id.toString(), orderedQuantity: 10, unitCost: 50 }]
        });
      expect(res.status).toBe(201);
    });

    test('Staff cannot create purchase order', async () => {
      const res = await request(app)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          supplier: supplier._id.toString(),
          warehouse: warehouse._id.toString(),
          items: [{ product: product._id.toString(), orderedQuantity: 10, unitCost: 50 }]
        });
      expect(res.status).toBe(403);
    });

    test('Staff cannot receive purchase order', async () => {
      const po = await PurchaseOrder.create({
        purchaseOrderNumber: 'PO-2026-00001',
        supplier: supplier._id,
        warehouse: warehouse._id,
        items: [{ product: product._id, orderedQuantity: 10, receivedQuantity: 0, unitCost: 50 }],
        status: 'ORDERED',
        createdBy: adminUser._id
      });

      const res = await request(app)
        .post(`/api/purchase-orders/${po._id}/receive`)
        .set('Authorization', `Bearer ${staffToken}`)
        .send({ items: [{ product: product._id.toString(), quantity: 5 }] });
      expect(res.status).toBe(403);
    });
  });

  describe('Sales Orders', () => {
    let warehouse, product;

    beforeAll(async () => {
      warehouse = await Warehouse.create({ name: 'Sales WH', code: 'WH-SLS', address: '1 St', city: 'City', state: 'State' });
      product = await Product.create({ name: 'Sales Product', sku: 'SLS-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 5 });
      await Inventory.create({ warehouse: warehouse._id, product: product._id, quantityOnHand: 100, quantityReserved: 0 });
    });

    test('Staff can create sales order', async () => {
      const res = await request(app)
        .post('/api/sales-orders')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          customerName: 'Test Customer',
          customerEmail: 'customer@test.com',
          warehouse: warehouse._id.toString(),
          items: [{ product: product._id.toString(), quantity: 5 }]
        });
      expect(res.status).toBe(201);
    });

    test('Staff cannot confirm sales order', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00001',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product._id, quantity: 5, unitPrice: 100 }],
        subtotal: 500,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/confirm`)
        .set('Authorization', `Bearer ${staffToken}`);
      expect(res.status).toBe(403);
    });

    test('Manager can confirm sales order', async () => {
      const so = await SalesOrder.create({
        salesOrderNumber: 'SO-2026-00002',
        customerName: 'Test',
        customerEmail: 'test@test.com',
        warehouse: warehouse._id,
        items: [{ product: product._id, quantity: 5, unitPrice: 100 }],
        subtotal: 500,
        status: 'DRAFT',
        createdBy: staffUser._id
      });

      const res = await request(app)
        .post(`/api/sales-orders/${so._id}/confirm`)
        .set('Authorization', `Bearer ${managerToken}`);
      expect(res.status).toBe(200);
    });
  });

  describe('Inventory Adjustments', () => {
    let warehouse, product;

    beforeAll(async () => {
      warehouse = await Warehouse.create({ name: 'Adj WH', code: 'WH-ADJ', address: '1 St', city: 'City', state: 'State' });
      product = await Product.create({ name: 'Adj Product', sku: 'ADJ-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 5 });
      await Inventory.create({ warehouse: warehouse._id, product: product._id, quantityOnHand: 100, quantityReserved: 0 });
    });

    test('Admin can adjust inventory', async () => {
      const res = await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product._id.toString(),
          quantity: 10,
          type: 'IN',
          reason: 'Test adjustment'
        });
      expect(res.status).toBe(200);
    });

    test('Manager can adjust inventory', async () => {
      const res = await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product._id.toString(),
          quantity: 5,
          type: 'OUT',
          reason: 'Test adjustment out'
        });
      expect(res.status).toBe(200);
    });

    test('Staff cannot adjust inventory', async () => {
      const res = await request(app)
        .post('/api/inventory/adjustments')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          warehouse: warehouse._id.toString(),
          product: product._id.toString(),
          quantity: 5,
          type: 'IN',
          reason: 'Test'
        });
      expect(res.status).toBe(403);
    });
  });

  describe('User Management', () => {
    test('Admin can create users', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'New Manager',
          email: 'newmgr@test.com',
          password: 'password123',
          role: 'manager'
        });
      expect(res.status).toBe(201);
    });

    test('Admin cannot create admin users via API', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'New Admin',
          email: 'newadmin@test.com',
          password: 'password123',
          role: 'admin'
        });
      expect(res.status).toBe(400);
    });

    test('Manager cannot create users', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'New Staff',
          email: 'newstaff@test.com',
          password: 'password123',
          role: 'staff'
        });
      expect(res.status).toBe(403);
    });
  });
});
