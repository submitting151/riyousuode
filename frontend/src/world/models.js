import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { randomSource } from "./sky";

const tau = Math.PI * 2;
// Bake each miniature into one vertex-coloured mesh to keep mobile draw calls low.
function sculpture(seed) {
  const random = randomSource(seed);
  const pieces = [];
  function add(geometry, color, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry !== g) geometry.dispose();
    g.deleteAttribute("uv");
    g.scale(sx, sy, sz);
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
    const tint = new T.Color(color);
    const colors = [];
    for (let i = 0; i < g.attributes.position.count; i += 3) {
      const light = 0.86 + 0.23 * random();
      for (let j = 0; j < 3; j++) colors.push(tint.r * light, tint.g * light, tint.b * light);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    pieces.push(g);
  }
  function blob(color, x, y, z, r, h = r, d = r, detail = 0) {
    add(
      new T.DodecahedronGeometry(1, detail),
      color,
      x,
      y,
      z,
      r,
      h,
      d,
      random() * 0.3,
      random() * 2,
    );
  }
  function box(color, x, y, z, w, h, d, angle = 0) {
    add(new T.BoxGeometry(), color, x, y, z, w, h, d, 0, 0, angle);
  }
  function column(color, x, y, z, top, bottom, height, n = 10, angle = 0) {
    add(new T.CylinderGeometry(top, bottom, height, n), color, x, y, z, 1, 1, 1, 0, 0, angle);
  }
  function build() {
    const geo = mergeGeometries(pieces);
    pieces.forEach((g) => g.dispose());
    return new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88 }),
    );
  }
  return { random, blob, box, column, build };
}

export function terrain(index) {
  const { random, blob, column, build } = sculpture(71 + index);
  const radius = index === 0 ? 3.45 : 2.13;
  const grass = ["#56b7a6", "#74c5ab", "#b9ca78"][index];
  const rim = ["#308f90", "#51a598", "#8eb677"][index];
  const rock = ["#4a4b85", "#5e5c9b", "#716095", "#42456e", "#9672a1", "#596397"];
  column("#464375", 0, -radius * 0.39, 0, radius * 0.95, radius * 0.38, radius * 0.68, 12);
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28;
    const r = radius * (0.7 + random() * 0.085);
    const length = radius * (0.31 + random() * 0.25);
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    blob(rock[i % rock.length], x, -length * 0.68 - 0.25, z, radius * 0.26, length, radius * 0.26);
    column(rock[(i + 2) % 6], x * 0.8, -length - 0.16, z * 0.8, radius * 0.26, 0, length * 1.15, 5);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14;
    const r = radius * random() * 0.55;
    const size = radius * (0.4 + random() * 0.43);
    column(rock[i % 5], Math.cos(a) * r, -size, Math.sin(a) * r, radius * 0.36, 0.045, size, 6);
  }
  column(rim, 0, -0.22, 0, radius * 0.96, radius, 0.33, 20);
  column(grass, 0, -0.065, 0, radius * 0.94, radius * 0.97, 0.17, 22);
  for (let i = 0; i < 45; i++) {
    const a = (i * tau) / 45,
      r = radius * (0.86 + 0.075 * random());
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const s = 0.18 + random() * 0.25;
    blob(i % 3 === 0 ? rim : grass, x, -0.085, z, s, s * 0.62, s);
    if (i % 3 === 0) {
      const tail = 2 + Math.floor(random() * 6);
      for (let j = 0; j < tail; j++)
        blob(
          j % 2 ? rim : "#55c5ad",
          x * 1.066,
          -0.23 - 0.13 * j,
          z * 1.066,
          0.095 - j * 0.007,
          0.145,
          0.1,
        );
    }
  }
  for (let i = 0; i < 105; i++) {
    const a = random() * tau,
      r = radius * (0.57 + random() * 0.33);
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (z > 0 && Math.abs(x) < 0.52) continue;
    const size = 0.035 + random() * 0.052;
    blob(
      ["#fff3a8", "#fff3e2", "#fd939f", "#ffb855"][i % 4],
      x,
      0.08 + random() * 0.11,
      z,
      size,
      size,
      size,
    );
  }
  for (let i = 0; i < 7; i++) {
    const z = i * radius * 0.12;
    blob("#f6d8b5", Math.sin(i) * 0.09, 0.032, z, 0.32, 0.044, 0.135);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    const r = radius * 0.76;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (z > 0 && Math.abs(x) < 0.6) continue;
    const s = (z > 0 ? 0.14 : 0.32) + random() * 0.16;
    blob(i % 2 ? "#3c9993" : "#86d69a", x, 0.11, z, s, s * 0.86, s);
    if (z < 0.65) {
      const h = (0.58 + random() * 0.64) * (index === 0 ? 1.17 : 1);
      column("#824f60", x, h * 0.3, z, 0.05, 0.09, h * 0.58, 6);
      column("#247982", x, h * 0.64, z, 0, h * 0.33, h * 0.79, 7);
      column("#40a18c", x, h * 0.9, z, 0, h * 0.26, h * 0.69, 7);
      column("#6cc398", x, h * 1.1, z, 0, h * 0.18, h * 0.5, 7);
    }
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = side * (0.49 + 0.18 * j);
      const z = radius * (0.25 + 0.23 * j);
      column("#83516b", x, 0.17, z, 0.033, 0.048, 0.35, 6);
      blob("#ffe391", x, 0.38, z, 0.086, 0.112, 0.086);
    }
  }
  return build();
}

