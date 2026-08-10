require('dotenv').config();

module.exports = {
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || 'gemini-flash-latest',
  confidenceThreshold: parseFloat(process.env.CONFIDENCE_THRESHOLD) || 0.7,
};
