// 연출 — 데이터가 바뀌면 상자를 장소에 놓고, 단계가 바뀐 상자는 책임자가 직접 들고 옮긴다.
// 캐릭터는 상태에 따라 자기 자리로 걸어간다: 일함→작업 공간, 검토→검토 테이블, 확인 기다림→창구, 쉼→소파.
import * as THREE from "three";
import { makeBox, setBoxStage, BoxAnim } from "./boxes.js";
import { STAGES } from "./data.js";

export function createDirector({ scene, room, nav, chars, fx }) {
  const boxes = new Map();          // taskId → { obj, stage, owner, busy }
  const anim = new BoxAnim();
  const queue = { mir: [], maru: [], moru: [] };
  const doing = { mir: null, maru: null, moru: null };
  let data = null, first = true;
  const bubble = { mir: null, maru: null, moru: null };

  const slotPos = (stage, owner, k) => stage === "책임자 작업" ? room.slots[stage][owner](k) : room.slots[stage](k);
  function layout() {               // 장소마다 상자 순서대로 자리 번호
    const out = new Map(), groups = new Map();
    for (const t of data.tasks) {
      const key = t.stage === "책임자 작업" ? t.stage + t.owner : t.stage;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(t);
    }
    for (const [, list] of groups) {
      const sorted = list.slice().sort((a, b) => (a.stage === "완료" ? (b.updated || "").localeCompare(a.updated || "") : a.id.localeCompare(b.id)));
      sorted.forEach((t, k) => { if (!(t.stage === "완료" && k >= 12)) out.set(t.id, slotPos(t.stage, t.owner, k)); });
    }
    return out;
  }

  function sync(d) {
    data = d;
    const pos = layout(), seen = new Set(), moves = [];
    for (const t of d.tasks) {
      seen.add(t.id);
      let b = boxes.get(t.id);
      const target = pos.get(t.id);
      if (!b) {
        const obj = makeBox(t); scene.add(obj);
        b = { obj, stage: t.stage, owner: t.owner, busy: false }; boxes.set(t.id, b);
        if (target) { obj.position.copy(target); if (!first) anim.pop(obj); } else obj.visible = false;
        continue;
      }
      if (b.stage !== t.stage) { moves.push({ t, b, from: b.stage }); b.stage = t.stage; continue; }
      if (!b.busy) {
        if (!target) { b.obj.visible = false; continue; }
        b.obj.visible = true;
        if (b.obj.position.distanceTo(target) > 0.05 && !anim.busy(b.obj)) anim.fly(b.obj, target, 0.5, 0.5);
      }
    }
    for (const [id, b] of boxes) if (!seen.has(id)) {
      boxes.delete(id);
      if (b.busy) {
        if (doing[b.owner] && doing[b.owner].id === id) { b.gone = true; continue; }    // 들고 가는 중이면 내려놓을 때 사라진다
        queue[b.owner] = queue[b.owner].filter(j => j.id !== id);
      }
      anim.cancel(b.obj); anim.vanish(b.obj, () => scene.remove(b.obj));
    }
    const instant = first || moves.length > 4;
    for (const { t, b, from } of moves) {
      const target = pos.get(t.id);
      if (instant || !chars[t.owner]) { setBoxStage(b.obj, t.stage); if (target) { b.obj.visible = true; b.obj.position.copy(target); } else b.obj.visible = false; continue; }
      b.busy = true;
      queue[t.owner].push({ id: t.id, from, to: t.stage, b });
    }
    first = false;
  }

  // ---------- 심부름: 상자 들어 옮기기 ----------
  function go(c, spot, then) { c.walk(nav.path([c.pos.x, c.pos.z], [spot.x, spot.z]), () => { c.setPose(c.carried ? "carryIdle" : "idle", spot.face); then?.(); }); }
  function next(id) {
    const c = chars[id], job = queue[id].shift();
    if (!job) { doing[id] = null; settle(id); return; }
    const b = job.b;
    doing[id] = job; bubble[id] = { kind: "errand", text: `${job.id} → ${job.to}` };
    const fromSpot = room.approach[job.from](id), toSpot = room.approach[job.to](id);
    go(c, fromSpot, () => {
      anim.cancel(b.obj); scene.remove(b.obj); c.carry(b.obj); b.obj.visible = true;
      setTimeout(() => {
        go(c, toSpot, () => {
          const obj = c.release(); const w = obj.getWorldPosition(new THREE.Vector3());
          c.root.remove(obj); scene.add(obj); obj.position.copy(w); obj.scale.setScalar(1);
          setBoxStage(obj, job.to);
          const target = layout().get(job.id);
          if (b.gone || !target) anim.vanish(obj, () => scene.remove(obj));
          else anim.fly(obj, target, 0.55, 0.7, () => { b.busy = false; relayout(); });
          fx?.puff(w);
          setTimeout(() => next(id), 350);
        });
      }, 250);
    });
  }
  function relayout() {
    const pos = layout();
    for (const [id, b] of boxes) { const p = pos.get(id); if (!b.busy && p && !anim.busy(b.obj) && b.obj.position.distanceTo(p) > 0.05) { b.obj.visible = true; anim.fly(b.obj, p, 0.45, 0.4); } }
  }

  // ---------- 평소 자리 ----------
  function baseOf(id) {
    const st = (data && data.status[id]) || { state: "idle" }, task = data && data.tasks.find(t => t.id === st.task);
    let state = st.state;
    if (state === "working" && task && task.stage === "교차 검토" && task.owner !== id) state = "reviewing";
    if (state === "reviewing") return { spot: room.spots.review[id], pose: "review", kind: "review", text: st.message };
    if (state === "waiting" || state === "question") return { spot: room.spots.wait[id], pose: "wait", kind: "wait", text: st.message || "사용자 확인 필요" };
    if (state === "working") return { spot: room.spots.work[id], pose: "work", kind: "work", text: st.message };
    return { spot: room.spots.rest[id], pose: "sit", kind: "rest", text: st.message };
  }
  function settle(id) {
    const c = chars[id], b = baseOf(id);
    bubble[id] = { kind: b.kind, text: b.text };
    const there = Math.hypot(c.pos.x - b.spot.x, c.pos.z - b.spot.z) < 0.1;
    if (there) { c.setPose(b.pose, b.spot.face, b.spot.sit || 0); return; }
    if (c.pose === "sit") c.setPose("idle");
    c.walk(nav.path([c.pos.x, c.pos.z], [b.spot.x, b.spot.z]), () => { if (!doing[id]) c.setPose(b.pose, b.spot.face, b.spot.sit || 0); });
  }
  function placeAll() {             // 처음에는 걸어가지 않고 바로 자리에
    for (const id of Object.keys(chars)) { const b = baseOf(id); chars[id].place(b.spot.x, b.spot.z, b.spot.face); chars[id].setPose(b.pose, b.spot.face, b.spot.sit || 0); bubble[id] = { kind: b.kind, text: b.text }; }
  }

  return {
    sync(d) { const firstTime = first; sync(d); if (firstTime) placeAll(); else for (const id of Object.keys(chars)) if (!doing[id]) next(id); },
    update(dt) { anim.update(dt); },
    bubble, boxes, stagesOrder: STAGES,
  };
}
