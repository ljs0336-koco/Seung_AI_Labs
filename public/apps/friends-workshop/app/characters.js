// 세 친구 캐릭터 — 이름 뜻에서 출발해 기본 도형으로 직접 만든다.
//   모루: 대장간 '모루' → 머리띠·앞치마·망치를 든 공방 장인
//   미르: 옛말 '용'      → 뿔·주둥이·작은 날개·꼬리가 있는 꼬마 용
//   마루: '산마루'       → 지붕 모양 모자·배낭·돋보기를 든 탐험가
// 몸은 둥글고 큼직하게, 얼굴은 단순하게(눈·볼·입). 자세는 관절 각도를 부드럽게 따라가게 해 움직인다.
import * as THREE from "three";
import { C, AGENT_COLOR, mat, rbox, cyl, ball, capsule, cone, torus, grp, A } from "./kit.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const ease = x => x * x * (3 - 2 * x);

function face(head, { eyeY = 0.06, eyeX = 0.21, eyeZ = 0.53, mouthY = -0.15 } = {}) {
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = ball(0.085, C.ink, { ws: 16, hs: 12 }); e.position.set(s * eyeX, eyeY, eyeZ);
    const hl = ball(0.03, 0xffffff, { ws: 8, hs: 6, shadow: false }); hl.position.set(0.03, 0.035, 0.065); e.add(hl);
    head.add(e); eyes.push(e);
    const blush = ball(0.1, 0xe7a08c, { ws: 12, hs: 8, shadow: false }); blush.scale.set(1, 0.55, 0.3); blush.position.set(s * 0.36, eyeY - 0.17, eyeZ - 0.08); head.add(blush);
  }
  const mouth = torus(0.065, 0.018, C.ink, { arc: Math.PI }); mouth.rotation.z = Math.PI; mouth.position.set(0, mouthY, eyeZ + 0.035); head.add(mouth);
  return eyes;
}

function baseBody(color, belly) {
  const r = { root: new THREE.Group(), hop: new THREE.Group(), body: new THREE.Group(), head: new THREE.Group() };
  r.root.add(r.hop);
  // 다리(엉덩이 높이 0.5에서 매달림)
  r.legs = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.24, 0.5, 0);
    const leg = capsule(0.15, 0.22, color); leg.position.y = -0.24; pivot.add(leg);
    const foot = rbox(0.3, 0.16, 0.4, C.ink, { r: 0.07 }); foot.position.set(0, -0.44, 0.06); pivot.add(foot);
    r.hop.add(pivot); return pivot;
  });
  r.body.position.y = 0.5; r.hop.add(r.body);
  const torso = ball(0.62, color); torso.scale.set(1, 1.0, 0.88); torso.position.y = 0.5; r.body.add(torso); r.torso = torso;
  if (belly) { const b = ball(0.44, belly, { shadow: false }); b.scale.set(1, 1.08, 0.36); b.position.set(0, 0.42, 0.42); r.body.add(b); }
  r.head.position.y = 1.42; r.body.add(r.head);
  const head = ball(0.62, color); head.scale.set(1.04, 0.96, 0.95); r.head.add(head);
  // 팔(어깨에서 매달림) — 손 묶음(hand)에 소품을 단다
  r.arms = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.6, 0.9, 0);
    const arm = capsule(0.14, 0.3, color); arm.position.y = -0.27; pivot.add(arm);
    const hand = new THREE.Group(); hand.position.y = -0.55; pivot.add(hand);
    hand.add(ball(0.17, color, { ws: 16, hs: 12 }));
    r.body.add(pivot); pivot.hand = hand; return pivot;
  });
  return r;
}

