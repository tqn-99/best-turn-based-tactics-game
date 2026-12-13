// Input (mouse + keyboard), WebAudio blips, enemy phase sequencing,
// campaign flow, and the staged mid-run states the screenshots are taken from.
"use strict";
let game = newGame(0);
let audioCtx = null;
function blip(freq, dur, type) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), gain = audioCtx.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    gain.gain.setValueAtTime(.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + (dur || .15));
    o.connect(gain).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + (dur || .15));
  } catch (e) { /* sound is decoration; never break the game */ }
}
function selectHero(hero) {
  game.selected = hero; game.cursor = { x: hero.x, y: hero.y }; blip(660, .08);
}
function clickTile(x, y) {
  if (game.phase !== "player" || game.busy || game.won || game.lost) return;
  game.cursor = { x, y };
  const clicked = unitAt(game, x, y), sel = game.selected;
  if (clicked && clicked.side === "hero" && !clicked.acted) { selectHero(clicked); return; }
  if (!sel || sel.acted) return;
  if (clicked && clicked.side === "foe" && attackTargets(game, sel).includes(clicked)) {
    heroAttack(game, sel, clicked); blip(clicked.dead ? 220 : 440, .2, "square");
    if (sel.acted) { const next = game.heroes.find(h => !h.dead && !h.acted); game.selected = next || null; }
    return;
  }
  if (!sel.moved && moveRangeTiles(game, sel).some(t => t.x === x && t.y === y)) {
    sel.x = x; sel.y = y; sel.moved = true; blip(520, .1);
    logLine(game, sel.name + " moves to " + terrainName(terrainAt(game.map, x, y)) + ".");
    if (!attackTargets(game, sel).length) { sel.acted = true; const next = game.heroes.find(h => !h.dead && !h.acted); game.selected = next || null; }
  }
}
function endPlayerTurn() {
  if (game.phase !== "player" || game.busy) return;
  game.phase = "enemy"; game.selected = null; game.busy = true;
  logLine(game, "Enemy phase — intent arrows land.");
  const foes = game.foes.filter(f => !f.dead);
  foes.forEach((foe, i) => setTimeout(() => { foeTakeTurn(game, foe); blip(300, .12, "triangle"); }, 450 * (i + 1)));
  setTimeout(() => {
    game.round++; advanceFloodline(game);
    for (const h of game.heroes) { h.acted = false; h.moved = false; h.rallied = 0; }
    game.phase = game.won || game.lost ? game.phase : "player"; game.busy = false;
    const first = game.heroes.find(h => !h.dead); if (first) selectHero(first);
    blip(880, .15);
  }, 450 * (foes.length + 1));
}
function nextMap() {
  if (game.mapIndex + 1 >= MAPS.length) { game.banner = "THE TIDE IS YOURS!"; game.bannerSub = "All 6 maps clear · final score " + game.score; game.bannerT = 99; return; }
  const score = game.score;
  game = newGame(game.mapIndex + 1); game.score = score;
  selectHero(game.heroes[0]); logLine(game, game.map.goal);
}
cv.addEventListener("click", ev => {
  const rect = cv.getBoundingClientRect();
  const x = Math.floor(((ev.clientX - rect.left) * (W / rect.width) - BOARD_X) / TILE);
  const y = Math.floor(((ev.clientY - rect.top) * (H / rect.height) - BOARD_Y) / TILE);
  if (x >= 0 && y >= 0 && x < COLS && y < ROWS) clickTile(x, y);
});
window.addEventListener("keydown", ev => {
  const k = ev.key;
  if (k === " " || k === "e" || k === "E") { ev.preventDefault(); endPlayerTurn(); }
  else if (k === "r" || k === "R") { const s = game.score; game = newGame(game.mapIndex); game.score = s; selectHero(game.heroes[0]); }
  else if ((k === "n" || k === "N") && game.won) nextMap();
  else if (k.startsWith("Arrow")) {
    ev.preventDefault();
    game.cursor.x = Math.max(0, Math.min(COLS - 1, game.cursor.x + (k === "ArrowRight" ? 1 : k === "ArrowLeft" ? -1 : 0)));
    game.cursor.y = Math.max(0, Math.min(ROWS - 1, game.cursor.y + (k === "ArrowDown" ? 1 : k === "ArrowUp" ? -1 : 0)));
  }
  else if (k === "Enter") clickTile(game.cursor.x, game.cursor.y);
  else if (k === "Tab") { ev.preventDefault(); const ready = game.heroes.filter(h => !h.dead && !h.acted);
    if (ready.length) selectHero(ready[(ready.indexOf(game.selected) + 1) % ready.length]); }
});
// ---- staged mid-run states for screenshots (real game states, ?shot=) ----
function stageShotState(name) {
  if (name === "cover") {           // round 4: Mira about to shove a lancer into the flood
    game = newGame(0); game.round = 4; game.floodRows = 2; game.score = 350; game.kills = 2;
    const pos = [[7,4],[4,2],[5,5],[3,3],[6,2]];
    game.heroes.forEach((h, i) => { h.x = h.px = pos[i][0]; h.y = h.py = pos[i][1]; });
    game.heroes[0].hp = 27; game.heroes[1].hp = 19; game.heroes[2].hp = 38;
    const foes = game.foes; foes[0].dead = true; foes[4].dead = true;
    foes[1].x = foes[1].px = 8; foes[1].y = foes[1].py = 5; foes[1].hp = 11;
    foes[2].x = foes[2].px = 7; foes[2].y = foes[2].py = 5; foes[2].hp = 14; // lancer beside Mira, flood below
    foes[3].x = foes[3].px = 10; foes[3].y = foes[3].py = 2; foes[3].hp = 9;
    game.log = ["Mira SHOVES Rust Lancer INTO THE FLOOD!", "MOMENTUM — Pico acts again!", "FLOODLINE rises to row 7.", "Juno pins Brine Spitter 📌"];
    game.banner = "SHOVED INTO THE FLOOD!"; game.bannerSub = "Rust Lancer takes +6 drowning"; game.bannerT = 99;
    selectHero(game.heroes[0]); game.cursor = { x: 7, y: 5 };
  } else if (name === "intent") {   // causeway: every intent arrow forecast, archer range shown
    game = newGame(2); game.round = 3; game.floodRows = 1; game.score = 720; game.kills = 4;
    const pos = [[5,3],[6,1],[6,5],[3,4],[7,2]];
    game.heroes.forEach((h, i) => { h.x = h.px = pos[i][0]; h.y = h.py = pos[i][1]; });
    game.heroes[1].hp = 16; game.heroes[4].hp = 20;
    const fp = [[8,2],[9,4],[10,1],[8,6],[11,3],[9,7]];
    game.foes.forEach((f, i) => { f.x = f.px = fp[i][0]; f.y = f.py = fp[i][1]; f.hp = Math.max(6, f.hp - 7); });
    game.log = ["Fog Wraith intends Pico for 9 — move him!", "Sable chains lightning to Drown Priest!", "FLOODLINE rises to row 8."];
    selectHero(game.heroes[1]); game.cursor = { x: 8, y: 2 };
  } else if (name === "boss") {     // throne of the tide at night, king in range
    game = newGame(5); game.round = 6; game.floodRows = 3; game.score = 2140; game.kills = 11;
    const pos = [[8,3],[5,1],[6,5],[4,2],[7,4]];
    game.heroes.forEach((h, i) => { h.x = h.px = pos[i][0]; h.y = h.py = pos[i][1]; });
    game.heroes[0].hp = 21; game.heroes[2].hp = 29; game.heroes[3].hp = 14;
    const fp = [[9,3],[11,1],[8,5],[8,1],[10,6],[11,4],[9,7],[10,2]];
    game.foes.forEach((f, i) => { f.x = f.px = fp[i][0]; f.y = f.py = fp[i][1]; });
    game.foes[0].hp = 38; game.foes[6].dead = true;
    game.log = ["THE DROWNED KING intends Bram for 13!", "Mira: shove the King toward the flood!", "FLOODLINE rises to row 6."];
    selectHero(game.heroes[0]); game.cursor = { x: 9, y: 3 };
  } else if (name === "victory") {  // map clear, campaign progress, score
    game = newGame(3); game.round = 7; game.floodRows = 3; game.score = 1680; game.kills = 7;
    const pos = [[7,2],[6,4],[8,3],[5,2],[9,4]];
    game.heroes.forEach((h, i) => { h.x = h.px = pos[i][0]; h.y = h.py = pos[i][1]; });
    game.heroes[1].hp = 12; game.heroes[4].hp = 18;
    game.foes.forEach(f => { f.dead = true; });
    game.won = true; game.phase = "won";
    game.banner = "MAP CLEAR!"; game.bannerSub = "Breakwater Fort retaken · ★ 1680 · press N"; game.bannerT = 99;
    game.log = ["Hull Brute is down — the sea keeps them.", "MOMENTUM — Pico acts again!", "Fort heals Bram +4."];
    selectHero(game.heroes[4]);
  }
}
const shotName = new URLSearchParams(location.search).get("shot");
if (shotName) stageShotState(shotName); else { selectHero(game.heroes[0]); logLine(game, game.map.goal); }
let lastTs = 0;
function frameLoop(ts) {
  const t = ts / 1000, dt = Math.min(.05, t - lastTs || .016); lastTs = t;
  for (const u of allUnits(game)) { // smooth unit glide toward tile
    u.px += (u.x - u.px) * Math.min(1, dt * 7); u.py += (u.y - u.py) * Math.min(1, dt * 7);
    if (u.flash > 0) u.flash -= dt * 4;
  }
  game.floaters = game.floaters.filter(f => (f.t += dt) < 1.4);
  game.particles = game.particles.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 6 * dt; return p.t < .8; });
  if (game.bannerT > 0 && game.bannerT < 90) game.bannerT -= dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 14);
  renderFrame(game, shotName ? 2.35 : t); // frozen clock for screenshots: identical renders
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);
