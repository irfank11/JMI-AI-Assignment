export default function Loader({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-ink-300">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-2 border-ink-700" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-amber-400 animate-spin" />
      </div>
      <p className="font-mono text-xs tracking-widest uppercase text-ink-400">{label}</p>
    </div>
  );
}
