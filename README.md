# Jelly Jump Tutorial

A short, playful tutorial that teaches children (about 5 years old) how to play **Jelly Jump**, a suppression-reduction vision-therapy game played with red-blue 3D glasses. It is a separate demo; it does not change the real game or any therapy settings.

**Live page:** https://biriyachu.github.io/jelly-jump-tutorial/

## What the child sees

1. **Glasses** – "Blue on the left. Red on the right." Tap a lens to see what that eye sees.
2. **Play** – a 2-hop demo, then the child's turn: Jelly bounces higher and higher; when she is above the dashed line, press ← / → (or tap the screen) to hop to the next step. 5 hops win 3 stars.
3. **Done** – 3 stars and "Play again".

Colours are channel-pure (Jelly `#0066ff`, steps `#ff0000`), so through the glasses each eye sees only its own part.

## Project

Built with React + Vite. React draws the whole page from state; the engine only draws the game on the canvas.

| Path | What it is |
| --- | --- |
| `src/App.jsx` | Puts the page together and starts the game |
| `src/components/` | `TopBar` (sound + progress), `SpeechCard`, `Hud` (score + stars), `Stage` (canvas), `ArrowKeys`, `NextButton` |
| `src/game/engine.js` | Game engine: canvas drawing, bouncing, timing, scoring; reports what the page should show |
| `src/styles.css` | Styles |
| `index.html` | Vite's page shell (just loads React) |
| `.github/workflows/deploy.yml` | Builds the page and publishes it to GitHub Pages on every push |

## Run it locally

```bash
npm install
npm run dev      # open the local link it prints
npm run build    # writes the built page to docs/index.html
```

The build is a single `docs/index.html` file, so it can also be opened directly or hosted anywhere. On GitHub, the workflow builds and publishes it automatically (Settings > Pages > Source: GitHub Actions).
