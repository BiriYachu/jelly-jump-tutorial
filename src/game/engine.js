// Jelly Jump tutorial: the game engine.
// It draws the scene on the canvas and runs the bouncing, timing and scoring.
// It never touches the page itself: it reports what the page should show
// (words, score, stars, which key to highlight) through onChange, and React draws it.
//
//  Built from the real game's own text and code names (games.nainocular.com/jelly, 13 Dec 2026):
//   "The jelly jumps automatically. Just land on platforms to climb higher."
//   "Move left and right using the A / D keys or Left / Right arrow keys."
//   "Land on the shown number of red platforms to clear a level."
//   "Every platform you land on gives +10 score."   "Good accuracy earns up to 3 stars."
//   "If you fall, you will automatically restart from your last checkpoint."
//   Code: TryBounce, bounceVelocity, moveSpeed, PlayHappyFace, SetScared, fallColor, HasBeenLanded.
//  Tutorial control (asked for by the team): a tap or click anywhere (screen, touchpad, mouse) sends Jelly to the next step at the next good moment.
//  The real game steers with A / D or the arrows; these keys also work here.

// Channel-pure colours: the red lens eye sees only the platforms, the blue lens eye sees only Jelly.
// (The real game reads its colours from the clinic's DichopticColorConfig, so they can differ per patient.)
export const COLOURS = { jelly: '#0066ff', jellyFall: '#003a99', jellyCheek: '#0040b0', plat: '#ff0000', platEdge: '#b00000', target: '#ff0000' };
export const GOAL = 5, POINTS = 10;     // 5 hops for the child; the 3 stars fill as they go
export const DEMO_HOPS = 2;

export const SCENES = [
  { id: 'eyes', tab: 'Glasses', say: ["Put on your 3D glasses!", "Blue on the left. Red on the right.", "Keep both eyes open · tap a lens to peek"], voice: "Put on your 3D glasses! Blue on the left. Red on the right. Keep both eyes open." },
  { id: 'play', tab: 'Play', say: ["Watch first!", "When Jelly is above the line, press the arrow."], voice: "Watch first! Jelly hops higher and higher. When she is above the line, press the arrow key that points to the next step!" },
  { id: 'go', tab: 'Done', say: ["You did it! ⭐⭐⭐", "Now let's play for real!"], voice: "You did it! Three stars! Now let's play for real!" },
];

const KEYTIP = 'or tap the screen';

// What React shows. The engine changes it and calls onChange with a fresh copy.
export const initialView = {
  sc: 0,                                  // scene number (0 Glasses, 1 Play, 2 Done)
  say: { title: '', sub: '', hint: '' },  // the speech card
  keytip: KEYTIP,                         // text between the two arrow keys
  showKey: null,                          // 'left' or 'right': the key the demo points at
  downKey: { left: false, right: false }, // keys shown pressed for a moment
  hud: { visible: false, text: '', starsVisible: false, stars: 0, fresh: false },
  fade: 0,                                // goes up each time the stage should fade in
  muted: false,
};

