// Turn engine: move ranges, attack ranges, shove-into-flood, enemy intent
// forecast, momentum chains, and the rising floodline itself.
"use strict";
let uid = 1;
function makeUnit(kind, x, y, side) {
  const base = side === "hero" ? HERO_CLASSES.find(h => h.id === kind) : FOE_KINDS.find(f => f.id === kind);
  return { uid: uid++, kind, side, x, y, px: x, py: y, name: base.name, title: base.title || base.name,
    hp: base.hp, maxHp: base.hp, atk: base.atk, move: base.move, range: base.range,
    color: base.color, dark: base.dark, weapon: base.weapon, ability: base.ability || "",
    acted: false, moved: false, rooted: false, anchored: false, rallied: 0, flash: 0, dead: false };
}
function newGame(mapIndex) {
  uid = 1;
  const map = MAPS[mapIndex];
  const heroes = HERO_STARTS.map((s, i) => makeUnit(HERO_CLASSES[i].id, s[0], s[1], "hero"));
  const foes = map.foes.map(f => makeUnit(f[0], f[1], f[2], "foe"));
  return { mapIndex, map, heroes, foes, round: 1, phase: "player", selected: null, cursor: { x: 1, y: 1 },
    floodRows: 0, log: ["The tide is coming. Finish them uphill."], floaters: [], particles: [],
    kills: 0, score: 0, banner: "", bannerSub: "", bannerT: 0, shake: 0, won: false, lost: false, busy: false };
}
function allUnits(g) { return g.heroes.concat(g.foes).filter(u => !u.dead); }
function unitAt(g, x, y) { return allUnits(g).find(u => u.x === x && u.y === y) || null; }
function isFlooded(g, y) { return y >= ROWS - g.floodRows; }
function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
function moveRangeTiles(g, u) {
  // Breadth-first move range; forest/shallow/flood cost 2, units block.
  const seen = new Map([[u.x + "," + u.y, 0]]), out = [];
  const queue = [{ x: u.x, y: u.y, c: 0 }];
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const occ = unitAt(g, x, y);
      if (occ && occ !== u) continue;
      const t = terrainAt(g.map, x, y);
      const cost = cur.c + ((t === "T" || t === "~" || isFlooded(g, y)) ? 2 : 1);
      if (cost > u.move) continue;
      const key = x + "," + y;
      if (seen.has(key) && seen.get(key) <= cost) continue;
      seen.set(key, cost); out.push({ x, y, cost }); queue.push({ x, y, c: cost });
    }
  }
  return out;
}
function effectiveRange(g, u) { return u.range + (terrainAt(g.map, u.x, u.y) === "H" ? 1 : 0); }
function attackTargets(g, u) {
  const r = effectiveRange(g, u);
  return allUnits(g).filter(v => v.side !== u.side && manhattan(u, v) <= r && manhattan(u, v) >= 1);
}
function damageAgainst(g, attacker, defender) {
  let dmg = attacker.atk + (attacker.rallied ? 3 : 0);
  if (terrainAt(g.map, attacker.x, attacker.y) === "H") dmg += 2;
  if (terrainAt(g.map, defender.x, defender.y) === "T") dmg -= 3;
  if (terrainAt(g.map, defender.x, defender.y) === "F") dmg -= 2;
  if (defender.anchored) dmg -= 4;
  return Math.max(1, dmg);
}
function addFloater(g, x, y, text, color) { g.floaters.push({ x, y, text, color, t: 0 }); }
function burst(g, x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = (i / (n || 14)) * Math.PI * 2;
    g.particles.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4 - 1, t: 0, color });
  }
}
function logLine(g, s) { g.log.unshift(s); g.log = g.log.slice(0, 6); }
function hurtUnit(g, target, dmg, why) {
  target.hp -= dmg; target.flash = 1;
  addFloater(g, target.x, target.y, "-" + dmg + (why ? " " + why : ""), target.side === "hero" ? "#ff7a6b" : "#ffe27a");
  burst(g, target.x, target.y, target.side === "hero" ? "#ff9a8a" : "#ffd94d", 10);
  if (target.hp <= 0 && !target.dead) {
    target.dead = true; target.hp = 0;
    burst(g, target.x, target.y, "#ffffff", 22);
    logLine(g, target.name + " is down" + (why === "DROWNING" ? " — the sea keeps them." : "."));
    if (target.side === "foe") { g.kills++; g.score += target.kind === "king" ? 500 : 100; }
  }
}
function shoveUnit(g, attacker, target) {
  // Signature move: knock the foe 2 tiles away from the attacker.
  const dx = Math.sign(target.x - attacker.x), dy = Math.sign(target.y - attacker.y);
  let moved = 0;
  for (let i = 0; i < 2; i++) {
    const nx = target.x + dx, ny = target.y + dy;
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || unitAt(g, nx, ny)) break;
    target.x = nx; target.y = ny; moved++;
  }
  const intoFlood = isFlooded(g, target.y);
  logLine(g, attacker.name + " SHOVES " + target.name + (intoFlood ? " INTO THE FLOOD!" : " back " + moved + "."));
  if (intoFlood) { g.banner = "SHOVED INTO THE FLOOD!"; g.bannerSub = target.name + " takes +6 drowning"; g.bannerT = 1.6; }
  hurtUnit(g, target, damageAgainst(g, attacker, target) + (intoFlood ? 6 : 0), intoFlood ? "DROWNING" : "SHOVE");
}
function heroAttack(g, hero, target) {
  if (hero.ability === "SHOVE" && manhattan(hero, target) === 1) { shoveUnit(g, hero, target); }
  else {
    hurtUnit(g, target, damageAgainst(g, hero, target), "");
    logLine(g, hero.name + " hits " + target.name + " for " + damageAgainst(g, hero, target) + ".");
    if (hero.ability === "PIN") { target.rooted = true; addFloater(g, target.x, target.y, "PINNED", "#f2b544"); }
    if (hero.ability === "CHAIN") {
      const other = g.foes.find(f => !f.dead && f !== target && manhattan(f, target) === 1);
      if (other) { hurtUnit(g, other, 5, "CHAIN"); logLine(g, "Lightning chains to " + other.name + "!"); }
    }
    if (hero.ability === "SPLASH") g.foes.filter(f => !f.dead && f !== target && manhattan(f, target) === 1)
      .forEach(f => hurtUnit(g, f, 5, "SPLASH"));
  }
  hero.acted = true;
  if (target.dead) { // MOMENTUM: a kill grants a bonus move, chain them
    hero.moved = false; hero.acted = false;
    g.banner = "MOMENTUM!"; g.bannerSub = hero.name + " moves again — chain the kill"; g.bannerT = 1.4;
    logLine(g, "MOMENTUM — " + hero.name + " acts again!");
  }
  checkEnd(g);
}
function forecastIntent(g) {
  // Every foe telegraphs its next target: red arrow + damage number.
  return g.foes.filter(f => !f.dead).map(f => {
    const targets = g.heroes.filter(h => !h.dead);
    if (!targets.length) return null;
    const nearest = targets.slice().sort((a, b) => manhattan(f, a) - manhattan(f, b))[0];
    const reachable = manhattan(f, nearest) <= f.move + f.range;
    return { foe: f, target: nearest, dmg: damageAgainst(g, f, nearest), reachable };
  }).filter(Boolean);
}
function foeTakeTurn(g, foe) {
  const targets = g.heroes.filter(h => !h.dead);
  if (!targets.length || foe.dead) return;
  const target = targets.slice().sort((a, b) => manhattan(foe, a) - manhattan(foe, b))[0];
  if (!foe.rooted && manhattan(foe, target) > foe.range) {
    const tiles = moveRangeTiles(g, foe).sort((a, b) =>
      (Math.abs(a.x - target.x) + Math.abs(a.y - target.y)) - (Math.abs(b.x - target.x) + Math.abs(b.y - target.y)));
    const dest = tiles.find(t => !isFlooded(g, t.y)) || tiles[0];
    if (dest) { foe.x = dest.x; foe.y = dest.y; }
  }
  foe.rooted = false;
  if (manhattan(foe, target) <= effectiveRange(g, foe)) {
    hurtUnit(g, target, damageAgainst(g, foe, target), "");
    logLine(g, foe.name + " hits " + target.name + " for " + damageAgainst(g, foe, target) + ".");
  }
  checkEnd(g);
}
function advanceFloodline(g) {
  // The sea takes the lowest remaining row every second round.
  if (g.round % 2 === 0 && g.floodRows < 4) {
    g.floodRows++;
    g.banner = "THE SEA TAKES A ROW"; g.bannerSub = "Floodline rises — get uphill!"; g.bannerT = 1.8; g.shake = 6;
    logLine(g, "FLOODLINE rises to row " + (ROWS - g.floodRows + 1) + ".");
  }
  for (const u of allUnits(g)) {
    if (isFlooded(g, u.y) && !u.anchored) hurtUnit(g, u, 6, "DROWNING");
    if (terrainAt(g.map, u.x, u.y) === "F" && u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + 4);
  }
}
function checkEnd(g) {
  if (g.foes.every(f => f.dead) && !g.won) {
    g.won = true; g.phase = "won"; g.score += 250 + g.heroes.filter(h => !h.dead).length * 50;
    g.banner = "MAP CLEAR!"; g.bannerSub = g.map.name + " — the tide keeps the rest"; g.bannerT = 99;
  }
  if (g.heroes.every(h => h.dead) && !g.lost) {
    g.lost = true; g.phase = "lost"; g.banner = "THE TIDE WINS"; g.bannerSub = "Press R to try the map again"; g.bannerT = 99;
  }
}
function turnOrder(g) {
  return allUnits(g).slice().sort((a, b) => (a.side === b.side ? a.uid - b.uid : a.side === "hero" ? -1 : 1));
}
