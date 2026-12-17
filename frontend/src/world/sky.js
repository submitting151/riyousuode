// A seeded sky keeps the same stars and distant cloud banks on every resize.
export function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function paintSky(canvas, w, h) {
  const random = randomSource(127);
  const ctx = canvas.getContext("2d");
  const ratio = Math.min(devicePixelRatio, 1.6);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.scale(ratio, ratio);
  const sky = ctx.createLinearGradient(0, 0, w * 0.13, h);
  ["#111b48", "#273878", "#6057a4", "#c180b5", "#ffb4a1", "#fcdbb3"].forEach((color, i) =>
    sky.addColorStop([0, 0.27, 0.52, 0.73, 0.88, 1][i], color),
  );
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(210,166,242,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  glow(w * 0.15, h * 0.4, h * 0.62, "#4fa3de66");
  glow(w * 0.8, h * 0.58, w * 0.5, "#f197ac65");
  glow(w * 0.49, h * 0.84, h * 0.42, "#ffddbaca");
  for (let i = 0; i < (w * h) / 1300; i++) {
    const x = random() * w,
      y = random() * h * 0.78,
      r = random() ** 5 * 1.4 + 0.35;
    ctx.globalAlpha = (random() * 0.75 + 0.22) * (1 - (y / h) * 0.65);
    ctx.fillStyle = "#fff6e1";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (r > 1.57) {
      glow(x, y, 12, "#ffedca99");
      ctx.fillStyle = "#fff4d6";
      ctx.fillRect(x - 0.48, y - 4.4, 0.96, 8.8);
      ctx.fillRect(x - 3, y - 0.48, 6, 0.96);
    }
  }
  ctx.globalAlpha = 1;
  const moonX = w * 0.71,
    moonY = h * 0.165,
    r = Math.min(26, w * 0.035, h * 0.027);
  glow(moonX, moonY, r * 4, "#f5dcad44");
  ctx.fillStyle = "#ffedc2";
  ctx.beginPath();
  ctx.arc(moonX, moonY, r, -0.36, 4.08);
  ctx.bezierCurveTo(
    moonX - r * 0.9,
    moonY + r * 0.25,
    moonX + r * 0.36,
    moonY + r * 0.78,
    moonX + r * 0.94,
    moonY - r * 0.35,
  );
  ctx.fill();
  for (const [x, y] of [
    [0.23, 0.22],
    [0.81, 0.23],
    [0.57, 0.095],
  ]) {
    const length = Math.min(120, w * 0.09);
    const trail = ctx.createLinearGradient(x * w, y * h, x * w + length, y * h - length * 0.42);
    trail.addColorStop(0, "#ffefcecc");
    trail.addColorStop(1, "#ffefce00");
    ctx.strokeStyle = trail;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x * w, y * h);
    ctx.lineTo(x * w + length, y * h - length * 0.42);
    ctx.stroke();
  }
  // Banks of overlapping rounded cloud silhouettes, brightest along the horizon.
  function bank(base, amplitude, top, bottom) {
    const size = Math.max(64, Math.min(190, w * 0.14));
    const g = ctx.createLinearGradient(0, h * (base - 0.16), 0, h * 1.02);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-size, h);
    for (let x = -size; x <= w + size * 2;) {
      const radius = size * (0.22 + random() * 0.68);
      const y =
        h * (base - amplitude * Math.pow(Math.abs(x / w - 0.5) * 2, 2)) + random() * size * 0.22;
      ctx.ellipse(x, y, radius, radius * (0.48 + random() * 0.38), 0, Math.PI, Math.PI * 2);
      x += radius * 0.96;
    }
    ctx.lineTo(w + size, h * 1.4);
    ctx.lineTo(-size, h * 1.4);
    ctx.fill();
  }
  bank(0.88, 0.18, "#fed1cd77", "#ed9bb388");
  bank(0.93, 0.17, "#ffddd6aa", "#df89b2");
  bank(1.01, 0.22, "#edb6d6", "#846fb3");
  bank(1.06, 0.18, "#a89ad4", "#64569d");
  bank(1.1, 0.16, "#8a82c6", "#393b7f");
}
