/* 부스럭 — 규칙만 담은 파일. 화면과 소리를 모른다. 같은 날짜면 같은 순서로 소리가 난다. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.BUSCore = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const RUN = 80;            // 한 판 길이(초)
  const ROOM = 0.10;         // 도서관의 기본 소리
  const SLACK = 0.06;        // 이만큼은 눈감아 준다
  const NOTICE = 2.9;        // 넘친 소리가 '?'로 바뀌는 빠르기
  const BELLY = 0.4;         // 배 소리는 덜 들킨다. 첫 '꼬르륵'에 배우고 두 번째에 참을 수 있게
  const EASY = [0.36, 10, 32];  // 처음 10초는 36%만 들키고, 32초까지 조금씩 엄해진다
  const TRUST = 0.20;        // 소리에 딱 맞춰 먹으면 '?'가 이만큼 풀린다. 다섯 조각에 하나쯤
  const SNATCH = 1.2;        // 확 잡아채면 시간이 짧아도 티가 난다
  const TRICK = 1.8;         // 가짜에 속아 혼자 씹으면 더 잘 들린다
  const CALM = 0.07;         // 조용히 있을 때 '?'가 옅어지는 빠르기
  const CRUNCH = 0.58;       // '와작' 길이(초). 멈출 수 없다
  const CRUNCH_LOUD = 0.86;
  const NEXT = 0.16;         // 다음 과자가 손에 잡힐 때까지
  const MELT = 2.4;          // 녹여 먹는 데 걸리는 시간
  const COUGH_WAIT = 0.35, COUGH = 1.5;
  const SILENCE = [52, 58.6];
  const CAST = [70, 77]; // 폐관 방송

  /* 날마다 한 손님이 찾아온다. 날짜 순서대로 돌아가서 어제와 오늘이 다르다 */
  const GUESTS = ['snore', 'phone', 'rival', 'baby', 'storm'];
  const GUEST_NAME = { snore: '코 고는 사람', phone: '진동을 안 끈 사람', rival: '과자 먹는 또 한 사람', baby: '처음 온 아기', storm: '소나기' };
  const GUEST_AT = 25;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedOf(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function dayOf(y, m, d) { return { seed: seedOf(`${y}-${m}-${d}`), guest: GUESTS[Math.floor(Date.UTC(y, m - 1, d) / 864e5) % GUESTS.length] }; }

  /* 소리 한 토막: t0~t1 동안 크기 a. kind는 화면과 소리가 쓴다. */
  function schedule(seed, guest) {
    guest = guest || GUESTS[(seed >>> 0) % GUESTS.length];
    const r = rng(seed), out = [], cues = [];
    let id = 0;
    const seat = () => Math.floor(r() * 3);
    const put = (t0, dur, a, word, kind, s, more) =>
      out.push(Object.assign({ id: id++, t0, t1: t0 + dur, a, word, kind, seat: s }, more || {}));

    const chair = t => { const s = seat(); put(t, 0.34, 0.30, '드', 'chair0', s); put(t + 0.34, 0.98, 0.94, '드르륵', 'chair', s); return t + 1.32; };
    const book = t => { put(t, 0.5, 1.0, '쿵', 'book', seat()); return t + 0.5; };
    const printer = t => { put(t, 4.4, 0.52, '위이이잉', 'printer', seat()); return t + 4.4; };
    /* 재채기. 두 번째 '에'가 커지면 진짜, 작아지면 가짜 */
    const sneeze = (t, beat, real, gap) => {
      const s = seat(), lo = 0.36 - gap / 2, hi = 0.36 + gap / 2;
      cues.push({ t, beat, real, hit: t + beat * 2 });
      put(t, beat * 0.8, real ? lo : hi, '에…', 'ah', s, { real, up: false });
      put(t + beat, beat * 0.86, real ? hi : lo, '에…', 'ah', s, { real, up: real });
      if (real) { put(t + beat * 2, 0.52, 1.0, '에취!', 'choo', s); put(t + beat * 2 + 0.52, 0.12, 0.6, '', 'tail', s); return t + beat * 2 + 0.64; }
      put(t + beat * 2, 0.8, 0.2, '아니네', 'nope', s);
      return t + beat * 2 + 0.8;
    };

    /* 손님. 저마다 박자가 다르다. hit는 '여기서 씹으면 된다'는 때(시험용) */
    const beatAt = hit => cues.push({ t: hit - 1.2, beat: 0.6, real: true, hit, guest: true });
    const visit = {
      snore(t) { // 드르렁… 푸우. 네 번 만에 제 소리에 깬다
        const s = seat();
        for (let i = 0; i < 4; i++) { put(t, 1.0, 0.91 + i * 0.03, '드르렁', 'snore', s); put(t + 1.05, 0.8, 0.22, '푸우', 'phew', s); beatAt(t + 0.1); t += 2.1; }
        put(t, 0.35, 0.55, '컥', 'snort', s); put(t + 0.9, 0.8, 0.2, '…네?', 'huh', s); return t + 1.7;
      },
      phone(t) { // 지잉, 지잉, 지잉. 그다음에 벨이 터진다
        const s = seat();
        for (let i = 0; i < 3; i++) { put(t, 0.72, 0.50, '지잉', 'buzz', s); t += 1.05; }
        put(t, 1.9, 0.97, '띠리리링', 'ring', s); beatAt(t + 0.12); beatAt(t + 1.2); t += 2.1;
        put(t, 1.0, 0.22, '죄송합니다', 'sorry', s); return t + 1.0;
      },
      rival(t) { // 나 말고도 있었다. 결국 그 사람이 걸린다
        const s = seat();
        for (let i = 0; i < 3; i++) { put(t, 0.9, 0.30, '부스럭', 'rustle', s); put(t + 1.0, 0.66, 0.94, '와작', 'rival', s); beatAt(t + 1.02); t += 2.05; }
        put(t - 0.1, 0.95, 1.0, '쉿!', 'shoo', s); beatAt(t + 0.1); t += 1.3;
        put(t, 1.0, 0.2, '제가요?', 'sorry', s); return t + 1.0;
      },
      baby(t) { // 으… 으으… 으앙
        const s = seat();
        put(t, 0.8, 0.30, '으…', 'baby0', s); put(t + 1.0, 0.85, 0.48, '으으…', 'baby0', s);
        put(t + 2.0, 2.9, 1.0, '으앙', 'baby', s); beatAt(t + 2.1); beatAt(t + 3.2); t += 5.2;
        put(t, 1.5, 0.24, '자장자장', 'lull', s); return t + 1.5;
      },
      storm(t) { // 빗소리 동안은 꺼내기 좋고, 천둥에 씹는다
        put(t, 7.6, 0.41, '쏴아아', 'rain', 0);
        [[2.0, 1.15], [5.1, 0.95]].forEach(([q, w]) => { put(t + q, w - 0.15, 0.62, '우르릉', 'rumble', 1); put(t + q + w, 0.85, 1.0, '쾅', 'thunder', 1); beatAt(t + q + w + 0.05); });
        return t + 7.6;
      },
    };

    // 앞부분은 배우는 구간이라 순서를 정해 둔다
    chair(2.6);
    sneeze(6.4, 0.72, true, 0.26);
    chair(10.8);
    sneeze(14.2, 0.66, true, 0.26);
    sneeze(18.6, 0.64, false, 0.26);
    let t = 22.2, last = 'fake';
    const printerAt = 26 + r() * 9;
    let printed = false;
    const mid = (until, beatLo, beatHi, gap, fake) => {   // fake: 이 구간에 가짜가 적어도 한 번
      const half = (t + until) / 2;
      while (t < until) {
        if (!printed && t > printerAt) { printed = true; t = printer(t) + 0.7; last = 'printer'; continue; }
        let k = r();
        if (last === 'fake' && k > 0.42 && k < 0.70) k = 0.1;      // 가짜가 이어지지 않게
        if (fake && t > half && last !== 'fake') k = 0.5;
        if (k > 0.42 && k < 0.70) fake = false;
        const beat = beatLo + r() * (beatHi - beatLo);
        if (k < 0.42) { if (t + beat * 2 + 0.9 > until + 0.6) break; t = sneeze(t, beat, true, gap); last = 'real'; }
        else if (k < 0.70) { t = sneeze(t, beat, false, gap); last = 'fake'; }
        else if (k < 0.90) { t = chair(t); last = 'chair'; }
        else { t = book(t); last = 'book'; }
        t += 1.3 + r() * 1.3;
      }
    };
    mid(GUEST_AT, 0.52, 0.64, 0.24);
    t = visit[guest](Math.max(t, GUEST_AT)) + 1.3; last = 'guest';
    mid(SILENCE[0] - 1.4, 0.48, 0.64, 0.22, true);
    put(SILENCE[0], SILENCE[1] - SILENCE[0], 0, '……', 'silence', 1);
    t = SILENCE[1] + 0.5;
    t = sneeze(t, 0.5, true, 0.2) + 1.2;
    mid(CAST[0] - 1.6, 0.40, 0.52, 0.17, true);
    put(CAST[0], 1.9, 0.96, '딩동댕동', 'chime', 1);
    put(CAST[0] + 1.9, CAST[1] - CAST[0] - 3.0, 0.96, '문 닫을 시간입니다', 'cast', 1);
    put(CAST[1] - 1.1, 1.1, 0.96, '이상입니다', 'castend', 1);
    put(CAST[1], RUN - CAST[1], 0, '', 'hush', 1);

    // 잔소리: 큰 소리가 없는 틈을 채운다
    const busy = out.filter(e => e.a > 0.40 || ['rustle', 'phew', 'huh', 'sorry', 'lull', 'baby0'].includes(e.kind) || e.kind === 'silence' || e.kind === 'hush' || e.kind === 'ah');
    const small = [['사락', 0.30, 0.5, 'page'], ['사각사각', 0.25, 1.5, 'pencil'], ['타닥타닥', 0.33, 1.2, 'keys']];
    for (let q = 0.5; q < CAST[0] - 1;) {
      const [w, a, d, k] = small[Math.floor(r() * 3)];
      if (!busy.some(e => q < e.t1 + 0.1 && q + d > e.t0 - 0.1)) put(q, d, a, w, k, seat());
      q += d + 0.5 + r() * 1.6;
    }
    out.sort((x, y) => x.t0 - y.t0);
    return { guest, sounds: out, cues, silence: SILENCE, cast: CAST };
  }

  /* 손이 빠를수록 크다. v는 '한 번 꺼내는 거리'를 1로 본 초당 빠르기 */
  const pullLoud = v => v <= 0 ? 0 : Math.min(1, 0.36 * Math.pow(v, 0.75));

  const strict = t => EASY[0] + (1 - EASY[0]) * Math.min(1, Math.max(0, (t - EASY[1]) / (EASY[2] - EASY[1])));

  function create(seed, guest) {
    const plan = schedule(seed, guest);
    const g = {
      plan, t: 0, phase: 'ready',         // ready → play → over
      step: 'sealed',                     // sealed(뜯기) → bag(꺼내기) → mouth(씹기) → chew
      tear: 0, pull: 0, chew: 0, melt: 0, wait: 0,
      v: 0, mine: 0, mineKind: '', amb: ROOM, growl: 0,
      heat: 0, marks: 0, look: 0,         // heat 0~3, 3이면 들킨다
      score: 0, chips: 0, melted: 0, given: 0, coughed: 0,
      note: null, coupon: 0, cough: null,
      caught: false, caughtAt: 0, late: false, fooled: 0, tricked: false, noticed: 0, leak: 0,
      events: [], log: [],
    };
    return g;
  }

  function ambient(g, t) {
    let a = ROOM, quiet = false;
    for (const e of g.plan.sounds) {
      if (e.t0 > t) break;
      if (e.t1 <= t) continue;
      if (e.kind === 'silence' || e.kind === 'hush') { quiet = true; continue; }
      if (e.a > a) a = e.a;
    }
    if (quiet) a = 0;
    if (g.cough && t >= g.cough.t0 && t < g.cough.t1) a = 1;
    return { a, quiet };
  }

  function say(g, type, more) { g.events.push(Object.assign({ type, t: g.t }, more || {})); }

  /* input: { pull: 이번 프레임에 움직인 거리, press: 방금 눌렀나, hold: 누르고 있나, note: 'give'|'skip', cough: true } */
  function step(g, dt, input) {
    g.events.length = 0;
    input = input || {};
    if (g.phase === 'over') return g;
    if (g.phase === 'ready') {
      if (!(input.press || input.pull > 0)) return g;
      g.phase = 'play'; say(g, 'start');
    }
    g.t += dt;
    const { a, quiet } = ambient(g, g.t);
    g.amb = a; g.quiet = quiet;
    const inSilence = g.t >= SILENCE[0] && g.t < SILENCE[1];
    g.inSilence = inSilence;
    let mine = 0, kind = '';

    // 손의 빠르기
    const target = Math.max(0, input.pull || 0) / dt;
    g.v += (target - g.v) * Math.min(1, dt / 0.05);
    if (g.v < 0.01) g.v = 0;

    if (g.wait > 0) g.wait -= dt;
    if (g.step === 'sealed') {
      g.tear = Math.min(1, g.tear + (input.pull || 0) * 0.8);
      mine = pullLoud(g.v); kind = 'tear';
      if (g.tear >= 1) { g.step = 'bag'; g.pull = 0; g.wait = NEXT; say(g, 'opened'); }
    } else if (g.step === 'bag') {
      if (g.wait <= 0) g.pull = Math.min(1, g.pull + (input.pull || 0));
      mine = pullLoud(g.v); kind = 'pull';
      if (g.pull >= 1) { g.step = 'mouth'; g.melt = 0; say(g, 'out'); }
    } else if (g.step === 'mouth') {
      if (inSilence) {
        if (input.hold) {
          g.melt += dt / MELT;
          if (g.melt >= 1) { g.score++; g.chips++; g.melted++; g.step = 'bag'; g.pull = 0; g.wait = NEXT; say(g, 'melted'); g.log.push({ w: '사르르', a: 0.16, mine: true, t: g.t }); }
        }
      } else if (input.press) {
        g.step = 'chew'; g.chew = 0; g.leak = 0; say(g, 'crunch');
        g.tricked = g.plan.cues.some(c => !c.real && g.t > c.hit - 0.25 && g.t < c.hit + 0.8);   // 가짜 재채기에 씹었다
        if (g.tricked) { g.fooled++; say(g, 'fooled'); }
        g.log.push({ w: '와작', a: CRUNCH_LOUD, mine: true, t: g.t }); }
    } else if (g.step === 'chew') {
      g.chew += dt;
      mine = CRUNCH_LOUD; kind = 'crunch';
      if (g.chew >= CRUNCH) {
        if (g.leak < 0.12 && g.heat > 0) { const had = g.marks; g.heat = Math.max(0, g.heat - TRUST); g.marks = Math.min(g.marks, Math.floor(g.heat + 1e-6)); if (g.marks < had) say(g, 'trusted'); }
        g.score++; g.chips++; g.step = 'bag'; g.pull = 0; g.wait = NEXT; say(g, 'eaten'); }
    }

    // 정적: 배에서 소리가 난다. 두 번 온다
    const since = g.t - SILENCE[0];
    const wave = inSilence && ((since > 0.9 && since < 3.0) || (since > 3.9 && since < 6.0));
    if (wave && !input.hold) g.growl = Math.min(0.62, g.growl + 0.34 * dt);
    else g.growl = Math.max(0, g.growl - (input.hold ? 1.1 : 0.5) * dt);
    if (g.growl > mine) { mine = g.growl; kind = 'growl'; }

    g.mine = mine; g.mineKind = mine > 0 ? kind : '';

    // 들킴
    const limit = quiet ? 0.03 : Math.max(a, ROOM) + SLACK;
    g.over = Math.max(0, mine - limit);
    if (g.over > 0) { const up = g.over * NOTICE * (kind === 'growl' ? BELLY : kind === 'crunch' ? (g.tricked ? TRICK : 1) : 1 + SNATCH * g.over) * strict(g.t) * dt; g.heat += up; g.leak += up; }
    else if (mine < 0.05) g.heat = Math.max(g.marks, g.heat - CALM * dt);
    if (g.look > 0) g.look -= dt;
    if (Math.floor(g.heat + 1e-6) > g.marks) {
      g.marks = Math.floor(g.heat + 1e-6); g.look = 0.7;
      g.log.push({ w: '?', a: 0.4, mine: false, t: g.t });
      if (g.marks >= 3) {
        g.heat = 3; g.marks = 3; g.phase = 'over'; g.caught = true; g.caughtAt = g.t; g.late = g.t >= CAST[1];
        g.log.push({ w: '쉿!', a: 1, mine: false, t: g.t }); say(g, 'caught'); return g;
      }
      g.noticed++; say(g, 'noticed', { n: g.marks });
    }

    // 옆자리 쪽지
    if (!g.note && g.t > 36 && g.t < 44.9 && g.score >= 2 && g.step !== 'chew') { g.note = { until: g.t + 7, state: 'ask' }; say(g, 'note'); }
    if (g.note && g.note.state === 'ask') {
      if (input.note === 'give') { g.note.state = 'given'; g.score--; g.given = 1; g.coupon = 1; say(g, 'given'); }
      else if (input.note === 'skip' || g.t > g.note.until) { g.note.state = 'skipped'; say(g, 'skipped'); }
    }
    if (input.cough && g.coupon > 0 && !g.cough) {
      g.coupon = 0; g.coughed = 1; g.cough = { t0: g.t + COUGH_WAIT, t1: g.t + COUGH_WAIT + COUGH };
      say(g, 'nudge'); g.log.push({ w: '콜록콜록', a: 1, mine: false, t: g.t });
    }

    // 새로 시작한 소리 알리기
    for (const e of g.plan.sounds) {
      if (e.t0 > g.t) break;
      if (e.t0 > g.t - dt) { say(g, 'sound', { sound: e }); if (e.word) g.log.push({ w: e.word, a: Math.max(0.14, e.a), mine: false, t: g.t }); }
    }
    if (g.t >= RUN) { g.phase = 'over'; say(g, 'closed'); }
    return g;
  }

  /* 판이 끝났을 때 붙는 별명. 위에서부터 먼저 맞는 것을 쓴다 */
  function nickname(g) {
    if (g.caught && g.step === 'sealed') return ['봉지도 못 뜯은 사람', '첫 부스럭에 모두가 돌아봤다.'];
    if (g.caught && g.late) return ['멈출 줄 모르는 사람', '방송은 끝났고, 와작은 끝나지 않았다.'];
    if (g.caught && g.t > SILENCE[0] && g.t < SILENCE[1]) return ['배가 솔직한 사람', '정적 속에서 배가 먼저 말했다.'];
    if (g.caught && g.tricked) return ['가짜에 속은 사람', '두 번째 ‘에’가 작아지면 재채기는 오지 않는다.'];
    if (g.caught && g.score === 0) return ['성격이 급한 사람', '한 조각도 못 먹고 들켰다.'];
    if (g.caught) return ['바삭하게 들킨 사람', '마지막 와작이 조금 컸다.'];
    if (g.noticed === 0 && g.score >= 12) return ['도서관의 유령', '아무도 모른다. 부스러기만 남았다.'];
    if (g.score === 0) return ['공부만 한 사람', '과자는 뜯지도 않았다. 대단하다.'];
    if (g.coughed) return ['기침을 산 사람', '한 조각으로 친구를 얻었다.'];
    if (g.melted >= 2) return ['녹여 먹는 사람', '바삭함 대신 평화를 골랐다.'];
    if (g.marks === 2) return ['간이 큰 사람', '물음표 두 개를 달고 걸어 나왔다.'];
    return ['태연한 사람', '입가를 닦고 조용히 나왔다.'];
  }

  return { GUESTS, GUEST_NAME, dayOf, RUN, ROOM, CRUNCH, CRUNCH_LOUD, MELT, SILENCE, CAST, rng, seedOf, schedule, pullLoud, create, ambient, step, nickname };
});
