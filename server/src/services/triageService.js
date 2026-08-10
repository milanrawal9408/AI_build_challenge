const fs = require('fs');
const path = require('path');
const { classifyMessage } = require('./llm/provider');
const { validateTriageResult } = require('../validators/triageValidator');
const { confidenceThreshold } = require('../config/env');

/**
 * Process a single customer message.
 * Returns an object with the validated result and optional metadata.
 */
async function processMessageService(message) {
  // Basic input validation
  if (typeof message !== 'string') {
    return { error: 'Message must be a string' };
  }
  const trimmed = message.trim();
  if (!trimmed) {
    return {
      category: 'General Inquiry',
      priority: 'P3',
      summary: 'Empty or whitespace‑only input.',
      suggested_action: 'Request clarification from the customer.',
      needs_human: true,
      confidence: 0
    };
  }
  // Limit length
  const maxLen = 2000;
  const safeMessage = trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;

  // Call LLM provider
  const llmResponse = await classifyMessage(safeMessage);
  if (llmResponse.error) {
    // Treat API failures as escalation
    return {
      category: 'General Inquiry',
      priority: 'P3',
      summary: 'LLM API error: ' + llmResponse.error,
      suggested_action: 'Investigate LLM connectivity.',
      needs_human: true,
      confidence: 0,
      _metadata: { latency: llmResponse.latency, usage: llmResponse.usage }
    };
  }

  const { result, latency, usage } = llmResponse;
  // Validate schema
  const { valid, errors } = validateTriageResult(result);
  if (!valid) {
    return {
      category: 'General Inquiry',
      priority: 'P3',
      summary: 'Invalid LLM output: ' + JSON.stringify(errors),
      suggested_action: 'Review LLM prompt or fallback to human.',
      needs_human: true,
      confidence: 0,
      _metadata: { latency, usage }
    };
  }

  // Apply confidence threshold
  if (typeof result.confidence === 'number' && result.confidence < confidenceThreshold) {
    result.needs_human = true;
  }

  // Attach metadata (but never expose API key)
  if (latency !== undefined) result._metadata = { latency, usage };

  return result;
}

/**
 * Process the entire synthetic dataset in batch.
 * Writes results to data/results.json and returns a brief summary.
 */
async function processBatchService() {
  const messagesPath = path.resolve(__dirname, '../../../data/messages.json');
  const resultsPath = path.resolve(__dirname, '../../../data/results.json');
  const raw = fs.readFileSync(messagesPath, 'utf-8');
  const messages = JSON.parse(raw);
  const results = [];
  for (const msg of messages) {
    const res = await processMessageService(msg.message);
    results.push({ id: msg.id, message: msg.message, result: res });
  }
  fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2), 'utf-8');
  return { total: results.length, savedTo: resultsPath };
}

module.exports = { processMessageService, processBatchService };
