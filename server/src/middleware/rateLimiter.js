const rateLimit = require('express-rate-limit');

/**
 * Standard error response for rate limiting.
 */
const rateLimitHandler = (req, res) => {
  res.status(429).json({ error: 'Too many requests. Please try again later.' });
};

/**
 * Triage single message rate limiter (30 req / 1 min).
 */
const triageLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});

/**
 * Batch triage rate limiter (5 req / 10 min).
 */
const batchLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});

/**
 * Evaluation benchmark rate limiter (5 req / 10 min).
 */
const evalLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});

/**
 * CSV upload rate limiter (10 req / 10 min).
 */
const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});

module.exports = {
  triageLimiter,
  batchLimiter,
  evalLimiter,
  uploadLimiter
};
