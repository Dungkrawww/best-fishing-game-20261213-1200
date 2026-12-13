// fight.js — the heart: a fish that surges and rests, and a line that
// forgives reading and punishes mashing. Reel while it rests and the
// distance closes; reel through a surge and tension races to the snap.

import { tackle } from "./world.js";
import { weighFish } from "./species.js";

export function startFight(state, fish, distM) {
  const { kg, coins } = weighFish(fish, state.rand);
  return {
    fish, kg, coins,
    dist: distM,          // metres of line still out
    startDist: distM,
    tension: 0.32,        // 0 slack .. snapAt breaks
    mood: "rest",         // rest | surge | tired
    moodLeft: 1.4,
    stamina: 1,           // drains while you reel it right
    angle: -0.5,
    leap: 0,              // 0..1 airborne arc when it jumps
    leapAt: 2 + state.rand() * 3,
    reelClicks: 0,
  };
}

// Advance the fight one tick. Returns "landed" | "snapped" | "escaped" | null.
export function tickFight(state, dt, reeling) {
  const f = state.fight;
  if (!f) return null;
  const gear = tackle(state);
  const power = f.fish.fight * (0.55 + f.kg / Math.max(1, f.fish.kg[1]));

  f.moodLeft -= dt;
  if (f.moodLeft <= 0) {
    if (f.mood === "rest") {
      f.mood = "surge";
      f.moodLeft = (0.9 + state.rand() * 0.9) / Math.min(1.6, power);
    } else if (f.stamina < 0.3) {
      f.mood = "tired";
      f.moodLeft = 1.6 + state.rand();
    } else {
      f.mood = "rest";
      f.moodLeft = 1.1 + state.rand() * 1.2;
    }
  }

  const greenLo = 0.5 - gear.greenHalf;
  const greenHi = 0.5 + gear.greenHalf;
  if (reeling) {
    if (f.mood === "rest" || f.mood === "tired") {
      f.dist -= gear.reelSpeed * (f.mood === "tired" ? 1.35 : 1) * dt;
      f.tension += (0.5 - f.tension) * 2.2 * dt;   // settle into the green
      f.stamina -= dt * 0.10;
      f.reelClicks += dt * 14;
    } else {
      // Fighting a surge: the line screams toward the snap, but a
      // half-second of human reaction must not end the day by itself.
      f.tension += dt * Math.min(0.85, 0.40 * power);
      f.dist += dt * 1.1 * power;
      f.reelClicks += dt * 22;
    }
  } else if (f.mood === "surge") {
    f.tension += dt * 0.16 * power;               // it pulls even if you wait
    f.dist += dt * 2.0 * power;
    f.stamina -= dt * 0.05;
  } else {
    f.tension -= dt * 0.30;                       // slack water, line cools
    f.dist += dt * 0.35;
  }
  f.tension = Math.max(0.04, f.tension);
  f.stamina = Math.max(0, f.stamina);

  // The leap: a heavy fish shows itself, and the frame must read it.
  f.leapAt -= dt;
  if (f.leapAt <= 0 && f.leap === 0) { f.leap = 0.0001; f.leapAt = 3 + state.rand() * 4; }
  if (f.leap > 0) {
    f.leap += dt * 1.5;
    if (f.leap >= 1) f.leap = 0;
  }
  f.angle = -0.35 - Math.sin(state.t * 2.2) * 0.18 - (f.mood === "surge" ? 0.25 : 0);

  if (f.tension >= gear.snapAt) return "snapped";
  if (f.dist <= 1.2) return "landed";
  if (f.dist > gear.castMax + 14) return "escaped";
  return null;
}

export function tensionZone(state) {
  const f = state.fight;
  if (!f) return "none";
  const gear = tackle(state);
  if (f.tension > 0.5 + gear.greenHalf + 0.22) return "danger";
  if (f.tension >= 0.5 - gear.greenHalf && f.tension <= 0.5 + gear.greenHalf) return "green";
  return f.tension < 0.5 ? "slack" : "tight";
}

export function moodLabel(fight) {
  if (!fight) return "";
  if (fight.mood === "surge") return "SURGE — LET IT RUN!";
  if (fight.mood === "tired") return "TIRED — REEL, REEL!";
  return "RESTING — REEL NOW";
}