export function tree(color, seed) {
  const { column, blob, random, build } = sculpture(seed);
  column("#784d62", 0, 0.56, 0, 0.108, 0.23, 1.17, 8, -0.09);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    const x = Math.cos(a),
      z = Math.sin(a);
    column("#815869", x * 0.21, 0.095, z * 0.21, 0.1, 0.14, 0.52, 6, x * 0.95);
    column("#905765", x * 0.28, 1.11, z * 0.24, 0.055, 0.105, 0.95, 6, -x * 0.8);
    blob(color, x * 0.56, 1.48 + random() * 0.36, z * 0.44, 0.62, 0.58, 0.59, 1);
  }
  blob(color, 0, 2.03, 0, 0.78, 0.76, 0.7, 1);
  for (let i = 0; i < 39; i++) {
    const a = random() * tau,
      h = random() * 1.16;
    const r = 0.88 - h * 0.3;
    const tint = new T.Color(color).lerp(new T.Color("#ffead6"), random() * 0.38);
    blob(tint, Math.cos(a) * r, 1.25 + h, Math.sin(a) * r, 0.25, 0.26, 0.23);
  }
  return build();
}

export function lighthouse() {
  const { column, box, build } = sculpture(27);
  for (let i = 0; i < 4; i++) {
    column(
      i % 2 ? "#ec695a" : "#fff2d1",
      0,
      0.29 + i * 0.54,
      0,
      0.51 - 0.055 * (i + 1),
      0.51 - 0.055 * i,
      0.55,
      14,
    );
  }
  column("#45466e", 0, 2.22, 0, 0.55, 0.43, 0.14, 16);
  column("#fff2ad", 0, 2.54, 0, 0.31, 0.31, 0.54, 12);
  for (let i = 0; i < 6; i++) {
    column(
      "#6d4957",
      Math.cos((i * tau) / 6) * 0.31,
      2.52,
      Math.sin((i * tau) / 6) * 0.31,
      0.027,
      0.027,
      0.56,
      5,
    );
  }
  column("#ce4754", 0, 2.98, 0, 0.05, 0.53, 0.43, 12);
  column("#ffe399", 0, 3.25, 0, 0.025, 0.041, 0.32, 6);
  box("#624157", 0, 0.29, 0.485, 0.27, 0.52, 0.059);
  box("#ffd590", 0, 1.35, 0.389, 0.16, 0.24, 0.034);
  return build();
}
export function windmill() {
  const { column, box, build } = sculpture(53);
  column("#ffe3bb", 0, 0.87, 0, 0.45, 0.77, 1.76, 10);
  column("#b35262", 0, 2.01, 0, 0.12, 0.78, 0.66, 10);
  column("#eb7b60", 0, 2.33, 0, 0, 0.22, 0.4, 8);
  box("#7b4854", 0, 0.35, 0.716, 0.35, 0.68, 0.08);
  box("#ffd97c", 0.42, 0.84, 0.46, 0.23, 0.3, 0.15);
  return build();
}
export function blades() {
  const { blob, box, build } = sculpture(31);
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4;
    box("#7b4653", -Math.sin(a) * 0.76, Math.cos(a) * 0.76, 0, 0.075, 1.52, 0.07, a);
    box(
      "#fff2c9",
      -Math.sin(a) * 0.94 + Math.cos(a) * 0.135,
      Math.cos(a) * 0.94 + Math.sin(a) * 0.135,
      0,
      0.25,
      1.04,
      0.048,
      a,
    );
  }
  blob("#ffc16a", 0, 0, 0.1, 0.165);
  return build();
}
