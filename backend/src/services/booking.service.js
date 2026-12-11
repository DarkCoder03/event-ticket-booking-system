const pool = require('../config/db');
const { AppError } = require('../utils/errors');

let idempotencyColumnReady = false;

async function ensureIdempotencySchema() {
  if (idempotencyColumnReady) return;
  await pool.query('ALTER TABLE bookings ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128)');
  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_user_idempotency
     ON bookings(user_id, idempotency_key)
     WHERE idempotency_key IS NOT NULL`
  );
  idempotencyColumnReady = true;
}

async function bookTickets(userId, eventId, tickets, idempotencyKey = null) {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new AppError('Tickets must be a whole number of at least 1', 400);
  }

  const cleanKey =
    typeof idempotencyKey === 'string' && idempotencyKey.trim().length > 0
      ? idempotencyKey.trim().slice(0, 128)
      : null;

  if (cleanKey) {
    await ensureIdempotencySchema();
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (cleanKey) {
      const existingBooking = await client.query(
        'SELECT * FROM bookings WHERE user_id = $1 AND idempotency_key = $2',
        [userId, cleanKey]
      );
      if (existingBooking.rows.length > 0) {
        await client.query('COMMIT');
        return { booking: existingBooking.rows[0], replayed: true };
      }
    }

    const eventRes = await client.query(
      'SELECT id, event_date, ticket_price, seats_available FROM events WHERE id = $1 FOR UPDATE',
      [Number(eventId)]
    );

    if (eventRes.rows.length === 0) {
      throw new AppError('Event not found', 404);
    }

    const event = eventRes.rows[0];

    if (new Date(event.event_date) <= new Date()) {
      throw new AppError('Cannot book tickets for an event that has already started or passed', 400);
    }

    if (tickets > event.seats_available) {
      throw new AppError(`Only ${event.seats_available} seats available`, 400);
    }

    const totalPrice = Number(event.ticket_price) * tickets;

    await client.query(
      'UPDATE events SET seats_available = seats_available - $1 WHERE id = $2',
      [tickets, event.id]
    );

    const bookingRes = cleanKey
      ? await client.query(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, idempotency_key)
           VALUES ($1, $2, $3, $4, 'confirmed', $5)
           RETURNING *`,
          [userId, event.id, tickets, totalPrice, cleanKey]
        )
      : await client.query(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
           VALUES ($1, $2, $3, $4, 'confirmed')
           RETURNING *`,
          [userId, event.id, tickets, totalPrice]
        );

    await client.query('COMMIT');
    return { booking: bookingRes.rows[0], replayed: false };
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505' && cleanKey) {
      const fallback = await pool.query(
        'SELECT * FROM bookings WHERE user_id = $1 AND idempotency_key = $2',
        [userId, cleanKey]
      );
      if (fallback.rows.length > 0) {
        return { booking: fallback.rows[0], replayed: true };
      }
    }
    throw err;
  } finally {
    client.release();
  }
}

async function addSeats(eventId, seats) {
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    throw new AppError('Seats to add must be a whole number of at least 1', 400);
  }

  const result = await pool.query(
    `UPDATE events
     SET seats_available = seats_available + $1
     WHERE id = $2
     RETURNING *`,
    [seats, Number(eventId)]
  );

  if (result.rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  return result.rows[0];
}

async function getUserBookings(userId) {
  const result = await pool.query(
    `SELECT b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.status, b.booked_at,
            e.event_code, e.name AS event_name, e.venue, e.category, e.event_date, e.ticket_price
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.user_id = $1
     ORDER BY b.booked_at DESC`,
    [userId]
  );
  return result.rows;
}

async function cancelBooking(userId, bookingId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const bookingRes = await client.query(
      `SELECT b.id, b.user_id, b.event_id, b.tickets, b.status, e.event_date
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [Number(bookingId)]
    );

    if (bookingRes.rows.length === 0) {
      throw new AppError('Booking not found', 404);
    }

    const booking = bookingRes.rows[0];

    if (booking.user_id !== userId) {
      throw new AppError('You can only cancel your own bookings', 403);
    }

    if (booking.status === 'cancelled') {
      throw new AppError('Booking is already cancelled', 400);
    }

    if (new Date(booking.event_date) <= new Date()) {
      throw new AppError('Cannot cancel a booking after the event has started', 400);
    }

    const updatedBooking = await client.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING *`,
      [booking.id]
    );

    await client.query(
      'UPDATE events SET seats_available = seats_available + $1 WHERE id = $2',
      [booking.tickets, booking.event_id]
    );

    await client.query('COMMIT');
    return updatedBooking.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { bookTickets, addSeats, getUserBookings, cancelBooking };