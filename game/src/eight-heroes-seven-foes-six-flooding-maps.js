// FLOODLINE — the sea takes a row every turn.
// Data: 8 hero classes, 7 foe kinds, 12 abilities, 6 campaign maps, 4 terrains.
"use strict";
const TILE = 62, COLS = 12, ROWS = 8, BOARD_X = 24, BOARD_Y = 96;
const HERO_CLASSES = [
  { id:"warden",  name:"Mira",  title:"Tide Warden",  hp:34, atk:9,  move:4, range:1, color:"#2fb3a6", dark:"#17685f", weapon:"trident", ability:"SHOVE" },
  { id:"archer",  name:"Juno",  title:"Gull Archer",  hp:24, atk:8,  move:4, range:3, color:"#f2b544", dark:"#9a6a14", weapon:"bow",     ability:"PIN" },
  { id:"knight",  name:"Bram",  title:"Breakwater",   hp:42, atk:8,  move:3, range:1, color:"#5b8def", dark:"#2c4f96", weapon:"shield",  ability:"ANCHOR" },
  { id:"witch",   name:"Sable", title:"Storm Witch",  hp:22, atk:11, move:3, range:2, color:"#9b6df0", dark:"#5b379e", weapon:"staff",   ability:"CHAIN" },
  { id:"rogue",   name:"Pico",  title:"Reef Rogue",   hp:26, atk:10, move:5, range:1, color:"#ef6f8f", dark:"#9c3350", weapon:"dagger",  ability:"DASH" },
  { id:"cleric",  name:"Odde",  title:"Lantern Cleric",hp:27,atk:6,  move:3, range:2, color:"#f6e3a1", dark:"#a8842c", weapon:"lantern", ability:"MEND" },
  { id:"cannon",  name:"Vex",   title:"Harbor Cannon",hp:25, atk:12, move:2, range:3, color:"#e2703a", dark:"#8f3d17", weapon:"cannon",  ability:"SPLASH" },
  { id:"bard",    name:"Lio",   title:"Shanty Bard",  hp:25, atk:7,  move:4, range:2, color:"#63c96b", dark:"#2f7a37", weapon:"lute",    ability:"RALLY" },
];
const FOE_KINDS = [
  { id:"husk",    name:"Salt Husk",    hp:18, atk:6,  move:3, range:1, color:"#8a7f72", dark:"#4c443b", weapon:"claw" },
  { id:"lancer",  name:"Rust Lancer",  hp:22, atk:8,  move:4, range:1, color:"#b0524a", dark:"#66271f", weapon:"spear" },
  { id:"spitter", name:"Brine Spitter",hp:16, atk:7,  move:3, range:2, color:"#6fae5a", dark:"#3c642e", weapon:"spit" },
  { id:"brute",   name:"Hull Brute",   hp:36, atk:10, move:2, range:1, color:"#7a4a8f", dark:"#452254", weapon:"anchor" },
  { id:"wraith",  name:"Fog Wraith",   hp:15, atk:9,  move:5, range:1, color:"#a8c8d8", dark:"#5d7d8f", weapon:"mist" },
  { id:"priest",  name:"Drown Priest", hp:20, atk:8,  move:3, range:2, color:"#3f6f8f", dark:"#1f3f57", weapon:"bell" },
  { id:"king",    name:"THE DROWNED KING", hp:64, atk:13, move:3, range:2, color:"#d8b13a", dark:"#6e5510", weapon:"crown" },
];
const ABILITIES = [
  { key:"1", name:"SHOVE",  text:"Knock foe 2 tiles; into flood +6 drowning" },
  { key:"2", name:"PIN",    text:"Root a foe: it cannot move next turn" },
  { key:"3", name:"ANCHOR", text:"Become immovable: +4 armour, flood cannot hurt you." },
  { key:"4", name:"CHAIN",  text:"Lightning jumps to a second foe beside the first." },
  { key:"5", name:"DASH",   text:"Move again after attacking; kills refresh" },
  { key:"6", name:"MEND",   text:"Heal an ally 12 and dry them out of the flood." },
  { key:"7", name:"SPLASH", text:"Cannon shell bursts: foes beside the target take 5." },
  { key:"8", name:"RALLY",  text:"Adjacent allies gain +3 attack this round." },
  { key:"9", name:"MOMENTUM", text:"Every kill grants the killer a bonus move. Chain them." },
  { key:"0", name:"HIGH GROUND", text:"Hills: +2 damage, +1 range. Forests: +3 armour." },
  { key:"F", name:"FLOODLINE", text:"The sea takes the lowest row every 2 rounds. 6 damage." },
  { key:"I", name:"INTENT", text:"Red arrows forecast every foe's next target and damage." },
];
// Terrain rows: . plain  T forest  H hill  F fort  ~ shallow
const MAPS = [
  { name:"1 · Gullmarket Steps", goal:"Drive the husks off the market steps", sky:["#ffe9b8","#f7c873"], ground:"#e8d29a", ground2:"#dcc084",
    terrain:["....T.......","..H....T....","....FF......",".T......H...","......T.....","..H....FF...","....T.......","............"],
    foes:[["husk",9,1],["husk",10,3],["lancer",10,5],["spitter",11,2],["husk",9,6]] },
  { name:"2 · The Sunken Arcade", goal:"Hold the arcade before the tide fills it", sky:["#cfe8ff","#8fc3e8"], ground:"#cfd8c2", ground2:"#bcc9a8",
    terrain:["..T....H....",".....FF.....",".H..T....T..","....~~......","..T.~~..H...",".....FF.....",".H....T.....","............"],
    foes:[["lancer",9,0],["husk",10,2],["spitter",11,4],["wraith",9,5],["husk",10,7],["lancer",11,6]] },
  { name:"3 · Lantern Causeway", goal:"Cross the causeway. The fog is hunting.", sky:["#ffd9c2","#f0a56e"], ground:"#e3c9a8", ground2:"#d4b48c",
    terrain:["....H...T...",".T.....FF...","....~~......","..H.~~...T..","....~~......",".T.....H....","....FF...T..","............"],
    foes:[["wraith",8,1],["wraith",10,4],["spitter",11,2],["lancer",9,6],["priest",11,5],["husk",10,7]] },
  { name:"4 · Breakwater Fort", goal:"Retake the fort. Brutes hold the gate.", sky:["#d6f0e2","#93cdb0"], ground:"#c9d6b4", ground2:"#b3c298",
    terrain:["..H....FF...","....T..FF...",".T......H...","....FF......","..H....T....","....T...FF..",".T.....H....","............"],
    foes:[["brute",9,3],["lancer",10,1],["lancer",10,6],["spitter",11,4],["priest",11,2],["husk",9,5],["wraith",11,7]] },
  { name:"5 · The Drowning Bell", goal:"Silence the bell before round 8", sky:["#e3d7ff","#a58fd8"], ground:"#c2bcd4", ground2:"#aca4c4",
    terrain:["....T...H...","..FF....T...","....~~......",".H..~~..FF..","....~~......","..T....H....","....FF..T...","............"],
    foes:[["priest",10,3],["priest",11,5],["brute",9,4],["wraith",9,1],["lancer",10,6],["spitter",11,1],["husk",9,7]] },
  { name:"6 · Throne of the Tide", goal:"Defeat THE DROWNED KING", sky:["#2c3e63","#16233f"], ground:"#5d6b8a", ground2:"#4e5c7a", night:true,
    terrain:["..H..FF..H..","....T..T....",".T...FF...T.","....~~~~....","..H.~~~~.H..","....T..T....",".T..FF...T..","............"],
    foes:[["king",10,3],["priest",11,1],["brute",9,5],["wraith",9,1],["lancer",10,6],["spitter",11,5],["husk",9,7],["lancer",11,3]] },
];
const HERO_STARTS = [[1,1],[0,3],[1,5],[2,2],[0,6]]; // Mira Juno Bram Sable Pico
function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return "#";
  return map.terrain[y][x];
}
function terrainName(ch) {
  return { ".":"Open ground", T:"Forest · +3 armour", H:"Hill · +2 dmg, +1 range", F:"Fort · heals 4/round", "~":"Shallow · slow" }[ch] || "Open ground";
}
