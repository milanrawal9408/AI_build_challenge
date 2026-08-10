const { processMessageService } = require('../services/triageService');
const fs = require('fs');
const path = require('path');

/**
 * Load ground truth dataset.
 */
function loadGroundTruth() {
  const gtPath = path.resolve(__dirname, '../../../data/ground_truth.json');
  const raw = fs.readFileSync(gtPath, 'utf-8');
  return JSON.parse(raw);
}

/**
 * Load raw customer messages dataset ONCE and index by message ID.
 */
function loadMessagesMap() {
  const messagesPath = path.resolve(__dirname, '../../../data/messages.json');
  const raw = fs.readFileSync(messagesPath, 'utf-8');
  const messagesArray = JSON.parse(raw);
  const map = new Map();
  for (const item of messagesArray) {
    if (item && item.id !== undefined) {
      map.set(item.id, item.message);
    }
  }
  return map;
}

/**
 * Run evaluation against the ground truth dataset.
 * Returns metrics and detailed discrepancy cases.
 */
async function evaluate() {
  // Load ground truth and messages dataset ONCE before processing loop
  const groundTruth = loadGroundTruth();
  const messagesMap = loadMessagesMap();

  const total = groundTruth.length;
  let correctCategory = 0;
  let correctPriority = 0;
  let correctHuman = 0;
  const failures = [];

  for (const gt of groundTruth) {
    const messageText = messagesMap.get(gt.id);

    // Missing message handling: do not silently skip
    if (messageText === undefined) {
      failures.push({
        id: gt.id,
        message: '[ERROR: Message ID not found in messages.json dataset]',
        expected: {
          id: gt.id,
          category: gt.category,
          priority: gt.priority,
          needs_human: gt.needs_human
        },
        predicted: {
          category: 'MISSING_DATASET_ITEM',
          priority: 'UNKNOWN',
          needs_human: true,
          isErrorFallback: true,
          error: `Message ID ${gt.id} missing from messages.json`
        }
      });
      continue;
    }

    // Process fresh live prediction through standard triage pipeline
    const pred = await processMessageService(messageText);

    const predCategory = pred.category;
    const predPriority = pred.priority;
    const predHuman = pred.needs_human;

    const catMatch = predCategory === gt.category;
    const prioMatch = predPriority === gt.priority;
    const humanMatch = predHuman === gt.needs_human;

    if (catMatch) correctCategory++;
    if (prioMatch) correctPriority++;
    if (humanMatch) correctHuman++;

    if (!(catMatch && prioMatch && humanMatch)) {
      // Check if prediction is an LLM/API error fallback
      const isApiError = typeof pred.summary === 'string' && pred.summary.startsWith('LLM API error');

      const predictedObj = {
        category: predCategory,
        priority: predPriority,
        needs_human: predHuman
      };

      if (isApiError) {
        predictedObj.isErrorFallback = true;
        predictedObj.error = pred.summary;
      }

      failures.push({
        id: gt.id,
        message: messageText,
        expected: {
          id: gt.id,
          category: gt.category,
          priority: gt.priority,
          needs_human: gt.needs_human
        },
        predicted: predictedObj
      });
    }
  }

  // Calculate field-level and category-level accuracies dynamically
  const totalEvaluated = total || 1;
  const overallAccuracy = (correctCategory + correctPriority + correctHuman) / (totalEvaluated * 3);
  const categoryAccuracy = correctCategory / totalEvaluated;
  const priorityAccuracy = correctPriority / totalEvaluated;
  const humanAccuracy = correctHuman / totalEvaluated;

  return {
    total,
    correctCategory,
    correctPriority,
    correctHuman,
    accuracy: overallAccuracy,
    categoryAccuracy,
    priorityAccuracy,
    humanAccuracy,
    failures
  };
}

module.exports = { evaluate };
