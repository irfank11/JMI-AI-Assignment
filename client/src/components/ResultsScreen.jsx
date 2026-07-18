function VerdictBadge({ objective, correct, verdict, score, maxScore }) {
  if (objective) {
    return correct ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-500/15 border border-sage-500/40 text-sage-400 text-xs font-mono uppercase px-3 py-1">
        ✓ Correct
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-500/15 border border-coral-500/40 text-coral-400 text-xs font-mono uppercase px-3 py-1">
        ✕ Incorrect
      </span>
    );
  }
  const color =
    verdict === 'correct' ? 'sage' : verdict === 'partial' ? 'amber' : 'coral';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-${color}-500/15 border border-${color}-500/40 text-${color}-400 text-xs font-mono uppercase px-3 py-1`}>
      {score}/{maxScore} pts
    </span>
  );
}

function QuestionResultCard({ q, index }) {
  return (
    <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-5 sm:p-6 animate-fade-up">
      <div className="flex items-start justify-between gap-4 mb-3">
        <span className="font-mono text-xs text-ink-500 mt-1">Q{index + 1}</span>
        {q.scored && (
          <VerdictBadge
            objective={q.objective}
            correct={q.correct}
            verdict={q.verdict}
            score={q.score}
            maxScore={q.maxScoreForQ}
          />
        )}
      </div>

      <h3 className="font-display text-lg sm:text-xl text-ink-50 mb-3">{q.question}</h3>

      {q.objective && q.scored && (
        <div className="text-sm mb-3 space-y-1">
          <p className="text-ink-400">
            Your answer:{' '}
            <span className={q.correct ? 'text-sage-400' : 'text-coral-400'}>
              {q.userAnswerIndex === null || q.userAnswerIndex === undefined
                ? '(skipped)'
                : q.options?.[q.userAnswerIndex]}
            </span>
          </p>
          {!q.correct && <p className="text-ink-400">Correct answer: <span className="text-sage-400">{q.correctAnswerText}</span></p>}
        </div>
      )}

      {!q.objective && q.userAnswerText !== undefined && (
        <div className="text-sm mb-3 rounded-lg bg-ink-800/60 border border-ink-700 px-3 py-2 text-ink-300 whitespace-pre-wrap">
          {q.userAnswerText || <span className="italic text-ink-500">(left blank)</span>}
        </div>
      )}

      {(q.explanation || !q.done) && (
        <div className="mt-4 pt-4 border-t border-ink-800">
          <p className="font-mono text-[11px] uppercase tracking-widest text-amber-400 mb-2">AI Tutor</p>
          <p className="text-ink-200 text-sm leading-relaxed whitespace-pre-wrap">
            {q.explanation}
            {!q.done && <span className="inline-block w-1.5 h-4 bg-amber-400 ml-0.5 animate-blink align-text-bottom" />}
          </p>
        </div>
      )}
    </div>
  );
}

export default function ResultsScreen({ quiz, results, onRestart }) {
  const { order, byId, final } = results;

  return (
    <div className="mx-auto w-full max-w-2xl px-5 sm:px-0 py-8 sm:py-12">
      <div className="mb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-ink-400 mb-2">
          {quiz.subject} · {quiz.difficulty} · {quiz.quizType === 'objective' ? 'Objective' : 'Subjective'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink-50 mb-4">
          {final ? 'Results are in.' : 'Grading your paper…'}
        </h1>

        {final ? (
          <div className="flex items-end gap-4">
            <span className="font-display text-5xl sm:text-6xl font-bold text-amber-400">
              {final.percentage}%
            </span>
            <span className="text-ink-400 pb-1.5 font-mono text-sm">
              {final.totalScore}/{final.maxScore} points
            </span>
          </div>
        ) : (
          <div className="h-1.5 w-full rounded-full bg-ink-800 overflow-hidden">
            <div className="h-full bg-amber-400 animate-pulse" style={{ width: '60%' }} />
          </div>
        )}
      </div>

      <div className="space-y-4">
        {order.map((id, idx) => (
          <QuestionResultCard key={id} q={byId[id]} index={idx} />
        ))}
      </div>

      {final && (
        <button
          onClick={onRestart}
          className="mt-10 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-7 py-3.5 font-semibold text-ink-950 shadow-pop hover:brightness-105 active:translate-y-0.5 active:shadow-none transition-all"
        >
          Take another quiz →
        </button>
      )}
    </div>
  );
}
