// Rendering: flooding grid, chibi units with weapons, move/attack ranges,
// red intent arrows, turn-order strip, HUD panels and volume footer.
"use strict";
const cv = document.getElementById("sea"), ctx = cv.getContext("2d");
const W = 1280, H = 720;
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(s, x, y, size, color, align, weight) {
  ctx.fillStyle = color; ctx.font = (weight || 800) + " " + size + "px system-ui, sans-serif";
  ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
}
function tileXY(x, y) { return [BOARD_X + x * TILE, BOARD_Y + y * TILE]; }
function drawTerrainTile(g, x, y, t) {
  const [px, py] = tileXY(x, y), ch = terrainAt(g.map, x, y);
  ctx.fillStyle = (x + y) % 2 ? g.map.ground : g.map.ground2;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = "rgba(60,50,30,.18)"; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
  if (ch === "T") { // forest: three pines
    for (const [ox, oy, s] of [[18, 40, 1], [38, 34, 1.25], [28, 48, .8]]) {
      ctx.fillStyle = "#5a4632"; ctx.fillRect(px + ox - 2, py + oy, 4, 8);
      ctx.fillStyle = "#2e7d4f"; ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 26 * s); ctx.lineTo(px + ox - 11 * s, py + oy + 2); ctx.lineTo(px + ox + 11 * s, py + oy + 2); ctx.fill();
    }
  } else if (ch === "H") { // hill
    ctx.fillStyle = "rgba(140,105,60,.55)"; ctx.beginPath();
    ctx.moveTo(px + 6, py + 50); ctx.lineTo(px + 31, py + 14); ctx.lineTo(px + 56, py + 50); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath();
    ctx.moveTo(px + 24, py + 24); ctx.lineTo(px + 31, py + 14); ctx.lineTo(px + 38, py + 24); ctx.lineTo(px + 31, py + 28); ctx.fill();
  } else if (ch === "F") { // fort
    ctx.fillStyle = "#9aa3ad"; ctx.fillRect(px + 12, py + 22, 38, 30);
    ctx.fillRect(px + 10, py + 14, 10, 16); ctx.fillRect(px + 42, py + 14, 10, 16);
    ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.moveTo(px + 31, py + 6); ctx.lineTo(px + 44, py + 11); ctx.lineTo(px + 31, py + 16); ctx.fill();
    ctx.fillStyle = "#4a4238"; ctx.fillRect(px + 26, py + 36, 10, 16);
  } else if (ch === "~") { // shallow
    ctx.fillStyle = "rgba(80,160,220,.45)"; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(px + 18 + i * 26, py + 24 + i * 16, 8, Math.PI, 0); ctx.stroke(); }
  }
  if (isFlooded(g, y)) { // THE FLOOD — animated sea swallowing the row
    const wave = Math.sin(t * 3 + x * 1.3) * 3;
    const grad = ctx.createLinearGradient(0, py, 0, py + TILE);
    grad.addColorStop(0, "rgba(46,160,220,.82)"); grad.addColorStop(1, "rgba(12,70,140,.94)");
    ctx.fillStyle = grad; ctx.fillRect(px, py + 6 + wave, TILE, TILE - 6 - wave);
    ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i <= TILE; i += 6) ctx.lineTo(px + i, py + 8 + wave + Math.sin(t * 5 + (px + i) / 14) * 3);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.beginPath(); ctx.arc(px + 16 + (x * 13) % 30, py + 34 + Math.sin(t * 2 + x) * 3, 3, 0, 7); ctx.arc(px + 42, py + 46, 2.4, 0, 7); ctx.fill();
  }
}
function drawWeapon(u, cx, cy) {
  ctx.strokeStyle = "#3a2f26"; ctx.fillStyle = "#d9dee6"; ctx.lineWidth = 3; ctx.lineCap = "round";
  const w = u.weapon;
  ctx.beginPath();
  if (w === "trident" || w === "spear") { ctx.moveTo(cx + 14, cy + 14); ctx.lineTo(cx + 20, cy - 20); ctx.stroke();
    ctx.beginPath(); for (const o of [-5, 0, 5]) { ctx.moveTo(cx + 20 + o, cy - 20); ctx.lineTo(cx + 20 + o, cy - 28); } ctx.stroke(); }
  else if (w === "bow") { ctx.strokeStyle = "#7a4a21"; ctx.arc(cx + 16, cy - 2, 16, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx + 21, cy - 17); ctx.lineTo(cx + 21, cy + 13); ctx.stroke(); }
  else if (w === "shield") { ctx.fillStyle = "#7fa8e0"; rr(cx + 8, cy - 14, 18, 28, 6); ctx.fill(); ctx.fillStyle = "#fff"; text("✚", cx + 17, cy, 14, "#fff", "center"); }
  else if (w === "staff" || w === "bell") { ctx.moveTo(cx + 15, cy + 16); ctx.lineTo(cx + 19, cy - 18); ctx.stroke();
    ctx.fillStyle = "#ffe27a"; ctx.beginPath(); ctx.arc(cx + 19, cy - 22, 6, 0, 7); ctx.fill(); }
  else if (w === "dagger" || w === "claw" || w === "mist") { ctx.moveTo(cx + 12, cy + 6); ctx.lineTo(cx + 24, cy - 10); ctx.stroke(); }
  else if (w === "lantern") { ctx.fillStyle = "#ffd94d"; rr(cx + 12, cy - 8, 13, 17, 3); ctx.fill(); ctx.strokeRect(cx + 12, cy - 8, 13, 17); }
  else if (w === "cannon" || w === "anchor") { ctx.fillStyle = "#3c4654"; rr(cx + 8, cy - 4, 22, 11, 4); ctx.fill(); ctx.beginPath(); ctx.arc(cx + 14, cy + 12, 6, 0, 7); ctx.fill(); }
  else if (w === "lute") { ctx.fillStyle = "#c98a4b"; ctx.beginPath(); ctx.ellipse(cx + 15, cy + 4, 10, 13, .5, 0, 7); ctx.fill(); }
  else if (w === "crown") { ctx.fillStyle = "#ffd94d"; ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 26); ctx.lineTo(cx - 13, cy - 38); ctx.lineTo(cx - 6, cy - 30); ctx.lineTo(cx, cy - 42);
    ctx.lineTo(cx + 6, cy - 30); ctx.lineTo(cx + 13, cy - 38); ctx.lineTo(cx + 13, cy - 26); ctx.fill(); }
  else if (w === "spit") { ctx.fillStyle = "#9fe870"; ctx.beginPath(); ctx.arc(cx + 18, cy - 6, 5, 0, 7); ctx.arc(cx + 25, cy - 12, 3.5, 0, 7); ctx.fill(); }
}
function drawUnit(g, u, t) {
  const [px, py] = tileXY(u.px, u.py);
  const cx = px + TILE / 2, bob = Math.sin(t * 4 + u.uid * 1.7) * 2;
  const cy = py + 34 + bob, drowning = isFlooded(g, u.y);
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(cx, py + 54, 17, 5, 0, 0, 7); ctx.fill();
  // cloak body
  ctx.fillStyle = u.flash > 0 ? "#ffffff" : u.color;
  ctx.beginPath(); ctx.moveTo(cx - 15, cy + 20); ctx.quadraticCurveTo(cx - 16, cy - 8, cx, cy - 12);
  ctx.quadraticCurveTo(cx + 16, cy - 8, cx + 15, cy + 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = u.dark; ctx.fillRect(cx - 15, cy + 13, 30, 7);
  // head
  ctx.fillStyle = u.side === "hero" ? "#ffd9b3" : "#cfd8c9";
  ctx.beginPath(); ctx.arc(cx, cy - 18, 11, 0, 7); ctx.fill();
  if (u.side === "foe") { // horns
    ctx.fillStyle = u.dark; ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 24); ctx.lineTo(cx - 17, cy - 36); ctx.lineTo(cx - 4, cy - 28); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 10, cy - 24); ctx.lineTo(cx + 17, cy - 36); ctx.lineTo(cx + 4, cy - 28); ctx.fill();
  } else { ctx.fillStyle = u.dark; ctx.beginPath(); ctx.arc(cx, cy - 22, 11, Math.PI, 0); ctx.fill(); } // hair/hood
  ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(cx - 4, cy - 18, 1.8, 0, 7); ctx.arc(cx + 4, cy - 18, 1.8, 0, 7); ctx.fill();
  drawWeapon(u, cx, cy);
  if (u.acted && u.side === "hero") { ctx.fillStyle = "rgba(20,30,40,.45)"; ctx.beginPath(); ctx.arc(cx, cy - 4, 24, 0, 7); ctx.fill(); text("✓", cx, cy - 4, 20, "#fff", "center"); }
  if (drowning) text("🌊", cx - 18, cy - 30, 15, "#fff", "center");
  if (u.rooted) text("📌PINNED", cx, py + 8, 10, "#7a4a00", "center");
  // name + HP bar
  const label = u.kind === "king" ? "DROWNED KING" : u.name;
  ctx.fillStyle = u.side === "hero" ? "rgba(10,70,66,.88)" : "rgba(90,20,20,.88)";
  const tw = ctx.measureText(label).width;
  rr(cx - Math.max(24, tw / 2 + 7), py + TILE - 13, Math.max(48, tw + 14), 12, 6); ctx.fill();
  text(label, cx, py + TILE - 7, 9.5, "#fff", "center");
  ctx.fillStyle = "rgba(0,0,0,.55)"; rr(cx - 20, py + 3, 40, 7, 3); ctx.fill();
  ctx.fillStyle = u.hp / u.maxHp > .35 ? "#57d977" : "#ff5a4d";
  rr(cx - 19, py + 4, 38 * Math.max(0, u.hp / u.maxHp), 5, 2); ctx.fill();
  text(u.hp + "", cx + 26, py + 7, 10, "#fff", "left");
}
function drawRanges(g, t) {
  const u = g.selected;
  if (!u || u.dead || g.phase !== "player") return;
  if (!u.moved) for (const tile of moveRangeTiles(g, u)) {
    const [px, py] = tileXY(tile.x, tile.y);
    ctx.fillStyle = "rgba(25,125,255," + (0.52 + Math.sin(t * 5) * 0.12) + ")";
    rr(px + 3, py + 3, TILE - 6, TILE - 6, 9); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  for (const target of attackTargets(g, u)) {
    const [px, py] = tileXY(target.x, target.y);
    ctx.strokeStyle = "#ff3b30"; ctx.lineWidth = 4;
    rr(px + 3, py + 3, TILE - 6, TILE - 6, 9); ctx.stroke();
    text("⚔ " + damageAgainst(g, u, target), px + TILE / 2, py - 4, 15, "#ff3b30", "center", 900);
  }
  const [px, py] = tileXY(u.x, u.y);
  ctx.strokeStyle = "#ffd94d"; ctx.lineWidth = 4; rr(px + 2, py + 2, TILE - 4, TILE - 4, 10); ctx.stroke();
}
function drawIntentArrows(g, t) {
  // Red forecast arrows: who each foe will hit, and for how much.
  for (const intent of forecastIntent(g)) {
    if (!intent.reachable) continue;
    const [fx, fy] = tileXY(intent.foe.x, intent.foe.y), [tx, ty] = tileXY(intent.target.x, intent.target.y);
    const x1 = fx + 31, y1 = fy + 18, x2 = tx + 31, y2 = ty + 18;
    ctx.strokeStyle = "rgba(255,45,40,.75)"; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -t * 30;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 34, x2, y2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ff2d28"; ctx.beginPath(); ctx.arc(x2, y2 - 16, 11, 0, 7); ctx.fill();
    text(intent.dmg + "", x2, y2 - 16, 12, "#fff", "center", 900);
  }
}
function drawTopBar(g, t) {
  ctx.fillStyle = g.map.night ? "#101c33" : "#123a4a"; ctx.fillRect(0, 0, W, 86);
  text("FLOODLINE", 24, 30, 34, "#ffd94d", "left", 900);
  text("THE SEA TAKES A ROW EVERY TURN", 24, 62, 17, "#bfe9ff", "left", 800);
  text(g.map.name.toUpperCase(), 430, 28, 20, "#fff", "left", 900);
  text(g.map.goal, 430, 56, 15, "#cfe6ef", "left", 600);
  // round / flood / score pills
  const pills = [["ROUND " + g.round, "#2fb3a6"], ["🌊 FLOOD " + g.floodRows + "/4 ROWS", "#1d7fd1"],
    ["FOES " + g.foes.filter(f => !f.dead).length + " LEFT", "#c0392b"], ["★ " + g.score, "#8a6d1f"]];
  let x = 806;
  for (const [label, color] of pills) {
    ctx.font = "800 15px system-ui"; const w = ctx.measureText(label).width + 24;
    ctx.fillStyle = color; rr(x, 14, w, 34, 17); ctx.fill(); text(label, x + w / 2, 31, 15, "#fff", "center");
    x += w + 8;
  }
  // turn order strip
  text("TURN ORDER →", 806, 68, 13, "#9fd4e8", "left");
  turnOrder(g).slice(0, 9).forEach((u, i) => {
    const cx = 920 + i * 38;
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(cx, 68, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = g.selected === u ? "#ffd94d" : "rgba(255,255,255,.5)"; ctx.lineWidth = g.selected === u ? 3.5 : 1.5; ctx.stroke();
    text(u.name[0], cx, 68, 14, "#fff", "center", 900);
    if (u.acted) text("✓", cx + 11, 56, 12, "#7dff9a", "center");
  });
}
function drawSidePanel(g, t) {
  const x = 792, y = 96, w = 464;
  const ink = g.map.night ? "#eaf4ff" : "#17303c", sub = g.map.night ? "#a9c4de" : "#41606e";
  ctx.fillStyle = g.map.night ? "rgba(16,28,51,.96)" : "rgba(255,251,240,.97)"; rr(x, y, w, 496, 16); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.15)"; ctx.stroke();
  const u = g.selected && !g.selected.dead ? g.selected : g.heroes.find(h => !h.dead);
  if (u) {
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(x + 46, y + 46, 30, 0, 7); ctx.fill();
    text(u.name[0], x + 46, y + 46, 30, "#fff", "center", 900);
    text(u.name + " · " + u.title, x + 90, y + 32, 23, ink, "left", 900);
    text("HP " + u.hp + "/" + u.maxHp + "   ATK " + u.atk + "   MOVE " + u.move + "   RANGE " + effectiveRange(g, u), x + 90, y + 60, 16, sub, "left", 700);
    ctx.fillStyle = "#17303c"; rr(x + 22, y + 86, w - 44, 44, 10); ctx.fill();
    text("✦ " + u.ability + " — " + (ABILITIES.find(a => a.name === u.ability) || {}).text, x + w / 2, y + 108, 14, "#ffe9a8", "center", 700);
  }
  text("HOW TO PLAY", x + 22, y + 152, 15, "#8a6d1f", "left", 900);
  const lines = ["Click hero → blue = MOVE, red frame = ATTACK",
    "Mira SHOVES foes 2 tiles — into flood +6 🌊",
    "Red dashed arrows = enemy INTENT + damage",
    "Kill = MOMENTUM: move & attack again!",
    "SPACE end turn · arrows+Enter · R restart"];
  lines.forEach((s, i) => text("• " + s, x + 22, y + 178 + i * 24, 15, ink, "left", 600));
  // campaign progress
  text("CAMPAIGN — 6 MAPS", x + 22, y + 312, 15, "#8a6d1f", "left", 900);
  MAPS.forEach((m, i) => {
    const mx = x + 22 + i * 72;
    ctx.fillStyle = i < g.mapIndex || g.won && i === g.mapIndex ? "#57d977" : i === g.mapIndex ? "#ffd94d" : "#d8dee2";
    rr(mx, y + 330, 62, 40, 9); ctx.fill();
    text(i < g.mapIndex || g.won && i === g.mapIndex ? "✓" : (i + 1) + "", mx + 31, y + 344, 17, "#17303c", "center", 900);
    text(["Gullmarket","Arcade","Causeway","Fort","Bell","Throne"][i], mx + 31, y + 362, 10.5, "#41606e", "center", 700);
  });
  text("BATTLE LOG", x + 22, y + 392, 15, "#8a6d1f", "left", 900);
  g.log.slice(0, 4).forEach((s, i) => text("› " + s, x + 22, y + 416 + i * 22, 14.5, i ? sub : ink, "left", 600));
}
function drawFooter(g) {
  ctx.fillStyle = "#0d2b38"; ctx.fillRect(0, 604, W, 116);
  text("6 CAMPAIGN MAPS  ·  8 HERO CLASSES  ·  7 FOE KINDS  ·  12 ABILITIES  ·  4 TERRAINS  ·  BOSS: THE DROWNED KING",
    W / 2, 634, 20, "#ffd94d", "center", 900);
  text("SHOVE INTO THE FLOOD  ·  INTENT ARROWS  ·  MOMENTUM KILL-CHAINS  ·  HIGH GROUND +2  ·  FOREST ARMOUR  ·  FORT HEALS",
    W / 2, 666, 16, "#bfe9ff", "center", 700);
  const phase = g.won ? "MAP CLEAR — press N for the next map" : g.lost ? "DEFEAT — press R to retry"
    : g.phase === "enemy" ? "ENEMY PHASE — watch the intent arrows land…" : "YOUR TURN — blue = move · red = attack · SPACE ends turn";
  text(phase, W / 2, 696, 16, "#fff", "center", 800);
}
function renderFrame(g, t) {
  ctx.save();
  if (g.shake > 0) ctx.translate(Math.sin(t * 60) * g.shake, Math.cos(t * 55) * g.shake);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, g.map.sky[0]); sky.addColorStop(1, g.map.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(-10, -10, W + 20, H + 20);
  drawTopBar(g, t);
  // board frame
  ctx.fillStyle = "rgba(20,40,55,.85)"; rr(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 14); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(g, x, y, t);
  if (g.floodRows > 0) { // floodline label on the water itself
    const fy = BOARD_Y + (ROWS - g.floodRows) * TILE;
    ctx.fillStyle = "rgba(8,60,110,.85)"; rr(BOARD_X + 8, fy + 8, 330, 34, 17); ctx.fill();
    text("🌊 FLOODLINE — 6 DMG / ROUND", BOARD_X + 24, fy + 25, 16, "#fff", "left", 900);
  }
  drawRanges(g, t);
  drawIntentArrows(g, t);
  for (const u of allUnits(g).sort((a, b) => a.y - b.y)) drawUnit(g, u, t);
  // cursor
  const [cxp, cyp] = tileXY(g.cursor.x, g.cursor.y);
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]);
  rr(cxp + 5, cyp + 5, TILE - 10, TILE - 10, 8); ctx.stroke(); ctx.setLineDash([]);
  for (const p of g.particles) { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(BOARD_X + p.x * TILE, BOARD_Y + p.y * TILE, 4, 0, 7); ctx.fill(); }
  for (const f of g.floaters) text(f.text, BOARD_X + (f.x + .5) * TILE, BOARD_Y + f.y * TILE - 6 - f.t * 34, 19, f.color, "center", 900);
  drawSidePanel(g, t);
  drawFooter(g);
  if (g.bannerT > 0 && g.banner) {
    ctx.fillStyle = "rgba(10,35,50,.88)"; rr(150, 108, 660, 92, 20); ctx.fill();
    ctx.strokeStyle = "#ffd94d"; ctx.lineWidth = 3; ctx.stroke();
    text(g.banner, 480, 142, 38, "#ffd94d", "center", 900);
    text(g.bannerSub, 480, 178, 19, "#fff", "center", 700);
  }
  ctx.restore();
}
