// species.js — the twelve fish of Dawn Ledger, each with its own body,
// temper and price. Spots and hours decide who is awake; gear decides
// whether you can hold them. Nothing here draws: fish-art.js paints them.

export const SPECIES = [
  { id: "minnow",   name: "Ledger Minnow",  kg: [0.1, 0.4],  coins: 2,   fight: 0.35, body: "#b9c9a8", belly: "#eef3df", fin: "#7d9471", shape: "slim",   spots: ["dock", "reeds"],        hours: ["dawn", "noon", "dusk"] },
  { id: "perch",    name: "Copper Perch",   kg: [0.4, 1.1],  coins: 6,   fight: 0.55, body: "#c97b3f", belly: "#f2d7ae", fin: "#8a4d22", shape: "deep",   spots: ["dock", "falls"],        hours: ["dawn", "noon"] },
  { id: "trout",    name: "Falls Trout",    kg: [0.7, 1.9],  coins: 11,  fight: 0.8,  body: "#7fa6a0", belly: "#e8e2c8", fin: "#4d6f6a", shape: "slim",   spots: ["falls"],                hours: ["dawn", "dusk"] },
  { id: "catfish",  name: "Mud Catfish",    kg: [1.2, 3.4],  coins: 14,  fight: 0.9,  body: "#5d6470", belly: "#c9cdd2", fin: "#3c424c", shape: "broad",  spots: ["reeds", "deep"],        hours: ["dusk", "night"] },
  { id: "pike",     name: "Reed Pike",      kg: [1.0, 2.8],  coins: 17,  fight: 1.05, body: "#6d8a4a", belly: "#e3e6bd", fin: "#46592c", shape: "long",   spots: ["reeds"],                hours: ["noon", "dusk"] },
  { id: "koi",      name: "Ember Koi",      kg: [0.8, 2.2],  coins: 24,  fight: 0.75, body: "#e8e0d0", belly: "#fff8ea", fin: "#d95f33", shape: "deep",   spots: ["dock"],                 hours: ["dawn"] },
  { id: "eel",      name: "Lantern Eel",    kg: [0.6, 1.6],  coins: 26,  fight: 1.15, body: "#3d5a66", belly: "#bfe6d8", fin: "#ffd97a", shape: "eel",    spots: ["deep", "reeds"],        hours: ["night"] },
  { id: "bass",     name: "Bell Bass",      kg: [1.4, 3.8],  coins: 22,  fight: 1.1,  body: "#7d9b76", belly: "#eef0d4", fin: "#52704c", shape: "deep",   spots: ["dock", "deep"],         hours: ["noon", "dusk"] },
  { id: "sturgeon", name: "Old Sturgeon",   kg: [3.5, 8.5],  coins: 48,  fight: 1.45, body: "#8b8f96", belly: "#e6e2d4", fin: "#5b5f66", shape: "long",   spots: ["deep"],                 hours: ["dawn", "night"] },
  { id: "marlin",   name: "Glass Marlin",   kg: [2.5, 6.0],  coins: 55,  fight: 1.6,  body: "#4a7fa5", belly: "#eaf4f8", fin: "#2c4f6e", shape: "bill",   spots: ["falls", "deep"],        hours: ["noon"] },
  { id: "moon",     name: "Moon Moth Fish", kg: [0.5, 1.3],  coins: 64,  fight: 1.0,  body: "#cfd6f2", belly: "#ffffff", fin: "#8f9ad9", shape: "deep",   spots: ["reeds"],                hours: ["night"] },
  { id: "king",     name: "Dawn King",      kg: [5.0, 11.0], coins: 120, fight: 1.85, body: "#d9a441", belly: "#fff0c4", fin: "#9c6a1d", shape: "broad",  spots: ["deep"],                 hours: ["dawn"] },
];

export const SPOTS = [
  { id: "dock",  name: "Old Dock",     note: "calm water, honest fish",     depth: "2-5 m" },
  { id: "reeds", name: "Reed Maze",    note: "pike hide, eels glow",        depth: "1-4 m" },
  { id: "falls", name: "Falls Pool",   note: "fast water, bright trout",    depth: "3-7 m" },
  { id: "deep",  name: "The Deep Bell", note: "kings sleep under the bell", depth: "9-18 m" },
];

export const HOURS = [
  { id: "dawn",  name: "Dawn",  clock: "05:40" },
  { id: "noon",  name: "Noon",  clock: "12:10" },
  { id: "dusk",  name: "Dusk",  clock: "18:35" },
  { id: "night", name: "Night", clock: "22:50" },
];

export const LURES = [
  { id: "worm",    name: "Worm",        note: "bites fast, small fish" },
  { id: "spoon",   name: "Copper Spoon", note: "flash draws hunters" },
  { id: "lantern", name: "Lantern Fly", note: "night fish come to light" },
];

// Who is awake here, now, for this lure? Returns weighted species rows.
export function awakeFish(spotId, hourId, lureId) {
  const rows = [];
  for (const fish of SPECIES) {
    if (!fish.spots.includes(spotId) || !fish.hours.includes(hourId)) continue;
    let weight = 10;
    if (lureId === "worm" && fish.coins <= 14) weight += 8;
    if (lureId === "spoon" && fish.fight >= 1.0) weight += 8;
    if (lureId === "lantern" && hourId === "night") weight += 10;
    if (fish.coins >= 48) weight = Math.max(2, weight - 6);
    rows.push({ fish, weight });
  }
  return rows.length ? rows : [{ fish: SPECIES[0], weight: 1 }];
}

export function rollFish(spotId, hourId, lureId, rand) {
  const rows = awakeFish(spotId, hourId, lureId);
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  let pick = rand() * total;
  for (const row of rows) {
    pick -= row.weight;
    if (pick <= 0) return row.fish;
  }
  return rows[rows.length - 1].fish;
}

export function weighFish(fish, rand) {
  const [lo, hi] = fish.kg;
  const kg = lo + (hi - lo) * Math.pow(rand(), 1.6);
  const coins = Math.max(1, Math.round(fish.coins * (0.6 + kg / hi)));
  return { kg: Math.round(kg * 10) / 10, coins };
}
