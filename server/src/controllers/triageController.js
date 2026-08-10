const fs = require('fs');
const path = require('path');
const { processMessageService } = require('../services/triageService');
const { getActiveDataset } = require('./datasetController');
const { validateTriageInputMessage } = require('../validators/triageValidator');

const resultsPath = path.resolve(__dirname, '../../../data/results.json');

/**
 * POST /api/triage
 */
async function processMessage(req, res) {
  const { message } = req.body || {};

  const validation = validateTriageInputMessage(message);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  try {
    const result = await processMessageService(validation.trimmed);
    res.json(result);
  } catch (err) {
    console.error('Triage processMessage error:', err);
    res.status(500).json({ error: 'Failed to process message' });
  }
}

/**
 * POST /api/triage/batch
 * Process active dataset in batch (builtin or uploaded) using processMessageService().
 */
async function processBatch(req, res) {
  try {
    const { source, msgs } = getActiveDataset();

    if (!Array.isArray(msgs) || msgs.length === 0) {
      return res.status(400).json({ error: 'Active dataset is empty.' });
    }

    // Safety batch limit enforcement
    if (msgs.length > 100) {
      return res.status(400).json({ error: 'Batch size exceeds the maximum allowed limit of 100 messages.' });
    }

    const results = [];
    for (const item of msgs) {
      const resObj = await processMessageService(item.message);
      results.push({
        id: item.id,
        message: item.message,
        result: resObj
      });
    }

    fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2), 'utf-8');

    res.json({
      total: results.length,
      savedTo: resultsPath,
      source: source
    });
  } catch (err) {
    console.error('Batch processing failed:', err);
    res.status(500).json({ error: 'Batch processing failed' });
  }
}

module.exports = { processMessage, processBatch };
