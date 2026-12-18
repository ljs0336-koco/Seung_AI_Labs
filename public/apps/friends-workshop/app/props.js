// Kenney(CC0) 소품 — tools/bake-kenney.mjs 가 구운 모양(app/props.json)을 읽어 Labs 색으로 다시 칠하고,
// 조금 더 통통하게(가로·세로를 키워) 세운다. 파일이 없으면 hasProps() 가 false 라 작업실은 직접 만든 도형을 쓴다.
import * as THREE from "three";
import { C, mat } from "./kit.js";

let LIB = null;
const GEO = new Map();
export async function loadProps(url = "app/props.json") {
  try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); LIB = (await r.json()).props; }
  catch { LIB = null; }
  return !!LIB;
}
export const hasProps = () => !!LIB;

// Kenney 재질 이름 → Labs 색. 원본의 밝은 청록 잎·주황 화분·빨간 천을 그대로 쓰지 않는다.
const PAINT = {
  wood: C.woodLight, woodDark: C.wood, woodBarkDark: 0x8d4a38,
  plant: 0x6f8a68, grass: 0x6f8a68, leafsGreen: 0x6d8a5f,
  metal: 0xb9bdb7, metalMedium: C.metal, metalDark: C.ink,
  carpet: C.primary, carpetDarker: C.warn, carpetWhite: C.cream,
  lamp: { color: 0xfff1cf, emissive: 0xffd889, ei: 0.75 },
  colorYellow: 0xdcae4f, _defaultMat: 0x5b4636,
};
const TERRACOTTA = { wood: 0xb8694c, woodBarkDark: 0x8d4a38 };

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function geo(key, i) {
  const id = key + "#" + i; if (GEO.has(id)) return GEO.get(id);
  const p = LIB[key].parts[i], g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(bytes(p.p).buffer), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(bytes(p.n).buffer), 3, true));
  g.setIndex(new THREE.BufferAttribute(p.i32 ? new Uint32Array(bytes(p.i).buffer) : new Uint16Array(bytes(p.i).buffer), 1));
  g.computeBoundingSphere(); GEO.set(id, g); return g;
}

// 소품 하나: h(높이) 또는 s(배율)로 크기를 정하고, fat 만큼 가로·세로를 더 키워 통통하게
export function prop(key, { h, s, fat = 1.12, paint = {} } = {}) {
  const P = LIB[key], k = s ?? (h ? h / P.size[1] : 1), g = new THREE.Group();
  P.parts.forEach((part, i) => {
    const pt = paint[part.m] ?? PAINT[part.m] ?? 0xcccccc, o = typeof pt === "number" ? { color: pt } : pt;
    const m = new THREE.Mesh(geo(key, i), mat(o.color, o)); m.castShadow = true; m.receiveShadow = true; g.add(m);
  });
  g.scale.set(k * fat, k, k * fat);
  g.userData.size = [P.size[0] * k * fat, P.size[1] * k, P.size[2] * k * fat];
  return g;
}

// 화분: Kenney 화분과 풀을 맞붙여 새 조합으로. 반환값의 userData.size 로 길막을 잡는다.
export function planter(kind, leaf = PAINT.plant) {
  const g = new THREE.Group(), stack = (pot, top, sink, potOpt, topOpt) => {
    const a = prop(pot, potOpt), b = prop(top, topOpt); b.position.y = a.userData.size[1] * sink; g.add(a, b);
    g.userData.size = [Math.max(a.userData.size[0], b.userData.size[0]), b.position.y + b.userData.size[1], Math.max(a.userData.size[2], b.userData.size[2])];
  };
  if (kind === "leafy") stack("potSmall", "bushLarge", 0.86, { s: 3.4, paint: TERRACOTTA }, { s: 3.7, fat: 1.08, paint: { grass: leaf } });
  else if (kind === "wide") stack("potLarge", "bushDetailed", 0.72, { s: 2.5, paint: TERRACOTTA }, { s: 2.4, fat: 1.0, paint: { grass: leaf } });
  else if (kind === "cactus") stack("potSmall", "cactusTall", 0.6, { s: 3.2, paint: TERRACOTTA }, { s: 2.7, fat: 1.08 });
  else if (kind === "flowers") stack("potSmall", "flowerYellow", 0.7, { s: 1.45, paint: TERRACOTTA }, { s: 1.9, paint: { grass: leaf } });
  else { const a = prop("pottedPlant", { h: 2.4, fat: 1.2, paint: { plant: leaf } }); g.add(a); g.userData.size = a.userData.size; }
  return g;
}
