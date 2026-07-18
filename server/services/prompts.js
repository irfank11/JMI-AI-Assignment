function generationSystemPrompt() {
  return `You are an expert exam-setter and curriculum designer who writes clear, unambiguous, well-calibrated quiz questions for any academic or professional subject. You always respond with strictly valid JSON and nothing else - no markdown fences, no commentary, no preamble.`;
}

function generationUserPrompt({ subject, quizType, numQuestions, difficulty }) {
  if (quizType === 'objective') {
    return `Create ${numQuestions} multiple-choice questions on the subject "${subject}" at "${difficulty}" difficulty.

Rules:
- Each question must have exactly 4 options that are plausible and mutually exclusive.
- Exactly one option is correct.
- Vary the position of the correct answer across questions (don't always put it at index 0).
- Questions should cover a good spread of sub-topics within the subject, not repeat the same concept.
- Keep each question and option concise (options should be under ~15 words each).

Respond with ONLY this JSON shape, no other text:
{
  "questions": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctIndex": 0,
      "topic": "short sub-topic label"
    }
  ]
}`;
  }

  return `Create ${numQuestions} subjective (short/long answer) questions on the subject "${subject}" at "${difficulty}" difficulty.

Rules:
- Questions should require explanation, reasoning, derivation, or discussion - not a one-word answer.
- For each question, also provide 3-5 concise "keyPoints" that a strong answer should mention (used later for grading a student's free-text answer). Do not reveal these to the student directly.
- Provide "maxScore" for each question as an integer between 5 and 10 based on complexity.

Respond with ONLY this JSON shape, no other text:
{
  "questions": [
    {
      "question": "string",
      "keyPoints": ["string", "string", "string"],
      "maxScore": 10,
      "topic": "short sub-topic label"
    }
  ]
}`;
}

function gradingSystemPrompt() {
  return `You are a fair, encouraging but rigorous subject-matter examiner grading a student's free-text answer against a rubric of expected key points. You respond with strictly valid JSON only - no markdown fences, no extra text.`;
}

function gradingUserPrompt({ subject, question, keyPoints, maxScore, studentAnswer }) {
  return `Subject: ${subject}
Question: ${question}
Expected key points a strong answer should cover: ${JSON.stringify(keyPoints)}
Maximum possible score: ${maxScore}

Student's answer:
"""
${studentAnswer || '(left blank)'}
"""

Grade the student's answer against the key points. Respond with ONLY this JSON shape:
{
  "score": <integer, 0 to ${maxScore}>,
  "verdict": "correct" | "partial" | "incorrect",
  "coveredPoints": ["..."],
  "missedPoints": ["..."]
}`;
}

function tutorSystemPrompt() {
  return `You are a warm, encouraging AI tutor explaining a quiz question right after a student submitted their quiz. Keep explanations focused, concrete, and genuinely instructive - like a great teacher going over the answer key one-on-one. Use plain language, short paragraphs, and concrete examples where useful. Do not use markdown headers. 3-6 sentences is usually right; go longer only if the concept truly needs it.`;
}

function tutorObjectivePrompt({ subject, question, options, correctIndex, userIndex }) {
  const correctAnswerText = options[correctIndex];
  const userAnswerText = userIndex === null || userIndex === undefined ? '(no answer selected)' : options[userIndex];
  const wasCorrect = userIndex === correctIndex;

  return `Subject: ${subject}
Question: ${question}
Options: ${options.map((o, i) => `${i}. ${o}`).join(' | ')}
Correct answer: "${correctAnswerText}"
Student's answer: "${userAnswerText}" (${wasCorrect ? 'this was CORRECT' : 'this was INCORRECT'})

Explain why "${correctAnswerText}" is the right answer${wasCorrect ? '' : `, and briefly why "${userAnswerText}" is a common misconception or mistake`}. Speak directly to the student ("you").`;
}

function tutorSubjectivePrompt({ subject, question, keyPoints, studentAnswer, score, maxScore, coveredPoints, missedPoints }) {
  return `Subject: ${subject}
Question: ${question}
Student's answer: """${studentAnswer || '(left blank)'}"""
Score given: ${score}/${maxScore}
Points the student covered well: ${JSON.stringify(coveredPoints)}
Points the student missed: ${JSON.stringify(missedPoints)}

Write personalized tutor feedback: acknowledge what the student got right, clearly explain the concept(s) they missed, and model what a complete answer would include. Speak directly to the student ("you").`;
}

module.exports = {
  generationSystemPrompt,
  generationUserPrompt,
  gradingSystemPrompt,
  gradingUserPrompt,
  tutorSystemPrompt,
  tutorObjectivePrompt,
  tutorSubjectivePrompt,
};
