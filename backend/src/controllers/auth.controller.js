const authService = require('../services/auth.service');

async function register(req, res) {
  try {
    const data = await authService.registerUser(req.body);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

module.exports = { register };