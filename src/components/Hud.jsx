// Score line and the three stars. The newest star pops when it is earned.
export default function Hud({ visible, text, starsVisible, stars, fresh }) {
  return (
    <div id="hud" style={{ visibility: visible ? 'visible' : 'hidden' }}>
      <span id="score">{text}</span>
      <span id="stars" style={{ visibility: starsVisible ? 'visible' : 'hidden' }}>
        {[0, 1, 2].map(i =>
          i < stars
            ? <b key={'b' + i} className={fresh && i === stars - 1 ? 'pop' : ''}>★</b>
            : <s key={'s' + i}>★</s>
        )}
      </span>
    </div>
  );
}
