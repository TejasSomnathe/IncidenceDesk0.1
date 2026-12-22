const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Warehouse = require('../src/models/Warehouse');
const Supplier = require('../src/models/Supplier');
const Product = require('../src/models/Product');
const Inventory = require('../src/models/Inventory');
const PurchaseOrder = require('../src/models/PurchaseOrder');
const SalesOrder = require('../src/models/SalesOrder');
const StockMovement = require('../src/models/StockMovement');
const bcrypt = require('bcryptjs');

let adminToken;
let warehouse, supplier, product1, product2;

beforeAll(async () => {
  const hash = await bcrypt.hash('password123', 4);
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin', isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
  adminToken = res.body.token;

  warehouse = await Warehouse.create({ name: 'Dash WH', code: 'WH-DSH', address: '1 St', city: 'City', state: 'State' });
  supplier = await Supplier.create({ name: 'Dash Supplier', email: 'dash@test.com', phone: '123', city: 'City' });
  product1 = await Product.create({ name: 'Dash Product 1', sku: 'DSH-001', category: 'Test', unitPrice: 100, costPrice: 50, reorderLevel: 10 });
  product2 = await Product.create({ name: 'Dash Product 2', sku: 'DSH-002', category: 'Test', unitPrice: 200, costPrice: 100, reorderLevel: 5 });

  await Inventory.create({ warehouse: warehouse._id, product: product1._id, quantityOnHand: 100, quantityReserved: 20 });
  await Inventory.create({ warehouse: warehouse._id, product: product2._id, quantityOnHand: 3, quantityReserved: 0 });
});

describe('Dashboard API', () => {
  test('should return dashboard summary with KPIs', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.kpis).toBeDefined();
    expect(res.body.kpis.totalProducts).toBeGreaterThanOrEqual(2);
    expect(res.body.kpis.totalWarehouses).toBeGreaterThanOrEqual(1);
    expect(res.body.kpis.totalSuppliers).toBeGreaterThanOrEqual(1);
    expect(res.body.kpis.totalOnHand).toBeGreaterThan(0);
    expect(res.body.kpis.totalReserved).toBeGreaterThanOrEqual(0);
    expect(res.body.kpis.totalAvailable).toBe(res.body.kpis.totalOnHand - res.body.kpis.totalReserved);
    expect(res.body.kpis.lowStockCount).toBeGreaterThanOrEqual(0);
  });

  test('should include inventory by warehouse', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.inventoryByWarehouse).toBeDefined();
    expect(Array.isArray(res.body.inventoryByWarehouse)).toBe(true);
  });

  test('should include low stock products', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.lowStockProducts).toBeDefined();
    expect(Array.isArray(res.body.lowStockProducts)).toBe(true);
  });

  test('should include recent movements', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.recentMovements).toBeDefined();
    expect(Array.isArray(res.body.recentMovements)).toBe(true);
  });

  test('should include recent purchase orders', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.recentPurchaseOrders).toBeDefined();
    expect(Array.isArray(res.body.recentPurchaseOrders)).toBe(true);
  });

  test('should include recent sales orders', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.recentSalesOrders).toBeDefined();
    expect(Array.isArray(res.body.recentSalesOrders)).toBe(true);
  });

  test('should include top selling products', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.topSellingProducts).toBeDefined();
    expect(Array.isArray(res.body.topSellingProducts)).toBe(true);
  });

  test('should return zeros for empty database', async () => {
    await User.deleteMany({ email: { $ne: 'admin@test.com' } });
    await Warehouse.deleteMany({});
    await Supplier.deleteMany({});
    await Product.deleteMany({});
    await Inventory.deleteMany({});
    await PurchaseOrder.deleteMany({});
    await SalesOrder.deleteMany({});
    await StockMovement.deleteMany({});

    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.kpis.totalProducts).toBe(0);
    expect(res.body.kpis.totalWarehouses).toBe(0);
    expect(res.body.kpis.totalSuppliers).toBe(0);
    expect(res.body.kpis.totalOnHand).toBe(0);
    expect(res.body.kpis.totalReserved).toBe(0);
    expect(res.body.kpis.totalAvailable).toBe(0);
    expect(res.body.kpis.lowStockCount).toBe(0);
    expect(res.body.kpis.fulfilledThisMonth).toBe(0);
    expect(res.body.kpis.salesValueThisMonth).toBe(0);
  });
});
