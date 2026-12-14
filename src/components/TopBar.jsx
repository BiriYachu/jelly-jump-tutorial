import { SCENES } from '../game/engine.js';

// Sound button and the three-step progress bar (Glasses, Play, Done).
export default function TopBar({ sc, muted, onSound }) {
  return (
    <div id="top">
      <button className="ib" id="snd" aria-label="Sound on or off" onClick={onSound}>
        {muted ? '\u{1F507}' : '\u{1F50A}'}
      </button>
      <div id="prog" aria-hidden="true">
        {SCENES.map((s, i) => (
          <div key={s.id} className={i < sc ? 'done' : i === sc ? 'cur' : ''}>
            <i></i>
            <span>{s.tab}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
