const { GoogleGenAI } = require('@google/genai');

if (!process.env.GEMINI_API_KEY) {
  // We don't throw here so the server can still boot (e.g. for health checks
  // during initial deploy) but every route that needs the model will fail
  // loudly and clearly instead of silently.
  console.warn(
    '[geminiClient] WARNING: GEMINI_API_KEY is not set. ' +
      'Get a free key at https://aistudio.google.com/apikey and set it as an environment variable before using the app.'
  );
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// gemini-2.5-flash has a generous free tier via Google AI Studio and is
// fast enough for quiz generation/grading/tutoring. Override with
// GEMINI_MODEL if you want to point at a different Gemini model.
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

/**
 * Non-streaming call. Returns the full text response.
 * Used where we need a complete, parseable block (e.g. quiz JSON, grading JSON).
 * Pass `json: true` to ask Gemini to constrain output to valid JSON.
 */
async function complete({ system, prompt, maxTokens = 2000, temperature = 0.7, json = false }) {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction: system,
      maxOutputTokens: maxTokens,
      temperature,
      ...(json ? { responseMimeType: 'application/json' } : {}),
    },
  });

  return response.text || '';
}

/**
 * Streaming call. Invokes onChunk(text) for every text delta as it arrives,
 * enabling progressive ("live typing") rendering on the frontend.
 */
async function streamCompletion({ system, prompt, onChunk, maxTokens = 700, temperature = 0.6 }) {
  const stream = await ai.models.generateContentStream({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction: system,
      maxOutputTokens: maxTokens,
      temperature,
    },
  });

  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) onChunk(text);
  }
}

module.exports = { complete, streamCompletion, MODEL };
