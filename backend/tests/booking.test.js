const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const pool = require('../src/config/db');
const { authLimiter } = require('../src/middlewares/rateLimit.middleware');

describe('Bookings & Seats API', () => {
  let adminToken;
  let userToken;
  let otherUserToken;
  let upcomingEventId;
  let pastEventId;

  const adminEmail = 'tdd_book_admin@example.com';
  const userEmail = 'tdd_book_user@example.com';
  const otherEmail = 'tdd_book_other@example.com';

  beforeAll(async () => {
    if (authLimiter && typeof authLimiter.reset === 'function') authLimiter.reset();
    await pool.query("DELETE FROM events WHERE event_code LIKE 'TDDB-%'");
    await pool.query('DELETE FROM users WHERE email IN ($1, $2, $3)', [adminEmail, userEmail, otherEmail]);

    const hash = await bcrypt.hash('Password@123', 10);
    await pool.query("INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')", ['Booking Admin', adminEmail, hash]);
    await pool.query("INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user')", ['Booking User', userEmail, hash]);
    await pool.query("INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user')", ['Other User', otherEmail, hash]);

    adminToken = (await request(app).post('/api/auth/login').send({ email: adminEmail, password: 'Password@123' })).body.token;
    userToken = (await request(app).post('/api/auth/login').send({ email: userEmail, password: 'Password@123' })).body.token;
    otherUserToken = (await request(app).post('/api/auth/login').send({ email: otherEmail, password: 'Password@123' })).body.token;
  });

  beforeEach(async () => {
    await pool.query("DELETE FROM events WHERE event_code LIKE 'TDDB-%'");

    const created = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send({
      event_code: 'TDDB-LIVE-01',
      name: 'Craftsmanship Workshop',
      venue: 'Bengaluru Tech Hub',
      category: 'conference',
      event_date: '2027-08-29T10:00:00.000Z',
      ticket_price: 500.0,
      seats_available: 10,
    });
    upcomingEventId = created.body.event.id;

    const pastRes = await pool.query(
      `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
       VALUES ('TDDB-PAST-01', 'Expired Show', 'Delhi', 'theatre', '2025-05-01T10:00:00.000Z', 300.0, 20)
       RETURNING id`
    );
    pastEventId = pastRes.rows[0].id;
  });

  afterAll(async () => {
    await pool.query("DELETE FROM events WHERE event_code LIKE 'TDDB-%'");
    await pool.query('DELETE FROM users WHERE email IN ($1, $2, $3)', [adminEmail, userEmail, otherEmail]);
  });

  describe('POST /api/events/:id/book', () => {
    it('should book tickets, store total_price snapshot, and decrement seats_available', async () => {
      const res = await request(app).post(`/api/events/${upcomingEventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 3 });
      expect(res.statusCode).toBe(201);
      expect(Number(res.body.booking.total_price)).toBe(1500);
      const eventCheck = await pool.query('SELECT seats_available FROM events WHERE id = $1', [upcomingEventId]);
      expect(eventCheck.rows[0].seats_available).toBe(7);
    });

    it('should reject booking when requested tickets exceed seats_available', async () => {
      const res = await request(app).post(`/api/events/${upcomingEventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 11 });
      expect(res.statusCode).toBe(400);
    });

    it('should reject booking for an event that has already passed', async () => {
      const res = await request(app).post(`/api/events/${pastEventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
      expect(res.statusCode).toBe(400);
    });

    it('should prevent race-condition overbooking when two users book the last seat simultaneously', async () => {
      await pool.query('UPDATE events SET seats_available = 1 WHERE id = $1', [upcomingEventId]);

      const [res1, res2] = await Promise.all([
        request(app).post(`/api/events/${upcomingEventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 }),
        request(app).post(`/api/events/${upcomingEventId}/book`).set('Authorization', `Bearer ${otherUserToken}`).send({ tickets: 1 }),
      ]);

      expect([res1.statusCode, res2.statusCode].sort()).toEqual([201, 400]);
      const eventCheck = await pool.query('SELECT seats_available FROM events WHERE id = $1', [upcomingEventId]);
      expect(eventCheck.rows[0].seats_available).toBe(0);
    });

    it('should safely replay the same booking when an Idempotency-Key is retried', async () => {
      const idemKey = `idem-test-${Date.now()}`;
      const first = await request(app).post(`/api/events/${upcomingEventId}/book`).set('Authorization', `Bearer ${userToken}`).set('Idempotency-Key', idemKey).send({ tickets: 2 });
      const retry = await request(app).post(`/api/events/${upcomingEventId}/book`).set('Authorization', `Bearer ${userToken}`).set('Idempotency-Key', idemKey).send({ tickets: 2 });

      expect(first.statusCode).toBe(201);
      expect(retry.statusCode).toBe(200);
      expect(retry.body.booking.id).toBe(first.body.booking.id);
      const eventCheck = await pool.query('SELECT seats_available FROM events WHERE id = $1', [upcomingEventId]);
      expect(eventCheck.rows[0].seats_available).toBe(8);
    });
  });

  describe('POST /api/events/:id/add-seats & Cancellation', () => {
    it('should allow admin to add seats and forbid regular users', async () => {
      const forbidden = await request(app).post(`/api/events/${upcomingEventId}/add-seats`).set('Authorization', `Bearer ${userToken}`).send({ seats: 5 });
      expect(forbidden.statusCode).toBe(403);

      const ok = await request(app).post(`/api/events/${upcomingEventId}/add-seats`).set('Authorization', `Bearer ${adminToken}`).send({ seats: 25 });
      expect(ok.statusCode).toBe(200);
      expect(ok.body.event.seats_available).toBe(35);
    });

    it('should prevent concurrent double-cancellation from inflating seats twice', async () => {
      const bookRes = await request(app).post(`/api/events/${upcomingEventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const [c1, c2] = await Promise.all([
        request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${userToken}`),
        request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${userToken}`),
      ]);

      expect([c1.statusCode, c2.statusCode].sort()).toEqual([200, 400]);
      const eventCheck = await pool.query('SELECT seats_available FROM events WHERE id = $1', [upcomingEventId]);
      expect(eventCheck.rows[0].seats_available).toBe(10);
    });
  });
});