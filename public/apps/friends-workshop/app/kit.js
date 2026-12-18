// 작은 3D 도구 모음 — Labs 색, 재질, 둥근 상자·원기둥·공, 글자 그림(캔버스) 만들기
import * as THREE from "three";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";

// Seung AI Labs 토큰(src/styles/tokens.css)에서 가져온 색 + 작업실용 나무·벽 색
export const C = {
  primary: 0x2f6b63, primaryDark: 0x24564f, bg: 0xf5f2ea, surface: 0xfffdf8, soft: 0xefede5, muted: 0xe7e3d9,
  text: 0x2d3431, text2: 0x68706b, border: 0xd8d4ca, warm: 0xa98046, warn: 0xa65c45, green: 0x668064,
  blue: 0x5b7482, orange: 0xa66b47, purple: 0x746b80,
  floor: 0xe6d8bd, floorEdge: 0xcdb994, wall: 0xfaf6ee, wallTrim: 0xd9cdb6,
  wood: 0xc49a6c, woodDark: 0x8f6a45, woodLight: 0xdcbf96, metal: 0x4a524e, cream: 0xf3e8d3, ink: 0x2b2f2d,
};
export const AGENT_COLOR = { mir: C.primary, maru: 0xb98a4e, moru: C.blue };

const cache = new Map();
export function mat(color, o = {}) {
  const key = [color, o.rough, o.metal, o.emissive, o.ei, o.opacity, o.flat].join("|");
  if (!o.unique && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, flatShading: !!o.flat,
    emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1,
    transparent: o.opacity != null, opacity: o.opacity ?? 1,
  });
  if (!o.unique) cache.set(key, m);
  return m;
}
function mesh(geo, color, o = {}) {
  const m = new THREE.Mesh(geo, o.material || mat(color, o));
  m.castShadow = o.shadow !== false; m.receiveShadow = true;
  return m;
}
// 둥근 상자: (가로, 높이, 깊이). 놓을 때 y 는 바닥 높이(base) 기준
export function rbox(w, h, d, color, o = {}) {
  const r = Math.min(o.r ?? 0.08, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  return mesh(new RoundedBoxGeometry(w, h, d, o.seg ?? 3, Math.max(r, 0.001)), color, o);
}
export function cyl(rt, rb, h, color, o = {}) { return mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 28), color, o); }
export function ball(r, color, o = {}) { return mesh(new THREE.SphereGeometry(r, o.ws ?? 28, o.hs ?? 18), color, o); }
export function capsule(r, len, color, o = {}) { return mesh(new THREE.CapsuleGeometry(r, len, 6, 16), color, o); }
export function cone(r, h, color, o = {}) { return mesh(new THREE.ConeGeometry(r, h, o.seg ?? 20), color, o); }
export function torus(r, t, color, o = {}) { return mesh(new THREE.TorusGeometry(r, t, 12, 36, o.arc ?? Math.PI * 2), color, o); }
// 바닥 높이 base 위에 올려 둔다(가운데가 아니라 밑면 기준)
export function put(obj, x, base, z, h) {
  if (h == null) { obj.geometry?.computeBoundingBox?.(); const b = obj.geometry?.boundingBox; h = b ? b.max.y - b.min.y : 0; }
  obj.position.set(x, base + h / 2, z); return obj;
}
export function grp(...kids) { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; }

// 글자·그림을 캔버스로 그려 평면 재질로
export function canvasTexture(w, h, draw) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d"); draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  tex.userData.redraw = fn => { fn(ctx, w, h); tex.needsUpdate = true; };
  return tex;
}
export function plane(w, h, tex, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent: !!o.transparent, emissive: o.glow ? 0xffffff : 0, emissiveMap: o.glow ? tex : null, emissiveIntensity: o.glow ?? 0 }));
  m.receiveShadow = true; return m;
}
export const FONT = "'Pretendard', 'Noto Sans KR', sans-serif";
export const hex = n => "#" + n.toString(16).padStart(6, "0");
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// 위치·회전·크기는 읽기 전용 속성이라 Object.assign 대신 이것으로 넣는다
export function A(o, p = {}) {
  for (const [k, v] of Object.entries(p)) {
    if ((k === "position" || k === "rotation" || k === "scale") && v && o[k]?.copy) o[k].copy(v); else o[k] = v;
  }
  return o;
}
