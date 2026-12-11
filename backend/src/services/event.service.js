const pool = require('../config/db');
const { AppError } = require('../utils/errors');

function validateEventInput(payload) {
  const {
    event_code,
    name,
    venue,
    category,
    event_date,
    ticket_price,
    seats_available,
  } = payload;

  if (
    !event_code ||
    !name ||
    !venue ||
    !category ||
    !event_date ||
    ticket_price === undefined ||
    seats_available === undefined
  ) {
    throw new AppError('All event fields are required', 400);
  }

  if (Number(ticket_price) < 0) {
    throw new AppError('Ticket price cannot be negative', 400);
  }

  if (!Number.isInteger(Number(seats_available)) || Number(seats_available) < 0) {
    throw new AppError('Seats available must be a non-negative integer', 400);
  }
}

async function createEvent(payload) {
  validateEventInput(payload);

  const normalizedCode = payload.event_code.trim().toUpperCase();

  const existing = await pool.query(
    'SELECT id FROM events WHERE event_code = $1',
    [normalizedCode]
  );
  if (existing.rows.length > 0) {
    throw new AppError(`Event code '${normalizedCode}' already exists`, 409);
  }

  try {
    const result = await pool.query(
      `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        normalizedCode,
        payload.name.trim(),
        payload.venue.trim(),
        payload.category.trim().toLowerCase(),
        payload.event_date,
        Number(payload.ticket_price),
        Number(payload.seats_available),
      ]
    );

    return result.rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(`Event code '${normalizedCode}' already exists`, 409);
    }
    throw err;
  }
}

async function getUpcomingEvents() {
  const result = await pool.query(
    `SELECT * FROM events
     WHERE event_date > NOW()
     ORDER BY event_date ASC`
  );
  return result.rows;
}

async function searchEvents(filters) {
  const { name, venue, category, start_date, end_date, min_price, max_price } = filters;

  const conditions = ['event_date > NOW()'];
  const values = [];

  if (name) {
    values.push(`%${name.trim()}%`);
    conditions.push(`name ILIKE $${values.length}`);
  }

  if (venue) {
    values.push(`%${venue.trim()}%`);
    conditions.push(`venue ILIKE $${values.length}`);
  }

  if (category) {
    values.push(category.trim().toLowerCase());
    conditions.push(`category = $${values.length}`);
  }

  if (start_date) {
    values.push(start_date);
    conditions.push(`event_date >= $${values.length}`);
  }

  if (end_date) {
    values.push(end_date);
    conditions.push(`event_date <= $${values.length}`);
  }

  if (min_price !== undefined && min_price !== '') {
    values.push(Number(min_price));
    conditions.push(`ticket_price >= $${values.length}`);
  }

  if (max_price !== undefined && max_price !== '') {
    values.push(Number(max_price));
    conditions.push(`ticket_price <= $${values.length}`);
  }

  const query = `
    SELECT * FROM events
    WHERE ${conditions.join(' AND ')}
    ORDER BY event_date ASC
  `;

  const result = await pool.query(query, values);
  return result.rows;
}

async function updateEvent(id, payload) {
  validateEventInput(payload);

  const eventId = Number(id);
  const existingEvent = await pool.query('SELECT id FROM events WHERE id = $1', [eventId]);
  if (existingEvent.rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  const normalizedCode = payload.event_code.trim().toUpperCase();

  const codeConflict = await pool.query(
    'SELECT id FROM events WHERE event_code = $1 AND id != $2',
    [normalizedCode, eventId]
  );
  if (codeConflict.rows.length > 0) {
    throw new AppError(`Event code '${normalizedCode}' is already in use by another event`, 409);
  }

  const result = await pool.query(
    `UPDATE events
     SET event_code = $1,
         name = $2,
         venue = $3,
         category = $4,
         event_date = $5,
         ticket_price = $6,
         seats_available = $7
     WHERE id = $8
     RETURNING *`,
    [
      normalizedCode,
      payload.name.trim(),
      payload.venue.trim(),
      payload.category.trim().toLowerCase(),
      payload.event_date,
      Number(payload.ticket_price),
      Number(payload.seats_available),
      eventId,
    ]
  );

  return result.rows[0];
}

async function deleteEvent(id) {
  const eventId = Number(id);

  const eventRes = await pool.query('SELECT id, event_date FROM events WHERE id = $1', [eventId]);
  if (eventRes.rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  const activeBookings = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );

  if (activeBookings.rows[0].count > 0 && new Date(eventRes.rows[0].event_date) > new Date()) {
    throw new AppError(
      'Cannot delete an upcoming event that has active confirmed bookings',
      409
    );
  }

  await pool.query('DELETE FROM events WHERE id = $1', [eventId]);
}

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
};