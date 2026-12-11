const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const pool = require('../src/config/db');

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
    await pool.query("DELETE FROM events WHERE event_code LIKE 'TDDB-%'");
    await pool.query('DELETE FROM users WHERE email IN ($1, $2, $3)', [
      adminEmail,
      userEmail,
      otherEmail,
    ]);

    const hash = await bcrypt.hash('Password@123', 10);
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')",
      ['Booking Admin', adminEmail, hash]
    );
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user')",
      ['Booking User', userEmail, hash]
    );
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user')",
      ['Other User', otherEmail, hash]
    );

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: adminEmail, password: 'Password@123' });
    adminToken = adminLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: userEmail, password: 'Password@123' });
    userToken = userLogin.body.token;

    const otherLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: otherEmail, password: 'Password@123' });
    otherUserToken = otherLogin.body.token;
  });

  beforeEach(async () => {
    await pool.query("DELETE FROM events WHERE event_code LIKE 'TDDB-%'");

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'TDDB-LIVE-01',
        name: 'Craftsmanship Workshop',
        venue: 'Bengaluru Tech Hub',
        category: 'conference',
        event_date: '2026-12-29T10:00:00.000Z',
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
    await pool.query('DELETE FROM users WHERE email IN ($1, $2, $3)', [
      adminEmail,
      userEmail,
      otherEmail,
    ]);
  });

  describe('POST /api/events/:id/book', () => {
    it('should book tickets, store total_price snapshot, and decrement seats_available', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.statusCode).toBe(201);
      expect(res.body.booking.tickets).toBe(3);
      expect(Number(res.body.booking.total_price)).toBe(1500);
      expect(res.body.booking.status).toBe('confirmed');

      const eventCheck = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEventId,
      ]);
      expect(eventCheck.rows[0].seats_available).toBe(7);
    });

    it('should reject non-integer or zero/negative ticket counts without changing seats', async () => {
      for (const invalidCount of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: invalidCount });

        expect(res.statusCode).toBe(400);
      }

      const eventCheck = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEventId,
      ]);
      expect(eventCheck.rows[0].seats_available).toBe(10);
    });

    it('should reject booking when requested tickets exceed seats_available', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 11 });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error');

      const eventCheck = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEventId,
      ]);
      expect(eventCheck.rows[0].seats_available).toBe(10);
    });

    it('should reject booking for an event that has already passed', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('should forbid regular users from adding seats with 403', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 });

      expect(res.statusCode).toBe(403);
    });

    it('should allow admin to add seats and increase seats_available', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });

      expect(res.statusCode).toBe(200);
      expect(res.body.event.seats_available).toBe(35);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    let bookingId;

    beforeEach(async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      bookingId = bookRes.body.booking.id;
    });

    it('should list the logged-in user bookings', async () => {
      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.bookings.length).toBe(1);
      expect(res.body.bookings[0].id).toBe(bookingId);
      expect(res.body.bookings[0].event_code).toBe('TDDB-LIVE-01');
    });

    it('should prevent another user from cancelling someone else booking with 403', async () => {
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(res.statusCode).toBe(403);
    });

    it('should cancel booking, restore seats, and reject double cancellation', async () => {
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.statusCode).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const eventCheck = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEventId,
      ]);
      expect(eventCheck.rows[0].seats_available).toBe(10);

      // Second cancellation must fail
      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(doubleCancel.statusCode).toBe(400);
    });
  });
});