const authService = require('../services/auth.service');

async function register(req, res) {
  try {
    const data = await authService.registerUser(req.body);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

async function login(req, res) {
  try {
    const data = await authService.loginUser(req.body);
    return res.status(200).json(data);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  }
}

module.exports = { register, login };