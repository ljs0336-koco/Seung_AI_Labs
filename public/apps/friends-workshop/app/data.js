// 데이터 — 공개판: 앱 안에 든 예시 업무가 스스로 흘러간다(실제 기록을 찾거나 보내지 않음).
// 예시 업무 이름은 일반적인 학교·연수 업무로만 쓴다(실제 기관·사업·금액 없음).
export const AGENTS = [
  { id: "mir", name: "미르", tool: "Codex", role: "요청 정리 · 분담 · 결과 통합", place: "통합 테이블", meaning: "옛말 '용'" },
  { id: "maru", name: "마루", tool: "Antigravity IDE", role: "자료 종합 조사 · 실행안", place: "조사 서고", meaning: "'산마루'" },
  { id: "moru", name: "모루", tool: "Claude Code", role: "앱·코드 구현 · 테스트", place: "공방", meaning: "대장간 '모루'" },
];
export const STAGES = ["요청", "책임자 작업", "교차 검토", "사용자 확인", "완료"];
export const nameOf = id => id === "user" ? "사용자" : (AGENTS.find(a => a.id === id) || {}).name || "";

// ---------- 예시 업무 묶음 ----------
const POOL = [
  ["연수 실습 웹앱 버튼 고치기", "moru", "mir", "code"], ["교사 연수 90분 구성안", "mir", "maru", "plan"],
  ["AI 교육 공모 사업 비교표", "maru", "mir", "research"], ["출결 서류 정리 앱 CSV 내보내기", "moru", "mir", "code"],
  ["주간 AI 교육 브리핑", "maru", "mir", "research"], ["행사 안내 카드뉴스 문구", "mir", "maru", "plan"],
  ["교구 동작 예제 6개 정리", "moru", "maru", "code"], ["연구 논문 12편 요약", "maru", "moru", "research"],
  ["제안서 목차와 과업 대조표", "mir", "moru", "plan"], ["박람회 부스 추첨기 만들기", "moru", "maru", "code"],
  ["학부모 안내문 쉬운 말로 다듬기", "mir", "maru", "plan"], ["교구 실습 자료 출처 확인", "maru", "moru", "research"],
];
const KIND = {
  code: { fact: "자동 시험 14개 통과", issue: "실제 자료로는 아직 시험 전", q: "배포해도 될까요? 실제 자료 시험은 아직이에요.", work: "고치고 시험 돌리는 중", review: "실행 증거 확인" },
  plan: { fact: "완료 기준 4개 정리", issue: "분량을 줄일지 결정 필요", q: "이 구성으로 확정할까요?", work: "요구사항·완료 기준 정리 중", review: "빠진 요구사항 찾기" },
  research: { fact: "원문 9건 날짜·출처 확인", issue: "2건은 마감 연장 여부 불분명", q: "후보 3건으로 좁혀도 될까요?", work: "자료 모아 비교하는 중", review: "출처·날짜·반례 확인" },
};

