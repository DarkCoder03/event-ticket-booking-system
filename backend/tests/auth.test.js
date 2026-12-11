const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

describe('Auth API', () => {
  const testEmail = 'tdd_user@example.com';

  beforeEach(async () => {
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail]);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail]);
    await pool.end();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user and return 201 with JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Anup Ojha',
          email: testEmail,
          password: 'Password@123',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toHaveProperty('id');
      expect(res.body.user.email).toBe(testEmail);
      expect(res.body.user).not.toHaveProperty('password_hash');
    });

    it('should reject duplicate email with 409 Conflict', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Anup Ojha',
          email: testEmail,
          password: 'Password@123',
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Another User',
          email: testEmail,
          password: 'Password@456',
        });

      expect(res.statusCode).toBe(409);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Anup Ojha',
          email: testEmail,
          password: 'Password@123',
        });
    });

    it('should authenticate valid credentials and return 200 with JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'Password@123',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe(testEmail);
      expect(res.body.user).not.toHaveProperty('password_hash');
    });

    it('should reject wrong password with 401 Unauthorized', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'WrongPassword!',
        });

      expect(res.statusCode).toBe(401);
      expect(res.body).toHaveProperty('error');
    });
  });
});