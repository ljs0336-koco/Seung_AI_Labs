// 세 친구의 작업실 — 시작점: 무대·작업실·캐릭터·연출·데이터·화면 틀을 잇는다.
import * as THREE from "three";
import { createStage } from "./stage.js";
import { createNav } from "./nav.js";
import { buildRoom } from "./room.js";
import { Character } from "./characters.js";
import { createDirector } from "./director.js";
import { createStore } from "./data.js";
import { createUI } from "./ui.js";
import { loadProps } from "./props.js";

const $ = id => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

async function boot() {
  try { await Promise.race([document.fonts.load("700 40px Pretendard"), new Promise(r => setTimeout(r, 2500))]); } catch {}
  let stage;
  try { stage = createStage($("scene"), $("stage")); }
  catch (e) { $("loading").textContent = "이 브라우저에서는 3D 화면을 열 수 없어요. 크롬·엣지 최신판에서 열어 주세요."; console.error(e); return; }

  await loadProps("app/props.json");              // Kenney 소품(없으면 직접 만든 도형으로)
  const nav = createNav();
  const room = buildRoom(stage.scene, nav);
  const chars = Object.fromEntries(["mir", "maru", "moru"].map(id => [id, new Character(id, stage.scene)]));
  const anvilTop = new THREE.Vector3(8.55, 1.22, 3.5);
  chars.moru.onStrike = c => { if (c.pose === "work") stage.sparks(anvilTop); };
  const director = createDirector({ scene: stage.scene, room, nav, chars, fx: stage });

  let ui = null;
  const store = createStore(d => {
    director.sync(d);
    stage.setPickables([...Object.values(chars).map(c => c.root), ...[...director.boxes.values()].map(b => b.obj)]);
    ui?.render(d);
    $("loading").hidden = true;
  });
  ui = createUI({ store, stage, director, chars, room });
  stage.onFrame((dt, t) => {
    room.tick(t);
    for (const c of Object.values(chars)) c.update(dt, t, reduce);
    director.update(dt);
    ui.frame();
  });
  await store.start();
  if (store.data) ui.render(store.data);
}
boot();
