const pool = require('../config/db');
const { AppError } = require('../utils/errors');

async function createEvent(payload) {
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

  const normalizedCode = event_code.trim().toUpperCase();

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
        name.trim(),
        venue.trim(),
        category.trim().toLowerCase(),
        event_date,
        Number(ticket_price),
        Number(seats_available),
      ]
    );

    return result.rows[0];
  } catch (err) {
    // Handle race-condition unique constraint violation at DB level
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

module.exports = { createEvent, getUpcomingEvents };