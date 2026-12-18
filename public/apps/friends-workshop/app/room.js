// 작업실 디오라마 — 바닥·벽·다섯 장소(요청함·각자 작업 공간·검토 테이블·확인 창구·완료 선반)·쉼터.
// 가구는 전부 기본 도형으로 직접 만든다(큼직하고 둥글게). 좌표: x 오른쪽, z 카메라 쪽, 바닥 윗면 y=0.
import * as THREE from "three";
import { C, AGENT_COLOR, mat, rbox, cyl, ball, cone, torus, put, grp, canvasTexture, plane, FONT, hex, roundRect, A } from "./kit.js";
import { hasProps, prop, planter } from "./props.js";

export const FLOOR = { x0: -13, x1: 13, z0: -10, z1: 10 };
const WALL_H = 5.2;

// ---------- 가구 조각 ----------
function table(w, d, h, top = C.wood, leg = C.woodDark) {
  const g = grp(put(rbox(w, 0.14, d, top, { r: 0.06 }), 0, h - 0.14, 0));
  const lx = w / 2 - 0.22, lz = d / 2 - 0.22;
  for (const [x, z] of [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]]) g.add(put(rbox(0.16, h - 0.14, 0.16, leg, { r: 0.05 }), x, 0, z));
  return g;
}
function stool(color = C.woodLight) {
  return grp(put(cyl(0.38, 0.38, 0.14, color), 0, 0.56, 0), put(cyl(0.08, 0.12, 0.56, C.woodDark), 0, 0, 0));
}
function plant(scale = 1, leaf = C.green) {
  const g = grp(put(cyl(0.42, 0.32, 0.7, C.warn, { seg: 20 }), 0, 0, 0), put(cyl(0.38, 0.38, 0.06, 0x5b4636), 0, 0.66, 0));
  const leaves = [[0, 1.35, 0, 0.55], [-0.32, 1.1, 0.1, 0.38], [0.3, 1.15, -0.08, 0.42], [0.05, 1.75, 0.05, 0.4], [-0.1, 1.55, -0.28, 0.33]];
  leaves.forEach(([x, y, z, r], i) => g.add(A(ball(r, i % 2 ? leaf : 0x7a9474, { ws: 12, hs: 9, flat: true }), { position: new THREE.Vector3(x, y, z) })));
  g.scale.setScalar(scale); return g;
}
function books(w, h, seed) {                      // 책장 한 칸을 채우는 책 줄
  const g = new THREE.Group(), cols = [C.primary, C.warm, C.warn, C.blue, C.green, C.purple, 0xd9c49a, 0x8d4a38];
  let x = -w / 2 + 0.06, k = seed;
  while (x < w / 2 - 0.18) {
    k = (k * 9301 + 49297) % 233280; const r = k / 233280;
    const bw = 0.12 + r * 0.1, bh = h * (0.7 + r * 0.28);
    if (r > 0.86) { x += 0.12; continue; }
    g.add(put(rbox(bw, bh, 0.62, cols[Math.floor(r * 97) % cols.length], { r: 0.025 }), x + bw / 2, 0, 0));
    x += bw + 0.015;
  }
  return g;
}
function bookshelf(w, h, d) {
  const g = grp(put(rbox(w, h, 0.1, C.woodDark, { r: 0.03 }), 0, 0, -d / 2 + 0.05),
    put(rbox(0.12, h, d, C.wood, { r: 0.03 }), -w / 2 + 0.06, 0, 0), put(rbox(0.12, h, d, C.wood, { r: 0.03 }), w / 2 - 0.06, 0, 0));
  const n = 4, gap = (h - 0.12) / n;
  for (let i = 0; i <= n; i++) g.add(put(rbox(w, 0.1, d, C.wood, { r: 0.03 }), 0, i * gap, 0));
  for (let i = 0; i < n; i++) { const b = books(w - 0.3, gap - 0.2, 7 + i * 13 + Math.round(w * 10)); b.position.set(0, i * gap + 0.1, 0.05); g.add(b); }
  return g;
}
function laptop(color = C.metal) {
  const g = grp(put(rbox(0.9, 0.05, 0.6, color, { r: 0.02 }), 0, 0, 0));
  const lid = put(rbox(0.9, 0.58, 0.04, color, { r: 0.02 }), 0, 0, 0); lid.position.set(0, 0.3, -0.29); lid.rotation.x = -0.25;
  const scr = put(rbox(0.8, 0.48, 0.02, 0x9fc4bb, { r: 0.01, emissive: 0x6fa79b, ei: 0.35 }), 0, 0, 0); scr.position.set(0, 0.3, -0.26); scr.rotation.x = -0.25;
  g.add(lid, scr); return g;
}
function paperStack(n, color = 0xfffdf8) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const p = put(rbox(0.5, 0.035, 0.66, i % 3 ? color : 0xf1ead9, { r: 0.01 }), 0, i * 0.04, 0); p.rotation.y = (i % 2 ? 0.06 : -0.05) * (i % 3); g.add(p); }
  return g;
}
function mug(color = C.warn) { return grp(put(cyl(0.11, 0.1, 0.22, color, { seg: 16 }), 0, 0, 0), A(torus(0.07, 0.022, color), { position: new THREE.Vector3(0.12, 0.11, 0), rotation: new THREE.Euler(0, 0, Math.PI / 2) })); }
function sofa(w, color = C.primary) {
  const g = grp(put(rbox(w, 0.45, 1.25, color, { r: 0.16 }), 0, 0.12, 0),
    put(rbox(w, 0.95, 0.38, color, { r: 0.18 }), 0, 0.3, -0.48),
    put(rbox(0.4, 0.75, 1.25, color, { r: 0.18 }), -w / 2 + 0.2, 0.12, 0), put(rbox(0.4, 0.75, 1.25, color, { r: 0.18 }), w / 2 - 0.2, 0.12, 0));
  for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) for (const z of [-0.45, 0.45]) g.add(put(cyl(0.07, 0.05, 0.12, C.woodDark, { seg: 10 }), x, 0, z));
  for (let i = 0; i < 3; i++) g.add(put(rbox((w - 0.9) / 3 - 0.06, 0.2, 0.95, 0x3b7c73, { r: 0.09 }), -((w - 0.9) / 3) + i * ((w - 0.9) / 3), 0.57, 0.08));
  return g;
}
function globe() {
  return grp(put(cyl(0.18, 0.24, 0.08, C.woodDark), 0, 0, 0), put(cyl(0.025, 0.025, 0.3, C.metal), 0, 0.08, 0),
    A(ball(0.27, 0x6d97a3), { position: new THREE.Vector3(0, 0.62, 0) }),
    A(torus(0.31, 0.018, C.warm, { arc: Math.PI }), { position: new THREE.Vector3(0, 0.62, 0), rotation: new THREE.Euler(0, 0, Math.PI / 2 + 0.3) }));
}
function crate(color = C.woodLight) {
  const g = grp(put(rbox(0.95, 0.7, 0.75, color, { r: 0.05 }), 0, 0, 0));
  for (const y of [0.18, 0.5]) g.add(put(rbox(0.97, 0.07, 0.77, C.wood, { r: 0.02 }), 0, y, 0));
  g.add(A(paperStack(3), { position: new THREE.Vector3(0, 0.7, 0) }));
  return g;
}
function anvil() {
  // 모루 — 몸통·뿔·받침 나무 그루터기
  const iron = 0x4c5552;
  const g = grp(put(cyl(0.55, 0.62, 0.55, 0x8f6a45, { seg: 14 }), 0, 0, 0),
    put(rbox(0.7, 0.18, 0.5, iron, { r: 0.04 }), 0, 0.55, 0), put(rbox(0.36, 0.32, 0.32, iron, { r: 0.04 }), 0, 0.73, 0),
    put(rbox(1.2, 0.26, 0.5, iron, { r: 0.05, metal: 0.3, rough: 0.5 }), 0, 1.05, 0));
  const horn = cone(0.2, 0.6, iron, { seg: 14, metal: 0.3, rough: 0.5 }); horn.rotation.z = Math.PI / 2; horn.position.set(-0.88, 1.18, 0); g.add(horn);
  return g;
}

