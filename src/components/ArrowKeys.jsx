// The two on-screen arrow keys with the small tip between them.
// showKey: the key the demo points at; downKey: keys shown pressed for a moment.
function Key({ id, dir, label, symbol, shown, down, onPress }) {
  const cls = ['key', down && 'down', shown && 'show'].filter(Boolean).join(' ');
  return (
    <button
      className={cls}
      id={id}
      aria-label={label}
      onPointerDown={e => { e.preventDefault(); onPress(dir); }}
    >
      {symbol}
    </button>
  );
}

export default function ArrowKeys({ hidden, tip, showKey, downKey, onPress }) {
  return (
    <div id="keys" className={hidden ? 'hide' : undefined}>
      <Key id="kl" dir={-1} label="Move left" symbol="←" shown={showKey === 'left'} down={downKey.left} onPress={onPress} />
      <span id="keytip" aria-live="polite">{tip}</span>
      <Key id="kr" dir={1} label="Move right" symbol="→" shown={showKey === 'right'} down={downKey.right} onPress={onPress} />
    </div>
  );
}
