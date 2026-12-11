const eventService = require('../services/event.service');

async function create(req, res) {
  try {
    const event = await eventService.createEvent(req.body);
    return res.status(201).json({ event });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

async function listUpcoming(req, res) {
  try {
    const events = await eventService.getUpcomingEvents();
    return res.status(200).json({ events });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

module.exports = { create, listUpcoming };