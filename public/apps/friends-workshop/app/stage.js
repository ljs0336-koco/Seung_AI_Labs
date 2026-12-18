// 무대 — 그리기 장치·카메라·빛, 끌어서 돌리기·휠 확대, 고르기(레이캐스트), 불꽃·먼지 효과
import * as THREE from "three";

export function createStage(canvas, box) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 300);

  scene.add(new THREE.HemisphereLight(0xfffaf0, 0xd9c9a8, 1.15));
  scene.add(new THREE.AmbientLight(0xffffff, 0.18));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.3);
  sun.position.set(14, 26, 14); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 18, bottom: -18, near: 5, far: 70 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfeee9, 0.45); fill.position.set(-16, 10, 18); scene.add(fill);

  // ---------- 카메라: 앞-오른쪽 위에서 내려다보기 ----------
  const HOME = { az: 0.6, pol: 0.9, dist: 43, target: new THREE.Vector3(-0.3, 0, 0.4) };
  const cam = { az: HOME.az, pol: HOME.pol, dist: HOME.dist, target: HOME.target.clone() };
  const goal = { az: cam.az, pol: cam.pol, dist: cam.dist, target: cam.target.clone() };
  const LIM = { az: [0.12, 1.3], pol: [0.5, 1.18], dist: [20, 80] };
  const clamp = (v, [a, b]) => Math.max(a, Math.min(b, v));
  let fit = 1;
  function resize() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    fit = Math.max(1, 1.7 / camera.aspect);      // 좁은 화면이면 조금 멀리서
  }
  new ResizeObserver(resize).observe(box); resize();
  function placeCamera() {
    const d = cam.dist * fit, s = Math.sin(cam.pol);
    camera.position.set(cam.target.x + d * s * Math.sin(cam.az), cam.target.y + d * Math.cos(cam.pol), cam.target.z + d * s * Math.cos(cam.az));
    camera.lookAt(cam.target);
  }

  // ---------- 끌기·휠·고르기 ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let drag = null, hoverCb = null, clickCb = null, pickables = [];
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, az: goal.az, pol: goal.pol, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      goal.az = clamp(drag.az - dx * 0.005, LIM.az); goal.pol = clamp(drag.pol - dy * 0.004, LIM.pol);
      canvas.style.cursor = "grabbing"; return;
    }
    const hit = pick(e); canvas.style.cursor = hit ? "pointer" : "grab"; hoverCb?.(hit, e);
  });
  canvas.addEventListener("pointerup", e => { const d = drag; drag = null; canvas.style.cursor = "grab"; if (d && !d.moved) clickCb?.(pick(e), e); });
  canvas.addEventListener("pointerleave", () => hoverCb?.(null));
  canvas.addEventListener("wheel", e => { e.preventDefault(); goal.dist = clamp(goal.dist * (1 + Math.sign(e.deltaY) * 0.1), LIM.dist); }, { passive: false });
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(pickables, true)) {
      const u = h.object.userData;
      if (u.agent) return { agent: u.agent };
      if (u.taskId) return { taskId: u.taskId };
    }
    return null;
  }

  // ---------- 불꽃(망치질)·먼지(내려놓기) ----------
  const parts = [];
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb057 });
  const sparkGeo = new THREE.SphereGeometry(0.05, 6, 4);
  function sparks(at) {
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(sparkGeo, sparkMat); m.position.copy(at); scene.add(m);
      parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 3.2, 1.6 + Math.random() * 2.6, (Math.random() - 0.5) * 3.2), life: 0.45 + Math.random() * 0.25 });
    }
  }
  const puffGeo = new THREE.SphereGeometry(0.12, 8, 6);
  function puff(at) {
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xfffdf8, transparent: true, opacity: 0.8, depthWrite: false }));
      const a = i / 7 * Math.PI * 2; m.position.set(at.x, Math.max(0.15, at.y - 0.1), at.z); scene.add(m);
      parts.push({ m, v: new THREE.Vector3(Math.cos(a) * 1.3, 0.5, Math.sin(a) * 1.3), life: 0.55, fade: true, grow: true });
    }
  }
  function updateParts(dt) {
    for (const p of parts) {
      p.life -= dt; p.m.position.addScaledVector(p.v, dt); if (!p.fade) p.v.y -= 9 * dt; else p.v.multiplyScalar(0.92);
      if (p.fade) { p.m.material.opacity = Math.max(0, p.life / 0.55 * 0.8); if (p.grow) p.m.scale.multiplyScalar(1 + dt * 1.6); }
    }
    for (const p of parts.filter(p => p.life <= 0)) { scene.remove(p.m); p.m.material !== sparkMat && p.m.material.dispose(); }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  }

  // ---------- 화면 좌표로 바꾸기(이름표·말풍선 자리) ----------
  const tmp = new THREE.Vector3();
  function project(v) {
    tmp.copy(v).project(camera);
    return { x: (tmp.x + 1) / 2 * box.clientWidth, y: (1 - tmp.y) / 2 * box.clientHeight, visible: tmp.z < 1 && tmp.z > -1 };
  }

  // ---------- 돌리기 ----------
  const frameCbs = []; const clock = new THREE.Clock();
  function loop() {
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, k = 1 - Math.exp(-dt * 6);
    cam.az += (goal.az - cam.az) * k; cam.pol += (goal.pol - cam.pol) * k; cam.dist += (goal.dist - cam.dist) * k; cam.target.lerp(goal.target, k);
    placeCamera(); updateParts(dt);
    for (const f of frameCbs) f(dt, t);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  return {
    scene, camera, renderer, project, sparks, puff,
    onFrame: f => frameCbs.push(f), onHover: f => hoverCb = f, onClick: f => clickCb = f, setPickables: list => pickables = list,
    focus(x, z, dist = 30) { goal.target.set(x, 0, z); goal.dist = dist; },
    zoom(f) { goal.dist = clamp(goal.dist * f, LIM.dist); },
    home() { goal.az = HOME.az; goal.pol = HOME.pol; goal.dist = HOME.dist; goal.target.copy(HOME.target); },
    turn(d) { goal.az = clamp(goal.az + d, LIM.az); },
  };
}
