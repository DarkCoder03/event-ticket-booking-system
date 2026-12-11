const express = require('express');
const eventController = require('../controllers/event.controller');
const bookingController = require('../controllers/booking.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate);

router.post('/', requireAdmin, eventController.create);
router.get('/', eventController.listUpcoming);
router.get('/search', eventController.search);
router.put('/:id', requireAdmin, eventController.update);
router.delete('/:id', requireAdmin, eventController.remove);

// Booking & seat actions scoped to an event
router.post('/:id/book', bookingController.book);
router.post('/:id/add-seats', requireAdmin, bookingController.addSeats);

module.exports = router;