// ---------- 글자 그림 ----------
function signTexture(lines, { w = 1024, h = 256, bg = C.surface, fg = C.text, accent = C.primary, size = 96, sub = 40 } = {}) {
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = hex(bg); roundRect(ctx, 6, 6, w - 12, h - 12, 36); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = hex(accent); roundRect(ctx, 10, 10, w - 20, h - 20, 32); ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = hex(fg);
    ctx.font = `700 ${size}px ${FONT}`; ctx.fillText(lines[0], w / 2, lines[1] ? h * 0.42 : h / 2);
    if (lines[1]) { ctx.font = `600 ${sub}px ${FONT}`; ctx.fillStyle = hex(accent); ctx.fillText(lines[1], w / 2, h * 0.76); }
  });
}
function flowBoardTexture() {      // 미르 벽판: 세 갈래가 하나로 모이는 그림
  return canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = "#fffdf8"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#d8d4ca"; ctx.lineWidth = 2; for (let y = 64; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const nodes = [["미르", "#2f6b63", 150], ["마루", "#b98a4e", 256], ["모루", "#5b7482", 362]];
    ctx.lineWidth = 10; ctx.lineCap = "round";
    for (const [, c, y] of nodes) { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(250, y); ctx.bezierCurveTo(470, y, 520, 256, 700, 256); ctx.stroke(); }
    for (const [n, c, y] of nodes) {
      ctx.fillStyle = c; roundRect(ctx, 60, y - 40, 190, 80, 24); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = `700 44px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(n, 155, y + 2);
    }
    ctx.fillStyle = "#2d3431"; roundRect(ctx, 700, 196, 270, 120, 30); ctx.fill();
    ctx.fillStyle = "#fffdf8"; ctx.font = `700 46px ${FONT}`; ctx.fillText("하나로 통합", 835, 258);
    ctx.fillStyle = "#a98046"; ctx.font = `600 34px ${FONT}`; ctx.textAlign = "left"; ctx.fillText("책임자 한 명 · 검토자 한 명", 60, 470);
  });
}
function mapTexture() {             // 마루 벽 지도
  return canvasTexture(512, 384, (ctx, w, h) => {
    ctx.fillStyle = "#efe3c4"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#b9cfc5"; ctx.beginPath(); ctx.ellipse(170, 170, 120, 90, 0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(360, 230, 90, 70, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = "#a65c45"; ctx.lineWidth = 6; ctx.setLineDash([14, 12]); ctx.beginPath(); ctx.moveTo(110, 120); ctx.quadraticCurveTo(260, 60, 380, 220); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = "#a65c45"; ctx.font = `700 60px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("✕", 382, 238);
    ctx.strokeStyle = "#8f6a45"; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
  });
}
function skyTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#bcd8d6"); g.addColorStop(1, "#f4e6c8"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (const [x, y, r] of [[70, 80, 26], [100, 72, 32], [132, 84, 24], [180, 150, 18], [204, 144, 24]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#9fb79b"; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, 200); ctx.quadraticCurveTo(80, 160, 150, 205); ctx.quadraticCurveTo(210, 180, w, 210); ctx.lineTo(w, h); ctx.fill();
  });
}
function clockTexture() {
  const tex = canvasTexture(256, 256, () => {});
  const draw = (ctx, w) => {
    const d = new Date(), r = w / 2;
    ctx.clearRect(0, 0, w, w); ctx.fillStyle = "#fffdf8"; ctx.beginPath(); ctx.arc(r, r, r - 6, 0, 7); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = "#2f6b63"; ctx.stroke();
    ctx.fillStyle = "#2d3431"; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.arc(r + Math.sin(a) * (r - 32), r - Math.cos(a) * (r - 32), i % 3 ? 4 : 8, 0, 7); ctx.fill(); }
    const hand = (a, len, wid, col) => { ctx.strokeStyle = col; ctx.lineWidth = wid; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(r, r); ctx.lineTo(r + Math.sin(a) * len, r - Math.cos(a) * len); ctx.stroke(); };
    const m = d.getMinutes(), hr = d.getHours() % 12 + m / 60;
    hand(hr / 12 * Math.PI * 2, r * 0.48, 12, "#2d3431"); hand(m / 60 * Math.PI * 2, r * 0.7, 8, "#a65c45");
    ctx.fillStyle = "#2d3431"; ctx.beginPath(); ctx.arc(r, r, 10, 0, 7); ctx.fill();
  };
  tex.userData.redraw(draw);
  tex.userData.tick = () => tex.userData.redraw(draw);
  return tex;
}
function floorTexture() {
  const tex = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#e9dcc2"; ctx.fillRect(0, 0, w, h);
    const rows = 16, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -((r * 137) % 260);
      while (x < w) {
        const len = 220 + ((r * 31 + Math.floor(x)) % 140), tone = ((r * 7 + Math.floor(x / 97)) % 5) * 4;
        ctx.fillStyle = `rgb(${230 - tone},${218 - tone},${192 - tone})`; ctx.fillRect(x + 2, r * rh + 2, len - 4, rh - 4);
        x += len;
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2.6, 2);
  return tex;
}

