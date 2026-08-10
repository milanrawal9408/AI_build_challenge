const { evaluate } = require('../services/evaluationService');
let latestResult = null;

/**
 * POST /api/evaluation
 * Runs evaluation against ground truth and stores the result.
 */
async function runEvaluation(req, res) {
  try {
    latestResult = await evaluate();
    res.json({ message: 'Evaluation completed', result: latestResult });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Evaluation failed' });
  }
}

/**
 * GET /api/evaluation
 * Returns the most recent evaluation result (if any).
 */
function getEvaluation(req, res) {
  if (!latestResult) {
    return res.status(404).json({ error: 'No evaluation result available' });
  }
  res.json(latestResult);
}

module.exports = { runEvaluation, getEvaluation };
