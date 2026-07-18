// Simple in-memory store for generated quizzes.
// Each quiz (with its answer key) lives here server-side only, keyed by quizId,
// so the correct answers / grading rubric are NEVER sent to the client until
// the evaluation step. This is a demo-scale store; swap for Redis/DynamoDB
// if you need multi-instance / persistent deployments.

const TTL_MS = (parseInt(process.env.QUIZ_TTL_MINUTES, 10) || 60) * 60 * 1000;

const quizzes = new Map();

function save(quizId, data) {
  quizzes.set(quizId, { data, expiresAt: Date.now() + TTL_MS });
}

function get(quizId) {
  const entry = quizzes.get(quizId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    quizzes.delete(quizId);
    return null;
  }
  return entry.data;
}

function remove(quizId) {
  quizzes.delete(quizId);
}

// Periodic sweep so memory doesn't grow unbounded on a long-lived instance.
setInterval(() => {
  const now = Date.now();
  for (const [id, entry] of quizzes.entries()) {
    if (now > entry.expiresAt) quizzes.delete(id);
  }
}, 10 * 60 * 1000).unref();

module.exports = { save, get, remove };
