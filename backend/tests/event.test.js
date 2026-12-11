const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const pool = require('../src/config/db');

describe('Events API', () => {
  let adminToken;
  let userToken;

  const adminEmail = 'tdd_admin@example.com';
  const userEmail = 'tdd_regular@example.com';

  beforeAll(async () => {
    await pool.query("DELETE FROM events WHERE event_code LIKE 'TDD-%'");
    await pool.query('DELETE FROM users WHERE email IN ($1, $2)', [adminEmail, userEmail]);

    const hash = await bcrypt.hash('Password@123', 10);
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')",
      ['Admin User', adminEmail, hash]
    );
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user')",
      ['Regular User', userEmail, hash]
    );

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: adminEmail, password: 'Password@123' });
    adminToken = adminLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: userEmail, password: 'Password@123' });
    userToken = userLogin.body.token;
  });

  beforeEach(async () => {
    await pool.query("DELETE FROM events WHERE event_code LIKE 'TDD-%'");
  });

  afterAll(async () => {
    await pool.query("DELETE FROM events WHERE event_code LIKE 'TDD-%'");
    await pool.query('DELETE FROM users WHERE email IN ($1, $2)', [adminEmail, userEmail]);
  });

  const sampleEvent = {
    event_code: 'TDD-CONF-01',
    name: 'Incubyte Craft Summit 2026',
    venue: 'Ahmedabad Convention Center',
    category: 'conference',
    event_date: '2026-12-25T10:00:00.000Z',
    ticket_price: 499.0,
    seats_available: 100,
  };

  describe('POST /api/events', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events').send(sampleEvent);
      expect(res.statusCode).toBe(401);
    });

    it('should forbid non-admin users from creating an event with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEvent);

      expect(res.statusCode).toBe(403);
    });

    it('should allow an admin to create a new event and return 201', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      expect(res.statusCode).toBe(201);
      expect(res.body.event).toHaveProperty('id');
      expect(res.body.event.event_code).toBe('TDD-CONF-01');
      expect(res.body.event.seats_available).toBe(100);
    });

    it('should reject duplicate event_code with 409 Conflict', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent, name: 'Duplicate Code Event' });

      expect(res.statusCode).toBe(409);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('GET /api/events', () => {
    it('should return only upcoming events and exclude past events', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      await pool.query(
        `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
         VALUES ('TDD-PAST-01', 'Past Concert', 'Mumbai', 'concert', '2025-01-01T10:00:00.000Z', 200, 50)`
      );

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(200);
      const codes = res.body.events.map((e) => e.event_code);
      expect(codes).toContain('TDD-CONF-01');
      expect(codes).not.toContain('TDD-PAST-01');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'TDD-CONC-02',
          name: 'Arijit Live Acoustic',
          venue: 'Pune Arena',
          category: 'concert',
          event_date: '2026-12-28T19:00:00.000Z',
          ticket_price: 1500.0,
          seats_available: 250,
        });
    });

    it('should filter events by category and price range', async () => {
      const res = await request(app)
        .get('/api/events/search?category=concert&min_price=1000&max_price=2000')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.events.length).toBe(1);
      expect(res.body.events[0].event_code).toBe('TDD-CONC-02');
    });

    it('should search events by name and venue (case-insensitive)', async () => {
      const res = await request(app)
        .get('/api/events/search?name=incubyte&venue=ahmedabad')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.events.length).toBe(1);
      expect(res.body.events[0].event_code).toBe('TDD-CONF-01');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    let createdEventId;

    beforeEach(async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);
      createdEventId = created.body.event.id;
    });

    it('should allow admin to update event details and keep same event_code', async () => {
      const res = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'TDD-CONF-01',
          name: 'Updated Craft Summit',
          venue: 'Pune Tech Park',
          category: 'conference',
          event_date: '2026-12-26T10:00:00.000Z',
          ticket_price: 599.0,
          seats_available: 120,
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.event.name).toBe('Updated Craft Summit');
      expect(res.body.event.venue).toBe('Pune Tech Park');
    });

    it('should reject updating event_code to another existing event code with 409', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'TDD-OTHER-99',
          name: 'Other Event',
          venue: 'Delhi',
          category: 'sports',
          event_date: '2026-12-30T10:00:00.000Z',
          ticket_price: 300,
          seats_available: 50,
        });

      const res = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...sampleEvent,
          event_code: 'TDD-OTHER-99',
        });

      expect(res.statusCode).toBe(409);
    });

    it('should forbid regular user from deleting an event with 403', async () => {
      const res = await request(app)
        .delete(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(403);
    });

    it('should allow admin to delete an event and return 200', async () => {
      const res = await request(app)
        .delete(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('message');
    });
  });
});