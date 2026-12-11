function createRateLimiter({
  windowMs = 60 * 1000,
  max = 15,
  message = 'Too many requests, please try again later.',
} = {}) {
  const hits = new Map();

  function limiter(req, res, next) {
    const key = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= max) {
      return res.status(429).json({ error: message });
    }

    entry.count += 1;
    return next();
  }

  limiter.reset = () => hits.clear();

  return limiter;
}

const authLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: 'Too many authentication attempts. Please try again in a minute.',
});

module.exports = { createRateLimiter, authLimiter };