function buildMoru() {
  const col = AGENT_COLOR.moru, r = baseBody(col);
  r.eyes = face(r.head);
  const band = torus(0.6, 0.07, C.warn); band.rotation.x = Math.PI / 2 - 0.12; band.position.y = 0.2; r.head.add(band);
  for (const s of [-1, 1]) { const k = ball(0.09, C.warn, { ws: 10, hs: 8 }); k.position.set(s * 0.1, 0.16, -0.62); r.head.add(k); }
  const tail = rbox(0.08, 0.3, 0.05, C.warn, { r: 0.02 }); tail.position.set(0.12, -0.02, -0.64); tail.rotation.z = 0.4; r.head.add(tail);
  for (const s of [-1, 1]) { const brow = rbox(0.2, 0.05, 0.05, C.ink, { r: 0.02 }); brow.position.set(s * 0.21, 0.2, 0.55); brow.rotation.z = s * -0.18; r.head.add(brow); }
  const apron = rbox(0.82, 0.8, 0.1, C.cream, { r: 0.08 }); apron.position.set(0, 0.36, 0.5); apron.rotation.x = -0.12; r.body.add(apron);
  const pocket = rbox(0.34, 0.2, 0.04, 0xe1d2b6, { r: 0.03 }); pocket.position.set(0, 0.3, 0.57); pocket.rotation.x = -0.12; r.body.add(pocket);
  const strap = torus(0.5, 0.035, C.cream, { arc: Math.PI }); strap.position.set(0, 0.72, 0.08); strap.rotation.x = -0.35; r.body.add(strap);
  // 망치(오른손)
  const hammer = grp(A(cyl(0.045, 0.05, 0.75, C.woodDark, { seg: 10 }), { position: V(0, -0.02, 0.22), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }),
    A(rbox(0.36, 0.2, 0.2, 0x3f4744, { r: 0.05, metal: 0.4, rough: 0.45 }), { position: V(0, 0, 0.6) }));
  r.arms[1].hand.add(hammer); r.prop = hammer;
  r.work = "hammer";
  return r;
}

function buildMir() {
  const col = AGENT_COLOR.mir, r = baseBody(col, 0xcfe3dc);
  const snout = ball(0.3, 0x4f8a80); snout.scale.set(1.1, 0.72, 0.8); snout.position.set(0, -0.14, 0.44); r.head.add(snout);
  for (const s of [-1, 1]) { const n = ball(0.035, 0x1f3f3a, { ws: 8, hs: 6, shadow: false }); n.position.set(s * 0.1, -0.08, 0.68); r.head.add(n); }
  r.eyes = face(r.head, { eyeY: 0.18, eyeX: 0.23, eyeZ: 0.5, mouthY: -0.26 });
  r.head.children.filter(c => c.geometry?.type === "TorusGeometry").forEach(m => { m.position.z = 0.7; m.position.y = -0.25; });
  for (const s of [-1, 1]) {
    const horn = cone(0.1, 0.36, C.cream, { seg: 14 }); horn.position.set(s * 0.26, 0.58, -0.05); horn.rotation.z = -s * 0.32; r.head.add(horn);
    const ear = ball(0.13, 0x4f8a80, { ws: 12, hs: 8 }); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.6, 0.12, -0.05); ear.rotation.z = s * 0.5; r.head.add(ear);
  }
  for (let i = 0; i < 3; i++) { const sp = cone(0.08, 0.18, C.warm, { seg: 10 }); sp.position.set(0, 0.58 - i * 0.22, -0.6 + i * 0.06); sp.rotation.x = -0.5 - i * 0.25; r.head.add(sp); }
  // 날개
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.quadraticCurveTo(0.5, 0.15, 0.62, 0.55); wingShape.quadraticCurveTo(0.42, 0.42, 0.36, 0.5);
  wingShape.quadraticCurveTo(0.25, 0.32, 0.12, 0.4); wingShape.quadraticCurveTo(0.12, 0.2, 0, 0);
  const wg = new THREE.ExtrudeGeometry(wingShape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  r.wings = [-1, 1].map(s => { const w = new THREE.Mesh(wg, mat(C.warm)); w.castShadow = true; w.scale.set(s, 1, 1); w.position.set(s * 0.18, 0.55, -0.48); w.rotation.y = s * 0.5; r.body.add(w); return w; });
  // 꼬리
  const tailG = new THREE.Group(); tailG.position.set(0, 0.12, -0.45); r.body.add(tailG);
  const t1 = cone(0.22, 0.8, col, { seg: 16 }); t1.rotation.x = -Math.PI / 2 - 0.5; t1.position.set(0, -0.1, -0.3); tailG.add(t1);
  const tip = cone(0.12, 0.22, C.warm, { seg: 4 }); tip.rotation.x = -Math.PI / 2 - 0.5; tip.position.set(0, -0.3, -0.68); tailG.add(tip);
  r.tail = tailG;
  // 서류판(오른손)
  const board = grp(A(rbox(0.42, 0.55, 0.04, C.woodLight, { r: 0.03 }), { position: V(0, 0, 0.12) }),
    A(rbox(0.34, 0.42, 0.02, 0xfffdf8, { r: 0.01 }), { position: V(0, -0.02, 0.15) }),
    A(rbox(0.16, 0.06, 0.05, C.metal, { r: 0.02 }), { position: V(0, 0.27, 0.13) }));
  board.rotation.x = -1.1; r.arms[1].hand.add(board); r.prop = board;
  r.work = "sort";
  return r;
}

