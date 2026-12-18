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
  高兴: ["#1b1030", "#744326", "#f7ba31", "#ffe680", "#ffbc34", "#fff1ad"],
  焦虑: ["#100810", "#41170e", "#a94509", "#c85112", "#fd8538", "#b42a09"],
  愤怒: ["#160415", "#540817", "#f12610", "#ef1832", "#ff4925", "#ff9328"],
  讨厌: ["#021410", "#0a412e", "#36934f", "#5de593", "#a7e86b", "#26bc85"],
  惊吓: ["#181339", "#5c478d", "#c3a3fd", "#d196ff", "#d3c0ff", "#b9d4ff"],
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
export function paintSky(canvas, w, h, phase, emotion) {
  const ctx = fitCanvas(canvas, w, h),
    random = randomSource(291);
  const colors = palettes[emotion] || palettes[phase];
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
  if (emotion === "愤怒") {
    for (let i = 0; i < 380; i++) {
      const u = random(),
        x = w * (0.5 + (random() - 0.5) * (0.32 + u)),
        y = h * (0.83 - u * 0.62);
      ctx.globalAlpha = (1 - u) * 0.88;
      ctx.strokeStyle = "#ffad51";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (x - w * 0.5) * 0.013, y - random() * 14);
      ctx.stroke();
    }
    haze(ctx, w * 0.5, h * 0.71, w * 0.32, "#ff410d", 0.69);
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
