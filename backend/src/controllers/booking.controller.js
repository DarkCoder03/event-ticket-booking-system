const bookingService = require('../services/booking.service');

async function book(req, res) {
  try {
    const idempotencyKey = req.headers['idempotency-key'] || null;
    const { booking, replayed } = await bookingService.bookTickets(
      req.user.id,
      req.params.id,
      req.body.tickets,
      idempotencyKey
    );
    return res.status(replayed ? 200 : 201).json({ booking });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

async function addSeats(req, res) {
  try {
    const event = await bookingService.addSeats(req.params.id, req.body.seats);
    return res.status(200).json({ event });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

async function getMyBookings(req, res) {
  try {
    const bookings = await bookingService.getUserBookings(req.user.id);
    return res.status(200).json({ bookings });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

async function cancel(req, res) {
  try {
    const booking = await bookingService.cancelBooking(req.user.id, req.params.id);
    return res.status(200).json({ booking });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

module.exports = { book, addSeats, getMyBookings, cancel };