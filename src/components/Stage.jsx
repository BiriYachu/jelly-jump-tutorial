import { forwardRef, useEffect, useRef } from 'react';

// The game canvas in its frame. It fades in each time `fade` changes (new screen or new turn).
const Stage = forwardRef(function Stage({ fade, onPointerDown }, canvasRef) {
  const boxRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || fade === 0) return;
    box.classList.remove('fade');
    void box.offsetWidth;          // restart the CSS animation
    box.classList.add('fade');
  }, [fade]);

  return (
    <div id="stagebox" ref={boxRef}>
      <canvas
        id="cv"
        ref={canvasRef}
        width="800"
        height="520"
        aria-label="Jelly Jump tutorial scene"
        onPointerDown={onPointerDown}
      />
    </div>
  );
});

export default Stage;
