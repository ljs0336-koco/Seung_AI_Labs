/* 부스럭 — 그리기. 소리 크기 = 글자의 크기와 굵기. 남의 소리와 내 소리는 같은 자로 잰다. */
(function () {
  'use strict';
  const C = window.BUSCore;
  const INK = '#14181A', FAINT = '#9BA6AA', HOT = '#F0390F', DESK = [226, 232, 234], HUSH = [255, 255, 255];
  const FACE = '"Buseureok Sans",Pretendard,"Malgun Gothic",sans-serif';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const pop = t => t >= 1 ? 1 : 1 + 0.32 * Math.sin(t * Math.PI) * (1 - t) - Math.pow(1 - t, 4) * 0.6;
  const weightOf = a => Math.round((200 + 700 * Math.pow(clamp(a, 0, 1), 0.7)) / 100) * 100;

  function View(canvas, art) {
    const ctx = canvas.getContext('2d');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, L = {};
    let words = [], crumbs = [], shake = 0, label = 0.12, labelText = '부스럭', strip = null, desk = 0, clock = 0;
    let chipNo = 0, chipPop = 1, markPop = [9, 9, 9], bite = document.createElement('canvas'), shh = -1, title = 1, cheer = 9;
    const soft = document.createElement('canvas'), shade = document.createElement('canvas');
    bite.width = bite.height = 380; shade.width = shade.height = 200;
    { const q = shade.getContext('2d'), gr = q.createRadialGradient(100, 100, 20, 100, 100, 100); gr.addColorStop(0, 'rgba(70,30,0,.24)'); gr.addColorStop(0.62, 'rgba(70,30,0,.14)'); gr.addColorStop(1, 'rgba(70,30,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 200, 200); }

    function resize() {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      const bw = Math.min(W * 0.76, H * 0.62), bh = bw * 820 / 700, top = H * 0.505;
      L = {
        bw, bh, top, left: W / 2 - bw / 2, line: top + bh * 0.158,
        chip: bw * 0.46, K: Math.min(W * 0.36, H * 0.40),
        zoneTop: 58, zoneBottom: top - bw * 0.10,
        pullPx: clamp(H * 0.30, 130, 260), tearPx: bw * 0.72,
      };
      L.mouth = top - L.chip * 0.16;
      // 그림자는 여기서 한 번만 그려 둔다 (매번 흐리게 그리면 휴대폰에서 느리다)
      soft.width = Math.round(bw + 80); soft.height = Math.round(H - top + 80);
      const s = soft.getContext('2d'); s.filter = 'blur(16px)'; s.fillStyle = 'rgba(34,52,59,.17)';
      s.fillRect(40 + bw * 0.10, 40 + bh * 0.05, bw * 0.84, bh);
    }

    const font = (w, px) => `${w} ${px}px ${FACE}`;
    function text(str, x, y, px, w, color, o) {
      o = o || {};
      ctx.save(); ctx.translate(x, y);
      if (o.rot) ctx.rotate(o.rot);
      if (o.skew) ctx.transform(1, 0, o.skew, 1, 0, 0);
      ctx.scale(px / 100 * (o.sx || 1), px / 100);
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      ctx.font = font(w, 100); ctx.fillStyle = color; ctx.textBaseline = 'middle';
      const lines = str.split('\n');
      lines.forEach((ln, li) => {
        const ly = (li - (lines.length - 1) / 2) * 104;
        if (!o.each) { ctx.textAlign = o.align || 'center'; ctx.fillText(ln, 0, ly); return; }
        ctx.textAlign = 'left';
        const chars = [...ln], ws = chars.map(c => ctx.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0);
        let cx = -tot / 2;
        chars.forEach((c, i) => { const m = o.each(i, chars.length); if (m) { ctx.save(); ctx.translate(cx + (m.x || 0), ly + (m.y || 0)); if (m.a != null) ctx.globalAlpha *= m.a; ctx.fillText(c, 0, 0); ctx.restore(); } cx += ws[i]; });
      });
      ctx.restore();
    }
    function widthOf(str, w) { ctx.font = font(w, 100); return Math.max(...str.split('\n').map(s => ctx.measureText(s).width)) / 100; }

    /* 남의 소리 한 마디가 시작됨 */
    function hear(e) {
      if (!e.word) return;
      const a = e.a, w = weightOf(a), str = e.word === '문 닫을 시간입니다' ? '문 닫을\n시간입니다' : e.word;
      let px = Math.max(13, (e.kind === 'silence' ? 0.42 : a) * L.K);
      const span = widthOf(str, w), lines = str.split('\n').length;
      px = Math.min(px, (W - 28) / span, (L.zoneBottom - L.zoneTop) / (lines * 1.02) * (e.kind === 'ring' || e.kind === 'thunder' ? 1.02 : a > 0.8 ? 1.25 : 1));
      const half = span * px / 2 + 12;
      const x = a > 0.8 ? W / 2 : clamp(W * [0.2, 0.52, 0.82][e.seat], half, W - half);
      const zh = L.zoneBottom - L.zoneTop;
      let y = L.zoneTop + zh * (a > 0.8 ? 0.52 : [0.62, 0.34, 0.78][e.seat]);
      if (e.kind === 'ah') y = L.zoneTop + zh * (e.up ? 0.42 : 0.56);
      if (e.kind === 'silence') y = L.zoneTop + zh * 0.5;
      words.push({ str, x, y, px, w, a, kind: e.kind, t: 0, life: e.t1 - e.t0, up: e.up });
      if (e.kind === 'choo') shake = 9; else if (e.kind === 'thunder') shake = 14; else if (e.kind === 'shoo') shake = 7; else if (e.kind === 'rival' || e.kind === 'ring' || e.kind === 'baby') shake = 5; else if (e.kind === 'snore') shake = 3; else if (e.kind === 'book') shake = 12; else if (e.kind === 'chair') shake = 4;
    }
    function friend(g) { // 옆자리 기침
      const str = '콜록콜록!', w = 900, px = Math.min(L.K, (W - 28) / widthOf(str, w));
      words.push({ str, x: W / 2, y: L.zoneTop + (L.zoneBottom - L.zoneTop) * 0.5, px, w, a: 1, kind: 'cough', t: -0.35, life: 1.5 });
    }

    function on(ev, g) {
      if (ev.type === 'start') title = Math.min(title, 0.999);
      else if (ev.type === 'sound') hear(ev.sound);
      else if (ev.type === 'opened') { strip = { t: 0 }; chipPop = 0; }
      else if (ev.type === 'crunch') { shake = Math.max(shake, 5); burst(10); chew = 0; }
      else if (ev.type === 'eaten' || ev.type === 'melted') { chipNo++; chipPop = 0; cheer = 0; }
      else if (ev.type === 'noticed') { markPop[ev.n - 1] = 0; }
      else if (ev.type === 'nudge') friend(g);
      else if (ev.type === 'caught') { shh = 0; shake = 14; markPop[2] = 0; }
      else if (ev.type === 'given') cheer = 0;
    }
    let chew = 0, bites = 0;
    function burst(n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, v = 60 + Math.random() * 190;
        crumbs.push({ x: W / 2 + Math.cos(a) * L.chip * 0.2, y: L.mouth + Math.sin(a) * L.chip * 0.15, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, r: 1.6 + Math.random() * 4.2, q: Math.random() * 6, s: (Math.random() - 0.5) * 14, c: ['#F3BE55', '#E3A038', '#FFD98A', '#B4691F'][i % 4], t: 0 });
      }
    }

    function drawWord(o) {
      if (o.t < 0) return;
      const t = o.t, fade = o.kind === 'silence' ? 0.4 : 0.22, out = clamp((t - o.life) / fade, 0, 1);
      const m = { alpha: 1 - out }, sec = clock;
      if (o.kind === 'rain') { // 비는 한 마디가 아니라 글자로 내린다
        const n = Math.max(7, Math.round(W / 58)), tall = L.zoneBottom + 60, in_ = clamp(t / 0.7, 0, 1);
        for (let i = 0; i < n * 2; i++) {
          const size = clamp(L.K * 0.17, 20, 34) * (0.8 + (i * 7 % 5) * 0.12), gx = ((i * 0.618 + 0.07) % 1) * W;
          const gy = ((calm ? 0 : sec * (230 + (i * 53 % 7) * 26)) + i * 151) % tall - 30;
          text('쏴아아'[i % 3], gx, gy, size, 500, '#5E696D', { alpha: 0.42 * in_ * (1 - out) * clamp((L.zoneBottom - gy) / 60, 0, 1) * clamp((gy - 44) / 24, 0, 1) });
        }
        return;
      }
      let { x, y, px, w } = o, color = INK;
      if (o.a < 0.42 && o.kind !== 'ah') color = '#5E696D';
      if (calm) { m.alpha *= clamp(t / 0.06, 0, 1); }
      else if (o.kind === 'choo') { px *= pop(t / 0.16); m.rot = Math.sin(t * 60) * 0.02 * (1 - out); m.sx = 1 + 0.06 * Math.exp(-t * 9); }
      else if (o.kind === 'cough') { px *= 0.94 + 0.08 * Math.abs(Math.sin(t * 8.4)); m.rot = Math.sin(t * 8.4) * 0.03; m.each = i => t > Math.floor(i / 2) * 0.36 ? {} : null; }
      else if (o.kind === 'chair') { x += Math.sin(t * 95) * 2.4 + (t / o.life - 0.5) * W * 0.05; m.skew = -0.16; m.each = i => t > i * 0.12 ? { x: Math.sin(t * 70 + i) * 1.8 } : null; }
      else if (o.kind === 'book') { px *= 1 + 0.7 * Math.exp(-t * 26); }
      else if (o.kind === 'printer') { m.alpha *= clamp(t / 0.25, 0, 1); m.each = i => ({ y: Math.sin(sec * 9 - i * 0.9) * 9 }); }
      else if (o.kind === 'pencil') m.each = i => t > i * 0.3 ? { a: 1, x: (i % 2) * 2 } : null;
      else if (o.kind === 'keys') m.each = i => t > i * 0.24 ? { y: Math.exp(-(t - i * 0.24) * 16) * -26 } : null;
      else if (o.kind === 'page') { x += t * 16; m.alpha *= clamp(t / 0.1, 0, 1); }
      else if (o.kind === 'ah') { px *= o.up ? 0.9 + 0.13 * clamp(t / o.life, 0, 1) : 1.03 - 0.1 * clamp(t / o.life, 0, 1); y += (o.up ? -1 : 1) * 7 * clamp(t / o.life, 0, 1); }
      else if (o.kind === 'snore') { px *= 0.92 + 0.10 * clamp(t / 0.7, 0, 1); m.each = i => t > i * 0.2 ? { y: Math.sin(t * 64 + i) * 3 } : null; }
      else if (o.kind === 'phew' || o.kind === 'lull') { y -= t * 22; m.each = i => t > i * 0.16 ? { y: Math.sin(sec * 4 + i) * 8 } : null; }
      else if (o.kind === 'snort' || o.kind === 'shoo' || o.kind === 'thunder') px *= pop(t / 0.14) * (o.kind === 'thunder' ? 1 + 0.4 * Math.exp(-t * 20) : 1);
      else if (o.kind === 'buzz') x += Math.sin(t * 150) * 3;
      else if (o.kind === 'ring') { m.rot = Math.sin(t * 46) * 0.035; m.each = i => ({ y: Math.sin(t * 34 + i * 1.7) * 10 }); }
      else if (o.kind === 'rival') { px *= 0.96 + 0.09 * Math.abs(Math.sin(t * 16)); m.rot = Math.sin(t * 32) * 0.035; }
      else if (o.kind === 'rustle' || o.kind === 'rumble') { x += Math.sin(t * 83) * (o.kind === 'rumble' ? 3 : 1.6); y += Math.sin(t * 61) * 1.6; }
      else if (o.kind === 'baby0') px *= 0.88 + 0.16 * clamp(t / o.life, 0, 1);
      else if (o.kind === 'baby') { px *= 0.90 + 0.10 * Math.abs(Math.sin(t * 5.2)); m.each = i => ({ y: Math.sin(t * 13 + i * 1.3) * 9 }); }
      else if (o.kind === 'chime') m.each = i => t > i * 0.42 ? { y: [0, -34, -10, 26][i] * 0.5 - 24 * Math.exp(-(t - i * 0.42) * 7) } : null;
      else if (o.kind === 'cast' || o.kind === 'castend') px *= 1 + 0.018 * Math.sin(sec * 20);
      text(o.str, x, y, px, w, color, m);
    }

    function drawBag(g, dt) {
      const { left, top, bw, bh, line } = L, cx = W / 2;
      const img = n => ctx.drawImage(art[n], left, top, bw, bh);
      const x0 = left + bw * 0.07, tx = x0 + bw * 0.86 * g.tear;
      // 봉지 그림자
      ctx.drawImage(soft, left - 40, top - 40);

      if (g.tear > 0) { ctx.save(); ctx.beginPath(); ctx.rect(left - 4, top - 60, tx - left + 4, bh + 60); ctx.clip(); img('bag_inside'); ctx.restore(); }

      // 과자
      let chipY = null, scale = 1, alpha = 1;
      if (g.step === 'bag' && g.wait <= 0) {
        chipPop = Math.min(1, chipPop + dt / 0.18);
        const from = line + L.chip * (0.50 - 0.28 * ease(chipPop));
        chipY = from + (L.mouth - from) * g.pull; scale = 0.94 + 0.14 * g.pull;
      } else if (g.step === 'mouth') { chipY = L.mouth + (calm ? 0 : Math.sin(clock * 3) * 2); scale = 1.08; if (g.melt > 0) { scale *= 1 - 0.25 * g.melt; alpha = 1 - 0.8 * g.melt; } }
      else if (g.step === 'chew') { chipY = L.mouth; scale = 1.08; }
      const drawChip = () => {
        if (chipY == null) return;
        const src = art['chip' + (chipNo % 3 + 1)];
        let im = src;
        if (g.step === 'chew') {
          const q = g.chew / C.CRUNCH, n = q < 0.30 ? 1 : q < 0.62 ? 2 : 3, b = bite.getContext('2d');
          if (n !== bites) { bites = n; if (n > 1) { burst(9); shake = Math.max(shake, 4); } }
          b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, 380, 380); b.drawImage(src, 0, 0);
          b.globalCompositeOperation = 'destination-out'; b.fillStyle = '#000';
          const hole = (hx, hy, r) => { b.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * 6.283, rr = r * (1 + 0.06 * Math.cos(a * 7 + hx)); b.lineTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr); } b.fill(); };
          hole(235, 62, 78); if (n > 1) { hole(120, 120, 92); hole(225, 135, 70); } if (n > 2) { hole(290, 180, 96); hole(120, 235, 70); }
          im = bite;
        } else bites = 0;
        const s = L.chip * scale;
        ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, chipY); ctx.rotate(-0.18 + 0.12 * Math.sin(chipNo * 2.1));
        if (outside) ctx.drawImage(shade, -s * 0.52, -s * 0.36, s * 1.04, s * 0.92);
        ctx.drawImage(im, -s / 2, -s / 2, s, s); ctx.restore();
      };
      const outside = g.step === 'mouth' || g.step === 'chew';
      if (!outside) drawChip();
      img('bag_front');

      // 봉지에 찍힌 글자가 내 소리다
      const kinds = { tear: '부스럭', pull: '부스럭', growl: '꼬르륵' };
      if (kinds[g.mineKind]) labelText = kinds[g.mineKind];
      else if (label < 0.14) labelText = g.phase === 'ready' ? '부스럭' : (g.step === 'mouth' && g.inSilence && g.melt > 0 ? '사르르' : labelText);
      const want = g.phase === 'ready' ? 0.62 : g.step === 'chew' ? 0.10 : Math.max(0.10, g.mine);
      label += (want - label) * Math.min(1, dt / (want > label ? 0.035 : 0.16));
      const lw = weightOf(label), jit = calm || g.phase === 'ready' ? 0 : g.mine * 5;
      const lpx = Math.min(label * L.K, bw * 0.84 / widthOf(labelText, lw));
      const vis = Math.min(H, top + bh) , ly = line + (vis - line) * 0.42;
      text(labelText, cx + (Math.random() - 0.5) * jit, ly + (Math.random() - 0.5) * jit, Math.max(15, lpx), lw, '#FFF6EF', { alpha: g.step === 'chew' ? 0.4 : 0.97, rot: jit ? (Math.random() - 0.5) * 0.01 * jit : 0 });
      const tip = view.tip;
      if (tip) text(tip, cx, line + (vis - line) * 0.76, clamp(bw * 0.052, 14, 19), 700, '#FFF6EF', { alpha: 0.95 });
      ctx.save(); ctx.globalAlpha = 0.94; img('bag_shine'); ctx.restore();

      // 뜯기는 띠
      if (g.step === 'sealed') {
        ctx.save(); ctx.beginPath(); ctx.rect(tx, top - 40, W, bh * 0.158 + 60); ctx.clip(); img('bag_strip'); ctx.restore();
        if (g.tear > 0) { ctx.save(); ctx.translate(tx, line); ctx.rotate(0.10 + 0.34 * g.tear); ctx.translate(-tx, -line); ctx.beginPath(); ctx.rect(left - 10, top - 20, tx - left + 10, bh * 0.2); ctx.clip(); img('bag_strip'); ctx.restore(); }
      } else if (strip && strip.t < 1.1) {
        strip.t += dt; const s = strip.t;
        ctx.save(); ctx.globalAlpha = clamp(2.2 - s * 2, 0, 1); ctx.translate(cx + s * W * 0.5, line - 90 * s + 520 * s * s); ctx.rotate(0.44 + s * 3.2); ctx.translate(-cx, -line); img('bag_strip'); ctx.restore();
      }
      if (outside) drawChip();
    }

    const view = {
      tip: '', resize, on, get L() { return L; },
      reset() { words = []; crumbs = []; shake = 0; label = 0.62; labelText = '부스럭'; strip = null; desk = 0; shh = -1; chipNo = 0; title = 1; markPop = [9, 9, 9]; cheer = 9; },
      draw(g, dt, best) {
        clock += dt;
        desk += ((g.quiet && g.phase === 'play' ? 1 : 0) - desk) * Math.min(1, dt / 0.10);
        const bg = DESK.map((v, i) => Math.round(v + (HUSH[i] - v) * desk));
        ctx.globalAlpha = 1; ctx.fillStyle = `rgb(${bg})`; ctx.fillRect(0, 0, W, H);
        ctx.save();
        if (shake > 0.2 && !calm) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); }
        shake *= Math.exp(-dt * 9);

        for (const o of words) { o.t += dt; drawWord(o); }
        words = words.filter(o => o.t < o.life + 0.45);

        if (g.phase !== 'ready') title = Math.max(0, title - dt / 0.3);
        if (title > 0) {
          const zh = L.zoneBottom - L.zoneTop, big = clamp(Math.min(W * 0.092, H * 0.085), 26, 58), sm = clamp(big * 0.42, 15, 21);
          ctx.save(); ctx.globalAlpha = title;
          text('여기는 도서관입니다.', W / 2, L.zoneTop + zh * 0.24, big, 800, INK);
          text('봉지에 적힌 내 소리가\n남의 소리보다 커지면 들켜요.', W / 2, L.zoneTop + zh * 0.24 + big * 0.72 + sm * 1.5, sm, 500, '#3E484C');
          if (best) text(best, W / 2, L.zoneTop + zh * 0.24 + big * 0.72 + sm * 3.9, sm * 0.9, 700, HOT);
          ctx.restore();
        } else {
          // 위쪽 표시줄
          const s = 17;
          cheer += dt;
          text(`${g.score}조각`, 18, 28, s * (cheer < 0.3 ? 1 + 0.35 * Math.sin(cheer / 0.3 * 3.14) : 1), 800, INK, { align: 'left' });
          const left = Math.max(0, Math.ceil(C.CAST[1] - g.t));
          text(left > 0 ? `폐관까지 ${left}` : '폐관', W - 18, 28, s, 500, '#4A5559', { align: 'right' });
          for (let i = 0; i < 3; i++) {
            const f = clamp(g.heat - i, 0, 1); markPop[i] += dt;
            const p = markPop[i] < 0.5 ? 1 + 1.5 * Math.sin(markPop[i] / 0.5 * 3.14) : 1;
            text('?', W / 2 + (i - 1) * 24, 28, 27 * p, 200 + Math.round(f * 7) * 100, f > 0.02 ? (f >= 1 ? INK : '#59656A') : FAINT);
          }
        }
        drawBag(g, dt);

        if (g.step === 'chew' && g.phase === 'play') {
          const q = g.chew, px = Math.min(C.CRUNCH_LOUD * L.K, W * 0.8 / 1.9);
          text('와작', W / 2, L.mouth + L.chip * 0.10, px * (calm ? 1 : 0.96 + 0.09 * Math.abs(Math.sin(q * 16))), 900, HOT, { rot: calm ? 0 : Math.sin(q * 32) * 0.035 });
        }
        for (const c of crumbs) { c.t += dt; c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.q += c.s * dt; ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.q); ctx.fillStyle = c.c; ctx.fillRect(-c.r, -c.r * 0.6, c.r * 2, c.r * 1.2); ctx.restore(); }
        crumbs = crumbs.filter(c => c.y < H + 20 && c.t < 2);
        ctx.restore();

        if (shh >= 0) { shh += dt; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); text('쉿', W / 2, H * 0.5, Math.min(W * 0.92, H * 0.86) * (calm ? 1 : pop(shh / 0.14)), 900, '#FFFFFF'); }
        view.shhTime = shh;
      },
      /* 그 판에 난 소리를 차례대로 찍은 포스터 */
      poster(g, info) {
        const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
        const p = c.getContext('2d'), pad = 64, top = 178, bottom = 1060;
        p.fillStyle = `rgb(${DESK})`; p.fillRect(0, 0, 1080, 1350);
        p.textBaseline = 'alphabetic'; p.fillStyle = INK;
        p.font = font(900, 62); p.fillText('부스럭', pad, 118);
        p.font = font(500, 34); p.textAlign = 'right'; p.fillStyle = '#4A5559'; p.fillText(`${info.date}, ${info.guest}`, 1080 - pad, 114); p.textAlign = 'left';
        const list = g.log.filter((e, i) => e.w && e.w !== '드');
        const lay = k => {
          let x = pad, row = [], rows = [], h = 0;
          for (const e of list) {
            const px = (30 + e.a * 150) * k, w = weightOf(e.a); p.font = font(w, px);
            const wd = p.measureText(e.w).width, gap = 16 * k + 5;
            if (x + wd > 1080 - pad && row.length) { rows.push({ row, h }); row = []; x = pad; h = 0; }
            row.push({ e, px, w, x, wd }); x += wd + gap; h = Math.max(h, px);
          }
          if (row.length) rows.push({ row, h });
          return { rows, tall: rows.reduce((s, r) => s + r.h * 1.02, 0) };
        };
        let lo = 0.3, hi = 2.4, fit = lay(lo);
        for (let i = 0; i < 12; i++) { const k = (lo + hi) / 2, f = lay(k); if (f.tall <= bottom - top) { lo = k; fit = f; } else hi = k; }
        let y = top;
        for (const r of fit.rows) {
          y += r.h * 1.02;
          const last = r.row[r.row.length - 1], spare = 1080 - pad - (last.x + last.wd), add = r.row.length > 1 && spare < 260 ? spare / (r.row.length - 1) : 0;
          r.row.forEach((it, i) => { p.font = font(it.w, it.px); p.fillStyle = it.e.mine ? HOT : it.e.a < 0.42 ? '#5E696D' : INK; p.fillText(it.e.w, it.x + add * i, y - r.h * 0.14); });
        }
        p.fillStyle = INK; p.fillRect(pad, 1092, 1080 - pad * 2, 4);
        p.font = font(900, 108); p.fillText(`${g.score}조각`, pad, 1222);
        p.textAlign = 'right'; p.font = font(800, 46); p.fillText(info.name, 1080 - pad, 1172);
        p.font = font(500, 32); p.fillStyle = '#4A5559'; p.fillText(info.state, 1080 - pad, 1222);
        p.textAlign = 'left'; p.font = font(500, 28); p.fillText('주황은 내가 낸 소리', pad, 1290);
        p.textAlign = 'right'; p.fillText('Seung AI Labs', 1080 - pad, 1290);
        return c;
      },
    };
    resize();
    return view;
  }
  window.BUSView = View;
})();
