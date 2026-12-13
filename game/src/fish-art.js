// fish-art.js — paints each species so it reads as itself at card size:
// pike long and toothed, eel a ribbon with a lantern tail, marlin billed,
// koi patched ember, moon fish winged. One painter, shape decides the rest.

function bodyPath(ctx, len, shape) {
  const h = shape === "deep" ? 0.34 : shape === "broad" ? 0.30 : shape === "eel" ? 0.13 : 0.22;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(-len * 0.18, -len * h, len * 0.28, -len * h * 0.72);
  ctx.quadraticCurveTo(len / 2, -len * 0.06, len / 2, 0);
  ctx.quadraticCurveTo(len / 2, len * 0.06, len * 0.28, len * h * 0.72);
  ctx.quadraticCurveTo(-len * 0.18, len * h, -len / 2, 0);
  ctx.closePath();
}

function tailFin(ctx, len, fish, flap) {
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  const x = -len / 2;
  const spread = len * (0.20 + flap * 0.05);
  ctx.moveTo(x, 0);
  ctx.lineTo(x - len * 0.26, -spread);
  ctx.quadraticCurveTo(x - len * 0.16, 0, x - len * 0.26, spread);
  ctx.closePath();
  ctx.fill();
}

function dorsalFin(ctx, len, fish) {
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.22, -len * 0.16);
  ctx.quadraticCurveTo(0, -len * 0.34, len * 0.24, -len * 0.15);
  ctx.quadraticCurveTo(0, -len * 0.10, -len * 0.22, -len * 0.16);
  ctx.fill();
}

function speciesMarks(ctx, len, fish, t) {
  ctx.save();
  bodyPath(ctx, len, fish.shape);
  ctx.clip();
  if (fish.id === "koi") {
    ctx.fillStyle = "#d95f33";
    for (const [x, y, r] of [[-0.2, -0.05, 0.16], [0.12, 0.06, 0.13], [0.34, -0.04, 0.10]]) {
      ctx.beginPath(); ctx.arc(len * x, len * y, len * r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (fish.id === "perch" || fish.id === "bass") {
    ctx.fillStyle = "rgba(40,30,20,0.35)";
    for (let i = 0; i < 5; i++) ctx.fillRect(len * (-0.34 + i * 0.16), -len * 0.3, len * 0.055, len * 0.6);
  } else if (fish.id === "trout" || fish.id === "pike") {
    ctx.fillStyle = fish.id === "trout" ? "rgba(190,80,70,0.8)" : "rgba(240,240,200,0.55)";
    for (let i = 0; i < 14; i++) {
      const x = -0.4 + (i % 7) * 0.13, y = (i < 7 ? -0.09 : 0.08) + Math.sin(i * 2.1) * 0.03;
      ctx.beginPath(); ctx.arc(len * x, len * y, len * 0.028, 0, Math.PI * 2); ctx.fill();
    }
  } else if (fish.id === "king") {
    ctx.fillStyle = "rgba(255,240,180,0.75)";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(len * (-0.3 + i * 0.13), -len * 0.10, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fish.id === "sturgeon") {
    ctx.fillStyle = "rgba(60,60,66,0.6)";
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(len * (-0.36 + i * 0.12), -len * 0.14);
      ctx.lineTo(len * (-0.32 + i * 0.12), -len * 0.02);
      ctx.lineTo(len * (-0.28 + i * 0.12), -len * 0.14);
      ctx.fill();
    }
  }
  ctx.restore();
  if (fish.id === "catfish") {
    ctx.strokeStyle = "#2e333b";
    ctx.lineWidth = Math.max(1.5, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.44, len * 0.03 * s);
      ctx.quadraticCurveTo(len * 0.62, len * 0.10 * s, len * 0.72, len * 0.02 * s + Math.sin(t * 3) * 2);
      ctx.stroke();
    }
  }
  if (fish.id === "marlin") {
    ctx.strokeStyle = fish.fin;
    ctx.lineWidth = Math.max(2, len * 0.02);
    ctx.beginPath();
    ctx.moveTo(len * 0.48, 0);
    ctx.lineTo(len * 0.92, -len * 0.03);
    ctx.stroke();
  }
  if (fish.id === "eel") {
    const glow = ctx.createRadialGradient(-len * 0.72, 0, 1, -len * 0.72, 0, len * 0.22);
    glow.addColorStop(0, "rgba(255,217,122,0.95)");
    glow.addColorStop(1, "rgba(255,217,122,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(-len * 0.72, 0, len * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  if (fish.id === "moon") {
    ctx.fillStyle = "rgba(180,190,240,0.65)";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.05, len * 0.30 * s, len * 0.30, len * 0.11, 0.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Draw one fish centred at (x, y), head toward +x, `len` pixels nose to tail.
export function drawFish(ctx, fish, x, y, len, angle, t, flap = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const wiggle = Math.sin(t * 6 + x * 0.01) * 0.04;
  ctx.rotate(wiggle);
  tailFin(ctx, len, fish, flap);
  dorsalFin(ctx, len, fish);
  const grad = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
  grad.addColorStop(0, fish.body);
  grad.addColorStop(0.62, fish.body);
  grad.addColorStop(1, fish.belly);
  bodyPath(ctx, len, fish.shape);
  ctx.fillStyle = grad;
  ctx.fill();
  speciesMarks(ctx, len, fish, t);
  // gill curve + eye: the two marks that make a shape into a fish
  ctx.strokeStyle = "rgba(20,30,36,0.45)";
  ctx.lineWidth = Math.max(1.5, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.30, 0, len * 0.16, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = "#10202a";
  ctx.beginPath(); ctx.arc(len * 0.38, -len * 0.07, Math.max(2, len * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(len * 0.39, -len * 0.085, Math.max(1, len * 0.013), 0, Math.PI * 2); ctx.fill();
  // pectoral fin, beating
  ctx.fillStyle = fish.fin;
  ctx.save();
  ctx.translate(len * 0.16, len * 0.12);
  ctx.rotate(0.6 + Math.sin(t * 7) * 0.25);
  ctx.beginPath();
  ctx.ellipse(len * 0.09, 0, len * 0.11, len * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function fishLengthPx(fish, kg) {
  const [, hi] = fish.kg;
  return 78 + Math.min(128, (kg / hi) * 104 + kg * 6);
}
