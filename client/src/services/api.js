const BASE = '/api/quiz';

async function fetchSubjects() {
  const res = await fetch(`${BASE}/subjects`);
  if (!res.ok) throw new Error('Failed to load subjects');
  return res.json();
}

async function generateQuiz({ subject, quizType, numQuestions, difficulty }) {
  const res = await fetch(`${BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subject, quizType, numQuestions, difficulty }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to generate quiz');
  return data;
}

/**
 * Streams evaluation results as newline-delimited JSON.
 * Calls onEvent(parsedObject) for every event as it arrives, enabling
 * progressive ("live typing") rendering of AI tutor explanations.
 */
async function evaluateQuizStream({ quizId, answers }, onEvent) {
  const res = await fetch(`${BASE}/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quizId, answers }),
  });

  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to evaluate quiz');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex;
    while ((newlineIndex = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      if (!line) continue;
      try {
        onEvent(JSON.parse(line));
      } catch (e) {
        console.warn('Skipping malformed stream line', line);
      }
    }
  }

  if (buffer.trim()) {
    try {
      onEvent(JSON.parse(buffer.trim()));
    } catch {
      /* ignore trailing partial line */
    }
  }
}

export { fetchSubjects, generateQuiz, evaluateQuizStream };