export function createGame(cv, onChange) {
  const c = cv.getContext('2d'), W = 800, H = 520;
  let alive = true, rafId = 0;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); return id; };
  const cancel = id => { clearTimeout(id); timers.delete(id); };

  const view = structuredClone(initialView);
  const show = () => { if (alive) onChange(structuredClone(view)); };

  let started = false, sc = 0, t = 0, last = performance.now(), muted = false, view3d = 'both', cam = 0, score = 0, landed = 0, falls = 0, parts = [], pops = [], done = false;

  // ---- level: wide platforms in a left-right zigzag, same climb each time ----
  let PW = 95; const GAP = 125, PW_BASE = 95, PW_EASY = 18, PW_MAX = 140;   // like the real game's EasyWidthFactor: platforms widen after each fall
  const plat = k => ({ x: k === 0 ? 400 : (k % 2 ? 250 : 550), y: 440 - k * GAP });
  // ---- physics (tuned so one bounce clears one step: apex 175, time to apex 0.46 s) ----
  const APEX = 205, TAPEX = .5, G = 2 * APEX / (TAPEX * TAPEX), BOUNCE = 2 * APEX / TAPEX;
  const J = { x: 400, y: 440, vx: 0, vy: 0, sq: 1, face: 'smile', faceT: 0, check: 0, best: 0, scared: false, respawnT: 0 };
  let gliding = false, goodTap = false, misses = 0, pending = false, bounceN = 0, demo = false, demoHops = 0, freeze = 0;
  // Jelly bounces higher and higher on each step. Bounces 1-4 stay below the next step (125 up);
  // the 5th clears it, so the child can only send her across from the 5th bounce on.
  const HOPS = [30, 45, 60, 75, 185], bounceV = n => Math.sqrt(2 * G * (HOPS[Math.min(n, HOPS.length - 1)]));
  // time until Jelly's feet come back down to the next step's height (seconds, 0 if she is not above it)
  function tReach() { const tp = plat(J.best + 1), a = G / 2, b = J.vy, c0 = J.y - (tp.y - 12), d = b * b - 4 * a * c0; return J.y < tp.y - 12 && d >= 0 ? (-b + Math.sqrt(d)) / (2 * a) : 0; }
  // "high enough" = above the step with at least 0.2 s left to fly over to it
  const ready = () => SCENES[sc].id === 'play' && !done && !J.scared && J.respawnT <= 0 && !gliding && tReach() >= .2;
  const sideOf = dir => (dir > 0 ? 'right' : 'left');
  function flashKey(dir) { const k = sideOf(dir); view.downKey[k] = true; show(); later(() => { view.downKey[k] = false; show(); }, 160); }
  function pressArrow(dir, auto) {
    if (demo && !auto) return;
    if (SCENES[sc].id !== 'play' || done || J.scared || J.respawnT > 0 || gliding) return;
    const side = plat(J.best + 1).x > J.x ? 1 : -1;
    if (dir !== side) { if (ready() || tReach() > 0) { misses++; say2('Other way! Press ' + (side > 0 ? '→' : '←')); } else { misses++; say2('Not yet! Wait till she is above the line.'); } return; }
    tapStep(J.best + 1, auto);
  }

  function tapStep(k, auto) {
    if (demo && !auto) return;                               // during the demo the game plays itself
    if (SCENES[sc].id !== 'play' || done || J.scared || J.respawnT > 0 || gliding) return;
    if (k !== J.best + 1) return;                            // only the next step counts; other taps are ignored
    const tp = plat(k);
    const tt = tReach();
    if (tt >= .2) { gliding = true; goodTap = true; sBoing(); J.vx = (tp.x - J.x) / (tt * .8); }   // good timing: arrive over the step a little before coming down
    else { misses++; say2('Not yet! Wait till she is above the line.'); }                         // too low: Jelly stays on her step
  }

  let runId = 0;
  function resetRun() { runId++; Object.assign(J, { x: 400, y: plat(0).y, vx: 0, vy: -bounceV(0), sq: 1, face: 'smile', faceT: 0, check: 0, best: 0, scared: false, respawnT: 0 }); bounceN = 0; score = 0; landed = 0; falls = 0; misses = 0; pending = false; gliding = false; goodTap = false; done = false; PW = PW_BASE; cam = plat(0).y - 400; }

  function step(dt) {
    if (J.respawnT > 0) { J.respawnT -= dt; if (J.respawnT <= 0) { const p = plat(J.check); J.x = p.x; J.y = p.y; J.vx = 0; bounceN = 0; J.vy = -bounceV(0); J.scared = false; J.face = 'smile'; gliding = false; goodTap = false; say2('That\'s okay! Try again.'); } return; }
    if (!gliding && !J.scared && J.respawnT <= 0) { const cp = plat(J.check); J.x += (cp.x - J.x) * Math.min(1, dt * 3); }
    // after a good tap, keep Jelly centred over the step as she comes down
    const tp = plat(J.best + 1);
    if (gliding && goodTap && J.vy > 0 && J.y < tp.y && Math.abs(J.x - tp.x) < PW * .5) { J.vx = 0; J.x += (tp.x - J.x) * Math.min(1, dt * 8); }
    J.x = Math.max(30, Math.min(W - 30, J.x + J.vx * dt));
    const prevY = J.y; J.vy += G * dt; J.y += J.vy * dt;
    if (J.vy > 0) {                                           // bounce only while falling onto a platform top
      for (let k = Math.max(0, J.check - 1); k <= J.best + 3; k++) {
        const p = plat(k);
        if (k > J.best && !(gliding && goodTap)) continue;          // a new step only catches Jelly after a well-timed tap
        if (prevY <= p.y && J.y >= p.y && Math.abs(J.x - p.x) <= PW + 12) { J.y = p.y; land(k); break; }
      }
    }
    if (J.y > plat(J.check).y + 330 && !J.scared) { J.scared = true; J.face = 'scared'; falls++; PW = Math.min(PW_MAX, PW + PW_EASY); J.respawnT = .8; sOops(); }   // fell off the bottom
    else if (!J.scared && J.y > plat(J.check).y + 20) J.face = 'worried';
  }
  function land(k) {
    bounceN = k > J.best ? 0 : bounceN + 1;                      // a new step starts the low bounces again
    J.vy = -bounceV(bounceN); J.vx = 0; gliding = false; goodTap = false; J.sq = .62 + .06 * Math.min(bounceN, 4); dust(J.x, plat(k).y);
    if (SCENES[sc].id === 'go') { sTick(); return; }
    if (k > J.best && demo) {
      J.best = k; J.check = k; demoHops++; J.face = 'happy'; J.faceT = .8; sLand(); hud(false);
      if (demoHops >= DEMO_HOPS) { const run = runId; later(() => { if (SCENES[sc].id === 'play' && demo && run === runId) startPlayer(); }, 1100); }
      return;
    }
    if (k > J.best) {
      J.best = k; J.check = k;                      // a new platform: score once (HasBeenLanded)
      landed++; score += POINTS; cancel(say2T);
      view.say.sub = landed >= GOAL ? 'Great landing!' : ['Great!', 'Super!', 'Yes!'][landed % 3] + ' Keep going.';
      J.face = 'happy'; J.faceT = .8; sLand(); pops.push({ x: J.x, y: plat(k).y - 110, t: 0 }); hud(true);
      if (landed >= GOAL && !done) { done = true; sWin(); confetti(); const run = runId; later(() => { if (SCENES[sc].id === 'play' && run === runId) go(1); }, 1700); }
    }
    else { sTick(); if (J.faceT <= 0) J.face = 'smile'; }
  }
  function update(dt) {
    t += dt; J.faceT -= dt; if (J.faceT <= 0 && J.face === 'happy') J.face = 'smile';
    if (J.face === 'worried' && J.faceT <= 0 && !J.scared) J.face = 'smile';
    if (freeze > 0) {
      freeze -= dt;
      if (freeze <= 0) { const d = plat(J.best + 1).x > J.x ? 1 : -1; view.showKey = null; view.keytip = KEYTIP; show(); flashKey(d); pressArrow(d, true); }
    }
    else {
      if (demo && demoHops < DEMO_HOPS && !gliding && ready() && J.vy > -90) {   // the right moment: pause and show the key
        freeze = 1; view.showKey = plat(J.best + 1).x > J.x ? 'right' : 'left'; view.keytip = 'Now!'; show(); sTick();
      }
      if (SCENES[sc].id !== 'eyes' && freeze <= 0) { const n = Math.ceil(dt / (1 / 240)); for (let i = 0; i < n; i++) step(dt / n); }
    }
    J.sq += (1 - J.sq) * Math.min(1, dt * 10);
    const target = Math.min(plat(J.check).y - 390, J.scared ? 1e9 : J.y - 300); cam += (target - cam) * Math.min(1, dt * 3.5);
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.l -= dt; }); parts = parts.filter(p => p.l > 0);
    pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 1);
  }
  // ---- feedback (red near platforms, blue near Jelly: each stays in its own eye) ----
  function dust(x, y) { for (let i = 0; i < 8; i++) { const a = Math.PI + Math.random() * Math.PI; parts.push({ x: x + (Math.random() - .5) * 50, y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 60, l: .5, col: COLOURS.plat, r: 2.5 + Math.random() * 2 }); } }
  function confetti() { for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, s = 120 + Math.random() * 200; parts.push({ x: J.x, y: J.y - 40, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 160, l: 1.2, col: i % 2 ? COLOURS.jelly : COLOURS.plat, r: 4 + Math.random() * 4 }); } }
  function ac() { try { if (!ac.x) ac.x = new (window.AudioContext || window.webkitAudioContext)(); return ac.x; } catch (e) { return null; } }
  function tone(f1, f2, d, type = 'sine', v = .18, at = 0) { if (muted) return; const a = ac(); if (!a) return; try { const o = a.createOscillator(), g = a.createGain(); o.type = type; const s = a.currentTime + at; o.frequency.setValueAtTime(f1, s); o.frequency.exponentialRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(a.destination); o.start(s); o.stop(s + d); } catch (e) { } }
  const sTick = () => tone(300, 420, .07, 'sine', .07), sBoing = () => tone(260, 620, .18, 'sine', .2), sLand = () => { tone(520, 780, .12, 'triangle', .18); tone(780, 1040, .12, 'triangle', .14, .1); }, sOops = () => tone(440, 180, .45, 'triangle', .14), sWin = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.01, .2, 'triangle', .18, i * .12));
  function say(txt) { if (muted) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.rate = .85; u.pitch = 1.2; speechSynthesis.speak(u); } catch (e) { } }
  let say2T = null;
  function say2(txt) { view.say.sub = txt; show(); say(txt); cancel(say2T); say2T = later(() => { if (SCENES[sc].id === 'play') { view.say.sub = SCENES[sc].say[1]; show(); } }, 2200); }

  // ---- drawing ----
  function drawPlat(x, y, a = 1) {
    y -= cam; if (y < -40 || y > H + 40) return; c.save(); c.globalAlpha = a; c.shadowColor = COLOURS.plat; c.shadowBlur = 10; c.fillStyle = COLOURS.plat;
    c.beginPath(); c.moveTo(x - PW, y); c.lineTo(x + PW, y); c.ellipse(x, y, PW, 18, 0, 0, Math.PI); c.closePath(); c.fill(); c.shadowBlur = 0; c.fillStyle = COLOURS.platEdge; c.fillRect(x - PW + 14, y + 6, PW * 2 - 28, 3); c.restore();
  }
  function drawJelly(x, y, sq, face, s = 1, col = COLOURS.jelly) {
    c.save(); c.translate(x, y - cam); c.scale(s, s); const h = 42 * sq, w = 27 / Math.sqrt(sq);
    c.shadowColor = col; c.shadowBlur = 12; c.fillStyle = col; c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(-w, -h * 1.3, 0, -h * 1.3); c.quadraticCurveTo(w, -h * 1.3, w, 0);
    const wv = Math.sin(t * 7) * 2; c.lineTo(w * .66, -4 + wv); c.lineTo(w * .33, 0); c.lineTo(0, -4 - wv); c.lineTo(-w * .33, 0); c.lineTo(-w * .66, -4 + wv); c.closePath(); c.fill(); c.shadowBlur = 0;
    // face in black and dark blue only, so no light leaks into the red-lens eye
    const ey = -h * .74; c.fillStyle = '#000'; c.strokeStyle = '#000'; c.lineWidth = 3.5; c.lineCap = 'round';
    if (face === 'happy') { c.beginPath(); c.arc(-9, ey + 3, 5, Math.PI * 1.1, Math.PI * 1.9); c.moveTo(14, ey + 3); c.arc(9, ey + 3, 5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else { const er = face === 'scared' ? 9 : face === 'worried' ? 8 : 7; c.beginPath(); c.ellipse(-9, ey, 5.5, er, 0, 0, 7); c.ellipse(9, ey, 5.5, er, 0, 0, 7); c.fill(); }
    c.beginPath(); if (face === 'scared') { c.ellipse(0, -h * .42, 5, 7, 0, 0, 7); c.fill(); } else if (face === 'worried') { c.moveTo(-6, -h * .42); c.lineTo(6, -h * .42); c.stroke(); } else { c.arc(0, -h * .5, face === 'happy' ? 9 : 6, .12 * Math.PI, .88 * Math.PI); c.stroke(); }
    c.fillStyle = COLOURS.jellyCheek; c.beginPath(); c.ellipse(-18, -h * .5, 5, 3, 0, 0, 7); c.ellipse(18, -h * .5, 5, 3, 0, 0, 7); c.fill(); c.restore();
  }
  function draw() {
    const id = SCENES[sc].id; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    if (id === 'eyes') {
      c.save(); c.translate(W / 2 - 128, 96); c.scale(.85, .85); c.lineWidth = 8; c.strokeStyle = '#fff';
      const lens = (x, col, txt, on) => {
        c.globalAlpha = on ? 1 : .22; c.fillStyle = col; c.beginPath(); c.roundRect(x, 0, 130, 92, 30); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 34px system-ui'; c.fillText(txt, x + 65, 59); c.globalAlpha = 1;
        if (!on) { c.strokeStyle = '#ffffffaa'; c.lineWidth = 7; c.beginPath(); c.moveTo(x + 30, 22); c.lineTo(x + 100, 70); c.moveTo(x + 100, 22); c.lineTo(x + 30, 70); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 8; }
      };
      lens(0, COLOURS.jelly, 'Blue', view3d !== 'right'); lens(170, COLOURS.plat, 'Red', view3d !== 'left'); c.beginPath(); c.moveTo(130, 28); c.lineTo(170, 28); c.stroke();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 30px system-ui'; c.fillText('Left eye', 65, 142); c.fillText('Right eye', 235, 142); c.restore();
      // blue lens (left eye) sees blue Jelly; red lens (right eye) sees the red platform
      const py = 410, ghost = fn => { c.save(); c.globalAlpha = .3; c.setLineDash([8, 8]); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); fn(); c.stroke(); c.restore(); };
      const sv = cam; cam = 0; const bob = Math.abs(Math.sin(t * 2.6)) * 46;
      if (view3d !== 'left') drawPlat(W / 2, py); else ghost(() => { c.ellipse(W / 2, py, PW, 18, 0, 0, Math.PI); c.closePath(); });
      if (view3d !== 'right') drawJelly(W / 2, py - bob, bob < 6 ? .8 : 1.05, 'smile', 1.6); else ghost(() => { c.arc(W / 2, py - 56, 36, Math.PI, 0); c.lineTo(W / 2 + 36, py); c.lineTo(W / 2 - 36, py); c.closePath(); });
      cam = sv; return;
    }
    const lo = Math.max(0, J.check - 1); for (let k = lo; k <= J.best + 4; k++) drawPlat(plat(k).x, plat(k).y);
    if (id === 'play' && !done && !J.scared) { const ly = plat(J.best + 1).y - cam; c.save(); c.strokeStyle = COLOURS.plat; c.globalAlpha = freeze > 0 ? .8 : .45; c.lineWidth = 2; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(30, ly); c.lineTo(W - 30, ly); c.stroke(); c.restore(); }
    drawJelly(J.x, J.y, J.sq * (J.vy < 0 ? 1 + Math.min(.18, -J.vy / BOUNCE * .18) : 1), J.face, 1.3, J.scared ? COLOURS.jellyFall : COLOURS.jelly);
    parts.forEach(p => { c.globalAlpha = Math.max(0, Math.min(1, p.l)); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y - cam, p.r, 0, 7); c.fill(); }); c.globalAlpha = 1;
    pops.forEach(p => { c.globalAlpha = 1 - p.t; c.fillStyle = COLOURS.jelly; c.font = '800 34px system-ui'; c.textAlign = 'center'; c.fillText('+' + POINTS, p.x + 80, p.y - cam - p.t * 50); }); c.globalAlpha = 1;
  }
  function frame(now) { if (!alive) return; const dt = Math.min(.04, (now - last) / 1000); last = now; update(dt); draw(); rafId = requestAnimationFrame(frame); }

  // ---- screens ----
  function startPlayer() {
    demo = false; freeze = 0; resetRun();
    view.say = { title: 'Your turn!', sub: 'When Jelly is above the line, press ← → or tap.', hint: '' };
    view.fade++; hud(false); say('Your turn! When Jelly is above the line, press the arrow that points to the next step.');
  }
  function hud(popLast) {
    const s = SCENES[sc].id, visible = s === 'play' || s === 'go';
    const starsAt = n => Math.floor(n * 3 / GOAL), stars = starsAt(landed);
    view.hud = {
      visible,
      text: demo ? 'Watch  ·  ' + demoHops + ' / ' + DEMO_HOPS : 'Score ' + score + '  ·  Hops ' + landed + ' / ' + GOAL,
      starsVisible: !(demo || !visible),
      stars,
      fresh: !!popLast && stars > starsAt(landed - 1),
    };
    show();
  }
  function go(d) { sc = Math.max(0, Math.min(SCENES.length - 1, sc + d)); enter(); }
  function enter() {
    const s = SCENES[sc]; view3d = 'both'; parts = []; pops = [];
    if (s.id === 'play') { resetRun(); demo = true; demoHops = 0; freeze = 0; } else demo = false;
    view.sc = sc;
    view.say = { title: s.say[0], sub: s.say[1] || '', hint: s.say[2] || '' };
    view.fade++; pending = false;
    view.showKey = null; view.keytip = KEYTIP;
    hud(false); if (started) say(s.voice);
  }

  // ---- input (React calls these) ----
  function next() { ac(); started = true; if (SCENES[sc].id === 'go') { sc = 1; enter(); } else go(1); }
  function toggleSound() { muted = !muted; view.muted = muted; show(); if (muted) try { speechSynthesis.cancel(); } catch (e) { } }
  // tap on the canvas: on the Glasses screen, a tap on a lens shows what that eye sees
  function canvasDown(e) {
    ac(); started = true; const id = SCENES[sc].id, r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    if (id === 'eyes' && y > 80 && y < 240 && Math.abs(x - W / 2) < 160) { const v = x < W / 2 ? 'left' : 'right'; view3d = view3d === v ? 'both' : v; sBoing(); }
  }
  // the real game's control: the ← → arrow keys (or A / D). The on-screen keys work by touch or click too.
  function arrowKey(d) { ac(); started = true; flashKey(d); pressArrow(d); }
  // a tap anywhere that is not a button moves Jelly the right way
  function tapAnywhere(e) {
    if (SCENES[sc].id !== 'play' || e.target.closest('button')) return;
    e.preventDefault(); ac(); started = true; pressArrow(plat(J.best + 1).x > J.x ? 1 : -1);
  }
  const L = ['ArrowLeft', 'a', 'A'], R = ['ArrowRight', 'd', 'D'];
  function keyDown(e) {
    const id = SCENES[sc].id;
    if (id === 'play') { if (e.repeat) return; const d = L.includes(e.key) ? -1 : R.includes(e.key) ? 1 : 0; if (d) { e.preventDefault(); ac(); started = true; flashKey(d); pressArrow(d); } return; }
    if (!e.repeat && (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
  }
  function destroy() {
    alive = false; cancelAnimationFrame(rafId); timers.forEach(clearTimeout); timers.clear();
    try { speechSynthesis.cancel(); } catch (e) { }
    try { ac.x && ac.x.close(); } catch (e) { }
  }

  resetRun(); enter(); rafId = requestAnimationFrame(frame);
  return { next, toggleSound, canvasDown, arrowKey, tapAnywhere, keyDown, destroy };
}
