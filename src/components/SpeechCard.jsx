// The card above the game: what Jelly says, a smaller line, and an optional hint.
export default function SpeechCard({ title, sub, hint }) {
  return (
    <div id="say" aria-live="polite">
      {title}
      {sub && <small>{sub}</small>}
      {hint && <small className="hint">{hint}</small>}
    </div>
  );
}
