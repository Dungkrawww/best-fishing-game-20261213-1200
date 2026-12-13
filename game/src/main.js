// main.js — Dawn Ledger's loop and hands: hold to cast, tap on the bite,
// reel only while the fish rests. Spots, hours and gear all matter here.

import { SPECIES, SPOTS, HOURS, LURES, rollFish } from "./species.js";
import { newDay, tackle, bankCatch, settleOrders, advanceClock, GEAR, gearPrice, spotOf, hourOf } from "./world.js";
import { startFight, tickFight } from "./fight.js";
import { drawScene, hitButton, W, H } from "./render.js";
import { wakeAudio, sfx } from "./audio.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261213);
const state = newDay(seed);
let last = performance.now();
let reelSoundAt = 0;

function banner(msg) {
  state.banner = msg;
  state.bannerAt = state.t;
}
function say(msg) { state.message = msg; }

function castDistance() {
  return 8 + state.charge * (tackle(state).castMax - 8);
}

function beginCharge() {
  if (state.overlay) return;
  if (state.phase === "aim" || state.phase === "caught" || state.phase === "snapped") {
    state.phase = "charge";
    state.charge = 0;
    state.fight = null;
    state.bobber = null;
    say("Release to throw — farther water, bigger shadows.");
  }
}

function releaseCast() {
  if (state.phase !== "charge") return;
  const dist = castDistance();
  state.casts += 1;
  state.phase = "waiting";
  const x = 330 + (dist / Math.max(20, tackle(state).castMax)) * 620;
  state.bobber = { x, y: 526, dist };
  const lureWait = state.lure === 0 ? 0.7 : 1;
  state.biteAt = state.t + (1.6 + state.rand() * 3.2) * lureWait;
  sfx.cast();
  setTimeout(() => sfx.plip(), 260);
  say(`Cast ${Math.round(dist)} m into ${spotOf(state).name}. Watch the bobber…`);
  const moved = advanceClock(state);
  if (moved) banner(`The light moves — ${moved.name.toLowerCase()} now`);
}

function hookFish() {
  const fish = rollFish(spotOf(state).id, hourOf(state).id, LURES[state.lure].id, state.rand);
  state.fight = startFight(state, fish, state.bobber ? state.bobber.dist : 18);
  state.phase = "fight";
  state.bobber = null;
  banner(`HOOKED — ${fish.name}!`);
  say("Hold to reel while it rests. Release the surge or snap.");
}

function endFight(result) {
  const f = state.fight;
  if (result === "landed") {
    bankCatch(state, f.fish, f.kg, f.coins);
    state.phase = "caught";
    banner(`${f.fish.name} banked +${f.coins}c`);
    say(`Catch #${state.caught.length} counted. Day worth ${state.dayWorth}c.`);
    sfx.landed();
    setTimeout(() => sfx.coin(), 380);
    for (const order of settleOrders(state)) banner(`Order paid +${order.reward}c`);
  } else if (result === "snapped") {
    state.phase = "snapped";
    banner("SNAP! It fought the surge for you.");
    say("The line broke. Next time, let the surge run.");
    sfx.snap();
  } else {
    state.phase = "snapped";
    banner("It ran out of the lake…");
    say("Too much slack. Keep it in the green.");
  }
  state.fight = null;
}

function tick(dt) {
  state.t += dt;
  if (state.phase === "charge") {
    state.charge = Math.min(1, state.charge + dt * 0.85);
    if (state.charge >= 1 && !state.holding) releaseCast();
  }
  if (state.phase === "waiting" && state.t >= state.biteAt) {
    state.phase = "bite";
    state.biteWindow = state.t + 0.85;
    sfx.bite();
    say("BITE! Tap SPACE or click — now!");
  }
  if (state.phase === "bite" && state.t > state.biteWindow) {
    state.phase = "aim";
    state.bobber = null;
    banner("Too slow — it spat the hook.");
    say("Hold SPACE to cast again. The bite is a bell, answer it.");
  }
  if (state.phase === "fight") {
    const before = state.fight.mood;
    const result = tickFight(state, dt, state.holding);
    if (state.fight && before !== "surge" && state.fight.mood === "surge") sfx.surge();
    if (state.holding && state.t > reelSoundAt) {
      sfx.reel();
      reelSoundAt = state.t + 0.09;
    }
    if (result) endFight(result);
  }
}

function press() {
  wakeAudio();
  state.holding = true;
  if (state.phase === "bite") { hookFish(); return; }
  beginCharge();
}
function release() {
  const wasHolding = state.holding;
  state.holding = false;
  if (wasHolding && state.phase === "charge") releaseCast();
}

