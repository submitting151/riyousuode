export function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const palettes = {
  night: ["#05091f", "#141b48", "#37235f", "#8167df", "#32abdf", "#fa7db6"],
  warm: ["#241541", "#873961", "#ffa567", "#ff8b64", "#ffd675", "#fe9794"],
  dusk: ["#010410", "#071025", "#16213c", "#24507a", "#304d94", "#5a457e"],
};
function haze(ctx, x, y, r, color, amount) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  ctx.globalAlpha = amount;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
export function fitCanvas(canvas, w, h) {
  const ratio = Math.min(window.devicePixelRatio, 1.75);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  return ctx;
}
export function paintSky(canvas, w, h, phase) {
  const ctx = fitCanvas(canvas, w, h),
    random = randomSource(291);
  const colors = palettes[phase];
  const night = ctx.createLinearGradient(0, 0, 0, h);
  for (const [i, t] of [0, 0.42, 0.67, 0.87, 1].entries())
    night.addColorStop(t, colors[[0, 1, 2, 1, 0][i]]);
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, w, h);
  const dim = phase === "dusk";
  ctx.globalCompositeOperation = "screen";
  const size = Math.max(w, h);
  for (let i = 0; i < 515; i++) {
    const f = random();
    const y =
      h * (0.76 - 0.64 * f + 0.14 * Math.sin(6 * f) + (0.5 - random()) * (0.16 + 0.36 * random()));
    haze(
      ctx,
      w * f,
      y,
      size * (0.009 + random() ** 3 * 0.134),
      colors[3 + (i % 3)],
      random() * (dim ? 0.054 : 0.108),
    );
  }
  for (let i = 0; i < Math.max(1600, (w * h) / 310); i++) {
    const x = w * random(),
      y = h * random(),
      r = 0.25 + random() ** 9 * 1.25;
    const tint = i % 5 === 0 ? "#ffe2ae" : i % 3 ? "#e5eaff" : "#86cfff";
    if (r > 1.28) {
      haze(ctx, x, y, r * 6, tint, dim ? 0.14 : 0.38);
      if (i % 4 === 1) {
        ctx.fillStyle = tint;
        ctx.globalAlpha = 0.7;
        ctx.fillRect(x - 0.44, y - 5, 0.88, 10);
        ctx.fillRect(x - 3, y - 0.4, 6, 0.8);
      }
    }
    ctx.fillStyle = tint;
    ctx.globalAlpha = (0.22 + random() * 0.78) * (dim ? 0.46 : 1);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [x, y, length] of [
    [0.22, 0.19, 0.075],
    [0.72, 0.135, 0.11],
    [0.825, 0.58, 0.065],
  ]) {
    const l = w * length;
    const g = ctx.createLinearGradient(x * w, y * h, x * w + l, y * h - 0.34 * l);
    g.addColorStop(0, "#ffefda");
    g.addColorStop(1, "#acf4ff00");
    ctx.globalAlpha = dim ? 0.15 : 0.8;
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.moveTo(x * w, y * h);
    ctx.lineTo(x * w + l, y * h - 0.34 * l);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, "#02051680");
  shade.addColorStop(0.28, "#02051600");
  shade.addColorStop(0.68, "#02051600");
  shade.addColorStop(1, "#010420cc");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
}

// Screen coordinates shared by the stardust trails and their accessible memory buttons.
export function routePoint(index, t, portrait) {
  const side = index % 2 ? 1 : -1,
    vertical = index < 2 ? -1 : 1;
  if (portrait) {
    const x = 0.5 + side * (0.145 + 0.15 * t + 0.14 * Math.sin(Math.PI * t));
    return [x, 0.511 + vertical * (0.091 + 0.195 * t)];
  }
  const radius = 0.1 + 0.277 * t;
  return [
    0.5 + side * radius,
    0.523 + vertical * (0.024 + 0.234 * t - 0.047 * Math.sin(t * Math.PI * 2)),
  ];
}
export function paintRoutes(canvas, w, h, paths, portrait) {
  const ctx = fitCanvas(canvas, w, h);
  const random = randomSource(23);
  for (const [i, color] of paths.entries()) {
    ctx.globalCompositeOperation = "lighter";
    for (const [width, alpha, wave] of [
      [17, 0.05, 0],
      [7, 0.12, 0],
      [2, 0.58, 0],
      [0.85, 0.47, 5],
      [0.8, 0.5, -4],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let n = 0; n <= 120; n++) {
        const t = n / 120,
          [x, y] = routePoint(i, t, portrait);
        ctx.lineTo(w * x, h * y + wave * Math.sin(t * 10));
      }
      ctx.stroke();
    }
    for (let n = 0; n < 148; n++) {
      const [x, y] = routePoint(i, random(), portrait);
      ctx.globalAlpha = 0.14 + random() * 0.66;
      ctx.fillStyle = color;
      const d = 0.5 + random() * 1.7;
      ctx.fillRect(w * x + (random() - 0.5) * 24, h * y + (random() - 0.5) * 28, d, d);
    }
  }
}
