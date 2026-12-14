import { useEffect } from 'react';
import { startGame } from './game.js';
import './styles.css';

// Same markup as the original single-page tutorial; the game script fills it in.
export default function App() {
  useEffect(() => { startGame(); }, []);

  return (
    <div id="app">
      <div id="top">
        <button className="ib" id="snd" aria-label="Sound on or off">{'\u{1F50A}'}</button>
        <div id="prog" aria-hidden="true"></div>
      </div>
      <div id="say" aria-live="polite"></div>
      <div id="hud"><span id="score"></span><span id="stars"></span></div>
      <div id="stagebox">
        <canvas id="cv" width="800" height="520" aria-label="Jelly Jump tutorial scene"></canvas>
      </div>
      <div id="keys" className="hide">
        <button className="key" id="kl" aria-label="Move left">←</button>
        <span id="keytip" aria-live="polite">or tap the screen</span>
        <button className="key" id="kr" aria-label="Move right">→</button>
      </div>
      <div id="bar">
        <button className="btn" id="next">Next →</button>
      </div>
      <div id="grown"></div>
    </div>
  );
}
