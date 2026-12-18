// 화면 틀 — 위 막대, 오른쪽 세 친구 카드·활동 로그, 장면 위 이름표·말풍선·장소 이름, 아래 흐름 줄, 협업 보드.
// 기록 제목은 실제 파일에서 오므로 글은 모두 textContent 로만 넣는다.
import * as THREE from "three";
import { AGENTS, STAGES, nameOf } from "./data.js";

const $ = id => document.getElementById(id);
function el(tag, cls, text, attrs) {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}
const cut = (s, n) => { const a = Array.from(String(s || "")); return a.length > n ? a.slice(0, n).join("") + "…" : a.join(""); };
const pad = n => String(n).padStart(2, "0");
function when(iso) {
  const d = new Date(iso), now = new Date();
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.toDateString() === now.toDateString() ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}
const STATE = {
  working: ["일하는 중", "work"], reviewing: ["검토 중", "review"], waiting: ["확인 기다림", "wait"], question: ["확인 기다림", "wait"], idle: ["쉬는 중", "rest"],
};
const BUB_LABEL = { work: "작업", review: "검토", wait: "확인 요청", errand: "옮기는 중", rest: "휴식" };
const STAGE_HINT = { 요청: "사용자가 맡김", "책임자 작업": "한 명이 끝까지", "교차 검토": "다른 한 명이 오류 찾기", "사용자 확인": "승인·결정", 완료: "인계 기록까지" };
const STAGE_FOCUS = { 요청: "요청", "책임자 작업": null, "교차 검토": "교차 검토", "사용자 확인": "사용자 확인", 완료: "완료" };

