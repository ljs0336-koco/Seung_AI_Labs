// 걷는 길 찾기 — 바닥을 0.5 칸 격자로 나누고, 가구 자리를 막은 뒤 A* 로 길을 찾아 곧게 펴 준다.
export function createNav({ x0 = -13, x1 = 13, z0 = -10, z1 = 10, cell = 0.5 } = {}) {
  const W = Math.round((x1 - x0) / cell), H = Math.round((z1 - z0) / cell);
  const blocked = new Uint8Array(W * H);
  const ix = x => Math.max(0, Math.min(W - 1, Math.floor((x - x0) / cell)));
  const iz = z => Math.max(0, Math.min(H - 1, Math.floor((z - z0) / cell)));
  const cx = i => x0 + (i + 0.5) * cell, cz = j => z0 + (j + 0.5) * cell;
  const PAD = 0.6;                                // 캐릭터 몸통 반지름만큼 여유

  function block(ax, az, bx, bz) {                // 바닥 사각형(가구 자리) 막기
    const xa = Math.min(ax, bx) - PAD, xb = Math.max(ax, bx) + PAD, za = Math.min(az, bz) - PAD, zb = Math.max(az, bz) + PAD;
    for (let i = ix(xa); i <= ix(xb); i++) for (let j = iz(za); j <= iz(zb); j++)
      if (cx(i) >= xa && cx(i) <= xb && cz(j) >= za && cz(j) <= zb) blocked[j * W + i] = 1;
  }
  function blockAround(x, z, w, d) { block(x - w / 2, z - d / 2, x + w / 2, z + d / 2); }
  const free = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !blocked[j * W + i];

  // 막힌 칸 위에 서 있으면 가장 가까운 빈칸으로
  function nearestFree(i, j) {
    if (free(i, j)) return [i, j];
    for (let r = 1; r < 12; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++)
      if (Math.max(Math.abs(di), Math.abs(dj)) === r && free(i + di, j + dj)) return [i + di, j + dj];
    return [i, j];
  }
  function lineFree(a, b) {                       // 두 점 사이가 막히지 않았나(펴기용)
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (cell * 0.5));
    for (let k = 1; k < n; k++) { const t = k / n; if (!free(ix(a[0] + (b[0] - a[0]) * t), iz(a[1] + (b[1] - a[1]) * t))) return false; }
    return true;
  }
  function path(from, to) {
    const [si, sj] = nearestFree(ix(from[0]), iz(from[1])), [gi, gj] = nearestFree(ix(to[0]), iz(to[1]));
    const N = W * H, g = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const open = [[0, si, sj]]; g[sj * W + si] = 0;
    const h = (i, j) => Math.hypot(i - gi, j - gj);
    let found = false;
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
      const [, i, j] = open.splice(bi, 1)[0], id = j * W + i;
      if (closed[id]) continue; closed[id] = 1;
      if (i === gi && j === gj) { found = true; break; }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj; if (!free(ni, nj)) continue;
        if (di && dj && (!free(i + di, j) || !free(i, j + dj))) continue;   // 모서리 깎아 지나가지 않기
        const nid = nj * W + ni, ng = g[id] + (di && dj ? 1.414 : 1);
        if (ng < g[nid]) { g[nid] = ng; came[nid] = id; open.push([ng + h(ni, nj), ni, nj]); }
      }
    }
    if (!found) return [to];
    const cells = []; for (let id = gj * W + gi; id !== -1; id = came[id]) cells.push([cx(id % W), cz(Math.floor(id / W))]);
    cells.reverse(); cells[0] = [from[0], from[1]]; cells.push([to[0], to[1]]);
    const out = [cells[0]];                        // 곧게 펴기: 보이는 데까지 건너뛴다
    let k = 0;
    while (k < cells.length - 1) {
      let far = k + 1;
      for (let m = cells.length - 1; m > k + 1; m--) if (lineFree(cells[k], cells[m])) { far = m; break; }
      out.push(cells[far]); k = far;
    }
    return out.slice(1);
  }
  return { block, blockAround, path, free: (x, z) => free(ix(x), iz(z)) };
}