function buy(gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  if (!gear || level >= gear.max) return;
  const price = gearPrice(gear, level);
  if (state.coins < price) {
    sfx.denied();
    say(`Need ${price}c for ${gear.name} — purse holds ${state.coins}c.`);
    return;
  }
  state.coins -= price;
  state.gear[gearId] += 1;
  sfx.coin();
  banner(`${gear.name} level ${state.gear[gearId]}`);
  say(`${gear.name} upgraded: ${gear.note}.`);
}

function handleButton(id) {
  wakeAudio();
  if (id.startsWith("spot:")) {
    state.spot = Number(id.slice(5));
    say(`${SPOTS[state.spot].name}: ${SPOTS[state.spot].note}.`);
  } else if (id.startsWith("lure:")) {
    state.lure = Number(id.slice(5));
    say(`${LURES[state.lure].name}: ${LURES[state.lure].note}.`);
  } else if (id.startsWith("hour:")) {
    state.hour = Number(id.slice(5));
    banner(`${HOURS[state.hour].name} — different fish wake`);
  } else if (id === "shop") {
    state.overlay = state.overlay === "shop" ? null : "shop";
  } else if (id === "log") {
    state.overlay = state.overlay === "log" ? null : "log";
  } else if (id.startsWith("buy:")) {
    buy(id.slice(4));
  }
}

canvas.addEventListener("pointerdown", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (W / rect.width);
  const y = (event.clientY - rect.top) * (H / rect.height);
  const id = hitButton(x, y);
  if (id) { handleButton(id); return; }
  press();
});
window.addEventListener("pointerup", release);
window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === " ") { event.preventDefault(); press(); }
  else if (key >= "1" && key <= "4") handleButton(`spot:${Number(key) - 1}`);
  else if (key === "q") handleButton("lure:0");
  else if (key === "w") handleButton("lure:1");
  else if (key === "e") handleButton("lure:2");
  else if (key === "b") handleButton("shop");
  else if (key === "l") handleButton("log");
  else if (key === "escape") state.overlay = null;
});
window.addEventListener("keyup", (event) => {
  if (event.key === " ") release();
});

// ---- screenshot staging: real states of the real game, seeded ----
function stageCatch(fishId, kg, coins, spot, hour) {
  const fish = SPECIES.find((f) => f.id === fishId);
  state.caught.push({ fish, kg, coins, spot, hour });
  state.dayWorth += coins;
  state.coins += coins;
}
function stageShot(name) {
  state.casts = 9;
  stageCatch("perch", 0.9, 7, "dock", "dawn");
  stageCatch("trout", 1.6, 13, "falls", "dawn");
  stageCatch("bass", 2.7, 24, "deep", "dawn");
  stageCatch("koi", 1.8, 27, "dock", "dawn");
  state.gear = { rod: 1, line: 1, reel: 0 };
  settleOrders(state);
  if (name === "cover") {
    state.spot = 3; state.hour = 0; state.lure = 1;
    const king = SPECIES.find((f) => f.id === "king");
    state.fight = startFight(state, king, 21);
    state.fight.kg = 8.4; state.fight.coins = 118;
    state.fight.tension = 0.52; state.fight.mood = "rest"; state.fight.moodLeft = 2;
    state.fight.stamina = 0.46; state.fight.leap = 0.38; state.fight.angle = -0.34;
    state.phase = "fight";
    say("Hold to reel while it rests. Release the surge or snap.");
  } else if (name === "bite") {
    state.spot = 2; state.hour = 2; state.lure = 1;
    state.phase = "bite";
    state.bobber = { x: 742, y: 526, dist: 26 };
    say("BITE! Tap SPACE or click — now!");
  } else if (name === "shop") {
    state.spot = 0; state.hour = 1; state.overlay = "shop";
    state.phase = "aim";
    state.bobber = { x: 690, y: 526, dist: 22 };
    state.phase = "waiting";
  } else if (name === "night") {
    state.spot = 1; state.hour = 3; state.lure = 2;
    stageCatch("eel", 1.2, 29, "reeds", "night");
    const moon = SPECIES.find((f) => f.id === "moon");
    state.fight = startFight(state, moon, 17);
    state.fight.kg = 1.1; state.fight.coins = 61;
    state.fight.tension = 0.88; state.fight.mood = "surge"; state.fight.moodLeft = 1.4;
    state.fight.stamina = 0.62; state.fight.leap = 0.45; state.fight.angle = -0.42;
    state.phase = "fight";
    say("SURGE — release! Let the moon fish run.");
  }
  state.t = 12.4;
}

const shot = params.get("shot");
if (shot) stageShot(shot);

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) tick(dt);
  else state.t += dt * 0.25;
  drawScene(ctx, state);
  if (shot && !window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for local playtests; the game needs nothing from it.
window.__dawnLedger = { state, press, release, handleButton };
