// The big orange button: "Next →" on Glasses, "Play again ↻" on Done, hidden while playing.
export default function NextButton({ hidden, label, onClick }) {
  return (
    <div id="bar" className={hidden ? 'hide' : undefined}>
      <button className={hidden ? 'btn hide' : 'btn'} id="next" onClick={onClick}>{label}</button>
    </div>
  );
}
