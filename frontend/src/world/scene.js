import { landmark, traveller } from "./landmarks";
import { edge, tints } from "./atlas";
const vec = (...p) => new T.Vector3(...p);
const ease = (t) => t * t * (3 - 2 * t);
const clamp = T.MathUtils.clamp;
function ball(colors, size) {
  const g = new T.SphereGeometry(size, 24, 16);
  const palette = colors.map((c) => new T.Color(c));
  const data = [];
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const u = (a.getX(i) * 0.44 - a.getY(i) * 0.89) / size;
    const tint = palette[0].clone();
    for (let j = 1; j < palette.length; j++) {
      const start = 0.03 + ((j - 1) * 0.99) / (palette.length - 1);
      tint.lerp(palette[j], ease(clamp((u - start + 0.06) * 3.5, 0, 1)));
    }
    data.push(tint.r, tint.g, tint.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(data, 3));
  return new T.Mesh(
    g,
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 62, specular: 0xfff2ef }),
  );
}
import * as T from "three";
import { lighthouse, terrain } from "./models";
import { fallingLight, formLand } from "./formation";
import { filamentTree } from "./filaments";
import { paintSky, randomSource } from "./sky";

const tau = Math.PI * 2;
function release(root) {
  const materials = new Set();
  root.traverse((m) => {
    m.geometry?.dispose();
    if (m.material) materials.add(m.material);
  });
  materials.forEach((m) => m.dispose());
}
function haloTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.23, "#ffffff91");
  grad.addColorStop(0.55, "#ffffff29");
  grad.addColorStop(1, "#ffffff00");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}