export function makeDemo() {
  let seq = 0, poolAt = 0;
  const now = () => new Date().toISOString();
  const ago = m => new Date(Date.now() - m * 60000).toISOString();
  const tasks = [];
  function newTask(stage, minutes = 0) {
    const [title, owner, reviewer, kind] = POOL[poolAt++ % POOL.length], K = KIND[kind];
    const t = { id: "W-" + String(++seq).padStart(2, "0"), title, owner, reviewer, kind, stage, stageAt: Date.now() - minutes * 60000,
      handoff: { 목표: title }, log: [{ at: ago(minutes + 5), who: "user", msg: "새 요청 접수" }], question: "" };
    advanceTo(t, stage, minutes, true); tasks.push(t); return t;
  }
  function advanceTo(t, stage, minutes = 0, silent) {
    const K = KIND[t.kind], at = minutes ? ago(minutes) : now(), L = (who, msg) => t.log.push({ at, who, msg });
    const order = STAGES.indexOf(stage);
    if (order >= 1) { t.handoff["제약·금지사항"] = "개인정보 없는 예시만"; if (!silent || order === 1) L(t.owner, "맡아서 시작 · 완료 기준 확인"); }
    if (order >= 2) { t.handoff["확인된 사실"] = K.fact; t.handoff["현재 결과"] = "초안 완성"; t.handoff["다음 요청"] = `${nameOf(t.reviewer)}: ${K.review}`; if (!silent || order === 2) { L(t.owner, `검토 요청 → ${nameOf(t.reviewer)}`); L(t.reviewer, "검토 시작"); } }
    if (order >= 3) { t.handoff["미해결 문제"] = K.issue; t.handoff["다음 요청"] = "사용자: 확인·승인"; t.question = K.q; if (!silent || order === 3) { L(t.reviewer, "검토 통과 · 고친 곳 2건"); L(t.owner, "사용자 확인 요청"); } }
    if (order >= 4) { t.question = ""; t.handoff["다음 요청"] = "없음"; if (!silent || order === 4) { L("user", "승인"); L(t.owner, "마무리 · 인계 기록"); } }
    if (Math.random() < 0.4 && order >= 2) t.handoff["[추측]"] = "다음 주에 요청이 늘 수 있음";
    t.stage = stage; t.stageAt = minutes ? Date.now() - minutes * 60000 : Date.now(); t.updated = at;
  }
  // 처음 모습: 다섯 장소가 다 차 있게
  newTask("완료", 300); newTask("완료", 240); newTask("완료", 180);
  newTask("사용자 확인", 40); newTask("교차 검토", 25); newTask("책임자 작업", 15); newTask("책임자 작업", 10); newTask("요청", 2);

  function statusOf() {
    const st = {};
    for (const a of AGENTS) {
      const mine = tasks.filter(t => t.owner === a.id), K = t => KIND[t.kind];
      const ask = mine.filter(t => t.stage === "사용자 확인").sort((x, y) => y.stageAt - x.stageAt)[0];
      const rev = tasks.find(t => t.reviewer === a.id && t.stage === "교차 검토");
      const work = mine.filter(t => t.stage === "책임자 작업").sort((x, y) => y.stageAt - x.stageAt)[0];
      st[a.id] = ask ? { state: "waiting", task: ask.id, message: ask.question }
        : rev ? { state: "reviewing", task: rev.id, message: `${rev.id} ${K(rev).review}` }
        : work ? { state: "working", task: work.id, message: `${work.title} — ${K(work).work}` }
        : { state: "idle", task: "", message: "쉬는 중 · 다음 일 기다림" };
    }
    return st;
  }
  // 한 걸음: 가장 오래 머문 업무 하나를 다음 칸으로
  function step() {
    const live = tasks.filter(t => t.stage !== "완료");
    if (live.filter(t => t.stage === "요청").length === 0 && live.length < 6) { newTask("요청"); return; }
    const pick = live.filter(t => t.stage !== "사용자 확인" || Date.now() - t.stageAt > 20000).sort((a, b) => a.stageAt - b.stageAt)[0];
    if (!pick) return;
    advanceTo(pick, STAGES[STAGES.indexOf(pick.stage) + 1]);
    const done = tasks.filter(t => t.stage === "완료");
    if (done.length > 10) tasks.splice(tasks.indexOf(done.sort((a, b) => a.stageAt - b.stageAt)[0]), 1);
  }
  function approve(id) { const t = tasks.find(x => x.id === id && x.stage === "사용자 확인"); if (t) advanceTo(t, "완료"); return !!t; }
  // 돌려보내기: 사용자가 책임자에게 의견을 주면 책임자가 다시 작업한다(07 협업구조 3절). 다시 교차 검토를 거쳐 올라온다.
  function sendBack(id) {
    const t = tasks.find(x => x.id === id && x.stage === "사용자 확인"); if (!t) return false;
    const at = now();
    t.log.push({ at, who: "user", msg: "의견 · 한 번 더 손봐 주세요" }, { at, who: t.owner, msg: "의견 받아 다시 작업" });
    t.rounds = (t.rounds || 0) + 1; t.question = "";
    t.handoff["미해결 문제"] = "사용자 의견 반영"; t.handoff["다음 요청"] = `${nameOf(t.owner)}: 의견 반영 뒤 다시 검토 요청`;
    t.stage = "책임자 작업"; t.stageAt = Date.now(); t.updated = at;
    return true;
  }
  const snapshot = () => ({ mode: "demo", generated: new Date().toISOString(), status: statusOf(), tasks: JSON.parse(JSON.stringify(tasks)),
    note: "예시 데이터가 10초마다 한 걸음씩 흘러갑니다. 사용자 확인 칸의 업무는 직접 승인하거나 책임자에게 돌려보낼 수 있어요." });
  return { step, approve, sendBack, snapshot };
}

// ---------- 가게(데이터 저장소) ----------
export function createStore(onChange) {
  let demo = null, mode = "loading", timer = null, auto = true, last = null;
  async function pull() {
    if (!demo) { demo = makeDemo(); mode = "demo"; }
    emit(demo.snapshot());
  }
  function emit(d) { last = d; onChange(d); }
  return {
    async start() {
      await pull();
      timer = setInterval(() => { if (mode === "demo") { if (auto && !document.hidden) { demo.step(); emit(demo.snapshot()); } } else pull(); }, mode === "demo" ? 10000 : 5000);
    },
    get mode() { return mode; }, get data() { return last; },
    setAuto(v) { auto = v; }, get auto() { return auto; },
    approve(id) { if (mode !== "demo") return false; const ok = demo.approve(id); if (ok) emit(demo.snapshot()); return ok; },
    sendBack(id) { if (mode !== "demo") return false; const ok = demo.sendBack(id); if (ok) emit(demo.snapshot()); return ok; },
    stepNow() { if (mode === "demo") { demo.step(); emit(demo.snapshot()); } },
  };
}
