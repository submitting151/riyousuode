import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { randomSource } from "./sky";

const vector = (...coords) => new T.Vector3(...coords);
const tau = Math.PI * 2;
// Tubes, luminous sheaths and sparks are batched separately for the whole canopy.
export function filamentTree(palette, emotion, glow) {
  const tree = new T.Group(),
    rng = randomSource(389);
  const tangled = ["焦虑", "愤怒", "惊恐", "讨厌"].includes(emotion),
    low = ["忧伤", "低落"].includes(emotion);
  const crown = emotion === "高兴" ? 1.12 : low ? 0.76 : 1;
  const strands = [],
    aura = [],
    points = [],
    colors = [];
  function strand(path, width, tint, angular = false) {
    const line = angular ? new T.CurvePath() : new T.CatmullRomCurve3(path);
    if (angular)
      for (let i = 1; i < path.length; i++) line.add(new T.LineCurve3(path[i - 1], path[i]));
    const steps = angular ? 40 : Math.max(26, path.length * 4);
    for (const [set, radius] of [
      [strands, width],
      [aura, width * 4.7],
    ]) {
      const geo = new T.TubeGeometry(line, steps, radius, 5, false);
      const attribute = new T.Float32BufferAttribute(
        new Float32Array(geo.attributes.position.count * 3),
        3,
      );
      for (let i = 0; i < attribute.count; i++) attribute.setXYZ(i, tint.r, tint.g, tint.b);
      geo.setAttribute("color", attribute);
      set.push(geo);
    }
    return line;
  }
  function sparks(p, tint, count, spread) {
    for (let i = 0; i < count; i++) {
      points.push(
        p.x + (rng() - 0.5) * spread,
        p.y + (rng() - 0.5) * spread,
        p.z + (rng() - 0.5) * spread,
      );
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  const strandTint = (i) =>
      new T.Color(
        palette[
          i % 3 === 1 && palette.length > 1 ? 1 + (Math.floor(i / 3) % (palette.length - 1)) : 0
        ],
      ),
    white = new T.Color("#fff8e6");
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const tint = strandTint(i)
      .clone()
      .lerp(white, 0.04 + rng() * 0.2);
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const root = 1.3 + rng() * 0.86;
    strand(
      [
        vector(dx * root, 0.1, dz * root),
        vector(dx * 0.83, 0.2, dz * 0.83),
        vector(dx * 0.34, 0.53, dz * 0.34),
        vector(0.08 + Math.cos(a + 1.1) * 0.16, 1.32, Math.sin(a + 1.1) * 0.15),
        vector(-0.06 + dx * 0.17, 1.92, dz * 0.14),
        vector(dx * 0.38, 2.5, dz * 0.3),
        vector(0, 2.97, 0),
      ],
      0.011 + rng() * 0.018,
      tint,
    );
  }
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4,
      r = (1.36 + rng() * 1.22) * crown,
      dx = Math.cos(a),
      dz = Math.sin(a) * 0.84;
    const h = 5.72 - r * 0.84 + rng() * 0.73 - (low ? 0.66 : 0);
    const tint = strandTint(i)
      .clone()
      .lerp(new T.Color(i % 3 === 0 ? "#ffd398" : "#ffe8ff"), rng() * 0.21);
    const elbow = vector(dx * r * 0.57, h - 0.49, dz * r * 0.55);
    const end = vector(dx * r, h, dz * r);
    const b = vector(dx * r * 0.34, 2.5 + rng() * 0.45, dz * r * 0.28);
    const arch = strand(
      [vector(0, 1.69, 0), vector(-0.06, 2.14, 0), b, elbow, end],
      0.011 + rng() * 0.019,
      tint,
      tangled,
    );
    const loop = [arch.getPoint(0.39)];
    for (let n = 0; n <= 12; n++) {
      const t = (n / 12) * tau;
      const radius = (0.63 + 0.47 * Math.sin(t)) * r;
      const spread = Math.cos(t) * 0.56;
      loop.push(
        vector(
          dx * radius + dz * spread,
          h - 0.36 + 0.72 * Math.sin(t + 0.55),
          dz * radius - dx * spread,
        ),
      );
    }
    loop.push(arch.getPoint(0.46));
    if (tangled) {
      const corners = [
        b,
        vector(dx * r * 1.12, h - 0.92, dz * r),
        vector(-dx * 0.43, h + 0.24, dz),
        end,
        b,
      ];
      strand(corners, 0.017, tint, true);
    } else strand(loop, 0.011, tint);
    for (let j = 0; j < 11; j++) {
      const tip = arch.getPoint(0.68 + rng() * 0.32);
      sparks(tip, tint, 7, 0.57);
    }
    const length = low ? 1.5 + rng() : rng() * 1.06;
    if (i % 2 || low) {
      const drop = end.clone().add(vector(dx * 0.22, -length, dz * 0.2));
      strand(
        [end, end.clone().add(vector(dx * 0.21, -length * 0.25, dz * 0.21)), drop],
        0.007,
        tint,
      );
      sparks(drop, white, 8, 0.1);
    }
  }
  for (const [pieces, opacity] of [
    [strands, 0.89],
    [aura, 0.058],
  ]) {
    const mesh = new T.Mesh(
      mergeGeometries(pieces),
      new T.MeshBasicMaterial({
        vertexColors: true,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: pieces === strands ? T.NormalBlending : T.AdditiveBlending,
      }),
    );
    tree.add(mesh);
    pieces.forEach((p) => p.dispose());
  }
  const particles = new T.BufferGeometry();
  particles.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  particles.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  tree.add(
    new T.Points(
      particles,
      new T.PointsMaterial({
        map: glow,
        vertexColors: true,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        size: 0.107,
      }),
    ),
  );
  return tree;
}
