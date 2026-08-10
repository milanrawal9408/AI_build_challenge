const { GoogleGenAI } = require('@google/genai');
const { geminiApiKey, geminiModel } = require('../../config/env');
const fs = require('fs');
const path = require('path');

const promptPath = path.resolve(__dirname, 'prompt.txt');

/**
 * Classify a customer message using Google Gemini.
 * Returns { result, latency, usage } on success or { error, latency } on failure.
 */
async function classifyMessage(message) {
  const apiKey = geminiApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return {
      error: 'GEMINI_API_KEY is missing or unconfigured in environment.',
      latency: 0
    };
  }

  const model = geminiModel || process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const systemPrompt = fs.readFileSync(promptPath, 'utf-8');
  const ai = new GoogleGenAI({ apiKey });
  const start = Date.now();

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: message,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0,
        responseMimeType: 'application/json'
      }
    });

    const latency = Date.now() - start;
    const usage = response.usageMetadata
      ? {
          prompt_tokens: response.usageMetadata.promptTokenCount,
          completion_tokens: response.usageMetadata.candidatesTokenCount,
          total_tokens: response.usageMetadata.totalTokenCount
        }
      : {};

    const raw = response.text;
    if (!raw) {
      return { error: 'Empty response from Gemini API', latency, usage };
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return { error: 'Invalid JSON from Gemini API: ' + e.message, raw, latency, usage };
    }

    return { result: parsed, latency, usage };
  } catch (err) {
    return { error: err.message || 'Gemini API call failed', latency: Date.now() - start };
  }
}

module.exports = { classifyMessage };
