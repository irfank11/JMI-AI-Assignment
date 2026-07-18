import { useState } from 'react';

export default function QuizScreen({ quiz, onSubmit, isSubmitting }) {
  const [current, current_set] = useState(0);
  const [answers, setAnswers] = useState({});

  const questions = quiz.questions;
  const total = questions.length;
  const q = questions[current];
  const answeredCount = Object.keys(answers).length;
  const isLast = current === total - 1;

  const setAnswer = (value) => setAnswers((prev) => ({ ...prev, [q.id]: value }));

  const goNext = () => current_set((c) => Math.min(total - 1, c + 1));
  const goPrev = () => current_set((c) => Math.max(0, c - 1));

  const handleSubmit = () => {
    const payload = questions.map((question) => ({
      questionId: question.id,
      answer: answers[question.id] ?? (quiz.quizType === 'objective' ? null : ''),
    }));
    onSubmit(payload);
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-5 sm:px-0 py-8 sm:py-12">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-xs uppercase tracking-widest text-ink-400">
            {quiz.subject} · {quiz.difficulty}
          </span>
          <span className="font-mono text-xs text-ink-400">
            {current + 1} / {total}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-ink-800 overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${((current + 1) / total) * 100}%` }}
          />
        </div>
      </div>

      <div key={q.id} className="animate-fade-up">
        {q.topic && (
          <span className="inline-block mb-3 text-[11px] font-mono uppercase tracking-wide text-ink-500 border border-ink-700 rounded-full px-2.5 py-1">
            {q.topic}
          </span>
        )}
        <h2 className="font-display text-2xl sm:text-3xl text-ink-50 font-medium leading-snug mb-6">
          {q.question}
        </h2>

        {quiz.quizType === 'objective' ? (
          <div className="space-y-3">
            {q.options.map((opt, idx) => {
              const selected = answers[q.id] === idx;
              return (
                <button
                  key={idx}
                  onClick={() => setAnswer(idx)}
                  className={`w-full flex items-center gap-3 text-left rounded-lg border px-4 py-3.5 transition-colors ${
                    selected
                      ? 'border-amber-400 bg-amber-400/10'
                      : 'border-ink-700 hover:border-ink-500'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-mono ${
                      selected ? 'border-amber-400 bg-amber-400 text-ink-950' : 'border-ink-600 text-ink-400'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className={selected ? 'text-ink-50' : 'text-ink-200'}>{opt}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div>
            <textarea
              value={answers[q.id] || ''}
              onChange={(e) => setAnswer(e.target.value)}
              rows={8}
              placeholder="Write your answer here…"
              className="w-full rounded-lg bg-ink-800 border border-ink-700 px-4 py-3.5 text-ink-50 placeholder:text-ink-400 focus:border-amber-400 outline-none transition-colors resize-y"
            />
            <div className="mt-2 text-right text-xs font-mono text-ink-500">
              max score: {q.maxScore}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="mt-10 flex items-center justify-between gap-3">
        <button
          onClick={goPrev}
          disabled={current === 0}
          className="rounded-lg border border-ink-700 px-4 py-2.5 text-sm text-ink-300 hover:border-ink-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          ← Back
        </button>

        <span className="hidden sm:block text-xs font-mono text-ink-500">
          {answeredCount}/{total} answered
        </span>

        {isLast ? (
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="rounded-lg bg-sage-500 px-6 py-2.5 font-semibold text-ink-950 shadow-pop hover:brightness-105 active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Grading…' : 'Submit quiz'}
          </button>
        ) : (
          <button
            onClick={goNext}
            className="rounded-lg bg-amber-400 px-6 py-2.5 font-semibold text-ink-950 shadow-pop hover:brightness-105 active:translate-y-0.5 active:shadow-none transition-all"
          >
            Next →
          </button>
        )}
      </div>
    </div>
  );
}
