const express = require('express');
const router = express.Router();
const evaluationController = require('../controllers/evaluationController');
const { evalLimiter } = require('../middleware/rateLimiter');

// Run evaluation (POST) – returns fresh metrics (5 req / 10 min)
router.post('/', evalLimiter, evaluationController.runEvaluation);

// Get latest evaluation results (GET)
router.get('/', evaluationController.getEvaluation);

module.exports = router;
