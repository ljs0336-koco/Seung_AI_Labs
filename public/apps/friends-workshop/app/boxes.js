// 업무 상자 — 업무 하나 = 큼직한 서류 상자 하나. 책임자 색 띠와 번호 딱지를 붙인다.
import * as THREE from "three";
import { AGENT_COLOR, C, rbox, canvasTexture, FONT, hex, roundRect } from "./kit.js";

const SIZE = 0.62;
const stickerCache = new Map();
function sticker(id, color) {
  const key = id + color; if (stickerCache.has(key)) return stickerCache.get(key);
  const tex = canvasTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = "#fffdf8"; roundRect(ctx, 4, 4, w - 8, h - 8, 26); ctx.fill();
    ctx.fillStyle = hex(color); roundRect(ctx, 4, 4, w - 8, 40, 20); ctx.fill(); ctx.fillRect(4, 26, w - 8, 18);
    ctx.fillStyle = "#2d3431"; ctx.font = `800 64px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(id, w / 2, h * 0.64);
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  stickerCache.set(key, m); return m;
}

export function makeBox(task) {
  const color = AGENT_COLOR[task.owner] ?? C.warm;
  const g = new THREE.Group();
  const body = rbox(SIZE, SIZE * 0.8, SIZE, 0xe9d7b5, { r: 0.07 }); body.position.y = SIZE * 0.4; g.add(body);
  const lid = rbox(SIZE + 0.04, 0.1, SIZE + 0.04, 0xdcc49b, { r: 0.04 }); lid.position.y = SIZE * 0.8; g.add(lid);
  const band = rbox(SIZE + 0.02, 0.12, SIZE + 0.02, color, { r: 0.03 }); band.position.y = SIZE * 0.45; g.add(band);
  for (const [ry, z] of [[0, SIZE / 2 + 0.012], [Math.PI, -(SIZE / 2 + 0.012)]]) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.29), sticker(task.id, color));
    st.position.set(0, SIZE * 0.28, z); st.rotation.y = ry; g.add(st);
  }
  // 확인 기다리는 상자에는 작은 깃발
  const pole = rbox(0.03, 0.42, 0.03, C.metal, { r: 0.01 }); pole.position.set(0.22, SIZE * 0.8 + 0.21, 0.22);
  const flag = rbox(0.2, 0.13, 0.02, C.warn, { r: 0.02 }); flag.position.set(0.32, SIZE * 0.8 + 0.35, 0.22);
  const flagG = new THREE.Group(); flagG.add(pole, flag); g.add(flagG); g.userData.flag = flagG;
  g.traverse(o => { o.userData.taskId = task.id; });
  g.userData.taskId = task.id; g.userData.owner = task.owner;
  setBoxStage(g, task.stage);
  return g;
}
export function setBoxStage(box, stage) { box.userData.stage = stage; box.userData.flag.visible = stage === "사용자 확인"; }

// 상자 날려 옮기기(포물선) · 나타나기 · 사라지기
export class BoxAnim {
  constructor() { this.list = []; }
  fly(obj, to, dur = 0.7, arc = 1.2, done) {
    this.list.push({ obj, from: obj.position.clone(), to: to.clone(), t: 0, dur, arc, done, kind: "fly" });
  }
  pop(obj) { obj.scale.setScalar(0.01); this.list.push({ obj, t: 0, dur: 0.45, kind: "pop" }); }
  vanish(obj, done) { this.list.push({ obj, t: 0, dur: 0.4, kind: "vanish", done }); }
  update(dt) {
    for (const a of this.list) {
      a.t = Math.min(a.dur, a.t + dt); const k = a.t / a.dur, e = k * k * (3 - 2 * k);
      if (a.kind === "fly") { a.obj.position.lerpVectors(a.from, a.to, e); a.obj.position.y += Math.sin(Math.PI * k) * a.arc; }
      else if (a.kind === "pop") { const s = k < 0.7 ? (k / 0.7) * 1.15 : 1.15 - (k - 0.7) / 0.3 * 0.15; a.obj.scale.setScalar(Math.max(0.01, s)); }
      else if (a.kind === "vanish") a.obj.scale.setScalar(Math.max(0.01, 1 - e));
    }
    const fin = this.list.filter(a => a.t >= a.dur); this.list = this.list.filter(a => a.t < a.dur);
    fin.forEach(a => a.done?.());
  }
  cancel(obj) { this.list = this.list.filter(a => a.obj !== obj); obj.scale.setScalar(1); }
  busy(obj) { return this.list.some(a => a.obj === obj); }
}
