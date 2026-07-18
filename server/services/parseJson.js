// Gemini is instructed to return raw JSON, but we defensively strip markdown
// fences and grab the outermost {...} block in case the model adds any
// stray text around it.
function extractJson(raw) {
  if (!raw) throw new Error('Empty response from model');

  let text = raw.trim();
  text = text.replace(/^```(json)?/i, '').replace(/```$/i, '').trim();

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('No JSON object found in model response');
  }

  const candidate = text.slice(firstBrace, lastBrace + 1);
  return JSON.parse(candidate);
}

module.exports = { extractJson };