function buildMaru() {
  const col = AGENT_COLOR.maru, r = baseBody(col);
  r.eyes = face(r.head);
  // 지붕(산마루) 모자: 세모 기둥 + 용마루
  const s = new THREE.Shape(); s.moveTo(-0.78, 0); s.lineTo(0, 0.56); s.lineTo(0.78, 0); s.lineTo(-0.78, 0);
  const roofG = new THREE.ExtrudeGeometry(s, { depth: 1.15, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  roofG.translate(0, 0, -0.575);
  const roof = new THREE.Mesh(roofG, mat(C.orange)); roof.castShadow = true; roof.rotation.y = Math.PI / 2; roof.position.y = 0.42; roof.scale.set(0.86, 0.86, 0.86); r.head.add(roof);
  const ridge = rbox(0.15, 0.13, 1.2, 0x7d4f34, { r: 0.05 }); ridge.position.y = 0.9; r.head.add(ridge);
  const flag = grp(A(cyl(0.02, 0.02, 0.5, C.woodDark, { seg: 8 }), { position: V(0, 0.25, 0) }),
    A(rbox(0.26, 0.16, 0.02, C.primary, { r: 0.02 }), { position: V(0.13, 0.42, 0) }));
  flag.position.set(0, 0.92, 0.4); r.head.add(flag); r.flag = flag;
  // 배낭
  const pack = rbox(0.74, 0.8, 0.36, C.green, { r: 0.14 }); pack.position.set(0, 0.5, -0.6); r.body.add(pack);
  const flap = rbox(0.6, 0.26, 0.1, 0x55705a, { r: 0.05 }); flap.position.set(0, 0.78, -0.42); r.body.add(flap);
  const roll = cyl(0.13, 0.13, 0.82, C.cream, { seg: 14 }); roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.98, -0.6); r.body.add(roll);
  const scarf = torus(0.42, 0.09, C.primary); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.0; r.body.add(scarf);
  // 돋보기(오른손)
  const mag = grp(A(cyl(0.04, 0.05, 0.4, C.woodDark, { seg: 10 }), { position: V(0, -0.05, 0.15), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }),
    A(torus(0.2, 0.045, C.metal, { metal: 0.4, rough: 0.4 }), { position: V(0, 0, 0.55) }),
    A(new THREE.Mesh(new THREE.CircleGeometry(0.19, 24), mat(0xcfe6ef, { opacity: 0.55, rough: 0.1 })), { position: V(0, 0, 0.55) }));
  mag.children[1].rotation.y = 0; mag.children[2].rotation.y = 0;
  r.arms[1].hand.add(mag); r.prop = mag;
  r.work = "read";
  return r;
}

const BUILDERS = { moru: buildMoru, mir: buildMir, maru: buildMaru };
export const SCALE = 1.35;                         // 큼직하게: 가구보다 한 뼘 크게

export class Character {
  constructor(id, scene) {
    this.id = id; A(this, BUILDERS[id]());
    this.root.userData.agent = id;
    this.root.traverse(o => { o.userData.agent = id; });
    scene.add(this.root);
    // 고른 표시(발밑 고리)
    this.ring = torus(0.95, 0.06, AGENT_COLOR[id], { shadow: false, emissive: AGENT_COLOR[id], ei: 0.4 });
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.04; this.ring.visible = false; this.root.add(this.ring);
    this.shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.08, depthWrite: false }));
    this.shadowDisc.rotation.x = -Math.PI / 2; this.shadowDisc.position.y = 0.02; this.root.add(this.shadowDisc);
    this.pose = "idle"; this.path = []; this.face = 0; this.sitH = 0; this.speed = 3.4;
    this.j = { legL: 0, legR: 0, armLx: 0, armLz: 0.12, armRx: 0, armRz: -0.12, lean: 0, headX: 0, headY: 0, headZ: 0, hop: 0, twist: 0 };
    this.phase = Math.random() * 10; this.nextBlink = 2 + Math.random() * 3; this.carried = null; this.onStrike = null; this.lastStrike = 0;
  }
  place(x, z, face = 0) { this.root.position.set(x, 0, z); this.root.rotation.y = face; this.face = face; }
  get pos() { return this.root.position; }
  walk(path, then) { this.path = path.slice(); this.then = then; if (this.path.length) this.pose = this.carried ? "carry" : "walk"; else then?.(); }
  setPose(p, face, sitH = 0) { this.pose = p; if (face != null) this.face = face; this.sitH = sitH; }
  get moving() { return this.path.length > 0; }
  carry(obj) { this.carried = obj; this.root.add(obj); obj.position.set(0, 1.25, 0.8); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1 / SCALE); }
  release() { const o = this.carried; this.carried = null; return o; }   // 꺼낸 쪽에서 크기를 1로 되돌린다
  headTop(v = new THREE.Vector3()) { return this.root.localToWorld(v.set(0, this.pose === "sit" ? 2.55 : 2.95, 0)); }
  select(on) { this.ring.visible = on; }

  update(dt, t, reduce) {
    // 걷기
    if (this.path.length) {
      const p = this.root.position, [tx, tz] = this.path[0], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      const step = this.speed * SCALE * dt * (reduce ? 3 : 1);
      if (d <= step) { p.x = tx; p.z = tz; this.path.shift(); if (!this.path.length) { const f = this.then; this.then = null; this.pose = this.carried ? "carryIdle" : "idle"; f?.(); } }
      else { p.x += dx / d * step; p.z += dz / d * step; this.turnTo(Math.atan2(dx, dz), dt, 10); }
    } else this.turnTo(this.face, dt, 6);

    const k = 1 - Math.exp(-dt * 11), T = t + this.phase, J = this.j, g = {
      legL: 0, legR: 0, armLx: 0, armLz: 0.14, armRx: 0, armRz: -0.14, lean: 0, headX: 0, headY: Math.sin(T * 0.45) * 0.22, headZ: 0, hop: 0, twist: 0,
    };
    const walking = this.pose === "walk" || this.pose === "carry";
    if (walking) {
      const s = Math.sin(T * 9);
      g.legL = s * 0.6; g.legR = -s * 0.6; g.hop = Math.abs(Math.cos(T * 9)) * 0.09; g.lean = 0.08; g.headY = 0;
      if (this.pose === "carry") { g.armLx = g.armRx = -1.35; g.armLz = 0.05; g.armRz = -0.05; }
      else { g.armLx = -s * 0.55; g.armRx = s * 0.55; }
    } else switch (this.pose) {
      case "carryIdle": g.armLx = g.armRx = -1.35; break;
      case "work":
        if (this.work === "hammer") {
          const p = (T * 1.5) % 1;
          g.armRx = p < 0.62 ? lerp(-0.5, -2.7, ease(p / 0.62)) : lerp(-2.7, -0.45, Math.min(1, (p - 0.62) / 0.12));
          g.armLx = -0.5; g.lean = 0.12 + (p > 0.62 && p < 0.8 ? 0.08 : 0); g.headX = 0.25; g.headY = 0;
          if (p > 0.72 && T - this.lastStrike > 0.4) { this.lastStrike = T; this.onStrike?.(this); }
        } else if (this.work === "sort") {
          g.armLx = -1.0 + Math.sin(T * 3) * 0.35; g.armRx = -1.0 - Math.sin(T * 3) * 0.35; g.headX = 0.3; g.headY = Math.sin(T * 1.4) * 0.3; g.lean = 0.12;
          if (this.tail) this.tail.rotation.y = Math.sin(T * 4) * 0.35;
        } else {
          g.armRx = -1.85 + Math.sin(T * 1.3) * 0.15; g.armRz = -0.25; g.armLx = -0.7; g.headY = Math.sin(T * 0.9) * 0.4; g.headX = 0.15; g.twist = Math.sin(T * 0.9) * 0.12;
        }
        break;
      case "review":
        g.lean = 0.22; g.armRx = -2.15; g.armRz = 0.45; g.armLx = -0.6; g.headZ = Math.sin(T * 0.7) * 0.16; g.headX = 0.2 + Math.max(0, Math.sin(T * 2.2)) * 0.1; g.headY = 0;
        break;
      case "wait": {
        const p = (T * 0.95) % 1; g.hop = p < 0.32 ? Math.sin(p / 0.32 * Math.PI) * 0.38 : 0;
        g.armRx = -2.75; g.armRz = -0.35 + Math.sin(T * 9) * 0.35; g.armLz = 0.35; g.headY = 0; g.headZ = Math.sin(T * 2) * 0.08;
        g.legL = g.legR = g.hop > 0.05 ? -0.25 : 0;
        break;
      }
      case "sit":
        g.hop = this.sitH - 0.5; g.legL = g.legR = -1.45; g.armLx = g.armRx = -0.35; g.armLz = 0.3; g.armRz = -0.3; g.headX = 0.08 + Math.sin(T * 0.6) * 0.06; g.lean = -0.05;
        break;
      default:
        g.armLz = 0.14 + Math.sin(T * 1.2) * 0.04; g.armRz = -g.armLz;
    }
    if (reduce && !walking) { g.hop *= 0.3; }
    for (const key in g) J[key] = lerp(J[key], g[key], key === "hop" && this.pose === "wait" ? 1 : k);
    this.legs[0].rotation.x = J.legL; this.legs[1].rotation.x = J.legR;
    this.arms[0].rotation.x = J.armLx; this.arms[0].rotation.z = J.armLz; this.arms[1].rotation.x = J.armRx; this.arms[1].rotation.z = J.armRz;
    this.body.rotation.x = J.lean; this.body.rotation.y = J.twist; this.head.rotation.set(J.headX, J.headY, J.headZ);
    this.hop.position.y = J.hop;
    this.torso.scale.y = 1 + Math.sin(T * 2.2) * 0.015;
    if (this.wings) this.wings.forEach((w, i) => w.rotation.y = (i ? 0.5 : -0.5) + Math.sin(T * (walking ? 10 : 2.5)) * 0.2 * (i ? 1 : -1));
    if (this.flag) this.flag.rotation.z = Math.sin(T * (walking ? 7 : 2)) * 0.18;
    // 눈 깜빡임
    this.nextBlink -= dt;
    const closed = this.nextBlink < 0 && this.nextBlink > -0.13;
    if (this.nextBlink < -0.13) this.nextBlink = 2.2 + Math.random() * 3.5;
    this.eyes.forEach(e => e.scale.y = closed ? 0.12 : 1);
    if (this.ring.visible) this.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.05);
  }
  turnTo(target, dt, rate) {
    let a = this.root.rotation.y, d = ((target - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.root.rotation.y = a + d * Math.min(1, dt * rate);
  }
}
