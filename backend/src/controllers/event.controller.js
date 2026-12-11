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

async function search(req, res) {
  try {
    const events = await eventService.searchEvents(req.query);
    return res.status(200).json({ events });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

async function update(req, res) {
  try {
    const event = await eventService.updateEvent(req.params.id, req.body);
    return res.status(200).json({ event });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

async function remove(req, res) {
  try {
    await eventService.deleteEvent(req.params.id);
    return res.status(200).json({ message: 'Event deleted successfully' });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

module.exports = { create, listUpcoming, search, update, remove };