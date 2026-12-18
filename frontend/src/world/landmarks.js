import * as T from "three";
import { sculpture } from "./models";
import { lighthouse } from "./models";

const cream = "#fff0c9",
  gold = "#ffbe51",
  ink = "#2d2453",
  rose = "#fe667b",
  mint = "#4ac2bb";
export function landmark(id) {
  const group = new T.Group();
  const { blob, column, box, add, build } = sculpture(id * 99);
  const loop = [];
  function movable(geo, color, x, y, z) {
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.46,
        flatShading: true,
      }),
    );
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  function flame(x, y, z) {
    const f = movable(new T.OctahedronGeometry(0.115), gold, x, y, z);
    loop.push((t) => {
      f.scale.y = 2 + 0.4 * Math.sin(t * 5 + x * 7);
      f.rotation.z = Math.sin(t * 4 + x) * 0.18;
    });
  }
  function flag(x, h, z) {
    column(cream, x, h / 2, z, 0.027, 0.045, h);
    const f = movable(new T.ConeGeometry(0.22, 0.68, 3), rose, x + 0.31, h - 0.2, z);
    f.rotation.z = -1.57;
    loop.push((t) => {
      f.rotation.y = t;
      f.position.z = z + 0.09 * Math.sin(3 * t);
    });
  }
  if (id === 5) {
    const tower = lighthouse();
    tower.position.set(-0.78, 0.04, -0.6);
    tower.scale.setScalar(1.25);
    group.add(tower);
    column("#57bbcf", 1.1, 0.05, 0.65, 1.22, 1.2, 0.13, 24);
    const ship = sculpture(77);
    ship.column("#885432", 0, 0.16, 0, 0.74, 0.52, 0.32, 7);
    ship.column(cream, 0, 1.03, 0, 0.04, 0.04, 1.71);
    ship.add(new T.ConeGeometry(0.57, 1.26, 3), cream, 0.27, 1, 0, 0.66, 1, 0.41, 0, 0, 0.24);
    ship.add(new T.ConeGeometry(0.57, 1.12, 3), rose, -0.35, 0.91, 0, 0.85, 1, 0.45, 0, 0, -0.36);
    const sail = ship.build();
    sail.position.set(1.1, 0.11, 0.65);
    group.add(sail);
    loop.push((t) => {
      sail.rotation.z = 0.11 * Math.sin(t * 2);
      sail.position.y = 0.13 + 0.052 * Math.cos(t * 2);
    });
  } else if (id === 1) {
    // A hilltop observatory with a slewing brass telescope.
    column("#6782bb", 0, 0.3, 0, 1.74, 1.87, 0.59, 14);
    column(cream, 0, 1, 0, 1.43, 1.5, 1.14, 16);
    column(gold, 0, 1.55, 0, 1.55, 1.55, 0.13, 18);
    column("#31879a", 0, 1.74, 0, 1.39, 1.45, 0.28, 16);
    blob("#58b9c7", 0, 1.9, 0, 1.39, 1.32, 1.39, 2);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      add(
        new T.BoxGeometry(),
        ink,
        Math.sin(a) * 1.47,
        1,
        Math.cos(a) * 1.47,
        0.31,
        0.65,
        0.12,
        0,
        a,
      );
      add(
        new T.BoxGeometry(),
        gold,
        Math.sin(a) * 1.54,
        1,
        Math.cos(a) * 1.54,
        0.2,
        0.48,
        0.06,
        0,
        a,
      );
      blob(gold, Math.cos(a) * 1.29, 2.18, Math.sin(a) * 1.29, 0.095);
    }
    const tube = sculpture(57);
    tube.column(ink, 0, 1.12, 0, 0.32, 0.19, 2.16);
    tube.column(gold, 0, 2.04, 0, 0.4, 0.4, 0.26);
    tube.column("#8beaff", 0, 2.2, 0, 0.31, 0.31, 0.08);
    tube.column(gold, 0, 1.23, 0, 0.32, 0.32, 0.15);
    const lens = tube.build();
    group.add(lens);
    lens.position.y = 2.64;
    loop.push((t) => lens.rotation.set(0.54, 0, -0.97 + 0.18 * Math.cos(t * 0.8)));
    flag(-1.72, 2.82, 0);
  } else if (id === 2) {
    // An outdoor supper beneath a pavilion of lanterns.
    for (const x of [-1.72, 1.72])
      for (const z of [-1.14, 1.14]) {
        column("#ad5944", x, 1.39, z, 0.091, 0.113, 2.78);
        column(gold, x, 2.4, z, 0.15, 0.14, 0.16);
      }
    box("#843b4c", 0, 2.72, 0, 4.14, 0.2, 3.05);
    for (let i = -6; i <= 6; i++)
      for (const s of [-1, 1])
        add(
          new T.BoxGeometry(),
          i % 2 ? "#fb6246" : "#ff9870",
          i * 0.324,
          3.13,
          s * 0.74,
          0.329,
          0.14,
          1.76,
          0.46 * s,
        );
    box("#fec361", 0, 3.54, 0, 4.38, 0.16, 0.18);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.87,
        y = 2.31 + 0.16 * Math.abs(i);
      column(ink, x, 2.64, 1.54, 0.015, 0.015, 0.5);
      const bulb = movable(
        new T.SphereGeometry(0.194, 10, 7),
        i % 2 ? gold : "#ff5550",
        x,
        y,
        1.54,
      );
      bulb.scale.y = 1.28;
      loop.push((t) => {
        bulb.position.x = x + 0.06 * Math.sin(t * 1.6 + i);
        bulb.material.emissiveIntensity = 0.64 + 0.35 * Math.cos(t * 2 + i);
      });
    }
    column("#8e4340", 0, 0.48, 0, 0.23, 0.45, 0.94);
    column("#ea6254", 0, 0.94, 0, 1.32, 1.38, 0.2, 20);
    column(cream, 0, 1.05, 0, 1.29, 1.3, 0.05, 20);
    for (let j = 0; j < 7; j++) {
      const a = j * 0.898,
        x = Math.sin(a),
        z = Math.cos(a);
      column(gold, x * 1.57, 0.34, z * 1.57, 0.19, 0.14, 0.63);
      column(rose, x * 1.57, 0.65, z * 1.57, 0.31, 0.29, 0.1);
      column(mint, x * 0.94, 1.14, z * 0.94, 0.21, 0.14, 0.16);
      blob(cream, x * 0.94, 1.23, z * 0.94, 0.175, 0.105, 0.18);
    }
    column("#5c4159", 0, 1.27, 0, 0.54, 0.39, 0.38);
    column("#fc673b", 0, 1.48, 0, 0.48, 0.46, 0.06);
    for (let i = 0; i < 3; i++) {
      const s = movable(new T.IcosahedronGeometry(0.12, 1), cream, 0, 1.6, 0);
      s.material.transparent = true;
      loop.push((t) => {
        let u = (t * 0.5 + i / 3) % 1;
        s.position.set(Math.sin(t + i) * 0.17, 1.54 + u * 0.87, 0);
        s.material.opacity = 0.68 * (1 - u);
      });
    }
  } else if (id === 3) {
    for (const [x, z, w, h, c] of [
      [-1.33, 0, 1.18, 2.55, "#3b7d9c"],
      [0.1, -0.65, 1.74, 3.79, "#4168a3"],
      [1.3, 0.25, 1.05, 2.15, "#8463ac"],
    ]) {
      box(c, x, h / 2, z, w, h, 1.55);
      box(cream, x, h, z, w + 0.15, 0.15, 1.72);
      for (let j = 0; j < 3; j++)
        for (let y = 0.61; y < h - 0.2; y += 0.52) {
          box(
            (j + Math.round(y * 2)) % 3 ? gold : "#8de7ff",
            x + (j - 1) * w * 0.29,
            y,
            z + 0.785,
            w * 0.19,
            0.29,
            0.035,
          );
          box(cream, x - w / 2, y, z + (j - 1) * 0.43, 0.045, 0.25, 0.23);
        }
    }
    box(ink, -0.08, 0.69, 0.99, 1.34, 1.36, 0.75);
    box(mint, -0.08, 1.42, 0.99, 1.61, 0.16, 1);
    for (let i = -1; i < 2; i += 2) box("#ffb465", -0.08 + i * 0.22, 0.57, 1.38, 0.36, 1.14, 0.04);
    flag(0.29, 4.89, -0.8);
    const star = movable(new T.OctahedronGeometry(0.42), gold, -1.38, 3.38, 0);
    loop.push((t) => {
      star.rotation.y = t;
      star.position.y = 3.4 + 0.17 * Math.sin(2 * t);
    });
  } else {
    for (let i = 0; i < 3; i++) {
      const r = 1.83 - i * 0.42,
        y = i * 0.94;
      column(i === 1 ? "#ff96b6" : "#ffb1cd", 0, y + 0.56, 0, r, r, 0.94, 32);
      column(cream, 0, y + 0.98, 0, r + 0.04, r + 0.04, 0.2, 32);
      column("#f66382", 0, y + 0.22, 0, r + 0.03, r + 0.03, 0.12, 32);
      for (let j = 0; j < 20; j++) {
        const a = j * 0.31416,
          x = Math.cos(a) * (r - 0.03),
          z = Math.sin(a) * (r - 0.03);
        blob(cream, x, y + 0.94, z, 0.146, 0.18 + 0.07 * (j % 3), 0.146);
        if (j % 2 === 0) {
          blob("#e43556", x * 0.89, y + 1.2, z * 0.89, 0.16, 0.21, 0.16);
          blob("#53b886", x * 0.89, y + 1.39, z * 0.89, 0.09, 0.055, 0.09);
        }
      }
    }
    for (const x of [-0.42, 0, 0.42]) {
      column(x === 0 ? gold : mint, x, 3.36, 0, 0.071, 0.072, 0.85);
      flame(x, 3.94, 0);
    }
    box("#663449", 0, 0.59, 1.82, 0.89, 1.12, 0.16);
    for (let j = -3; j <= 3; j++)
      box(j % 2 ? rose : cream, j * 0.22, 1.25, 1.94, 0.225, 0.18, 0.57);
  }
  group.add(build());
  group.rotation.y = id % 2 ? 0.25 : -0.2;
  return { group, tick: (t) => loop.forEach((f) => f(t)) };
}

