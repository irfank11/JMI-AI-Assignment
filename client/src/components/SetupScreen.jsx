import { useEffect, useState } from 'react';
import { fetchSubjects } from '../services/api';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export default function SetupScreen({ onGenerate, isGenerating, error }) {
  const [subjects, setSubjects] = useState([]);
  const [subject, setSubject] = useState('');
  const [quizType, setQuizType] = useState('objective');
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState('Medium');

  useEffect(() => {
    fetchSubjects()
      .then((d) => setSubjects(d.subjects))
      .catch(() => setSubjects([]));
  }, []);

  const canSubmit = subject.trim().length > 1 && !isGenerating;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    onGenerate({ subject: subject.trim(), quizType, numQuestions, difficulty });
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-5 sm:px-0 py-10 sm:py-16 animate-fade-up">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-400 mb-3">Exam Setter · AI-graded</p>
      <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.05] text-ink-50 mb-4">
        Take a quiz on <span className="text-amber-400">anything.</span>
      </h1>
      <p className="text-ink-300 text-base sm:text-lg mb-10 max-w-xl">
        Pick a subject, choose objective or subjective, and your AI examiner writes the
        paper on the spot. Submit it and your AI tutor marks every answer and walks
        you through it — right there.
      </p>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Subject */}
        <div>
          <label className="block font-mono text-xs uppercase tracking-widest text-ink-400 mb-3">
            01 · Subject
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Type any subject… e.g. Organic Chemistry, DBMS, WWII"
            className="w-full rounded-lg bg-ink-800 border border-ink-700 px-4 py-3 text-ink-50 placeholder:text-ink-400 focus:border-amber-400 focus:ring-0 outline-none transition-colors"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {subjects.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubject(s)}
                className={`text-xs sm:text-sm px-3 py-1.5 rounded-full border transition-colors ${
                  subject === s
                    ? 'bg-amber-400 border-amber-400 text-ink-950 font-medium'
                    : 'border-ink-700 text-ink-300 hover:border-amber-400 hover:text-amber-400'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Quiz type */}
        <div>
          <label className="block font-mono text-xs uppercase tracking-widest text-ink-400 mb-3">
            02 · Format
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'objective', title: 'Objective', desc: 'Multiple choice, auto-scored instantly' },
              { id: 'subjective', title: 'Subjective', desc: 'Written answers, graded by AI' },
            ].map((opt) => (
              <button
                type="button"
                key={opt.id}
                onClick={() => setQuizType(opt.id)}
                className={`text-left rounded-lg border px-4 py-3.5 transition-colors ${
                  quizType === opt.id
                    ? 'border-amber-400 bg-amber-400/10'
                    : 'border-ink-700 hover:border-ink-500'
                }`}
              >
                <div className={`font-medium ${quizType === opt.id ? 'text-amber-400' : 'text-ink-100'}`}>
                  {opt.title}
                </div>
                <div className="text-xs text-ink-400 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Question count + difficulty */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-6">
          <div>
            <label className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-ink-400 mb-3">
              <span>03 · Questions</span>
              <span className="text-amber-400 text-sm normal-case tracking-normal">{numQuestions}</span>
            </label>
            <input
              type="range"
              min={1}
              max={20}
              value={numQuestions}
              onChange={(e) => setNumQuestions(parseInt(e.target.value, 10))}
              className="w-full accent-amber-400"
            />
            <div className="flex justify-between text-[10px] font-mono text-ink-500 mt-1">
              <span>1</span>
              <span>20</span>
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-ink-400 mb-3">
              04 · Difficulty
            </label>
            <div className="flex gap-2">
              {DIFFICULTIES.map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    difficulty === d
                      ? 'border-amber-400 text-amber-400 bg-amber-400/10'
                      : 'border-ink-700 text-ink-300 hover:border-ink-500'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-coral-500/40 bg-coral-500/10 px-4 py-3 text-sm text-coral-400">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-7 py-3.5 font-semibold text-ink-950 shadow-pop hover:brightness-105 active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isGenerating ? 'Setting the paper…' : 'Generate quiz'}
          {!isGenerating && <span aria-hidden>→</span>}
        </button>
      </form>
    </div>
  );
}