export function createUI({ store, stage, director, chars, room }) {
  let data = null, selected = null, labelsOn = true, boardSig = "";
  const overlay = $("overlay"), tags = {}, zones = [];

  // ---------- 장면 위 이름표·말풍선 ----------
  for (const a of AGENTS) {
    const t = el("div", "tag " + a.id); t.append(el("span", "bub"), el("span", "nm", a.name));
    t.addEventListener("click", () => select(a.id, true)); overlay.append(t); tags[a.id] = t;
  }
  for (const z of room.labels) {
    const n = el("button", "zone", z.text, { type: "button", title: `${z.text}(으)로 가까이` });
    n.addEventListener("click", () => { const f = room.focus[z.stage]; if (f) stage.focus(f[0], f[2], 26); });
    overlay.append(n); zones.push({ n, v: new THREE.Vector3(...z.at) });
  }
  const tip = el("div", "tip"); tip.hidden = true; overlay.append(tip);

  // ---------- 위 막대 단추 ----------
  $("btn-board").onclick = () => openBoard();
  $("board-close").onclick = closeBoard;
  $("board").addEventListener("click", e => { if (e.target.id === "board") closeBoard(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("board").hidden) closeBoard(); });
  $("btn-labels").onclick = () => { labelsOn = !labelsOn; $("btn-labels").setAttribute("aria-pressed", labelsOn); overlay.classList.toggle("no-zones", !labelsOn); };
  $("btn-home").onclick = () => { stage.home(); select(null); };
  $("btn-auto").onclick = () => { store.setAuto(!store.auto); $("btn-auto").setAttribute("aria-pressed", store.auto); $("btn-auto").textContent = store.auto ? "흐름 멈추기" : "흐름 이어 가기"; };
  $("btn-step").onclick = () => store.stepNow();
  $("zoom-in").onclick = () => stage.zoom(0.85); $("zoom-out").onclick = () => stage.zoom(1.18);
  $("turn-l").onclick = () => stage.turn(-0.25); $("turn-r").onclick = () => stage.turn(0.25);

  // ---------- 장면 고르기 ----------
  stage.onHover((hit, e) => {
    if (!hit || !data) { tip.hidden = true; return; }
    const r = overlay.getBoundingClientRect(); tip.replaceChildren();
    if (hit.agent) { const st = data.status[hit.agent] || {}; tip.append(el("b", null, nameOf(hit.agent)), el("span", null, cut(st.message, 60))); }
    else { const t = data.tasks.find(x => x.id === hit.taskId); if (!t) { tip.hidden = true; return; }
      tip.append(el("b", null, `${t.id} ${cut(t.title, 40)}`), el("span", null, `${t.stage} · 책임 ${nameOf(t.owner)}${t.reviewer ? " · " + (t.guess ? "함께 " : "검토 ") + nameOf(t.reviewer) : ""}`), el("small", null, "누르면 협업 보드에서 열어요")); }
    tip.style.left = (e.clientX - r.left + 14) + "px"; tip.style.top = (e.clientY - r.top + 14) + "px"; tip.hidden = false;
  });
  stage.onClick(hit => {
    if (!hit) return;
    if (hit.agent) select(hit.agent, true);
    else if (hit.taskId) openBoard(hit.taskId);
  });
  function select(id, focus) {
    selected = selected === id && !focus ? null : id;
    for (const a of AGENTS) { chars[a.id].select(a.id === selected); tags[a.id].classList.toggle("sel", a.id === selected); }
    document.querySelectorAll("#crew .card").forEach(c => c.classList.toggle("sel", c.dataset.id === selected));
    if (selected && focus) { const p = chars[selected].pos; stage.focus(p.x, p.z, 24); }
  }

  // ---------- 그리기 ----------
  function render(d) {
    data = d;
    const demo = d.mode === "demo";
    $("chip").textContent = demo ? "예시 데이터 · 저절로 흘러가요" : `로컬 · 실제 작업 기록 · ${new Date(d.generated).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
    $("chip").className = "chip " + (demo ? "demo" : "live");
    document.body.classList.toggle("is-demo", demo);
    const cnt = { work: 0, review: 0, wait: 0, rest: 0 };
    for (const a of AGENTS) cnt[(STATE[(d.status[a.id] || {}).state] || STATE.idle)[1]]++;
    $("summary").textContent = `일하는 중 ${cnt.work} · 검토 중 ${cnt.review} · 확인 기다림 ${cnt.wait} · 쉬는 중 ${cnt.rest}`;
    const open = d.tasks.filter(t => t.stage !== "완료").length;
    $("btn-board").textContent = `협업 보드 ${open}`;
    renderCrew(d); renderFlow(d); renderLog(d);
    if (!$("board").hidden) drawBoard();
  }

  function renderCrew(d) {
    const box = $("crew"); box.replaceChildren();
    for (const a of AGENTS) {
      const st = d.status[a.id] || { state: "idle" }, [label, cls] = STATE[st.state] || STATE.idle;
      const task = d.tasks.find(t => t.id === st.task);
      const card = el("li", "card " + a.id + (selected === a.id ? " sel" : "")); card.dataset.id = a.id;
      const head = el("button", "head", null, { type: "button", "aria-label": `${a.name} 자세히 보기` });
      head.append(el("i", "dot"), el("b", null, a.name), el("span", "tool", a.tool), el("span", "pill " + cls, label));
      head.onclick = () => select(a.id, true);
      card.append(head, el("p", "role", `${a.role} · ${a.place}`));
      const msg = /^마지막 활동/.test(st.message || "") ? "쉬는 중 · 새 일을 기다려요" : st.message;   // 마지막 활동은 아래 줄에 이미 있음
      if (msg) card.append(el("p", "msg " + cls, cut(msg, 70)));
      if (task) { const b = el("button", "task", `${task.id} ${cut(task.title, 34)}`, { type: "button" }); b.onclick = () => openBoard(task.id); card.append(b); }
      const mine = d.tasks.filter(t => t.owner === a.id && t.stage !== "완료").length;
      const meta = [`맡은 일 ${mine}`]; if (st.seen) meta.push(`마지막 활동 ${when(new Date(st.seen).toISOString())}`);
      meta.push(`이름: ${a.meaning}`);
      card.append(el("p", "meta", meta.join(" · ")));
      box.append(card);
    }
  }

  function renderFlow(d) {
    const box = $("flow"); box.replaceChildren();
    STAGES.forEach((s, i) => {
      const n = d.tasks.filter(t => t.stage === s).length;
      const b = el("button", "step" + (s === "사용자 확인" && n ? " hot" : ""), null, { type: "button", title: STAGE_HINT[s], "aria-label": `${s} ${n}건 — ${STAGE_HINT[s]}` });
      b.append(el("small", null, String(i + 1).padStart(2, "0")), el("span", null, s), el("b", null, String(n)));
      b.onclick = () => { const k = STAGE_FOCUS[s]; if (k) { const f = room.focus[k]; stage.focus(f[0], f[2], 26); } else stage.home(); };
      box.append(b);
    });
  }

  function renderLog(d) {
    const items = [];
    for (const t of d.tasks) (t.log || []).forEach((l, i) => items.push({ ...l, id: t.id, i }));
    items.sort((a, b) => b.at.localeCompare(a.at) || b.i - a.i);     // 같은 시각이면 나중에 적힌 것이 위
    const ol = $("log"); ol.replaceChildren();
    for (const it of items.slice(0, 40)) {
      const li = el("li", it.who);
      li.append(el("time", null, when(it.at)), el("i", "dot"), el("b", null, nameOf(it.who)), el("span", null, `${it.id} ${it.msg}`));
      ol.append(li);
    }
    if (!items.length) ol.append(el("li", "empty", "아직 기록이 없어요"));
  }

  // ---------- 협업 보드 ----------
  function openBoard(focusId) {
    const b = $("board"); b.hidden = false; drawBoard(true);
    if (focusId) {
      const card = b.querySelector(`details[data-id="${CSS.escape(focusId)}"]`);
      if (card) { card.open = true; card.scrollIntoView({ block: "center", behavior: "smooth" }); card.classList.add("flash"); setTimeout(() => card.classList.remove("flash"), 1400); }
    } else $("board-close").focus();
  }
  function closeBoard() { $("board").hidden = true; }
  function drawBoard(force) {
    if (!data) return;
    const sig = JSON.stringify(data.tasks.map(t => [t.id, t.stage, t.updated, t.title]));
    if (!force && sig === boardSig) return; boardSig = sig;
    const cols = $("cols"), opened = new Set([...cols.querySelectorAll("details[open]")].map(x => x.dataset.id));
    $("board-note").textContent = data.note || "";
    cols.replaceChildren();
    for (const s of STAGES) {
      const items = data.tasks.filter(t => t.stage === s).sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
      const col = el("section", "col" + (s === "사용자 확인" ? " ask" : ""));
      const h = el("h3", null, s + " "); h.append(el("small", null, String(items.length))); col.append(h, el("p", "hint", STAGE_HINT[s]));
      if (!items.length) col.append(el("p", "none", "없음"));
      for (const t of items) col.append(cardOf(t, opened.has(t.id)));
      cols.append(col);
    }
  }
  function cardOf(t, open) {
    const d = el("details", "k " + t.owner); d.dataset.id = t.id; if (open) d.open = true;
    const sm = el("summary");
    sm.append(el("span", "kid", t.id), el("b", null, t.title));
    const who = el("span", "who"); who.append(el("i", "dot " + t.owner), document.createTextNode(`책임 ${nameOf(t.owner)}`));
    if (t.reviewer) who.append(document.createTextNode(` · ${t.guess ? "함께" : "검토"} ${nameOf(t.reviewer)}`));
    sm.append(who);
    if (t.updated) sm.append(el("span", "meta", `${when(t.updated)} 갱신${t.project ? " · " + t.project : ""}`));
    if (t.basis === "날짜") sm.append(el("span", "basis", "단계는 날짜로 짐작 · 문서에 상태가 없어요"));
    if (t.question) sm.append(el("span", "q", t.question));
    d.append(sm);
    const ho = Object.entries(t.handoff || {});
    if (ho.length) { const dl = el("dl", "ho"); for (const [k, v] of ho) dl.append(el("dt", k === "[추측]" ? "guess" : null, k), el("dd", null, v)); d.append(dl); }
    const lg = (t.log || []).slice(-5);
    if (lg.length) { const ol = el("ol", "lg"); for (const l of lg) { const li = el("li"); li.append(el("time", null, when(l.at)), document.createTextNode(` ${nameOf(l.who)} — ${l.msg}`)); ol.append(li); } d.append(ol); }
    if (t.file) d.append(el("p", "file", t.file));
    if (t.stage === "사용자 확인" && store.mode === "demo") {
      const row = el("div", "acts");
      const ok = el("button", "approve", "승인하기", { type: "button" });
      ok.onclick = e => { e.preventDefault(); if (store.approve(t.id)) toast(`${t.id} 승인 — ${nameOf(t.owner)}이(가) 완료 선반으로 옮겨요`); };
      const back = el("button", "sendback", "책임자에게 돌려보내기", { type: "button" });
      back.onclick = e => { e.preventDefault(); if (store.sendBack(t.id)) toast(`${t.id} 돌려보냄 — ${nameOf(t.owner)}이(가) 의견을 받아 다시 작업해요`); };
      row.append(ok, back); d.append(row);
    }
    return d;
  }
  function toast(text) { const n = $("toast"); n.textContent = text; n.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => n.hidden = true, 3800); }

  // ---------- 매 장면: 이름표·말풍선 자리 ----------
  const v = new THREE.Vector3();
  function frame() {
    const placed = [];
    for (const a of AGENTS) {
      const c = chars[a.id], p = stage.project(c.headTop(v)), t = tags[a.id], bub = director.bubble[a.id];
      const b = t.firstChild;
      if (bub && (bub.text !== b.dataset.text || bub.kind !== b.dataset.kind)) {
        b.dataset.text = bub.text; b.dataset.kind = bub.kind; b.className = "bub " + bub.kind;
        const text = bub.kind === "rest" ? "" : String(bub.text || "").replace(/^최근 기록:\s*/, "");
        b.replaceChildren(el("b", "k", BUB_LABEL[bub.kind] || "작업"));
        if (text) b.append(document.createTextNode(cut(text, 26)));
        b.title = bub.text || "";
        t.w = 0;
      }
      if (!t.w) { t.w = t.offsetWidth || 160; t.h = t.offsetHeight || 54; }
      placed.push({ t, x: p.x, y: p.y, w: t.w, h: t.h, vis: p.visible });
    }
    // 이름표가 겹치면 위에 있는 것을 더 위로 올린다(가까운 캐릭터끼리 말풍선이 포개지지 않게)
    placed.sort((m, n) => n.y - m.y);
    for (let i = 0; i < placed.length; i++) for (let j = 0; j < i; j++) {
      const A = placed[i], B = placed[j];
      if (Math.abs(A.x - B.x) < (A.w + B.w) / 2 + 6 && A.y > B.y - B.h - 4) A.y = B.y - B.h - 4;
    }
    const W = overlay.clientWidth;                 // 장면 가장자리에서 말풍선이 잘리지 않게 안쪽으로 당긴다
    for (const q of placed) { const x = Math.min(Math.max(q.x, q.w / 2 + 6), W - q.w / 2 - 6); q.t.style.transform = `translate(${x}px, ${q.y}px) translate(-50%, -100%)`; q.t.hidden = !q.vis; }
    if (labelsOn) for (const z of zones) { const p = stage.project(z.v); z.n.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`; }
  }
  return { render, frame, toast };
}
