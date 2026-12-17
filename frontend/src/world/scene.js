import * as T from "three";
import { blades, lighthouse, terrain, windmill } from "./models";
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
export function mountScene(root, select, onUnavailable) {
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
  const camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 100);
  const angle = 0.34;
  camera.position.set(0, Math.sin(angle) * 35, Math.cos(angle) * 35);
  camera.lookAt(0, 0, 0);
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

  const island = place(scene, new T.Group(), 0, 0, 0, "core");
  const ground = place(island, terrain(), 0, 0, 0);
  ground.scale.y = 0.78;
  const beacon = place(island, lighthouse(), -2.29, 0.06, 0.05, "beacon");
  beacon.scale.setScalar(0.53);
  beacon.rotation.y = 0.48;
  const lantern = light(beacon, "#ffb843", 0, 2.55, 0.45, 3.6, 1);
  const mill = place(island, windmill(), 2.32, 0.06, 0.08, "mill");
  mill.scale.setScalar(0.52);
  mill.rotation.y = -0.44;
  const sails = place(mill, blades(), 0, 1.8, 0.88);
  const crystals = place(island, new T.Group(), 0, 0, 0, "crystals");
  for (let j = 0; j < 26; j++) {
    const a = (j * 2.4) % tau,
      r = 2.5 + random() * 0.82;
    if (Math.sin(a) > 0.87 || Math.abs(Math.sin(a)) < 0.25) continue;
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
    gem.scale.y = 1.35 + random() * 2.22;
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
  const sphere = place(
    heart,
    new T.Mesh(
      new T.SphereGeometry(0.473, 36, 24),
      new T.MeshStandardMaterial({
        color: "#ffb44d",
        emissive: "#ff9d31",
        emissiveIntensity: 0.87,
        roughness: 0.14,
      }),
    ),
    0,
    0,
    0,
  );
  light(heart, "#ffd888", 0, 0, 0.51, 2.52, 1);
  light(heart, "#fff6a8", -0.17, 0.19, 0.47, 0.61, 1);
  const rings = place(heart, new T.Group(), 0, 0, 0);
  for (let i = 0; i < 2; i++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(0.67 + i * 0.12, 0.012, 5, 72),
      new T.MeshBasicMaterial({ color: "#ffdda0" }),
    );
    ring.rotation.set(0.9 + i * 0.31, 0.24, i * 1.8 + 0.35);
    rings.add(ring);
  }
  const dust = [];
  for (let i = 0; i < 510; i++)
    dust.push((random() - 0.5) * 18, (random() - 0.4) * 12, random() * 11 - 6);
  const particles = place(
    island,
    new T.Points(
      new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(dust, 3)),
      new T.PointsMaterial({
        color: "#ffe8ba",
        size: 0.086,
        transparent: true,
        opacity: 0.85,
        map: glow,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
    0,
    0,
    0,
  );
  const fruit = place(island, new T.Group(), 0, 0, 0);
  let tree,
    state,
    width = 0,
    height = 0,
    frame,
    scale = 1,
    yaw = 0,
    pitch = 0,
    last = -100;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const baseLight = scene.children.find((c) => c.isHemisphereLight);
  const crownLight = light(island, "#ffc0ee", 0, 3.8, -0.1, 7.4, 0.55);
  function update(next) {
    if (!tree || state.emotion !== next.emotion || state.color !== next.color) {
      if (tree) {
        island.remove(tree);
        release(tree);
      }
      tree = place(island, filamentTree(next.color, next.emotion, glow), 0, 0.04, -0.12, "mood");
      crownLight.material.color.set(next.color);
    }
    if (state?.phase !== next.phase && width) paintSky(sky, width, height, next.phase);
    state = next;
    const dark = state.phase === "dusk",
      warm = state.phase === "warm";
    sun.intensity = dark ? 0.52 : warm ? 2.9 : 1.66;
    rim.intensity = dark ? 0.94 : 2.33;
    baseLight.intensity = dark ? 0.69 : 1.53;
    baseLight.color.set(warm ? "#ffe2b3" : "#c9dfff");
    ground.material.color.set(dark ? "#878ada" : warm ? "#ffe6b6" : "#d4daff");
    crownLight.material.opacity = dark ? 0.29 : 0.55;
    lantern.visible = state.beacon;
    beacon.visible = state.beacon;
    mill.visible = state.mill;
    crystals.visible = state.crystals;
    sphere.material.color.set(state.heart);
    sphere.material.emissive.set(state.heart);
    release(fruit);
    fruit.clear();
    for (const [i, record] of state.records.slice(-12).entries()) {
      const a = i * 2.4;
      const ball = place(
        fruit,
        new T.Mesh(
          new T.SphereGeometry(0.135, 12, 9),
          new T.MeshStandardMaterial({
            color: record.color,
            emissive: record.color,
            emissiveIntensity: 0.53,
            roughness: 0.22,
          }),
        ),
        Math.cos(a) * (1.27 + (i % 3) * 0.37),
        3.55 + Math.sin(a) * 0.95,
        1.33 + Math.cos(a * 2) * 0.3,
        "ball:" + record.id,
      );
      light(ball, record.color, 0, 0, 0.01, 0.75, 0.83);
    }
    draw(performance.now());
  }
  function resize() {
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(width, height, false);
    const unit = Math.min(width / (width < height * 0.88 ? 10.95 : 16.9), height / 14.3);
    camera.left = -width / (2 * unit);
    camera.right = -camera.left;
    camera.top = height / (2 * unit);
    camera.bottom = -camera.top;
    island.position.y = (-height * (width < height * 0.88 ? 0.055 : 0.093)) / unit;
    paintSky(sky, width, height, state?.phase || "night");
    draw(performance.now());
  }
  function draw(now) {
    if (!width) return;
    const t = reduce.matches ? 0 : now * 0.001;
    island.rotation.set(pitch, yaw, 0);
    camera.zoom = scale;
    camera.updateProjectionMatrix();
    if (state?.mill) sails.rotation.z = 0.43 + t * 0.34;
    rings.rotation.y = t * 0.42;
    heart.position.y = 1.16 + 0.072 * Math.sin(t * 1.7);
    particles.rotation.y = t * 0.029;
    if (tree) tree.rotation.y = Math.sin(t * 0.39) * 0.083;
    renderer.render(scene, camera);
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (
      document.hidden ||
      reduce.matches ||
      now - last < 33 ||
      root.parentElement.querySelector("dialog[open]")
    )
      return;
    last = now;
    draw(now);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  resize();
  frame = requestAnimationFrame(animate);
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
    const hits = ray.intersectObject(island, true);
    for (const hit of hits) {
      if (hit.object.isSprite || hit.object.isPoints) continue;
      let item = hit.object;
      while (item && !item.userData.target) item = item.parent;
      if (item && item.visible) return item.userData.target;
    }
  }
  let drag = null;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    if (!e.isPrimary) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    yaw = T.MathUtils.clamp(drag.yaw + dx * 0.006, -0.85, 0.85);
    pitch = T.MathUtils.clamp(drag.pitch + dy * 0.003, -0.15, 0.28);
    draw(performance.now());
  };
  canvas.onpointerup = (e) => {
    if (!e.isPrimary) return;
    if (drag && !drag.moved) {
      const hit = pick(e);
      if (hit) select(hit);
    }
    drag = null;
  };
  canvas.onpointercancel = () => {
    drag = null;
  };
  function zoom(amount) {
    scale = T.MathUtils.clamp(scale + amount, 0.72, 1.55);
    draw(performance.now());
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(-Math.sign(e.deltaY) * 0.085);
  };
  function lost() {
    cancelAnimationFrame(frame);
    onUnavailable();
  }
  canvas.addEventListener("webglcontextlost", lost);
  return {
    update,
    zoom,
    home() {
      yaw = pitch = 0;
      scale = 1;
      draw(performance.now());
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
      release(scene);
      glow.dispose();
      renderer.dispose();
      canvas.remove();
      sky.remove();
    },
  };
}