export function mountScene(root, select, onUnavailable, arrived) {
  const sky = document.createElement("canvas");
  sky.className = "world-sky";
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  root.prepend(sky, canvas);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 140);
  scene.add(new T.HemisphereLight("#fff4ee", "#b28bbf", 1.87));
  const sun = new T.DirectionalLight("#fff1ca", 2.18);
  sun.position.set(-5, 10, 5);
  const rim = new T.DirectionalLight("#ffacc4", 2.2);
  rim.position.set(4, 3, -6);
  scene.add(sun, rim);
  const random = randomSource(64);
  const glow = haloTexture();
  function light(parent, color, x, y, z, size, opacity = 0.6) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        color,
        map: glow,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    parent.add(sprite);
    return sprite;
  }
  function place(parent, item, x, y, z, target) {
    item.position.set(x, y, z);
    if (target) item.userData.target = target;
    parent.add(item);
    return item;
  }

  const island = place(scene, new T.Group(), 0, 0, 0, "island:0");
  const ground = place(island, terrain(), 0, 0, 0, "ground:0");
  ground.scale.y = 0.78;
  const beacon = place(island, lighthouse(), -2.29, 0.06, 0.05, "beacon");
  beacon.scale.setScalar(0.53);
  beacon.rotation.y = 0.48;
  const lantern = light(beacon, "#ffb843", 0, 2.55, 0.45, 3.6, 1);
  const streams = fallingLight(glow);
  island.add(streams);
  const crystals = place(island, new T.Group(), 0, 0, 0, "crystals");
  for (let j = 0; j < 26; j++) {
    const a = (j * 2.4) % tau,
      r = 2.5 + random() * 0.82;
    if (Math.sin(a) > 0.87 || Math.cos(a) < -0.9) continue;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const gem = place(
      crystals,
      new T.Mesh(
        new T.OctahedronGeometry(0.13),
        new T.MeshStandardMaterial({
          color: "#a5e3ff",
          emissive: j % 2 ? "#745ad7" : "#167cb7",
          flatShading: true,
        }),
      ),
      x,
      0.24,
      z,
    );
    gem.scale.y = 1.7 + random() * 3.1 + (x > 1.9 ? 3 : 0);
    gem.rotation.z = random() - 0.5;
    light(crystals, "#67ccff", x, 0.34, z, 0.8, 0.6);
  }
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      r = 3.24 + random() * 1.14;
    const rock = place(
      island,
      new T.Mesh(
        new T.OctahedronGeometry(0.04 + random() * 0.13),
        new T.MeshStandardMaterial({ color: "#453a82" }),
      ),
      Math.cos(a) * r,
      -random() * 1.76 - 0.57,
      Math.sin(a) * r,
    );
    rock.scale.y = 1.65;
    rock.rotation.z = random() * 0.5;
  }
  for (let j = 0; j < 6; j++) {
    const side = j % 2 ? 1 : -1;
    light(
      island,
      "#ffd186",
      side * (0.49 + 0.18 * Math.floor(j / 2)),
      0.4,
      3.45 * (0.25 + 0.23 * Math.floor(j / 2)),
      0.55,
      0.98,
    );
  }
  const heart = place(island, new T.Group(), 0, 1.12, 1.68, "core");
  const heartLight = light(heart, "#ffb643", 0, 0, 0, 3.1, 0.77);
  const rings = place(heart, new T.Group(), 0, 0, 0);
  for (let i = 0; i < 2; i++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(0.67 + i * 0.12, 0.012, 5, 72),
      new T.MeshBasicMaterial({ color: "#ffdda0" }),
    );
    ring.rotation.set(0.9 + i * 0.31, 0.24, i * 1.8 + 0.35);
    rings.add(ring);
  }
  const dots = [];
  for (let i = 0; i < 2100; i++)
    dots.push((random() - 0.5) * 59, (random() - 0.5) * 31, (random() - 0.5) * 42);
  const dust = place(
    scene,
    new T.Points(
      new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(dots, 3)),
      new T.PointsMaterial({
        size: 0.137,
        map: glow,
        color: "#ffeac1",
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
    0,
    0,
    0,
  );
  const regions = [island],
    landmarks = [],
    fields = [ground],
    halos = [];
  for (let i = 1; i <= 4; i++) {
    const reg = place(scene, new T.Group(), 0, 0, 0, "island:" + i);
    regions.push(reg);
    const field = place(reg, ground.clone(), 0, 0, 0, "ground:" + i);
    field.material = ground.material.clone();
    fields.push(field);
    const model = landmark(i);
    landmarks.push(model);
    place(reg, model.group, 0, 0.03, -0.39, "land:" + i);
    halos.push(light(reg, tints[i], 0, 1.2, -1.46, 10, 0.68));
  }
  const avatar = traveller(),
    actor = place(scene, avatar.group, 1, 0.14, 2.18, "walk");
  const crown = light(island, "#c9a2ff", 0, 3.9, -0.12, 7.3, 0.52);
  const baseLight = scene.children.find((c) => c.isHemisphereLight);
  const bridges = new T.Group();
  scene.add(bridges);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const keys = new Set();
  const aim = vec(),
    viewAxis = vec();
  let width = 0,
    height = 0,
    narrow = false,
    tree,
    orb,
    state,
    frame,
    last = 0,
    time = 0,
    treeKey = "",
    heartKey = "",
    roadKey = "";
  let focus = -1,
    located = 0,
    flight,
    goal = null,
    yaw = 0,
    pitch = 0.42,
    zoom = 1,
    follow = false,
    drag;
  let roads = {},
    runners = [],
    beads = [],
    pins = [];
  function syncIslands(forms) {
    let changed = false;
    while (regions.length > forms.length + 5) {
      const old = regions.pop();
      scene.remove(old);
      release(old);
      changed = true;
    }
    forms.forEach((form, n) => {
      const i = n + 5,
        key = JSON.stringify(form);
      if (regions[i]?.userData.key === key) return;
      const reg = regions[i] ?? place(scene, new T.Group(), 0, 0, 0, "island:" + i);
      if (!regions[i]) {
        regions.push(reg);
        changed = true;
      }
      release(reg);
      reg.clear();
      const model = formLand(form, glow);
      reg.userData.key = key;
      reg.userData.tick = model.tick;
      place(reg, model.group, 0, 0, 0, "ground:" + i);
    });
    pins = [...root.querySelectorAll("[data-pin]")];
    if (changed) {
      if (located >= regions.length || focus >= regions.length || flight?.to >= regions.length) {
        flight = null;
        located = 0;
        focus = -1;
        goal = null;
        actor.position.copy(rest(0));
        arrived(-1);
      }
      positionRegions();
      roadKey = "";
    }
  }
  function positionRegions() {
    const coords = narrow
      ? [
          [0, 0, 0],
          [-5.55, 6.7, -10],
          [5.6, 7.25, -8],
          [-5, -5, 7],
          [5, -5.65, 5.7],
        ]
      : [
          [0, 0, 0],
          [-12.35, 3.55, -7.5],
          [12.1, 4.22, -6.15],
          [-10.75, -1.18, 6.7],
          [10.9, -2.16, 5.44],
        ];
    regions.forEach((reg, i) => {
      const extra = i - 5;
      const side = extra % 2 ? 1 : -1;
      const custom =
        extra === 0
          ? [0, narrow ? 8.2 : 4.9, -11.5]
          : extra === 1
            ? [0, narrow ? -6.7 : -2.3, 7.3]
            : narrow
              ? [side * 5.8, 1 - Math.floor((extra - 2) / 2) * 7, 1 + Math.floor(extra / 2) * 3]
              : [side * (14 + Math.floor((extra - 2) / 2) * 6), 0.6, 1.7];
      reg.position.set(...(coords[i] || custom));
      reg.scale.setScalar(i ? (narrow ? 0.66 : i > 2 ? 0.77 : 0.88) : 1);
    });
  }
  // Endpoints are on the coast. Arc length sampling keeps all ten slots evenly spaced on bends.
  function path(a, b) {
    const p = regions[a].position,
      q = regions[b].position;
    const dir = q.clone().sub(p).setY(0).normalize();
    const coast = narrow && !a ? vec(Math.sign(dir.x) * 0.9, 0, Math.sign(dir.z) * 0.45) : dir;
    const begin = p.clone().addScaledVector(coast, 3.02 * regions[a].scale.x);
    const end = q.clone().addScaledVector(dir, -3.02 * regions[b].scale.x);
    const normal = vec(-dir.z, 0, dir.x);
    const turn = a
      ? a + b === 5
        ? 7.9
        : 2.7
      : (b % 2 ? 1 : -1) * (b > 2 ? -1 : 1) * (narrow ? -2.65 : 2.9);
    const at = (u, k, h) =>
      begin
        .clone()
        .lerp(end, u)
        .addScaledVector(normal, turn * k)
        .add(vec(0, h + 0.1, 0));
    return new T.CatmullRomCurve3([
      at(0, 0, 0),
      at(0.27, 1, a ? 1.4 : 0.42),
      at(0.55, a && a + b === 5 ? 1 : 0.55, a ? 2.8 : -0.45),
      at(0.8, -0.49, a ? 1.6 : -0.32),
      at(1, 0, 0),
    ]);
  }
  function refreshRoads() {
    if (!state || !width) return;
    const signature = JSON.stringify([narrow, state.roads, state.active]);
    if (signature === roadKey) return;
    roadKey = signature;
    release(bridges);
    bridges.clear();
    roads = {};
    beads = [];
    runners = [];
    for (const [k, data] of Object.entries(state.roads)) {
      const [a, b] = k.split("-").map(Number);

      const curve = (roads[k] = path(a, b));
      const group = place(bridges, new T.Group(), 0, 0, 0, "road:" + k);
      const color = data.tint;
      const selected = k === state.active;
      const strip = (g, c, opacity) => {
        const mesh = new T.Mesh(
          g,
          new T.MeshBasicMaterial({
            color: c,
            transparent: true,
            opacity,
            side: T.DoubleSide,
            depthWrite: false,
          }),
        );
        group.add(mesh);
      };
      const xyz = [],
        faces = [];
      for (let i = 0; i <= 96; i++) {
        const p = curve.getPointAt(i / 96),
          d = curve.getTangentAt(i / 96);
        const across = vec(-d.z, 0, d.x).normalize();
        for (const f of [-1, 1])
          xyz.push(
            ...p
              .clone()
              .addScaledVector(across, f * 0.39)
              .toArray(),
          );
        const n = i * 2;
        if (i) faces.push(n - 2, n - 1, n, n, n - 1, n + 1);
      }
      const deck = new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(xyz, 3),
      );
      deck.setIndex(faces);
      strip(deck, color, selected ? 0.6 : 0.29);
      for (const f of [-1, 1]) {
        const pts = Array.from({ length: 97 }, (_, i) =>
          vec(...xyz.slice(i * 6 + (f > 0 ? 3 : 0), i * 6 + (f > 0 ? 6 : 3))),
        );
        strip(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 96, 0.032, 5), color, 0.95);
      }
      strip(new T.TubeGeometry(curve, 96, 0.041, 5), "#ffefbd", selected ? 0.87 : 0.53);
      runners.push({ curve, glint: light(group, color, 0, 0, 0, 1.73, 0.94) });
      for (let j = 0; j < 10; j++) {
        const record = data.items[j],
          p = curve.getPointAt((j + 0.5) / 10);
        const obj = record
          ? ball(record.colors, 0.228)
          : new T.Mesh(
              new T.OctahedronGeometry(0.105),
              new T.MeshBasicMaterial({ color: "#fff6df" }),
            );
        place(
          group,
          obj,
          p.x,
          p.y + 0.28,
          p.z,
          record ? "ball:" + k + ":" + record.id : "empty:" + k,
        );
        if (record) light(obj, record.colors[0], 0, 0, 0, 1.3, 0.78);
        beads.push({ obj, y: obj.position.y, j });
      }
    }
  }
  function update(next) {
    const change = state?.phase !== next.phase || state?.emotion !== next.emotion;
    syncIslands(next.forms);
    if (!!state?.harbour !== next.harbour) {
      const old = landmarks[0].group;
      regions[1].remove(old);
      release(old);
      landmarks[0] = landmark(next.harbour ? 5 : 1);
      place(regions[1], landmarks[0].group, 0, 0.03, -0.39, "land:1");
    }
    state = next;
    if (change && width) paintSky(sky, width, height, state.phase, state.emotion);
    const dark = state.phase === "dusk",
      warm = state.phase === "warm";
    sun.intensity = dark ? 0.98 : warm ? 2.78 : 1.88;
    rim.intensity = dark ? 1.25 : 2.18;
    baseLight.intensity = dark ? 1.12 : 1.83;
    baseLight.color.set(warm ? "#ffe9c6" : "#d9e4ff");
    beacon.visible = state.beacon;

    crystals.visible = state.crystals;
    const key = state.emotion + state.colors.join();
    if (key !== treeKey) {
      treeKey = key;
      if (tree) {
        island.remove(tree);
        release(tree);
      }
      tree = place(island, filamentTree(state.colors, state.emotion, glow), 0, 0.04, -0.12, "mood");
      crown.material.color.set(state.colors[0]);
    }
    if (heartKey !== state.heart.join()) {
      heartKey = state.heart.join();
      if (orb) {
        heart.remove(orb);
        release(orb);
      }
      orb = place(heart, ball(state.heart, 0.53), 0, 0, 0);
      heartLight.material.color.set(state.heart[0]);
    }
    fields.forEach((field, i) => {
      const colors = i ? state.palettes[i] : state.colors;
      const main = new T.Color(colors[0]);
      const mix = main.clone();
      colors.slice(1).forEach((c) => mix.lerp(new T.Color(c), 0.21));
      field.material.color.set(dark ? "#bec3e1" : warm ? "#ffe6b6" : "#f4f2ff").lerp(mix, 0.32);
      field.material.emissive.copy(mix).multiplyScalar(0.072);
      if (i) halos[i - 1].material.color.copy(main);
    });
    refreshRoads();
    render();
  }
  function resize() {
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height) return;
    const local = regions[located].worldToLocal(actor.position.clone());
    narrow = width / height < 0.98;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    positionRegions();
    if (!flight) actor.position.copy(regions[located].localToWorld(local));
    else if (flight.curve) {
      const { from, to } = flight;
      flight.curve = path(Math.min(from, to), Math.max(from, to));
      flight.initial = rest(from);
    }
    pins = [...root.querySelectorAll("[data-pin]")];
    goal = null;
    paintSky(sky, width, height, state?.phase || "night", state?.emotion);
    refreshRoads();
    render();
  }
  const rest = (i) =>
    regions[i].position.clone().add(vec(0.64, 0.16, 2.16).multiplyScalar(regions[i].scale.x));
  function shore(from, to, reg, u) {
    const a = from.clone().sub(reg.position),
      b = to.clone().sub(reg.position);
    const angle = Math.atan2(a.x, a.z),
      delta = Math.atan2(b.x, b.z) - angle;
    const turn = angle + u * Math.atan2(Math.sin(delta), Math.cos(delta));
    const radius = T.MathUtils.lerp(a.setY(0).length(), b.setY(0).length(), u);
    return vec(
      reg.position.x + radius * Math.sin(turn),
      T.MathUtils.lerp(from.y, to.y, u),
      reg.position.z + radius * Math.cos(turn),
    );
  }
  function walkTo(p) {
    const r = regions[located],
      d = p.clone().sub(r.position).setY(0);
    d.clampLength(0, r.scale.x * 2.95);
    if (d.length() < r.scale.x * (located ? 1.95 : 0.64))
      d.setLength(r.scale.x * (located ? 1.95 : 0.64));
    goal = r.position
      .clone()
      .add(d)
      .add(vec(0, 0.15, 0));
  }
  function navigate(to, connected = false) {
    if (flight) return;
    follow = false;
    goal = null;
    keys.clear();
    const from = located;
    const k = edge(from, to);
    const curve =
      connected && to >= 0 && from !== to
        ? roads[k] || path(Math.min(from, to), Math.max(from, to))
        : null;
    flight = {
      to,
      from,
      curve,
      start: performance.now(),
      ms: reduce.matches ? 0 : to < 0 || !curve ? 850 : 3300,
      initial: actor.position.clone(),
      eye: camera.position.clone(),
      aim: aim.clone(),
    };
    zoom = 1;
    yaw = 0;
    pitch = 0.42;
    if (!flight.ms) render();
  }
  function render(dt = 0) {
    if (!width || !state) return;
    const now = performance.now();
    let moving = false,
      done = false;
    const id = flight ? flight.to : focus;
    const global = id === -1;
    const span = global
      ? Math.max(
          narrow ? 29.5 : regions.length > 5 ? 26.5 : 23.7,
          (narrow ? 17.6 : 35.7) / camera.aspect,
        ) *
        (1 + Math.ceil(Math.max(0, regions.length - 9) / 2) * 0.33)
      : Math.max(follow ? 6.3 : 11.1, (follow ? 4.8 : 9.1) / camera.aspect) * regions[id].scale.x;
    const dist = span / (2 * Math.tan((17 * Math.PI) / 180)) / zoom;
    if (!flight && focus >= 0) {
      const x =
        Number(keys.has("d") || keys.has("arrowright")) -
        Number(keys.has("a") || keys.has("arrowleft"));
      const z =
        Number(keys.has("s") || keys.has("arrowdown")) -
        Number(keys.has("w") || keys.has("arrowup"));
      if (x || z)
        walkTo(
          actor.position.clone().add(
            vec(x, 0, z)
              .normalize()
              .multiplyScalar(0.18)
              .applyAxisAngle(vec(0, 1, 0), yaw),
          ),
        );
      if (goal) {
        const d = goal.clone().sub(actor.position);
        if (d.length() < 0.01) goal = null;
        else {
          moving = true;
          actor.rotation.y = Math.atan2(d.x, d.z);
          const reg = regions[located];
          if (located) {
            const from = actor.position.clone().sub(reg.position),
              to = goal.clone().sub(reg.position);
            const arc = from.angleTo(to) * reg.scale.x * 2.5;
            actor.position.copy(
              shore(
                actor.position,
                goal,
                reg,
                Math.min(1, (dt * 2.62) / Math.max(arc, d.length())),
              ),
            );
          } else actor.position.add(d.clampLength(0, dt * 2.62));
        }
      }
    }
    const center = global
      ? vec(0, 0.89, 0)
      : follow
        ? actor.position.clone().add(vec(0, 0.75, 0))
        : regions[id].position.clone().add(vec(0, (id ? 0.99 : 1.31) * regions[id].scale.x, 0));
    // Fade any landmark between the camera and the traveller, retaining its silhouette.
    for (const [i, item] of landmarks.entries()) {
      const offset = actor.position.clone().sub(regions[i + 1].position);
      const behind =
        id === i + 1 &&
        !flight &&
        Math.abs(Math.sin(pitch)) < Math.sin(1.06) &&
        (offset.x * Math.sin(yaw) + offset.z * Math.cos(yaw)) * Math.sign(Math.cos(pitch)) < -0.45;
      if (item.faded !== behind) {
        item.group.traverse((obj) => {
          if (!obj.isMesh) return;
          const mat = obj.material;
          if (!mat.userData.base)
            mat.userData.base = { opacity: mat.opacity, transparent: mat.transparent };
          mat.transparent = behind || mat.userData.base.transparent;
          mat.opacity = behind ? 0.23 : mat.userData.base.opacity;
          mat.depthWrite = !behind;
        });
        item.faded = behind;
      }
    }
    viewAxis.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const eye = center.clone().addScaledVector(viewAxis, dist);
    aim.copy(center);
    camera.position.copy(eye);
    if (flight) {
      const f = flight,
        u = f.ms ? clamp((now - f.start) / f.ms, 0, 1) : 1;
      const prev = actor.position.clone();
      if (f.curve) {
        const progress = ease(clamp((u - 0.13) / 0.69, 0, 1));
        const p = f.curve.getPointAt(f.from < id ? progress : 1 - progress);
        p.y += 0.065;
        actor.position.copy(
          u < 0.13
            ? shore(f.initial, p, regions[f.from], ease(u / 0.13))
            : u > 0.82
              ? shore(p, rest(id), regions[id], ease((u - 0.82) / 0.18))
              : p,
        );
        const d = actor.position.clone().sub(prev);
        if (d.length() > 0.0001) actor.rotation.y = Math.atan2(d.x, d.z);
        moving = true;
        const fly = actor.position.clone().add(vec(0, 0.55, 0));
        const a = ease(clamp(u * 4, 0, 1)),
          b = ease(clamp((u - 0.72) / 0.28, 0, 1));
        aim.copy(f.aim).lerp(fly, a).lerp(center, b);
        camera.position
          .copy(f.eye)
          .lerp(fly.add(vec(0, 4.9, 9.2)), a)
          .lerp(eye, b);
      } else {
        aim.lerp(f.aim, 1 - ease(u));
        camera.position.lerp(f.eye, 1 - ease(u));
      }
      if (u === 1) {
        if (!global) {
          located = id;
          actor.position.copy(rest(id));
          actor.rotation.y = 0;
        }
        focus = id;
        flight = null;
        done = true;
      }
    }
    actor.scale.setScalar(global && !flight ? 1.32 : regions[located].scale.x);
    avatar.tick(time, moving);
    // The analytic tangent stays defined at both poles and on the inverted half of the orbit.
    camera.up.set(
      -Math.sin(yaw) * Math.sin(pitch),
      Math.cos(pitch),
      -Math.cos(yaw) * Math.sin(pitch),
    );
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    streams.rotation.y = time * 0.039;
    streams.children[0].material.opacity = 0.46 + 0.12 * Math.cos(time * 1.4);
    for (let i = 5; i < regions.length; i++) regions[i].userData.tick(time);
    actor.visible = located < 5 || !!state.forms[located - 5]?.growth || !!flight;
    rings.rotation.y = time * 0.51;
    heart.position.y = 1.16 + 0.088 * Math.sin(time * 1.7);
    dust.rotation.y = time * 0.009;
    tree.rotation.y = Math.sin(time * 0.39) * 0.095;
    lantern.material.opacity = 0.82 + 0.17 * Math.sin(time * 2.6);
    crystals.rotation.y = Math.sin(time * 0.4) * 0.02;
    landmarks.forEach((item) => item.tick(time));
    runners.forEach(({ curve, glint }, i) =>
      glint.position.copy(curve.getPointAt((time * 0.14 + 0.21 * i) % 1)),
    );
    beads.forEach(({ obj, y, j }) => {
      obj.position.y = y + 0.08 * Math.sin(time * 1.85 + j);
    });
    for (const el of pins) {
      const i = Number(el.dataset.pin),
        reg = regions[i];
      const p = reg.position
        .clone()
        .add(vec(0, -1.95 * reg.scale.x, 0))
        .project(camera);
      el.hidden = !!flight || !global || p.z > 1 || Math.abs(p.x) > 0.99 || Math.abs(p.y) > 0.93;
      if (!el.hidden) {
        el.style.left =
          clamp(((p.x + 1) * width) / 2, el.offsetWidth / 2 + 3, width - el.offsetWidth / 2 - 3) +
          "px";
        el.style.top = ((1 - p.y) * height) / 2 + "px";
      }
    }
    renderer.render(scene, camera);
    if (done) arrived(id);
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (document.hidden || now - last < 30) return;
    const dt = Math.min(0.072, (now - last) / 1000);
    last = now;
    if (
      !flight &&
      (root.parentElement.querySelector("dialog[open]") || (reduce.matches && !goal && !keys.size))
    )
      return;
    if (!reduce.matches) time += dt;
    render(dt);
  }
  const ray = new T.Raycaster();
  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) / width) * 2 - 1,
        1 - ((e.clientY - rect.top) / height) * 2,
      ),
      camera,
    );
    for (const hit of ray.intersectObjects([...regions, bridges], true)) {
      if (hit.object.isSprite || hit.object.isPoints) continue;
      let m = hit.object;
      while (m && !m.userData.target) m = m.parent;
      if (!m?.visible) continue;
      const target = m.userData.target;
      if (focus < 0 && ["core", "mood", "beacon", "crystals"].includes(target))
        return select("island:0");
      if (target === "core" || target === "mood" || target === "beacon" || target === "crystals")
        return select(target);
      if (target.startsWith("ground:") && focus === Number(target.slice(7))) {
        walkTo(hit.point);
        return;
      }
      return select(target);
    }
    if (focus >= 0) {
      const p = ray.ray.intersectPlane(
        new T.Plane(vec(0, 1, 0), -regions[focus].position.y),
        vec(),
      );
      if (p) walkTo(p);
    }
  }
  root.onpointerdown = (e) => {
    if (!e.isPrimary || flight) return;
    // Delay capturing label drags so an ordinary tap still activates the button.
    if (e.target === canvas) canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
  };
  root.onpointermove = (e) => {
    if (!drag || !e.isPrimary || flight) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) canvas.setPointerCapture(e.pointerId);
    drag.moved = true;
    yaw = drag.yaw - (dx * tau) / Math.max(290, Math.min(900, width * 0.86));
    pitch = drag.pitch + (dy * tau) / Math.max(290, Math.min(850, height * 0.84));
    render();
  };
  root.onpointerup = (e) => {
    if (!e.isPrimary) return;
    if (e.target === canvas && drag && !drag.moved && !flight) pick(e);
    drag = null;
  };
  root.onpointercancel = () => {
    drag = null;
  };
  function magnify(n) {
    if (!flight) {
      zoom = clamp(zoom + n, 0.63, 2.35);
      render();
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    magnify(-Math.sign(e.deltaY) * 0.11);
  };
  const clear = () => {
    keys.clear();
    goal = null;
  };
  function keydown(e) {
    if (
      focus < 0 ||
      flight ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      root.parentElement.querySelector("dialog[open]")
    )
      return;
    const key = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      e.preventDefault();
      keys.add(key);
    }
  }
  const keyup = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", clear);
  const lost = () => {
    cancelAnimationFrame(frame);
    clear();
    onUnavailable();
  };
  canvas.addEventListener("webglcontextlost", lost);
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  positionRegions();
  resize();
  frame = requestAnimationFrame(animate);
  return {
    update,
    navigate,
    zoom: magnify,
    angle(mode) {
      if (flight) return;
      follow = mode === 2 && focus >= 0;
      pitch = mode === 1 ? 1.25 : 0.42;
      yaw = 0;
      zoom = 1;
      render();
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", clear);
      release(scene);
      glow.dispose();
      renderer.dispose();
      root.onpointerdown = root.onpointermove = root.onpointerup = root.onpointercancel = null;
      canvas.remove();
      sky.remove();
    },
  };
}
