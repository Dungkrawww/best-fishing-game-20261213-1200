// world.js — the day itself: clock, spots, gear, orders and the ledger.
// One state object every other file reads; only main.js moves it forward.

import { SPOTS, HOURS, LURES } from "./species.js";

export const GEAR = [
  { id: "rod",   name: "Longer Rod",    max: 3, base: 30, note: "+cast distance, wider green" },
  { id: "line",  name: "Braided Line",  max: 3, base: 26, note: "+tension before the snap" },
  { id: "reel",  name: "Smooth Reel",   max: 3, base: 24, note: "reels faster while it rests" },
];

export const ORDERS = [
  { id: "o1", text: "Inn order: 3 fish before dusk", need: 3, kind: "count", reward: 25 },
  { id: "o2", text: "Collector: one fish over 3 kg", need: 3, kind: "kg", reward: 40 },
  { id: "o3", text: "Night market: a glowing catch", need: 1, kind: "night", reward: 45 },
];

export function gearPrice(gear, level) {
  return Math.round(gear.base * Math.pow(1.9, level));
}

export function newDay(seed = 20261213) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return {
    rand,
    t: 0,
    phase: "aim",            // aim | charge | waiting | bite | fight | caught | snapped
    spot: 3,                 // The Deep Bell: kings at dawn
    hour: 0,                 // dawn
    lure: 1,                 // copper spoon
    casts: 0,
    charge: 0,
    bobber: null,            // {x, y, dist}
    biteAt: 0,
    biteWindow: 0,
    fight: null,             // see fight.js
    lastCatch: null,
    banner: "",
    bannerAt: 0,
    coins: 18,
    dayWorth: 0,
    caught: [],              // {fish, kg, coins, spot, hour}
    gear: { rod: 0, line: 0, reel: 0 },
    ordersDone: [],
    overlay: null,           // null | "shop" | "log"
    holding: false,
    splash: [],
    message: "Hold SPACE to cast. Reel only while the fish rests.",
  };
}

export const spotOf = (state) => SPOTS[state.spot];
export const hourOf = (state) => HOURS[state.hour];
export const lureOf = (state) => LURES[state.lure];

// Gear read as numbers the fight can use.
export function tackle(state) {
  return {
    castMax: 34 + state.gear.rod * 7,          // metres
    greenHalf: 0.16 + state.gear.rod * 0.035,  // tension sweet-spot half width
    snapAt: 1.0 + state.gear.line * 0.14,      // tension that breaks the line
    reelSpeed: 3.4 + state.gear.reel * 0.9,    // metres per second while resting
  };
}

export function orderProgress(state, order) {
  if (order.kind === "count") return Math.min(order.need, state.caught.length);
  if (order.kind === "kg") return state.caught.some((c) => c.kg >= order.need) ? 1 : 0;
  if (order.kind === "night") return state.caught.some((c) => c.hour === "night") ? 1 : 0;
  return 0;
}

export function settleOrders(state) {
  const paid = [];
  for (const order of ORDERS) {
    if (state.ordersDone.includes(order.id)) continue;
    const done = order.kind === "count"
      ? orderProgress(state, order) >= order.need
      : orderProgress(state, order) >= 1;
    if (done) {
      state.ordersDone.push(order.id);
      state.coins += order.reward;
      state.dayWorth += order.reward;
      paid.push(order);
    }
  }
  return paid;
}

export function bankCatch(state, fish, kg, coins) {
  const entry = { fish, kg, coins, spot: spotOf(state).id, hour: hourOf(state).id };
  state.caught.push(entry);
  state.coins += coins;
  state.dayWorth += coins;
  state.lastCatch = entry;
  return entry;
}

export function bestCatch(state) {
  return state.caught.reduce((best, c) => (!best || c.kg > best.kg ? c : best), null);
}

export function advanceClock(state) {
  // Every few casts the light moves; spots and hours must matter.
  if (state.casts > 0 && state.casts % 4 === 0) {
    state.hour = (state.hour + 1) % HOURS.length;
    return hourOf(state);
  }
  return null;
}
