import * as T from "three";
import { sculpture } from "./models";
import { randomSource } from "./sky";

const tau = 2 * Math.PI;
export function fallingLight(glow) {
  const group = new T.Group();
  const rand = randomSource(111);
  const vertices = [],
    tones = [],
    stars = [],
    colors = [];
  for (let i = 0; i < 53; i++) {
    const a = i * 2.4,
      r = 1.45 + rand() * 2.06,
      z = Math.sin(a) * r,
      x = Math.cos(a) * r;
    const tint = new T.Color(["#76eaff", "#cc9aff", "#ffa8d6", "#ffe5a6", "#99b7ff"][i % 5]);
    const h = 3 + rand() * 6;
    function point(k) {
      const u = k / 26;
      vertices.push(
        x + 0.22 * Math.sin(u * 6 + a) * u + 0.32 * x * u * u,
        0.15 + h * u,
        z + 0.48 * Math.sin(u * 4 + a) * u,
      );
      tones.push(...tint.toArray(), (1 - u) ** 1.75);
    }
    for (let n = 0; n < 26; n++) {
      point(n);
      point(n + 1);
    }
    stars.push(x, 0.23, z);
    colors.push(...tint.toArray());
  }
  const geo = (v, c, channels = 3) =>
    new T.BufferGeometry()
      .setAttribute("position", new T.Float32BufferAttribute(v, 3))
      .setAttribute("color", new T.Float32BufferAttribute(c, channels));
  const style = {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexColors: true,
  };
  const rain = new T.LineSegments(
    geo(vertices, tones, 4),
    new T.LineBasicMaterial({ ...style, opacity: 0.49 }),
  );
  rain.raycast = () => {};
  group.add(
    rain,
    new T.Points(geo(stars, colors), new T.PointsMaterial({ ...style, size: 0.59, map: glow })),
  );
  return group;
}

export function formLand({ seed, growth, profile, colors, sources }, glow) {
  const group = new T.Group(),
    random = randomSource(seed);
  const fog = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: colors[0],
      opacity: 0.76,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  fog.position.y = 1.24;
  fog.scale.setScalar(6);
  group.add(fog);
  if (!growth) {
    const v = [];
    for (let j = 0; j < 440; j++) {
      const u = random() * tau,
        r = random() ** 0.8 * 2.1;
      v.push(Math.cos(u) * r, (random() - 0.5) * r * 1.5 + Math.sin(2 * u) * 0.21, Math.sin(u) * r);
    }
    const mist = new T.Points(
      new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(v, 3)),
      new T.PointsMaterial({
        color: "#d5c6ff",
        size: 0.21,
        map: glow,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    // Keep the diffuse cloud pickable without raycasting hundreds of individual stars.
    mist.raycast = () => {};
    const hitArea = new T.Mesh(
      new T.SphereGeometry(1.85, 12, 8),
      new T.MeshBasicMaterial({ visible: false }),
    );
    hitArea.position.y = 1;
    group.add(mist, hitArea);
    return {
      group,
      tick(t) {
        mist.rotation.y = t * 0.32;
        mist.position.y = 1 + 0.18 * Math.sin(t);
        fog.material.opacity = 0.6 + 0.21 * Math.cos(t * 1.6);
      },
    };
  }
  const { column, blob, build, box } = sculpture(seed);
  const radius = 2.65 + 0.84 * growth;
  const lobes = 3 + (seed % 5),
    offset = random() * tau;
  // Contour and height change together. Salient entries form promontories at their timeline positions.
  const surface = [],
    tints = [];
  const face = (a, b, c, col) => {
    surface.push(...a, ...b, ...c);
    const tone = new T.Color(col).multiplyScalar(0.78 + 0.36 * random()).toArray();
    tints.push(...tone, ...tone, ...tone);
  };
  function coast(i) {
    const a = (i * tau) / 64;
    let r = radius + 0.17 * Math.cos(lobes * a + offset) + 0.11 * Math.cos(9 * a);
    if (profile === "海湾") r -= 1.35 * Math.max(0, Math.cos(a - 1.4)) ** 7;
    if (profile === "花园") r += 0.48 * Math.sin(6 * a + offset);
    if (profile === "阶地") r /= Math.max(0.77, Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    for (const s of sources) r += 0.46 * Math.max(0, Math.cos(a - 2.4 * s)) ** 16;
    return [r * Math.cos(a), 0.06, r * Math.sin(a)];
  }
  const high = profile === "峰峦";
  const floor = profile === "花园" ? "#418664" : profile === "海湾" ? "#438dac" : "#6460a1";
  for (let i = 0; i < 64; i++) {
    const p = coast(i),
      q = coast(i + 1);
    const bevel = ([x, _, z]) => [x * 0.91, -0.68, z * 0.91];
    face([0, 0.06, 0], q, p, floor);
    face(p, q, bevel(q), "#5a6598");
    face(p, bevel(q), bevel(p), "#384675");
    face(bevel(p), bevel(q), [0, -1.2 - 2.1 * growth, 0], "#302855");
    if (i % 3 === 0)
      blob(colors[i % colors.length], p[0] * 0.95, 0.13, p[2] * 0.95, 0.11, 0.09, 0.11);
  }
  const g = new T.BufferGeometry()
    .setAttribute("position", new T.Float32BufferAttribute(surface, 3))
    .setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  g.computeVertexNormals();
  const land = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }),
  );
  group.add(land);
  const count = 4 + Math.round(15 * growth);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + offset,
      r = Math.sqrt(i / count) * 1.94,
      x = r * Math.cos(a),
      z = r * Math.sin(a) - 0.38;
    const h = 0.48 + growth * (0.76 + random() * 1.85) * (1 - r * 0.26);
    const color = colors[i % colors.length];
    if (profile === "花园") {
      column("#806159", x, h * 0.4, z, 0.07, 0.12, h * 0.8);
      blob(i % 2 ? "#ffb2bf" : color, x, h * 0.9, z, 0.51, 0.42, 0.55, 1);
      blob("#ffdda6", x + 0.16, h * 0.95, z + 0.26, 0.26);
    } else if (profile === "阶地") {
      box(i % 2 ? "#7389c9" : "#77b9bc", x, h / 2, z, 0.78, h, 0.7);
      box(color, x, h, z, 0.82, 0.08, 0.77);
    } else if (profile === "海湾") {
      if (z < 0.5) {
        blob("#65659b", x, h * 0.24, z, 0.57, h * 0.52, 0.48);
        blob("#6fcfaa", x, h * 0.68, z, 0.48, 0.17, 0.44);
      }
    } else {
      const size = h * (high ? 1.34 : 1);
      column(i % 2 ? color : "#72aad3", x, size / 2, z, 0, high ? 0.82 : 0.41, size, 5);
      column("#fff0d8", x, size * 0.86, z, 0, high ? 0.25 : 0.13, size * 0.33, 5);
    }
  }
  if (profile === "海湾") column("#58dcf9", 0.36, 0.07, 1.27, 1.53, 1.58, 0.08, 24);
  group.add(build());
  return {
    group,
    tick(t) {
      fog.material.opacity = 0.41 + 0.18 * Math.sin(t * 1.35);
    },
  };
}
