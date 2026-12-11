const express = require('express');
const eventController = require('../controllers/event.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

const router = express.Router();

// All event endpoints require authentication
router.use(authenticate);

router.post('/', requireAdmin, eventController.create);
router.get('/', eventController.listUpcoming);

module.exports = router;