// Joint pivots sit at the shoulders and hips. The scarf trails the direction of travel.
export function traveller() {
  const group = new T.Group(),
    body = new T.Group(),
    s = sculpture(26);
  s.column("#5897bd", 0, 0.54, 0, 0.16, 0.21, 0.41);
  s.blob("#ffc7a3", 0, 0.965, 0, 0.227, 0.233, 0.22, 1);
  s.blob(ink, 0, 1.05, -0.067, 0.249, 0.23, 0.202);
  s.column("#f35748", 0, 0.755, 0, 0.226, 0.198, 0.124);
  s.blob(gold, 0, 1.17, 0, 0.27, 0.174, 0.25);
  s.blob(cream, 0, 1.32, 0, 0.085);
  s.box("#a75b42", 0, 0.56, -0.196, 0.34, 0.32, 0.21);
  for (const x of [-0.085, 0.085]) s.blob(ink, x, 0.967, 0.205, 0.025, 0.042, 0.025);
  group.add(body);
  body.add(s.build());
  const parts = [];
  for (const side of [-1, 1])
    for (const arm of [true, false]) {
      const limb = sculpture(14);
      limb.column(arm ? "#69c3d6" : ink, 0, -0.132, 0, 0.065, 0.073, 0.26);
      limb.blob(arm ? "#ffd9b9" : "#734239", 0, -0.282, 0.025, 0.084, 0.07, arm ? 0.08 : 0.124);
      const joint = limb.build();
      joint.position.set(side * (arm ? 0.22 : 0.104), arm ? 0.706 : 0.366, 0);
      parts.push({ joint, dir: side * (arm ? 1 : -1) });
      body.add(joint);
    }
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.3, 16),
    new T.MeshBasicMaterial({ color: 0x140f35, transparent: true, opacity: 0.49 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(shadow);
  return {
    group,
    tick(t, moving) {
      for (const { joint, dir } of parts)
        joint.rotation.x = dir * Math.sin(t * 10) * (moving ? 0.62 : 0.045);
      body.position.y = moving ? 0.07 * Math.abs(Math.sin(t * 10)) : 0.016 * Math.sin(t * 2.3);
    },
  };
}