const CHAIR_FACE = 0;                              // Kenney 의자 앞이 바라보는 쪽(장면에서 확인해 맞춤)

// ---------- 작업실 짓기 ----------
export function buildRoom(scene, nav) {
  const room = new THREE.Group(); scene.add(room);
  const add = (o, x = 0, z = 0, ry = 0, y = 0) => { o.position.x += x; o.position.z += z; o.position.y += y; o.rotation.y = ry; room.add(o); return o; };
  const tickers = [];
  const K = hasProps();                            // Kenney 소품을 구워 두었으면 작은 소품은 그것으로(app/props.js)
  const pot = (kind, leaf, fb) => K ? planter(kind, leaf) : fb();
  const potAt = (o, x, z, min = 0.9) => { add(o, x, z); const sz = o.userData.size || [min, 0, min]; nav.blockAround(x, z, Math.max(min, sz[0]), Math.max(min, sz[2])); };

  // 바닥 판과 받침
  const floorTop = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.9 }));
  floorTop.rotation.x = -Math.PI / 2; floorTop.position.y = 0.001; floorTop.receiveShadow = true; room.add(floorTop);
  room.add(put(rbox(26.6, 0.7, 20.6, C.floorEdge, { r: 0.25, shadow: false }), 0, -0.7, 0.0));
  room.add(put(rbox(27.6, 0.5, 21.6, 0xd6c6a6, { r: 0.25, shadow: false }), 0, -1.15, 0.0));

  // 벽 두 면(뒤·왼쪽)과 걸레받이
  room.add(put(rbox(26.8, WALL_H, 0.4, C.wall, { r: 0.08 }), 0, 0, -10.2));
  room.add(put(rbox(0.4, WALL_H, 20.8, C.wall, { r: 0.08 }), -13.2, 0, 0));
  room.add(put(rbox(26.4, 0.3, 0.12, C.wallTrim, { r: 0.04 }), 0, 0, -9.96));
  room.add(put(rbox(0.12, 0.3, 20.4, C.wallTrim, { r: 0.04 }), -12.96, 0, 0));
  room.add(put(rbox(26.8, 0.22, 0.5, C.wallTrim, { r: 0.06 }), 0, WALL_H, -10.2));
  room.add(put(rbox(0.5, 0.22, 20.8, C.wallTrim, { r: 0.06 }), -13.2, WALL_H, 0));

  // 창문(뒤 가운데) + 시계 + 간판
  const win = grp(put(rbox(4.6, 2.7, 0.24, C.woodLight, { r: 0.08 }), 0, 0, 0));
  const sky = plane(4.2, 2.3, skyTexture(), { glow: 0.55 }); sky.position.set(0, 1.35, 0.13); win.add(sky);
  win.add(put(rbox(0.1, 2.3, 0.1, C.woodLight), 0, 0.2, 0.16), put(rbox(4.2, 0.1, 0.1, C.woodLight), 0, 1.3, 0.16));
  add(win, 0, -9.95, 0, 1.75);
  const clockTex = clockTexture(); const clock = grp(put(cyl(0.5, 0.5, 0.12, C.primary), 0, 0, 0));
  clock.children[0].rotation.x = Math.PI / 2; clock.children[0].position.set(0, 0, 0);
  const face = plane(0.9, 0.9, clockTex, { transparent: true }); face.position.z = 0.07; clock.add(face);
  add(clock, 3.25, -9.9, 0, 3.7); tickers.push({ every: 15, fn: () => clockTex.userData.tick() });
  const sign = plane(4.4, 1.1, signTexture(["세 친구의 작업실", "SEUNG AI LABS · 미르 · 마루 · 모루"]));
  sign.rotation.y = Math.PI / 2; sign.position.set(-12.94, 4.35, -3.6); room.add(sign);

  // 문(왼쪽 벽 앞쪽)
  const door = grp(put(rbox(0.2, 3.3, 2.1, C.woodLight, { r: 0.06 }), 0, 0, 0), put(rbox(0.16, 3.0, 1.7, C.primary, { r: 0.08 }), 0.06, 0, 0),
    A(ball(0.09, C.warm), { position: new THREE.Vector3(0.2, 1.5, 0.6) }));
  add(door, -12.95, 5.4);

  // ── 쉼터: 소파·탁자·러그·커피 ──
  add(A(new THREE.Mesh(new THREE.CircleGeometry(2.8, 40), mat(0xe3d9c5)), { rotation: new THREE.Euler(-Math.PI / 2, 0, 0) }), 0, -7.2, 0, 0.01);
  add(sofa(3.8), 0, -8.75); nav.blockAround(0, -8.75, 3.8, 1.3);
  // 소파와 탁자 사이에 한 사람 지나갈 통로를 남긴다(앉으러 갈 때 앞에서 다가가게)
  add(table(1.9, 0.9, 0.5, C.woodLight), 0, -5.85); nav.blockAround(0, -5.85, 1.9, 0.9);
  add(mug(C.primary), 0.4, -5.85, 0, 0.5); add(paperStack(2, 0xf6efe0), -0.4, -5.9, 0.3, 0.5);
  const cab = grp(put(rbox(1.2, 1.1, 0.7, C.woodLight, { r: 0.06 }), 0, 0, 0), put(rbox(0.55, 0.7, 0.5, C.metal, { r: 0.08 }), -0.15, 1.1, 0),
    A(mug(0xfffdf8), { position: new THREE.Vector3(0.35, 1.1, 0.1) }));
  add(cab, 3.0, -9.45); nav.blockAround(3.0, -9.45, 1.2, 0.7);
  potAt(pot("leafy", 0x6f8a68, () => plant(1.1)), -2.9, -9.2);
  if (K) { add(prop("lampFloor", { h: 2.35, fat: 1.15 }), 2.15, -9.45); nav.blockAround(2.15, -9.45, 0.45, 0.45); }

  // ── 미르: 통합 테이블 + 벽판 ──
  const board = plane(4.6, 2.3, flowBoardTexture()); board.position.set(-6.5, 3.15, -9.97); room.add(board);
  room.add(put(rbox(4.8, 2.5, 0.08, C.woodLight, { r: 0.04 }), -6.5, 1.9, -10.02));
  add(table(3.8, 1.6, 1.0, C.woodLight), -6.5, -5.6); nav.blockAround(-6.5, -5.6, 3.8, 1.6);
  add(laptop(), -6.5, -5.45, Math.PI, 1.0);
  [[-7.3, 0x9fc0b9], [-6.95, 0xe6cfa6], [-5.75, 0xb7c3cb]].forEach(([x, c], i) => add(paperStack(3 + i, c), x, -5.95, 0.2 * (i - 1), 1.0));
  add(mug(C.warm), -5.35, -6.0, 0, 1.0);
  if (K) add(prop("chairDesk", { h: 1.55, fat: 1.15, paint: { carpet: C.primary } }), -6.5, -8.45, CHAIR_FACE); else add(stool(), -6.5, -8.4);
  nav.blockAround(-6.5, -8.4, 0.8, 0.8);
  if (K) add(prop("books", { s: 3.4, paint: { plant: C.primary, metal: C.blue } }), -8.05, -5.2, 0.35, 1.0);

  // ── 마루: 조사 서고 ──
  add(bookshelf(3.0, 4.2, 0.9), 5.1, -9.5); nav.blockAround(5.1, -9.5, 3.0, 0.9);
  add(bookshelf(3.0, 4.2, 0.9), 8.5, -9.5); nav.blockAround(8.5, -9.5, 3.0, 0.9);
  const map = plane(1.8, 1.35, mapTexture()); map.position.set(11.4, 2.9, -9.97); room.add(map);
  add(table(3.6, 1.6, 1.0, C.wood), 6.8, -5.6); nav.blockAround(6.8, -5.6, 3.6, 1.6);
  add(globe(), 7.6, -5.4, 0, 1.0); add(paperStack(5), 6.3, -5.9, 0.3, 1.0);
  const openBook = grp(put(rbox(0.45, 0.06, 0.6, 0xfffdf8, { r: 0.02 }), -0.23, 0, 0), put(rbox(0.45, 0.06, 0.6, 0xfffdf8, { r: 0.02 }), 0.23, 0, 0));
  openBook.children[0].rotation.z = 0.12; openBook.children[1].rotation.z = -0.12; add(openBook, 6.6, -5.3, 0, 1.03);
  add(crate(), 10.7, -6.6, 0.2); add(crate(0xd7c19c), 10.9, -5.3, -0.15); add(crate(), 10.75, -6.0, 0.1, 0.7);
  nav.blockAround(10.8, -5.9, 1.3, 2.2);
  potAt(pot("tall", 0x5f7d5d, () => plant(1.15)), 11.9, -9.2);
  if (K) { add(prop("lampTable", { h: 0.95 }), 8.15, -6.0, 0, 1.0); add(prop("books", { s: 3.4, paint: { carpetDarker: C.orange, plant: C.green, metal: C.purple } }), 5.45, -5.15, -0.3, 1.0); }

  // ── 모루: 공방(모루·화로·작업대·연장걸이) ──
  add(A(new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.2), mat(0xd8c7a7)), { rotation: new THREE.Euler(-Math.PI / 2, 0, 0) }), 9.7, 1.6, 0, 0.012);
  add(anvil(), 9.0, 3.55); nav.blockAround(9.0, 3.55, 1.6, 1.0);
  const forge = grp(put(rbox(2.6, 1.25, 1.5, 0xb5715a, { r: 0.12 }), 0, 0, 0), put(rbox(2.2, 0.12, 1.1, 0x3a2a22), 0, 1.25, 0),
    put(cyl(0.55, 0.85, 1.0, 0x8d4a38, { seg: 20 }), 0, 1.6, -0.2), put(cyl(0.3, 0.3, 2.2, 0x6b4c3a, { seg: 16 }), 0, 2.6, -0.2));
  const coals = []; for (let i = 0; i < 9; i++) {
    const c = ball(0.17 + (i % 3) * 0.03, 0xff8a3d, { ws: 8, hs: 6, flat: true, emissive: 0xff6a1a, ei: 1.4, unique: true });
    c.position.set(-0.8 + (i % 5) * 0.4, 1.38, -0.3 + Math.floor(i / 5) * 0.5); forge.add(c); coals.push(c);
  }
  add(forge, 9.0, -0.4); nav.blockAround(9.0, -0.4, 2.6, 1.5);
  const fire = new THREE.PointLight(0xff8c42, 3.2, 7, 1.6); fire.position.set(9.0, 2.0, 0.6); room.add(fire);
  tickers.push({ every: 0, fn: t => { const f = 0.8 + Math.sin(t * 7.1) * 0.12 + Math.sin(t * 13.3) * 0.08; fire.intensity = 3.2 * f; coals.forEach((c, i) => c.material.emissiveIntensity = 1.1 + Math.sin(t * 5 + i) * 0.35); } });
  add(table(1.3, 3.4, 1.0, C.woodDark, 0x5e4430), 11.7, 2.2); nav.blockAround(11.7, 2.2, 1.3, 3.4);
  const rack = grp(put(rbox(0.16, 2.6, 3.0, C.woodLight, { r: 0.04 }), 0, 0, 0));
  for (let i = 0; i < 4; i++) {
    const tool = grp(put(rbox(0.06, 0.8, 0.08, C.woodDark), 0, 0, 0), put(rbox(0.12, 0.18, 0.34, C.metal, { r: 0.03 }), 0, 0.75, 0));
    tool.position.set(-0.12, 0.9, -1.05 + i * 0.7); rack.add(tool);
  }
  add(rack, 12.75, 2.2); nav.blockAround(12.75, 2.2, 0.3, 3.0);

  // ── 교차 검토 테이블(가운데) ──
  add(A(new THREE.Mesh(new THREE.CircleGeometry(3.5, 48), mat(0xdfe9e3)), { rotation: new THREE.Euler(-Math.PI / 2, 0, 0) }), 0, 0, 0, 0.01);
  const rt = grp(put(cyl(1.75, 1.75, 0.16, C.woodLight, { seg: 40 }), 0, 0.84, 0), put(cyl(0.22, 0.32, 0.84, C.woodDark), 0, 0, 0), put(cyl(0.8, 0.9, 0.08, C.woodDark), 0, 0, 0));
  add(rt, 0, 0); nav.blockAround(0, 0, 3.0, 3.0);
  const lamp = grp(put(cyl(0.2, 0.26, 0.06, C.metal), 0, 0, 0), put(cyl(0.03, 0.03, 0.75, C.metal), 0, 0.06, 0), put(cone(0.3, 0.32, C.primary, { seg: 20 }), 0, 0.72, 0));
  add(lamp, 0.85, 0.65, 0, 1.0);
  const mag = grp(A(torus(0.2, 0.04, C.metal), { rotation: new THREE.Euler(-Math.PI / 2, 0, 0), position: new THREE.Vector3(0, 0.05, 0) }),
    A(rbox(0.08, 0.06, 0.45, C.woodDark), { position: new THREE.Vector3(0, 0.05, 0.42) }));
  add(mag, -0.7, -0.5, 0.6, 1.0);
  for (const [x, z] of [[-2.4, 1.3], [2.4, 1.3], [0, 2.55]]) { add(stool(), x, z); nav.blockAround(x, z, 0.7, 0.7); }

  // ── 사용자 확인 창구(앞쪽) ──
  const counter = grp(put(rbox(5.0, 1.15, 1.0, C.surface, { r: 0.12 }), 0, 0, 0), put(rbox(5.2, 0.12, 1.2, C.woodLight, { r: 0.05 }), 0, 1.15, 0),
    put(rbox(4.6, 0.7, 0.06, C.warn, { r: 0.04 }), 0, 0.22, 0.5));
  add(counter, -4.5, 7.7); nav.blockAround(-4.5, 7.7, 5.0, 1.0);
  const bell = grp(put(cyl(0.24, 0.3, 0.06, C.metal), 0, 0, 0), A(ball(0.2, 0xd9b35a, { metal: 0.6, rough: 0.3 }), { position: new THREE.Vector3(0, 0.1, 0), scale: new THREE.Vector3(1, 0.8, 1) }),
    A(ball(0.05, C.metal), { position: new THREE.Vector3(0, 0.29, 0) }));
  add(bell, -1.85, 7.85, 0, 1.27);
  if (K) add(planter("flowers", 0x6f8a68), -6.45, 7.75, 0, 1.27);
  const csign = plane(2.4, 0.6, signTexture(["사용자 확인 창구"], { w: 768, h: 192, size: 84, accent: C.warn }));
  const csignG = grp(put(rbox(2.6, 0.75, 0.08, C.woodLight, { r: 0.05 }), 0, 0, 0), A(csign, { position: new THREE.Vector3(0, 0.375, 0.05) }),
    put(rbox(0.08, 0.5, 0.08, C.woodDark), -1.0, -0.5, 0), put(rbox(0.08, 0.5, 0.08, C.woodDark), 1.0, -0.5, 0));
  add(csignG, -4.5, 8.1, 0, 1.79);

  // ── 요청함(문 옆) ──
  const inbox = grp(put(rbox(0.9, 1.7, 1.6, C.primary, { r: 0.1 }), 0, 0, 0), put(rbox(0.1, 0.12, 1.0, 0x173a35, { r: 0.03 }), 0.45, 1.3, 0),
    put(rbox(1.0, 0.1, 1.7, C.primaryDark, { r: 0.04 }), 0, 1.7, 0));
  add(inbox, -12.45, 8.6); nav.blockAround(-12.45, 8.6, 0.9, 1.6);
  const isign = plane(1.2, 0.36, signTexture(["요청함"], { w: 512, h: 160, size: 80 })); isign.rotation.y = Math.PI / 2; isign.position.set(-11.98, 1.0, 8.6); room.add(isign);
  add(table(1.7, 1.2, 0.8, C.woodLight), -10.4, 8.75); nav.blockAround(-10.4, 8.75, 1.7, 1.2);
  potAt(pot("cactus", 0, () => plant(0.95)), -12.3, 3.0);
  if (K) { add(prop("coatRack", { h: 2.3, fat: 1.1 }), -12.35, 7.0); nav.blockAround(-12.35, 7.0, 0.8, 0.8); }
  potAt(pot("wide", 0x5f7d5d, () => plant(1.2, 0x5f7d5d)), 12.2, 8.9);
  if (K) { add(prop("trashcan", { h: 1.05, fat: 1.15, paint: { metal: C.muted, metalDark: C.metal } }), 12.35, 4.65); nav.blockAround(12.35, 4.65, 0.6, 0.6); }

  // ── 완료 선반(왼쪽 벽) ──
  const shelf = grp(put(rbox(0.9, 3.5, 0.12, C.wood, { r: 0.03 }), 0, 0, -3.0), put(rbox(0.9, 3.5, 0.12, C.wood, { r: 0.03 }), 0, 0, 3.0),
    put(rbox(0.1, 3.5, 6.1, C.woodDark, { r: 0.03 }), -0.4, 0, 0));
  for (const y of [0, 1.15, 2.3, 3.4]) shelf.add(put(rbox(0.9, 0.1, 6.1, C.wood, { r: 0.03 }), 0, y, 0));
  add(shelf, -12.45, -4.0); nav.blockAround(-12.45, -4.0, 0.9, 6.2);
  const dsign = plane(1.9, 0.48, signTexture(["완료 선반"], { w: 640, h: 160, size: 80, accent: C.green }));
  dsign.rotation.y = Math.PI / 2; dsign.position.set(-12.93, 3.85, -4.0); room.add(dsign);
  potAt(pot("leafy", 0x5f7d5d, () => plant(1.05)), -12.2, -9.1);

  // ---------- 장소: 캐릭터가 서는 곳(face = 바라보는 각도, 0 이면 카메라 쪽 +z) ----------
  const toward = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const spots = {
    work: { mir: { x: -6.5, z: -7.5, face: 0 }, maru: { x: 6.8, z: -7.55, face: 0 }, moru: { x: 9.0, z: 1.75, face: 0, act: "hammer" } },
    review: { mir: { x: -1.9, z: -2.5 }, maru: { x: 1.9, z: -2.5 }, moru: { x: 0, z: -2.95 } },
    wait: { mir: { x: -6.2, z: 6.25, face: 0 }, maru: { x: -4.5, z: 6.25, face: 0 }, moru: { x: -2.8, z: 6.25, face: 0 } },
    rest: { mir: { x: -1.2, z: -8.35, face: 0, sit: 0.57 }, maru: { x: 0, z: -8.35, face: 0, sit: 0.57 }, moru: { x: 1.2, z: -8.35, face: 0, sit: 0.57 } },
    inbox: { x: -10.4, z: 7.25, face: Math.PI * 0 + Math.PI },
    shelf: { x: -10.75, z: -4.0, face: -Math.PI / 2 },
  };
  for (const k of Object.keys(spots.review)) { const s = spots.review[k]; s.face = toward(s.x, s.z, 0, 0); }
  spots.inbox.face = toward(spots.inbox.x, spots.inbox.z, -10.4, 8.75);

  // ---------- 상자 자리(업무 상자를 올려 두는 곳) ----------
  const BOX = 0.62, LAYER = 0.52;
  const grid = (pts, top) => k => { const p = pts[k % pts.length], layer = Math.floor(k / pts.length); return new THREE.Vector3(p[0], top + layer * LAYER, p[1]); };
  const slots = {
    요청: grid([[-10.85, 8.5], [-9.95, 8.5], [-10.85, 9.1], [-9.95, 9.1]], 0.8),
    "책임자 작업": {
      mir: grid([[-8.0, -5.25], [-8.0, -5.95], [-5.05, -5.25], [-5.05, -5.95]], 1.0),
      maru: grid([[5.4, -5.25], [5.4, -5.95], [8.25, -5.25], [8.25, -5.95]], 1.0),
      moru: grid([[11.7, 0.9], [11.7, 1.75], [11.7, 2.6], [11.7, 3.45]], 1.0),
    },
    "교차 검토": grid([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * Math.PI * 2 + 0.4; return [Math.sin(a) * 1.15, Math.cos(a) * 1.15]; }), 1.0),
    "사용자 확인": grid([[-6.4, 7.65], [-5.65, 7.65], [-4.9, 7.65], [-4.15, 7.65], [-3.4, 7.65], [-2.65, 7.65]], 1.27),
    완료: k => { const lv = Math.floor(k / 4) % 3, i = k % 4; return new THREE.Vector3(-12.35, [0.1, 1.25, 2.4][lv], -6.1 + i * 1.4); },
  };
  const approach = {                               // 상자를 옮길 때 서는 곳
    요청: () => spots.inbox, "책임자 작업": a => spots.work[a], "교차 검토": a => spots.review[a],
    "사용자 확인": a => spots.wait[a], 완료: () => spots.shelf,
  };
  const labels = [                                // 장소 이름은 바닥 가까이, 장소 앞쪽에(머리 위 말풍선과 겹치지 않게)
    { text: "요청함", at: [-10.4, 0.2, 9.75], stage: "요청" }, { text: "미르 · 통합 테이블", at: [-6.5, 0.2, -4.25], stage: "mir" },
    { text: "마루 · 조사 서고", at: [6.8, 0.2, -4.25], stage: "maru" }, { text: "모루 · 공방", at: [10.2, 0.2, 5.1], stage: "moru" },
    { text: "교차 검토 테이블", at: [0, 0.2, 3.75], stage: "교차 검토" }, { text: "사용자 확인 창구", at: [-4.5, 0.2, 9.0], stage: "사용자 확인" },
    { text: "완료 선반", at: [-11.4, 0.2, -0.3], stage: "완료" }, { text: "쉼터", at: [3.0, 0.2, -7.2], stage: "rest" },
  ];

  const focus = {                                  // 장소별 카메라 초점
    요청: [-10.5, 0, 8], mir: [-6.5, 0, -6], maru: [6.8, 0, -6.2], moru: [9.8, 0, 2], "교차 검토": [0, 0, 0],
    "사용자 확인": [-4.5, 0, 7], 완료: [-11.5, 0, -4], rest: [0, 0, -7.5],
  };
  return { room, spots, slots, approach, labels, focus, BOX, tick(t) { for (const k of tickers) { if (!k.every) k.fn(t); else if (!k.last || t - k.last > k.every) { k.last = t; k.fn(t); } } } };
}
