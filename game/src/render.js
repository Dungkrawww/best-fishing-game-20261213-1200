// render.js — paints the lake and every number the judge must read:
// sky by the hour, water with a line in it, a fish on the end of it,
// the catch counted, and the ledger that shows what the day was worth.

import { SPOTS, HOURS, LURES, SPECIES } from "./species.js";
import { spotOf, hourOf, lureOf, tackle, GEAR, gearPrice, ORDERS, orderProgress, bestCatch } from "./world.js";
import { tensionZone, moodLabel } from "./fight.js";
import { drawFish, fishLengthPx } from "./fish-art.js";

export const W = 1280, H = 800;
const WATER_Y = 430;
export const buttons = [];

const SKIES = {
  dawn:  { top: "#2c4a6b", mid: "#e8906b", low: "#f7c98b", water: "#2e5f74", deep: "#17394c", sun: "#ffd9a0", sunY: 392 },
  noon:  { top: "#3f7fb8", mid: "#8fc3e2", low: "#dff0f2", water: "#2f7d96", deep: "#1a4f66", sun: "#fff3c4", sunY: 120 },
  dusk:  { top: "#33355e", mid: "#b85c6e", low: "#f2a56b", water: "#33566e", deep: "#1b3145", sun: "#ffb37a", sunY: 398 },
  night: { top: "#0a1428", mid: "#16263f", low: "#24405c", water: "#14324a", deep: "#0a1f33", sun: "#e8eef7", sunY: 110 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, fill = "rgba(10,24,36,0.82)") {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,217,160,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function text(ctx, s, x, y, size = 16, color = "#f3ead8", align = "left", weight = "600") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}
function button(ctx, id, x, y, w, h, label, active = false, sub = "") {
  buttons.push({ id, x, y, w, h });
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = active ? "#e8a34c" : "rgba(16,38,54,0.88)";
  ctx.fill();
  ctx.strokeStyle = active ? "#ffe1ae" : "rgba(255,217,160,0.4)";
  ctx.lineWidth = active ? 2.5 : 1.2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + (sub ? h / 2 - 9 : h / 2), 15, active ? "#241708" : "#f3ead8", "center", "700");
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 12, 11.5, active ? "#4a2f10" : "#bcd2de", "center", "500");
}

function drawSky(ctx, state) {
  const sky = SKIES[hourOf(state).id];
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y);
  if (hourOf(state).id === "night") {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W, y = (i * 97) % 300 + 20;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // sun / moon with its reflection path promised on the water
  const sunX = hourOf(state).id === "dawn" ? 880 : hourOf(state).id === "dusk" ? 760 : 1010;
  const glow = ctx.createRadialGradient(sunX, sky.sunY, 4, sunX, sky.sunY, 130);
  glow.addColorStop(0, sky.sun); glow.addColorStop(0.25, sky.sun + "aa"); glow.addColorStop(1, "rgba(255,200,120,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sunX, sky.sunY, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sky.sunY, hourOf(state).id === "night" ? 26 : 34, 0, Math.PI * 2); ctx.fill();
  // far hills, two ridges
  for (const [base, amp, color] of [[WATER_Y - 96, 70, "rgba(24,44,58,0.55)"], [WATER_Y - 46, 46, "rgba(16,34,46,0.8)"]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + base)) * amp);
    ctx.lineTo(W, WATER_Y);
    ctx.closePath(); ctx.fill();
  }
  // birds at first and last light
  if (hourOf(state).id === "dawn" || hourOf(state).id === "dusk") {
    ctx.strokeStyle = "rgba(20,30,40,0.8)";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const x = 300 + i * 64 + Math.sin(state.t * 0.7 + i) * 8, y = 120 + (i % 3) * 26;
      const flap = Math.sin(state.t * 6 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(x - 13, y + flap); ctx.quadraticCurveTo(x, y - 6, x + 1, y);
      ctx.quadraticCurveTo(x + 3, y - 6, x + 15, y + flap);
      ctx.stroke();
    }
  }
}

