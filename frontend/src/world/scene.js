import * as T from "three";
import { blades, lighthouse, terrain, tree, windmill } from "./models";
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
  const labels = [];
  function label(parent, target, x, y, z) {
    const anchor = place(parent, new T.Object3D(), x, y, z);
    const button = root.querySelector('[data-anchor="' + target + '"]');
    labels.push({ anchor, button });
  }
  const islands = [0, 1, 2].map((index) => {
    const island = new T.Group();
    scene.add(island);
    const key = "island:" + index;
    island.userData.target = key;
    island.add(terrain(index));
    label(island, key, 0, -(index === 0 ? 1.69 : 1.42), index === 0 ? 1.9 : 1.44);
    for (let j = 0; j < 9; j++) {
      const a = random() * tau,
        r = (index === 0 ? 3.55 : 2.28) + random() * 0.55;
      const shard = new T.Mesh(
        new T.OctahedronGeometry(0.045 + random() * 0.15),
        new T.MeshStandardMaterial({ color: j % 2 ? "#7363a6" : "#aa8db8", flatShading: true }),
      );
      place(island, shard, r * Math.cos(a), -random() * 1.8 - 0.71, r * Math.sin(a));
      shard.scale.y = 1.65;
    }
    for (let j = 0; j < 14; j++) {
      const a = random() * tau,
        r = (index === 0 ? 3.05 : 1.85) * random();
      light(
        island,
        "#ffe38b",
        r * Math.cos(a),
        0.16 + random() * 0.82,
        r * Math.sin(a),
        0.17 + random() * 0.19,
        0.98,
      );
    }
    return island;
  });
  const [main, left, right] = islands;
  left.add(lighthouse());
  light(left, "#ffbd4d", 0, 2.55, 0.37, 2.45, 0.92);
  right.add(windmill());
  const sails = place(right, blades(), 0, 1.8, 0.89);
  place(main, tree("#63d2bd", 4), -1.88, 0.055, -0.17, "tree");
  label(main, "tree", -2.12, 3.48, -0.1);
  label(main, "mood", 2.12, 3.48, -0.1);
  const shrine = place(main, new T.Group(), 0, 0, 0.58, "core");
  for (let i = 0; i < 3; i++) {
    const disk = new T.Mesh(
      new T.CylinderGeometry(0.87 - 0.105 * i, 0.94 - 0.105 * i, 0.135, 24),
      new T.MeshStandardMaterial({ color: i === 1 ? "#dc984a" : "#ffe3ac" }),
    );
    place(shrine, disk, 0, 0.105 + i * 0.14, 0);
  }
  const core = place(shrine, new T.Group(), 0, 1.5, 0);
  const jewel = new T.Mesh(
    new T.OctahedronGeometry(0.48),
    new T.MeshStandardMaterial({
      color: "#ffdc88",
      emissive: "#ff952b",
      emissiveIntensity: 0.56,
      flatShading: true,
    }),
  );
  jewel.scale.y = 1.52;
  core.add(jewel);
  light(core, "#ffd568", 0, 0, 0.43, 2.55, 0.93);
  for (let j = 0; j < 3; j++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(0.75 + 0.068 * j, 0.019, 6, 68),
      new T.MeshBasicMaterial({ color: "#ffecae" }),
    );
    ring.rotation.set(j === 2 ? 1.3 : 0.27, j === 1 ? 1.21 : 0.23, j * 0.87);
    core.add(ring);
  }
  label(shrine, "core", 0, 3.12, 1.38);
  let moodTree;
  const memoryGroup = new T.Group();
  scene.add(memoryGroup);
  let spheres = [];
  function update(records) {
    if (moodTree) {
      main.remove(moodTree);
      release(moodTree);
    }
    const tint = records.at(-1)?.color || "#f19db9";
    moodTree = place(main, tree(tint, 43), 1.88, 0.055, -0.17, "mood");
    release(memoryGroup);
    memoryGroup.clear();
    spheres = [];
    // The complete history stays in the core. Limit visible fruit on small screens.
    islands.forEach((parent, i) => {
      const visible = records
        .filter((m) => m.island === i)
        .slice(-6)
        .reverse();
      visible.forEach((record, j) => {
        const group = new T.Group();
        group.userData.target = "ball:" + record.id;
        const a = [0, -0.85, 0.85][j % 3];
        const r = i === 0 ? 2.57 : 1.67;
        const x = Math.sin(a) * r;
        const y = (i === 0 ? 0.75 : 0.56) + Math.floor(j / 3) * 0.71;
        const z = Math.cos(a) * r;
        const ball = new T.Mesh(
          new T.SphereGeometry(0.29, 20, 14),
          new T.MeshStandardMaterial({
            color: record.color,
            emissive: record.color,
            emissiveIntensity: 0.38,
            roughness: 0.23,
          }),
        );
        group.add(ball);
        const shine = new T.Mesh(
          new T.SphereGeometry(0.053, 8, 6),
          new T.MeshBasicMaterial({ color: 0xfffaff }),
        );
        place(group, shine, -0.09, 0.19, 0.21);
        light(group, record.color, 0, 0, 0.04, 1.13, 0.72);
        memoryGroup.add(group);
        spheres.push({ group, parent, local: new T.Vector3(x, y, z) });
      });
    });
    records.slice(-8).forEach((rec, i) => {
      const a = i * 2.4;
      const fruit = new T.Mesh(
        new T.SphereGeometry(0.116, 12, 9),
        new T.MeshBasicMaterial({ color: rec.color }),
      );
      fruit.userData.target = "ball:" + rec.id;
      memoryGroup.add(fruit);
      spheres.push({
        group: fruit,
        parent: main,
        local: new T.Vector3(-1.88 + 0.75 * Math.sin(a), 1.86 + 0.6 * Math.cos(a), 0.75),
      });
    });
  }
  const paths = [left, right].map(() => {
    const geometry = new T.BufferGeometry().setFromPoints(
      Array.from({ length: 51 }, () => new T.Vector3()),
    );
    const line = new T.Line(
      geometry,
      new T.LineDashedMaterial({
        color: "#ffebc2",
        dashSize: 0.105,
        gapSize: 0.115,
        transparent: true,
        opacity: 0.74,
      }),
    );
    line.frustumCulled = false;
    scene.add(line);
    return line;
  });
  const dust = [];
  for (let j = 0; j < 180; j++)
    dust.push((random() - 0.5) * 28, (random() - 0.5) * 14, random() * 9 - 3);
  const particles = new T.Points(
    new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(dust, 3)),
    new T.PointsMaterial({
      color: "#ffedbd",
      size: 0.058,
      transparent: true,
      opacity: 0.88,
      map: glow,
      depthWrite: false,
    }),
  );
  scene.add(particles);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let width,
    height,
    yaw = 0,
    pitch = 0,
    scale = 1,
    frame,
    previous = -100;
  function resize() {
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height) return;
    paintSky(sky, width, height);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(width, height, false);
    const narrow = width / height < 0.95;
    const unit = narrow
      ? Math.min(width / 10.6, height / 16)
      : Math.min(width / 21.7, height / 12.8);
    camera.left = -width / (2 * unit);
    camera.right = -camera.left;
    camera.top = height / (2 * unit);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    islands.forEach((group, i) => {
      const fx = i === 0 ? 0.5 : i === 1 ? (narrow ? 0.235 : 0.183) : narrow ? 0.765 : 0.817;
      const fy =
        i === 0 ? (narrow ? 0.637 : 0.532) : (narrow ? 0.323 : 0.412) + (i === 2 ? 0.025 : 0);
      const y = ((0.5 - fy) * height) / unit;
      group.position.set(((fx - 0.5) * width) / unit, y / Math.cos(angle), 0);
      group.scale.setScalar(i === 0 ? 1 : narrow ? 0.82 : 0.99);
    });
    paths.forEach((line, i) => {
      const end = islands[i + 1].position.clone();
      const start = main.position.clone();
      const curve = new T.QuadraticBezierCurve3(
        start,
        start
          .clone()
          .lerp(end, 0.5)
          .add(new T.Vector3(0, -1.95, 1.75)),
        end,
      );
      line.geometry.setFromPoints(curve.getPoints(50));
      line.computeLineDistances();
    });
    draw(performance.now());
  }
  const point = new T.Vector3();
  function draw(now) {
    const t = reduce.matches ? 0 : now * 0.001;
    islands.forEach((group, i) => {
      group.rotation.y = yaw + (i === 1 ? 0.27 : i === 2 ? -0.25 : 0);
      group.rotation.x = pitch;
      group.updateMatrixWorld(true);
    });
    camera.zoom = scale;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sails.rotation.z = t * 0.24 + 0.58;
    core.rotation.y = t * 0.42;
    core.position.y = 1.55 + Math.sin(t * 1.27) * 0.086;
    particles.rotation.y = t * 0.017;
    for (const [i, sphere] of spheres.entries()) {
      const { group, parent, local } = sphere;
      group.position.copy(local);
      group.position.y += Math.sin(t * 1.52 + i) * 0.056;
      group.position.applyMatrix4(parent.matrixWorld);
      group.scale.copy(parent.scale);
    }
    for (const { anchor, button } of labels) {
      point.setFromMatrixPosition(anchor.matrixWorld).project(camera);
      button.style.transform =
        "translate(" +
        Math.round((point.x + 1) * width * 0.5) +
        "px," +
        Math.round((1 - point.y) * height * 0.5) +
        "px) translate(-50%,-50%)";
    }
    renderer.render(scene, camera);
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (
      document.hidden ||
      now - previous < 33 ||
      reduce.matches ||
      root.parentElement.querySelector("dialog[open]")
    )
      return;
    previous = now;
    draw(now);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  resize();
  frame = requestAnimationFrame(animate);
  const ray = new T.Raycaster();
  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    // Keep small memory balls tappable when the entire archipelago fits a phone.
    let nearest = null;
    let distance = 21;
    for (const { group } of spheres) {
      point.copy(group.position).project(camera);
      const dx = (point.x + 1) * width * 0.5 - (event.clientX - rect.left);
      const dy = (1 - point.y) * height * 0.5 - (event.clientY - rect.top);
      const offset = Math.hypot(dx, dy);
      if (offset < distance) {
        nearest = group.userData.target;
        distance = offset;
      }
    }
    if (nearest) return nearest;
    ray.setFromCamera(
      new T.Vector2(
        ((event.clientX - rect.left) / width) * 2 - 1,
        1 - ((event.clientY - rect.top) / height) * 2,
      ),
      camera,
    );
    const hits = ray.intersectObjects([...islands, memoryGroup], true);
    for (const hit of hits) {
      if (hit.object.isSprite) continue;
      for (let item = hit.object; item; item = item.parent)
        if (item.userData.target) return item.userData.target;
    }
  }
  let drag = null;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) {
      if (e.pointerType === "mouse") canvas.style.cursor = pick(e) ? "pointer" : "grab";
      return;
    }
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
    update(records) {
      update(records);
      draw(performance.now());
    },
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
