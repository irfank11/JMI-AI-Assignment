const express = require('express');
const { v4: uuidv4 } = require('uuid');

const { complete, streamCompletion } = require('../services/geminiClient');
const { extractJson } = require('../services/parseJson');
const store = require('../services/store');
const prompts = require('../services/prompts');

const router = express.Router();

const SUGGESTED_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Data Structures & Algorithms',
  'Java Programming',
  'World History',
  'Geography',
  'Economics',
  'English Literature',
  'General Knowledge',
];

router.get('/subjects', (req, res) => {
  res.json({ subjects: SUGGESTED_SUBJECTS });
});

// ---------------------------------------------------------------------------
// POST /api/quiz/generate
// Body: { subject, quizType: 'objective'|'subjective', numQuestions, difficulty }
// Returns a sanitized quiz (no answer key) + a quizId. The full quiz
// (including the answer key / rubric) is kept server-side only.
// ---------------------------------------------------------------------------
router.post('/generate', async (req, res) => {
  try {
    const { subject, quizType, numQuestions, difficulty } = req.body || {};

    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({ error: 'A subject is required.' });
    }
    if (!['objective', 'subjective'].includes(quizType)) {
      return res.status(400).json({ error: 'quizType must be "objective" or "subjective".' });
    }
    const n = parseInt(numQuestions, 10);
    if (!n || n < 1 || n > 25) {
      return res.status(400).json({ error: 'numQuestions must be between 1 and 25.' });
    }
    const level = ['Easy', 'Medium', 'Hard'].includes(difficulty) ? difficulty : 'Medium';

    const raw = await complete({
      system: prompts.generationSystemPrompt(),
      prompt: prompts.generationUserPrompt({
        subject: subject.trim(),
        quizType,
        numQuestions: n,
        difficulty: level,
      }),
      maxTokens: Math.min(8192, 300 * n + 300),
      temperature: 0.8,
      json: true,
    });

    const parsed = extractJson(raw);
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error('Model did not return any questions.');
    }

    const quizId = uuidv4();
    const fullQuestions = parsed.questions.slice(0, n).map((q, idx) => ({
      id: `${quizId}-q${idx + 1}`,
      ...q,
    }));

    store.save(quizId, {
      subject: subject.trim(),
      quizType,
      difficulty: level,
      questions: fullQuestions,
      createdAt: Date.now(),
    });

    // Sanitize: strip the answer key before sending to the client.
    const safeQuestions = fullQuestions.map((q) => {
      if (quizType === 'objective') {
        return { id: q.id, question: q.question, options: q.options, topic: q.topic };
      }
      return { id: q.id, question: q.question, maxScore: q.maxScore, topic: q.topic };
    });

    res.json({
      quizId,
      subject: subject.trim(),
      quizType,
      difficulty: level,
      questions: safeQuestions,
    });
  } catch (err) {
    console.error('[quiz/generate] error:', err.message);
    res.status(502).json({
      error: 'Failed to generate quiz. The AI model may be unavailable or returned an unexpected response. Please try again.',
    });
  }
});

// ---------------------------------------------------------------------------
// POST /api/quiz/evaluate  (streamed as newline-delimited JSON, NOT SSE)
// Body: { quizId, answers: [{ questionId, answer }] }
//
// The response is a stream of JSON objects, one per line, so the frontend can
// render score + AI tutor explanations progressively as they're generated,
// instead of waiting for the entire evaluation to finish.
// ---------------------------------------------------------------------------
router.post('/evaluate', async (req, res) => {
  const { quizId, answers } = req.body || {};

  const quiz = quizId && store.get(quizId);
  if (!quiz) {
    return res.status(404).json({ error: 'Quiz not found or has expired. Please generate a new one.' });
  }
  if (!Array.isArray(answers)) {
    return res.status(400).json({ error: 'answers must be an array.' });
  }

  res.writeHead(200, {
    'Content-Type': 'application/x-ndjson; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  const send = (obj) => {
    res.write(JSON.stringify(obj) + '\n');
  };

  const answerMap = new Map(answers.map((a) => [a.questionId, a.answer]));

  send({ type: 'meta', totalQuestions: quiz.questions.length, quizType: quiz.quizType, subject: quiz.subject });

  let totalScore = 0;
  let maxScore = 0;

  try {
    for (let index = 0; index < quiz.questions.length; index++) {
      const q = quiz.questions[index];
      const userAnswer = answerMap.has(q.id) ? answerMap.get(q.id) : null;

      send({ type: 'question-start', questionId: q.id, index, question: q.question });

      if (quiz.quizType === 'objective') {
        const userIndex = userAnswer === null || userAnswer === undefined ? null : Number(userAnswer);
        const correct = userIndex === q.correctIndex;
        const score = correct ? 1 : 0;
        totalScore += score;
        maxScore += 1;

        send({
          type: 'question-score',
          questionId: q.id,
          score,
          maxScore: 1,
          correct,
          userAnswerIndex: userIndex,
          correctIndex: q.correctIndex,
          correctAnswerText: q.options[q.correctIndex],
        });

        await streamCompletion({
          system: prompts.tutorSystemPrompt(),
          prompt: prompts.tutorObjectivePrompt({
            subject: quiz.subject,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            userIndex,
          }),
          onChunk: (chunk) => send({ type: 'explanation-chunk', questionId: q.id, chunk }),
        });
      } else {
        const studentAnswer = typeof userAnswer === 'string' ? userAnswer : '';

        const gradingRaw = await complete({
          system: prompts.gradingSystemPrompt(),
          prompt: prompts.gradingUserPrompt({
            subject: quiz.subject,
            question: q.question,
            keyPoints: q.keyPoints,
            maxScore: q.maxScore,
            studentAnswer,
          }),
          maxTokens: 500,
          temperature: 0.3,
          json: true,
        });

        let grading;
        try {
          grading = extractJson(gradingRaw);
        } catch {
          grading = { score: 0, verdict: 'incorrect', coveredPoints: [], missedPoints: q.keyPoints };
        }

        const score = Math.max(0, Math.min(q.maxScore, Number(grading.score) || 0));
        totalScore += score;
        maxScore += q.maxScore;

        send({
          type: 'question-score',
          questionId: q.id,
          score,
          maxScore: q.maxScore,
          verdict: grading.verdict || 'partial',
          coveredPoints: grading.coveredPoints || [],
          missedPoints: grading.missedPoints || [],
          userAnswerText: studentAnswer,
        });

        await streamCompletion({
          system: prompts.tutorSystemPrompt(),
          prompt: prompts.tutorSubjectivePrompt({
            subject: quiz.subject,
            question: q.question,
            keyPoints: q.keyPoints,
            studentAnswer,
            score,
            maxScore: q.maxScore,
            coveredPoints: grading.coveredPoints || [],
            missedPoints: grading.missedPoints || [],
          }),
          onChunk: (chunk) => send({ type: 'explanation-chunk', questionId: q.id, chunk }),
        });
      }

      send({ type: 'question-end', questionId: q.id });
    }

    send({
      type: 'final',
      totalScore,
      maxScore,
      percentage: maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0,
    });
  } catch (err) {
    console.error('[quiz/evaluate] error:', err.message);
    send({ type: 'error', message: 'The AI tutor ran into an issue mid-evaluation. Please try submitting again.' });
  } finally {
    res.end();
  }
});

module.exports = router;
