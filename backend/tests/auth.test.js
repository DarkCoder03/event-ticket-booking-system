const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');
const { authLimiter } = require('../src/middlewares/rateLimit.middleware');

describe('Auth API', () => {
  const testEmail = 'tdd_user@example.com';

  beforeEach(async () => {
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail]);
    if (authLimiter && typeof authLimiter.reset === 'function') authLimiter.reset();
  });

  afterAll(async () => {
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail]);
    if (authLimiter && typeof authLimiter.reset === 'function') authLimiter.reset();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user and return 201 with JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Anup Ojha',
        email: testEmail,
        password: 'Password@123',
      });
      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe(testEmail);
      expect(res.body.user).not.toHaveProperty('password_hash');
    });

    it('should return 409 Conflict if email is already registered', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Anup Ojha',
        email: testEmail,
        password: 'Password@123',
      });
      const res = await request(app).post('/api/auth/register').send({
        name: 'Anup Duplicate',
        email: testEmail,
        password: 'Password@123',
      });
      expect(res.statusCode).toBe(409);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Anup Ojha',
        email: testEmail,
        password: 'Password@123',
      });
    });

    it('should login with valid credentials and return 200 with JWT token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: testEmail,
        password: 'Password@123',
      });
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('token');
    });

    it('should return 401 Unauthorized for invalid password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: testEmail,
        password: 'WrongPassword!',
      });
      expect(res.statusCode).toBe(401);
    });

    it('should rate-limit repeated brute-force login attempts with 429', async () => {
      for (let i = 0; i < 15; i += 1) {
        await request(app).post('/api/auth/login').send({
          email: 'brute_force_probe@example.com',
          password: 'WrongPassword!',
        });
      }
      const blockedRes = await request(app).post('/api/auth/login').send({
        email: 'brute_force_probe@example.com',
        password: 'WrongPassword!',
      });
      expect(blockedRes.statusCode).toBe(429);
    }, 20000);
  });
});