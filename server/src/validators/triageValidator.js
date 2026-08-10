const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const ajv = new Ajv({ allErrors: true, useDefaults: true });
addFormats(ajv);

const triageSchema = {
  type: 'object',
  required: ['category', 'priority', 'summary', 'suggested_action', 'needs_human', 'confidence'],
  additionalProperties: false,
  properties: {
    category: {
      type: 'string',
      enum: [
        'Billing',
        'Account',
        'Technical Support',
        'Refund',
        'Product Information',
        'Complaint',
        'Security',
        'Out of Scope',
        'General Inquiry'
      ]
    },
    priority: {
      type: 'string',
      enum: ['P0', 'P1', 'P2', 'P3']
    },
    summary: { type: 'string', minLength: 1 },
    suggested_action: { type: 'string', minLength: 1 },
    needs_human: { type: 'boolean' },
    confidence: { type: 'number', minimum: 0, maximum: 1 }
  }
};

const validate = ajv.compile(triageSchema);

function validateTriageResult(result) {
  const valid = validate(result);
  return { valid, errors: validate.errors };
}

/**
 * Validates raw customer message input for POST /api/triage.
 */
function validateTriageInputMessage(message) {
  if (message === undefined || message === null) {
    return { valid: false, error: 'Message must be between 1 and 2000 characters.' };
  }
  if (typeof message !== 'string') {
    return { valid: false, error: 'Message must be a string.' };
  }
  const trimmed = message.trim();
  if (trimmed.length === 0 || trimmed.length > 2000) {
    return { valid: false, error: 'Message must be between 1 and 2000 characters.' };
  }
  return { valid: true, trimmed };
}

module.exports = { validateTriageResult, validateTriageInputMessage };
