/* 부스럭 — 소리. 녹음 파일 없이 모두 계산해서 낸다. 소리를 꺼도 게임은 똑같이 된다. */
(function () {
  'use strict';
  function Sound(given) {          // given: 시험할 때 넣는 소리 계산기(OfflineAudioContext)
    let ac = null, out = null, bag = null, bagGain = null, bagTone = null, room = null, on = true;
    const R = Math.random;

    function buffer(sec, fill) {
      const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(1, n, ac.sampleRate);
      fill(b.getChannelData(0), n, ac.sampleRate); return b;
    }
    let white, crackle, crunches;
    function build() {
      white = buffer(2, (d, n) => { for (let i = 0; i < n; i++) d[i] = R() * 2 - 1; });
      // 비닐: 아주 짧은 '틱'이 불규칙하게 모인 소리
      crackle = buffer(2.4, (d, n, sr) => {
        for (let i = 0; i < n;) {
          i += Math.floor(-Math.log(1 - R()) * sr / 420);
          const amp = Math.pow(R(), 3) * (R() < 0.5 ? -1 : 1), len = Math.floor(sr * (0.0006 + R() * 0.0035));
          for (let k = 0; k < len && i + k < n; k++) d[i + k] += amp * (R() * 2 - 1) * Math.exp(-k / len * 4) * 1.6;
        }
        for (let i = 0; i < n; i++) d[i] = Math.max(-1, Math.min(1, d[i] + (R() * 2 - 1) * 0.03));
      });
      crunches = [0, 1, 2].map(() => buffer(0.62, (d, n, sr) => {
        [0, 0.19, 0.38].forEach((t0, j) => {
          for (let q = 0; q < 26; q++) {
            const at = Math.floor((t0 + Math.pow(R(), 1.7) * 0.15) * sr), len = Math.floor(sr * (0.002 + R() * 0.012)), amp = (0.35 + R() * 0.65) * [1, 0.85, 0.6][j];
            let lp = 0; const k0 = 0.35 + R() * 0.5;
            for (let k = 0; k < len && at + k < n; k++) { lp += ((R() * 2 - 1) - lp) * k0; d[at + k] += lp * amp * Math.exp(-k / len * 3.4); }
          }
        });
        for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.5);
      }));
    }

    function start() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC && !given) return;
      ac = given || new AC();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 5;
      out = ac.createGain(); out.gain.value = on ? 0.9 : 0; out.connect(comp); comp.connect(ac.destination);
      build();
      bag = ac.createBufferSource(); bag.buffer = crackle; bag.loop = true;
      bagTone = ac.createBiquadFilter(); bagTone.type = 'bandpass'; bagTone.frequency.value = 3600; bagTone.Q.value = 0.5;
      bagGain = ac.createGain(); bagGain.gain.value = 0; bag.connect(bagTone); bagTone.connect(bagGain); bagGain.connect(out); bag.start();
      // 방의 공기 소리. 정적이 오면 이것까지 끊긴다
      const r = ac.createBufferSource(); r.buffer = white; r.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      room = ac.createGain(); room.gain.value = 0.022; r.connect(f); f.connect(room); room.connect(out); r.start();
    }

    /* 잡음 한 덩이: 걸러 낸 주파수 from→to, 세기 봉투 */
    function hiss(t, dur, peak, type, from, to, q, attack) {
      const s = ac.createBufferSource(); s.buffer = white; s.loop = true;
      const f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = type; f.Q.value = q || 0.8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (attack || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, R()); s.stop(t + dur + 0.05);
    }
    function tone(t, dur, peak, type, from, to, attack) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
      o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (attack || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); return o;
    }
    /* 목소리 비슷한 소리: 톱니파를 두 울림으로 거른다 */
    function voice(t, dur, peak, f0, f1, a, b) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.04); g.gain.setValueAtTime(peak, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      [a, b].forEach((hz, i) => { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 6; const m = ac.createGain(); m.gain.value = i ? 0.7 : 1.4; o.connect(f); f.connect(m); m.connect(g); });
      g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    }

    const play = {
      page(t) { hiss(t, 0.34, 0.14, 'bandpass', 1800, 5200, 0.7, 0.1); },
      pencil(t) { for (let i = 0; i < 5; i++) hiss(t + i * 0.28, 0.16, 0.13, 'bandpass', 3800 + (i % 2) * 900, 3000, 2, 0.05); },
      keys(t) { for (let i = 0; i < 8; i++) hiss(t + i * 0.13 + R() * 0.04, 0.03, 0.40, 'bandpass', 1500 + R() * 1600, 900, 2, 0.002); },
      printer(t, d) { voice(t, d, 0.24, 96, 104, 420, 1500); hiss(t, d, 0.12, 'bandpass', 1200, 1500, 1.5, 0.3); for (let i = 0; i < 6; i++) hiss(t + 0.5 + i * 0.62, 0.12, 0.20, 'bandpass', 700, 1900, 2, 0.03); },
      chair0(t) { hiss(t, 0.2, 0.75, 'bandpass', 600, 900, 2, 0.02); },
      chair(t, d) { // 걸렸다 미끄러지기를 되풀이
        for (let q = 0; q < d;) { const k = 0.018 + R() * 0.013; hiss(t + q, 0.05, 1.5 + R() * 1.1, 'bandpass', 640 + R() * 620 + q * 320, 420, 2.2, 0.003); q += k; }
        voice(t, d, 0.42, 118, 150, 620, 1750);
      },
      book(t) { tone(t, 0.34, 0.95, 'sine', 118, 38, 0.004); hiss(t, 0.16, 1.1, 'lowpass', 1900, 240, 0.7, 0.002); },
      ah(t, d, e) { const up = e.up; voice(t, d, 0.03 + e.a * 0.52, up ? 250 : 215, up ? 330 : 190, 560, 1900); hiss(t, d, 0.03 + e.a * 0.14, 'bandpass', 900, up ? 2600 : 800, 1.2, d * 0.5); },
      choo(t) { voice(t, 0.12, 0.6, 420, 300, 600, 2000); hiss(t + 0.07, 0.42, 1.0, 'bandpass', 5200, 1500, 0.6, 0.012); tone(t + 0.07, 0.18, 0.4, 'triangle', 300, 90, 0.01); },
      nope(t) { [0, 0.2, 0.42].forEach((q, i) => voice(t + q, 0.17, 0.10, [230, 215, 185][i], [220, 205, 160][i], [760, 380, 480][i], [1300, 2100, 1900][i])); },
      chime(t) { [0, 0.42, 0.84, 1.26].forEach((q, i) => { const f = [659, 523, 587, 392][i]; tone(t + q, 1.3, 0.34, 'sine', f, f, 0.01); tone(t + q, 0.7, 0.10, 'sine', f * 2.76, f * 2.76, 0.005); }); },
      cast(t, d) { for (let q = 0; q < d - 0.2; q += 0.15 + R() * 0.06) voice(t + q, 0.14, 0.85, 205 + R() * 60, 190 + R() * 50, 380 + R() * 480, 1300 + R() * 1100); },
      castend(t) { [0, 0.17, 0.34, 0.52, 0.72].forEach((q, i) => voice(t + q, i === 4 ? 0.3 : 0.15, 0.88, 235 - i * 14, 225 - i * 18, [320, 700, 380, 320, 700][i], [2300, 1200, 2100, 2200, 1300][i])); },
      snore(t, d, e) { // 거친 숨이 목에서 떨린다
        const o = ac.createOscillator(), a = ac.createGain(), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        o.type = 'square'; o.frequency.setValueAtTime(24, t); o.frequency.linearRampToValueAtTime(31, t + d); const m = ac.createGain(); m.gain.value = 0.5; o.connect(m); m.connect(a.gain); a.gain.value = 0.5;
        n.buffer = white; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(620, t + d * 0.8);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(2.2 * e.a, t + 0.14); g.gain.setValueAtTime(2.2 * e.a, t + d * 0.72); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        n.connect(f); f.connect(a); a.connect(g); g.connect(out); n.start(t, R()); o.start(t); n.stop(t + d + 0.05); o.stop(t + d + 0.05);
        tone(t, d, 0.30, 'sawtooth', 88, 74, 0.12);
      },
      phew(t, d) { hiss(t, d, 0.11, 'bandpass', 1500, 520, 1.4, 0.12); },
      snort(t) { voice(t, 0.2, 0.3, 120, 210, 480, 1300); hiss(t, 0.16, 0.22, 'bandpass', 700, 1500, 1.5, 0.01); },
      huh(t) { voice(t + 0.12, 0.34, 0.12, 180, 290, 420, 2100); },
      sorry(t) { [0, 0.15, 0.30, 0.47, 0.64].forEach((q, i) => voice(t + q, 0.13, 0.08, 205 - i * 8, 195 - i * 9, [460, 380, 700, 360, 720][i], [1200, 2200, 1500, 2300, 1300][i])); },
      buzz(t, d) { // 책상 위에서 떠는 전화
        const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 152; f.type = 'lowpass'; f.frequency.value = 900;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 0.02); g.gain.setValueAtTime(0.045, t + d - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + d);
        o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
        for (let q = 0; q < d - 0.04; q += 0.033) hiss(t + q, 0.02, 0.08, 'bandpass', 2300, 1500, 2, 0.002);
      },
      ring(t, d) { const s = [988, 1319, 988, 1319, 1175, 1568]; for (let i = 0; i * 0.1 < d - 0.05; i++) { const f = s[i % 6]; tone(t + i * 0.1, 0.17, 0.60, 'triangle', f, f, 0.004); tone(t + i * 0.1, 0.09, 0.12, 'square', f * 2, f * 2, 0.003); } },
      rustle(t, d) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = crackle; f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 0.6; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.1); g.gain.setValueAtTime(0.18, t + d * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t, R()); s.stop(t + d); },
      rival(t) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = crunches[1]; s.playbackRate.value = 0.8; f.type = 'lowpass'; f.frequency.value = 5200; g.gain.value = 0.95; s.connect(f); f.connect(g); g.connect(out); s.start(t); },
      shoo(t) { hiss(t, 0.85, 0.85, 'bandpass', 4600, 6200, 0.9, 0.05); },
      baby0(t, d, e) { voice(t, d, 0.10 + e.a * 0.35, 330, 330 + e.a * 220, 620, 1700); },
      baby(t, d) { for (let q = 0; q < d - 0.3; q += 0.92) { const k = Math.min(0.86, d - q); voice(t + q, k, 0.54, 470, 395, 950, 2500); voice(t + q, k, 0.30, 476, 402, 1250, 3200); hiss(t + q + k * 0.86, 0.12, 0.14, 'bandpass', 1800, 2600, 1.2, 0.05); } },
      lull(t) { [0, 0.36, 0.76, 1.12].forEach((q, i) => voice(t + q, 0.3, 0.09, [262, 220, 262, 196][i], [255, 214, 252, 190][i], [700, 640, 700, 640][i], [1250, 1100, 1250, 1100][i])); },
      rain(t, d) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = white; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.3; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085, t + 0.8); g.gain.setValueAtTime(0.085, t + d - 1.2); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + 0.05); },
      rumble(t, d) { hiss(t, d + 0.2, 1.0, 'lowpass', 420, 180, 1.0, d * 0.6); },
      thunder(t, d) { hiss(t, 0.16, 0.9, 'bandpass', 2600, 700, 0.6, 0.003); hiss(t + 0.02, d, 1.0, 'lowpass', 900, 130, 0.8, 0.01); tone(t, 0.6, 0.8, 'sine', 78, 32, 0.006); },
      cough(t) { [0, 0.36, 0.72, 1.08].forEach((q, i) => { hiss(t + q, 0.26, 1.2, 'bandpass', i % 2 ? 1500 : 2100, 500, 0.8, 0.006); tone(t + q, 0.12, 0.36, 'triangle', 240, 110, 0.006); }); },
      shh(t) { hiss(t, 0.95, 0.8, 'bandpass', 5200, 6800, 0.9, 0.07); },
      look(t) { tone(t, 0.18, 0.16, 'sine', 520, 700, 0.02); },
      pop(t) { tone(t, 0.09, 0.12, 'sine', 640, 980, 0.006); },
      note(t) { hiss(t, 0.22, 0.10, 'bandpass', 2400, 4600, 0.9, 0.08); },
      bye(t) { [523, 659, 784].forEach((f, i) => tone(t + i * 0.11, 0.5, 0.16, 'sine', f, f, 0.01)); },
    };

    return {
      start, play,
      get on() { return on; },
      toggle(v) { on = v == null ? !on : v; if (out) out.gain.setTargetAtTime(on ? 0.9 : 0, ac.currentTime, 0.02); return on; },
      event(ev) {
        if (!ac) return; const t = ac.currentTime + 0.005;
        if (ev.type === 'sound') { const e = ev.sound; if (play[e.kind]) play[e.kind](t, e.t1 - e.t0, e); }
        else if (ev.type === 'crunch') { const s = ac.createBufferSource(); s.buffer = crunches[Math.floor(R() * 3)]; s.playbackRate.value = 0.92 + R() * 0.2; const g = ac.createGain(); g.gain.value = 1.0; s.connect(g); g.connect(out); s.start(t); }
        else if (ev.type === 'nudge') play.cough(t + 0.35);
        else if (ev.type === 'noticed') play.look(t);
        else if (ev.type === 'caught') play.shh(t);
        else if (ev.type === 'out' || ev.type === 'melted') play.pop(t);
        else if (ev.type === 'note') play.note(t);
        else if (ev.type === 'closed') play.bye(t + 0.2);
      },
      frame(g) {
        if (!ac) return; const t = ac.currentTime, rub = g.phase === 'play' && (g.mineKind === 'pull' || g.mineKind === 'tear') ? g.mine : 0;
        bagGain.gain.setTargetAtTime(Math.pow(rub, 1.5), t, 0.018); bagTone.frequency.setTargetAtTime(2600 + rub * 2600, t, 0.03);
        room.gain.setTargetAtTime(g.phase === 'play' && g.quiet ? 0 : 0.022, t, 0.03);
        if (g.mineKind === 'growl' && g.mine > 0.1 && t - (this.g0 || 0) > 0.16) { this.g0 = t; tone(t, 0.17, 0.12 + g.mine * 0.5, 'sawtooth', 62 + R() * 46, 48 + R() * 60, 0.04); }
      },
      hush() { if (ac) { bagGain.gain.setTargetAtTime(0, ac.currentTime, 0.01); } },
    };
  }
  window.BUSSound = Sound;
})();
