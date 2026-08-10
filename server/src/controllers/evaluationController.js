const fs = require('fs');
const path = require('path');
const { evaluate } = require('../services/evaluationService');

const evalResultPath = path.resolve(__dirname, '../../../data/evaluation_result.json');
let latestResult = null;

/**
 * POST /api/evaluation
 * Runs evaluation against ground truth and stores/persists the result.
 */
async function runEvaluation(req, res) {
  try {
    latestResult = await evaluate();

    try {
      fs.writeFileSync(evalResultPath, JSON.stringify(latestResult, null, 2), 'utf-8');
    } catch (saveErr) {
      console.error('Failed to persist evaluation_result.json:', saveErr.message);
    }

    res.json({ message: 'Evaluation completed', result: latestResult });
  } catch (err) {
    console.error('Evaluation failed:', err);
    res.status(500).json({ error: 'Evaluation failed' });
  }
}

/**
 * GET /api/evaluation
 * Returns the most recent evaluation result (if any).
 * Reads from data/evaluation_result.json on restart if latestResult is null.
 * NEVER invokes evaluate() or Gemini API.
 */
function getEvaluation(req, res) {
  if (!latestResult) {
    if (fs.existsSync(evalResultPath)) {
      try {
        const raw = fs.readFileSync(evalResultPath, 'utf-8');
        latestResult = JSON.parse(raw);
      } catch (err) {
        console.error('Failed to read evaluation_result.json:', err.message);
        return res.status(500).json({ error: 'Failed to load evaluation result.' });
      }
    }
  }

  if (!latestResult) {
    return res.status(404).json({ error: 'No evaluation result available' });
  }

  res.json(latestResult);
}

module.exports = { runEvaluation, getEvaluation };
