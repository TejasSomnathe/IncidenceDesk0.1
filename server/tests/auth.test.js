const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const bcrypt = require('bcryptjs');

describe('Authentication', () => {
  describe('POST /api/auth/register', () => {
    test('should register a new staff user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
          confirmPassword: 'password123'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('staff');
      expect(res.body.user.isActive).toBe(true);
      expect(res.body.token).toBeDefined();
    });

    test('should reject duplicate email', async () => {
      await User.create({
        name: 'Existing',
        email: 'existing@example.com',
        passwordHash: await bcrypt.hash('pass', 4),
        role: 'staff'
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test',
          email: 'existing@example.com',
          password: 'password123',
          confirmPassword: 'password123'
        });

      expect(res.status).toBe(409);
    });

    test('should reject invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test',
          email: 'invalid-email',
          password: 'password123',
          confirmPassword: 'password123'
        });

      expect(res.status).toBe(400);
    });

    test('should reject mismatched passwords', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test',
          email: 'test@example.com',
          password: 'password123',
          confirmPassword: 'different123'
        });

      expect(res.status).toBe(400);
    });

    test('should ignore role from registration', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test',
          email: 'test@example.com',
          password: 'password123',
          confirmPassword: 'password123',
          role: 'admin'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('staff');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      const hash = await bcrypt.hash('password123', 4);
      await User.create({
        name: 'Test User',
        email: 'test@example.com',
        passwordHash: hash,
        role: 'staff'
      });
    });

    test('should login with correct credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe('test@example.com');
    });

    test('should reject wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' });

      expect(res.status).toBe(401);
    });

    test('should reject non-existent user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nonexistent@example.com', password: 'password123' });

      expect(res.status).toBe(401);
    });

    test('should reject inactive user', async () => {
      await User.findOneAndUpdate({ email: 'test@example.com' }, { isActive: false });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    let token;
    let user;

    beforeEach(async () => {
      const hash = await bcrypt.hash('password123', 4);
      user = await User.create({
        name: 'Test User',
        email: 'test@example.com',
        passwordHash: hash,
        role: 'staff'
      });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'password123' });
      token = loginRes.body.token;
    });

    test('should return current user with valid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('test@example.com');
    });

    test('should reject missing token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    test('should reject invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here');
      expect(res.status).toBe(401);
    });

    test('should reject expired token', async () => {
      const jwt = require('jsonwebtoken');
      const expiredToken = jwt.sign(
        { id: user._id, role: user.role },
        'test-secret-key-for-testing-only',
        { expiresIn: '-1h' }
      );

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(res.status).toBe(401);
    });
  });
});
