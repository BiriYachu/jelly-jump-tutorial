import { useEffect, useRef, useState } from 'react';
import { createGame, initialView, SCENES } from './game/engine.js';
import TopBar from './components/TopBar.jsx';
import SpeechCard from './components/SpeechCard.jsx';
import Hud from './components/Hud.jsx';
import Stage from './components/Stage.jsx';
import ArrowKeys from './components/ArrowKeys.jsx';
import NextButton from './components/NextButton.jsx';
import './styles.css';

export default function App() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [view, setView] = useState(initialView);

  // Start the game once the canvas exists; stop it when the page goes away.
  useEffect(() => {
    const game = createGame(canvasRef.current, setView);
    gameRef.current = game;
    const onKey = e => game.keyDown(e);
    const onTap = e => game.tapAnywhere(e);
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onTap);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onTap);
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  const game = () => gameRef.current;
  const scene = SCENES[view.sc].id;

  return (
    <div id="app" className={scene === 'eyes' ? 'eyes' : undefined}>
      <TopBar sc={view.sc} muted={view.muted} onSound={() => game()?.toggleSound()} />
      <SpeechCard {...view.say} />
      <Hud {...view.hud} />
      <Stage ref={canvasRef} fade={view.fade} onPointerDown={e => game()?.canvasDown(e)} />
      <ArrowKeys
        hidden={scene !== 'play'}
        tip={view.keytip}
        showKey={view.showKey}
        downKey={view.downKey}
        onPress={dir => game()?.arrowKey(dir)}
      />
      <NextButton hidden={scene === 'play'} label={scene === 'go' ? 'Play again ↻' : 'Next →'} onClick={() => game()?.next()} />
      <div id="grown"></div>
    </div>
  );
}