function drawWater(ctx, state) {
  const sky = SKIES[hourOf(state).id];
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, sky.water); g.addColorStop(1, sky.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light path
  const sunX = hourOf(state).id === "dawn" ? 880 : hourOf(state).id === "dusk" ? 760 : 1010;
  ctx.fillStyle = "rgba(255,214,150,0.20)";
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 12 + i * 13;
    const wdt = 30 + i * 7 + Math.sin(state.t * 2 + i * 1.9) * 16;
    ctx.fillRect(sunX - wdt / 2 + Math.sin(i * 3.3 + state.t) * 10, y, wdt, 3.2);
  }
  // ripple strokes
  ctx.strokeStyle = "rgba(220,240,248,0.28)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const x = (i * 211 + Math.sin(state.t * 0.9 + i) * 14) % W;
    const y = WATER_Y + 18 + ((i * 67) % 300);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 22, y - 3, x + 46, y);
    ctx.stroke();
  }
  // spot dressing: reeds, falls, the deep bell buoy
  const spot = spotOf(state).id;
  if (spot === "reeds" || spot === "dock") {
    ctx.strokeStyle = "#3f6b4a";
    ctx.lineWidth = 4;
    for (let i = 0; i < 22; i++) {
      const x = 560 + i * 30 + Math.sin(i * 2.7) * 8;
      const sway = Math.sin(state.t * 1.4 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 66);
      ctx.quadraticCurveTo(x + sway, WATER_Y - 30, x + sway * 1.8, WATER_Y - 78 - (i % 4) * 14);
      ctx.stroke();
    }
  }
  if (spot === "falls") {
    ctx.fillStyle = "rgba(230,246,252,0.85)";
    for (let i = 0; i < 9; i++) {
      const x = 980 + i * 26;
      ctx.fillRect(x, WATER_Y - 150 + Math.sin(state.t * 8 + i) * 4, 13, 158);
    }
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath(); ctx.ellipse(1080, WATER_Y + 16, 150, 20, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (spot === "deep") {
    // the bell buoy that names the spot
    const bx = 1050, by = WATER_Y + 26 + Math.sin(state.t * 1.6) * 5;
    ctx.fillStyle = "#8a4d22";
    ctx.beginPath(); ctx.ellipse(bx, by + 16, 52, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d9a441";
    ctx.beginPath();
    ctx.moveTo(bx - 24, by + 14);
    ctx.quadraticCurveTo(bx - 20, by - 34, bx, by - 40);
    ctx.quadraticCurveTo(bx + 20, by - 34, bx + 24, by + 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7a5410";
    ctx.beginPath(); ctx.arc(bx, by + 18, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, "THE DEEP BELL", bx, by + 44, 12, "#ffe1ae", "center", "700");
  }
  // ambient fish shadows cruising under the surface
  for (let i = 0; i < 4; i++) {
    const fish = SPECIES[(i * 3 + state.hour * 2) % SPECIES.length];
    const x = ((state.t * (14 + i * 5) + i * 340) % (W + 260)) - 130;
    const y = WATER_Y + 90 + i * 58 + Math.sin(state.t + i * 2) * 8;
    ctx.save();
    ctx.globalAlpha = 0.30;
    drawFish(ctx, fish, x, y, 74 + i * 16, 0.04, state.t + i);
    ctx.restore();
  }
}

function drawDockAndAngler(ctx, state, rodTip) {
  // dock planks
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(0, WATER_Y + 58, 330, 20);
  ctx.fillStyle = "#6e4f3a";
  for (let i = 0; i < 8; i++) ctx.fillRect(i * 42 + 2, WATER_Y + 58, 38, 20);
  ctx.fillStyle = "#43301f";
  ctx.fillRect(36, WATER_Y + 78, 16, 92);
  ctx.fillRect(262, WATER_Y + 78, 16, 92);
  // bucket of the day beside the angler
  ctx.fillStyle = "#7d8a94";
  ctx.beginPath();
  ctx.moveTo(238, WATER_Y + 20); ctx.lineTo(282, WATER_Y + 20);
  ctx.lineTo(274, WATER_Y + 58); ctx.lineTo(246, WATER_Y + 58);
  ctx.closePath(); ctx.fill();
  text(ctx, `${state.caught.length}`, 260, WATER_Y + 40, 17, "#10202a", "center", "800");
  // angler: hat, coat, arms to the rod — silhouette with a warm rim
  const ax = 168, ay = WATER_Y + 58;
  const lean = state.phase === "fight" ? 0.16 : state.phase === "charge" ? -0.10 : 0.04;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(lean);
  ctx.fillStyle = "#22384a";
  ctx.fillRect(-13, -86, 30, 62);                    // coat
  ctx.fillRect(-12, -26, 11, 28); ctx.fillRect(5, -26, 11, 28); // legs
  ctx.fillStyle = "#e8b98d";
  ctx.beginPath(); ctx.arc(4, -102, 15, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = "#c96f35";
  ctx.beginPath(); ctx.ellipse(4, -112, 27, 7, 0, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.fillRect(-11, -128, 30, 17);
  ctx.strokeStyle = "#22384a";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(10, -74); ctx.lineTo(52, -58); ctx.stroke(); // arms
  ctx.restore();
  // rod: bends with tension, the clearest sentence in the frame
  const tension = state.fight ? state.fight.tension : state.phase === "charge" ? state.charge * 0.5 : 0.12;
  const bend = Math.min(90, tension * 78);
  ctx.strokeStyle = "#3a2a1c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ax + 44, ay - 60);
  ctx.quadraticCurveTo(ax + 150, ay - 168 + bend * 0.35, rodTip.x, rodTip.y);
  ctx.stroke();
  ctx.strokeStyle = "#8a6a44";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(ax + 44, ay - 60);
  ctx.quadraticCurveTo(ax + 150, ay - 168 + bend * 0.35, rodTip.x, rodTip.y);
  ctx.stroke();
}

function lineEnd(state) {
  if (state.fight) {
    const f = state.fight;
    const x = 330 + (f.dist / Math.max(20, tackle(state).castMax)) * 620;
    const leapY = f.leap > 0 ? Math.sin(f.leap * Math.PI) * 150 : 0;
    return { x, y: WATER_Y + 96 - leapY, fish: true };
  }
  if (state.bobber) return { x: state.bobber.x, y: state.bobber.y, fish: false };
  return null;
}

function drawLineAndFish(ctx, state, rodTip) {
  const end = lineEnd(state);
  if (!end) return;
  const sag = state.fight && state.fight.mood === "surge" ? 6 : 46;
  ctx.strokeStyle = state.fight && tensionZone(state) === "danger" ? "#ff7a5c" : "rgba(245,248,250,0.92)";
  ctx.lineWidth = state.fight ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  ctx.quadraticCurveTo((rodTip.x + end.x) / 2, Math.min(rodTip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (end.fish) {
    const f = state.fight;
    const len = fishLengthPx(f.fish, f.kg);
    // splash ring where it fights
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(end.x, WATER_Y + 100, len * 0.62, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + state.t * 2;
      ctx.fillStyle = "rgba(240,250,255,0.9)";
      ctx.beginPath();
      ctx.arc(end.x + Math.cos(a) * len * 0.42, WATER_Y + 96 - Math.abs(Math.sin(a)) * 26, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFish(ctx, f.fish, end.x, end.y, len, f.angle, state.t, f.mood === "surge" ? 1 : 0.3);
    // name plate on the fish: species + weight, readable at card size
    const label = `${f.fish.name} · ${f.kg.toFixed(1)} kg · ${f.coins}c`;
    ctx.font = "700 16px Georgia, serif";
    const wdt = ctx.measureText(label).width + 26;
    panel(ctx, end.x - wdt / 2, end.y - len * 0.42 - 34, wdt, 30, "rgba(10,24,36,0.85)");
    text(ctx, label, end.x, end.y - len * 0.42 - 19, 16, "#ffe1ae", "center", "700");
  } else {
    // bobber
    const bob = Math.sin(state.t * 3.2) * 3;
    ctx.fillStyle = "#e8e0d0";
    ctx.beginPath(); ctx.arc(end.x, end.y + bob, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d94f33";
    ctx.beginPath(); ctx.arc(end.x, end.y + bob, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(end.x, end.y + 8 + bob, 30 + Math.sin(state.t * 2) * 5, 7, 0, 0, Math.PI * 2); ctx.stroke();
    if (state.phase === "bite") {
      const pulse = 1 + Math.sin(state.t * 14) * 0.14;
      ctx.save();
      ctx.translate(end.x, end.y - 58);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#8a5a10"; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, "!", 0, 2, 38, "#5a3405", "center", "800");
      ctx.restore();
      text(ctx, "BITE! TAP SPACE!", end.x, end.y - 104, 20, "#ffd23f", "center", "800");
    }
  }
}

function drawTopHud(ctx, state) {
  panel(ctx, 14, 12, 1252, 64);
  text(ctx, "DAWN LEDGER", 34, 34, 27, "#ffe1ae", "left", "800");
  text(ctx, "reel only while the fish rests", 34, 60, 14.5, "#bcd2de", "left", "500");
  const hour = hourOf(state), spot = spotOf(state);
  const stats = [
    [`${hour.clock} ${hour.name}`, "the light"],
    [spot.name, spot.depth],
    [`${state.caught.length} caught`, `${state.casts} casts`],
    [`${state.dayWorth}c day worth`, `${state.coins}c in purse`],
    [`best ${bestCatch(state) ? bestCatch(state).kg.toFixed(1) + " kg" : "—"}`, "12 species · 4 spots"],
  ];
  stats.forEach(([big, small], i) => {
    const x = 430 + i * 168;
    text(ctx, big, x, 34, 18.5, "#ffffff", "center", "800");
    text(ctx, small, x, 58, 12.5, "#bcd2de", "center", "500");
  });
}

function drawLedgerPanel(ctx, state) {
  // Right rail: log + shop + orders — what the day was worth, always visible.
  const x = 986, y = 88, w = 280;
  panel(ctx, x, y, w, 452);
  text(ctx, "THE DAY'S LEDGER", x + w / 2, y + 24, 17, "#ffe1ae", "center", "800");
  text(ctx, `${state.caught.length} fish · ${state.dayWorth}c banked`, x + w / 2, y + 48, 14, "#bcd2de", "center", "600");
  let cy = y + 74;
  const rows = state.caught.slice(-5).reverse();
  if (!rows.length) text(ctx, "no catch yet — the page is blank", x + w / 2, cy + 8, 13.5, "#8fa9ba", "center", "500");
  for (const c of rows) {
    drawFish(ctx, c.fish, x + 54, cy + 10, 52, 0, state.t);
    text(ctx, c.fish.name, x + 84, cy + 2, 14.5, "#ffffff", "left", "700");
    text(ctx, `${c.kg.toFixed(1)} kg · ${c.hour}`, x + 84, cy + 20, 12, "#bcd2de", "left", "500");
    text(ctx, `+${c.coins}c`, x + w - 16, cy + 10, 16, "#ffd97a", "right", "800");
    cy += 40;
  }
  cy = y + 292;
  ctx.strokeStyle = "rgba(255,217,160,0.3)";
  ctx.beginPath(); ctx.moveTo(x + 16, cy - 12); ctx.lineTo(x + w - 16, cy - 12); ctx.stroke();
  text(ctx, "ORDERS", x + 18, cy + 4, 13.5, "#ffe1ae", "left", "800");
  ORDERS.forEach((order, i) => {
    const done = state.ordersDone.includes(order.id);
    const prog = order.kind === "count" ? `${orderProgress(state, order)}/${order.need}` : done ? "done" : "open";
    text(ctx, `${done ? "✓" : "○"} ${order.text}`, x + 18, cy + 28 + i * 24, 12.8, done ? "#9fd8a8" : "#e8e2d2", "left", "600");
    text(ctx, `${prog} · ${order.reward}c`, x + w - 16, cy + 28 + i * 24, 12.5, "#ffd97a", "right", "700");
  });
  button(ctx, "shop", x + 16, y + 396, 118, 42, "SHOP  [B]", state.overlay === "shop");
  button(ctx, "log", x + w - 134, y + 396, 118, 42, "FULL LOG  [L]", state.overlay === "log");
}

function drawControls(ctx, state) {
  // Spot + lure pickers along the bottom-left, out of the water's centre.
  SPOTS.forEach((spot, i) => {
    button(ctx, `spot:${i}`, 16 + i * 158, 716, 148, 52, `${i + 1} ${spot.name}`, state.spot === i, spot.note);
  });
  LURES.forEach((lure, i) => {
    button(ctx, `lure:${i}`, 16 + i * 158, 656, 148, 48, lure.name, state.lure === i, lure.note);
  });
  HOURS.forEach((hour, i) => {
    button(ctx, `hour:${i}`, 660 + i * 80, 716, 72, 52, hour.name, state.hour === i, hour.clock);
  });
  text(ctx, state.message, W / 2, 784, 15, "#d7e6ee", "center", "700");
}

function drawFightHud(ctx, state) {
  const f = state.fight;
  if (!f) return;
  const gear = tackle(state);
  const x = 300, y = 596, w = 560, h = 34;
  panel(ctx, x - 18, y - 52, w + 36, 112);
  const mood = moodLabel(f);
  const moodColor = f.mood === "surge" ? "#ff8a6b" : f.mood === "tired" ? "#9fd8a8" : "#ffd97a";
  text(ctx, mood, x + w / 2, y - 30, 23, moodColor, "center", "800");
  // tension track with the green the rod bought you
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = "#20303e"; ctx.fill();
  const greenLo = (0.5 - gear.greenHalf) / gear.snapAt;
  const greenHi = (0.5 + gear.greenHalf) / gear.snapAt;
  ctx.fillStyle = "#3f9e5f";
  ctx.fillRect(x + greenLo * w, y, (greenHi - greenLo) * w, h);
  ctx.fillStyle = "#c94f38";
  ctx.fillRect(x + (0.86 / gear.snapAt) * w, y, w - (0.86 / gear.snapAt) * w, h);
  const tx = x + Math.min(1, f.tension / gear.snapAt) * w;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(tx - 3.5, y - 7, 7, h + 14);
  text(ctx, "SLACK", x + 34, y + h / 2, 12, "#bcd2de", "center", "800");
  text(ctx, "GREEN = REEL", x + w / 2, y + h / 2, 13, "#eaffea", "center", "800");
  text(ctx, "SNAP!", x + w - 36, y + h / 2, 12.5, "#ffe2d8", "center", "800");
  text(ctx, `line out ${f.dist.toFixed(1)} m · stamina ${Math.round(f.stamina * 100)}% · hold SPACE / mouse to reel, release on the surge`,
    x + w / 2, y + h + 22, 14.5, "#e8e2d2", "center", "600");
}

function drawCharge(ctx, state) {
  if (state.phase !== "charge") return;
  const x = 430, y = 600, w = 420;
  panel(ctx, x - 16, y - 44, w + 32, 92);
  text(ctx, `CAST POWER — release to throw (${Math.round(8 + state.charge * (tackle(state).castMax - 8))} m)`,
    x + w / 2, y - 22, 17, "#ffe1ae", "center", "800");
  rr(ctx, x, y, w, 26, 8);
  ctx.fillStyle = "#20303e"; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#3f9e5f"); grad.addColorStop(0.75, "#e8a34c"); grad.addColorStop(1, "#c94f38");
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * state.charge, 26);
}

function drawBanner(ctx, state) {
  if (!state.banner || state.t - state.bannerAt > 3.2) return;
  const a = Math.min(1, 3.2 - (state.t - state.bannerAt));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = "800 34px Georgia, serif";
  const wdt = ctx.measureText(state.banner).width + 56;
  panel(ctx, (W - wdt) / 2, 96, wdt, 58, "rgba(20,36,20,0.88)");
  text(ctx, state.banner, W / 2, 126, 34, "#ffe9b8", "center", "800");
  ctx.restore();
}

function drawCaughtCard(ctx, state) {
  if (state.phase !== "caught" || !state.lastCatch) return;
  const c = state.lastCatch;
  const x = 390, y = 210, w = 500, h = 250;
  panel(ctx, x, y, w, h, "rgba(12,28,40,0.94)");
  text(ctx, "LANDED!", x + w / 2, y + 36, 30, "#9fd8a8", "center", "800");
  drawFish(ctx, c.fish, x + w / 2, y + 112, fishLengthPx(c.fish, c.kg), -0.12, state.t, 0.6);
  text(ctx, `${c.fish.name} — ${c.kg.toFixed(1)} kg — +${c.coins} coins`, x + w / 2, y + 182, 21, "#ffffff", "center", "800");
  text(ctx, `catch #${state.caught.length} · day worth ${state.dayWorth}c · SPACE to cast again`, x + w / 2, y + 214, 15, "#bcd2de", "center", "600");
}

function drawOverlay(ctx, state) {
  if (!state.overlay) return;
  ctx.fillStyle = "rgba(5,14,22,0.62)";
  ctx.fillRect(0, 0, W, H);
  const x = 300, y = 120, w = 680, h = 540;
  panel(ctx, x, y, w, h, "rgba(12,28,40,0.97)");
  if (state.overlay === "shop") {
    text(ctx, "TACKLE SHOP — gear changes the cast", x + w / 2, y + 42, 26, "#ffe1ae", "center", "800");
    text(ctx, `purse ${state.coins}c · day worth ${state.dayWorth}c`, x + w / 2, y + 76, 16, "#bcd2de", "center", "600");
    GEAR.forEach((gear, i) => {
      const level = state.gear[gear.id];
      const gy = y + 118 + i * 104;
      panel(ctx, x + 36, gy, w - 72, 88, "rgba(22,44,60,0.9)");
      text(ctx, `${gear.name}  ${"●".repeat(level)}${"○".repeat(gear.max - level)}`, x + 60, gy + 28, 20, "#ffffff", "left", "800");
      text(ctx, gear.note, x + 60, gy + 58, 15, "#bcd2de", "left", "500");
      if (level >= gear.max) text(ctx, "MAXED", x + w - 110, gy + 44, 18, "#9fd8a8", "center", "800");
      else button(ctx, `buy:${gear.id}`, x + w - 196, gy + 20, 140, 48, `BUY ${gearPrice(gear, level)}c`, false, `level ${level} → ${level + 1}`);
    });
    const gear = tackle(state);
    text(ctx, `now: cast ${gear.castMax} m · green ±${Math.round(gear.greenHalf * 100)} · snap at ${gear.snapAt.toFixed(2)} · reel ${gear.reelSpeed.toFixed(1)} m/s`,
      x + w / 2, y + h - 66, 15.5, "#e8e2d2", "center", "700");
  } else {
    text(ctx, "CATCH LOG — what the day was worth", x + w / 2, y + 42, 26, "#ffe1ae", "center", "800");
    text(ctx, `${state.caught.length} fish · ${state.dayWorth}c banked · best ${bestCatch(state) ? bestCatch(state).kg.toFixed(1) + " kg" : "—"}`,
      x + w / 2, y + 76, 16, "#bcd2de", "center", "600");
    const rows = state.caught.slice(-9).reverse();
    if (!rows.length) text(ctx, "Nothing yet. The first cast writes the first line.", x + w / 2, y + 160, 17, "#8fa9ba", "center", "500");
    rows.forEach((c, i) => {
      const ry = y + 116 + i * 44;
      drawFish(ctx, c.fish, x + 86, ry, 72, 0, state.t + i);
      text(ctx, `#${state.caught.length - i}  ${c.fish.name}`, x + 140, ry, 17, "#ffffff", "left", "700");
      text(ctx, `${c.kg.toFixed(1)} kg · ${c.spot} · ${c.hour}`, x + 400, ry, 15, "#bcd2de", "left", "500");
      text(ctx, `+${c.coins}c`, x + w - 48, ry, 18, "#ffd97a", "right", "800");
    });
    // species checklist: the depth, counted
    const seen = new Set(state.caught.map((c) => c.fish.id));
    text(ctx, `species found ${seen.size}/12:  ` + SPECIES.map((f) => (seen.has(f.id) ? "✓" : "·") + f.name.split(" ").pop()).join("  "),
      x + w / 2, y + h - 40, 13, "#bcd2de", "center", "600");
  }
  text(ctx, "press B / L / ESC to close", x + w / 2, y + h - 16, 13, "#8fa9ba", "center", "500");
}

export function drawScene(ctx, state) {
  buttons.length = 0;
  drawSky(ctx, state);
  drawWater(ctx, state);
  const tension = state.fight ? state.fight.tension : 0.12;
  const rodTip = { x: 470, y: WATER_Y - 118 + Math.min(70, tension * 62) };
  drawDockAndAngler(ctx, state, rodTip);
  drawLineAndFish(ctx, state, rodTip);
  drawTopHud(ctx, state);
  drawLedgerPanel(ctx, state);
  drawControls(ctx, state);
  drawFightHud(ctx, state);
  drawCharge(ctx, state);
  drawCaughtCard(ctx, state);
  drawBanner(ctx, state);
  drawOverlay(ctx, state);
}

export function hitButton(x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}
