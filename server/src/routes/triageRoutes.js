const express = require('express');
const router = express.Router();
const triageController = require('../controllers/triageController');
const { triageLimiter, batchLimiter } = require('../middleware/rateLimiter');

// Process a single message (30 req / 1 min)
router.post('/', triageLimiter, triageController.processMessage);

// Batch processing of messages (5 req / 10 min)
router.post('/batch', batchLimiter, triageController.processBatch);

module.exports = router;
