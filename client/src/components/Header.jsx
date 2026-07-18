export default function Header({ onReset, showReset }) {
  return (
    <header className="flex items-center justify-between px-5 sm:px-8 py-5 border-b border-ink-800/80">
      <button
        onClick={onReset}
        className="flex items-center gap-2.5 group"
        aria-label="QuizGen AI home"
      >
        <span className="relative flex h-8 w-8 items-center justify-center rounded-md bg-amber-400 text-ink-950 font-display font-bold text-sm rotate-[-4deg] shadow-pop group-hover:rotate-0 transition-transform">
          Q
        </span>
        <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-ink-50">
          QuizGen <span className="text-amber-400">AI</span>
        </span>
      </button>
      {showReset && (
        <button
          onClick={onReset}
          className="text-xs sm:text-sm font-medium text-ink-300 hover:text-amber-400 transition-colors font-mono uppercase tracking-wide"
        >
          New quiz
        </button>
      )}
    </header>
  );
}
