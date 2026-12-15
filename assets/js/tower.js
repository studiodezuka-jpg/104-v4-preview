/* =========================================================
   104 — 송신탑(送信塔)
   인장의 칼끝(인장 단위 0, 1250)이 그대로 격자 철탑의 꼭대기가 되고, 탑은 땅까지 내려간다.
   인장 = 안테나, 탑 = 그것을 땅에 세운 몸. 전파는 매듭에서 나가고, 탑은 그 아래 선다.
   손으로 새긴 판화처럼: 선마다 조금씩 떨리고, 굵기가 고르지 않고, 군데군데 잉크가 빠진다.
   두 팔(인장의 십자가 탑에서 한 번 더) · 묵주 같은 애자 · 지지 와이어 · 땅의 해칭.
   그림은 크기 · 색이 바뀔 때만 한 번 그려 두고, 매 장에는 붙이기만 한다.
   ========================================================= */
const Tower = (() => {
  const TIP = 1135;                                      // 칼끝(1250)은 질감에서 스러지므로, 칼날이 아직 보이는 자리(폭 ±9)에서 탑이 받는다
  const rnd = i => { const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
  let cache = null;

  /* 새긴 선: 6px마다 조금 떨리고 굵기가 바뀌며, 드물게 잉크가 빠진다. halo = 바탕색 테(전파를 밀어냄) */
  function cut(x, d, halo, ax, ay, bx, by, w0, w1, seed, drop = 0.04) {
    const L = Math.hypot(bx - ax, by - ay); if (L < 0.5) return;
    const n = Math.max(1, Math.ceil(L / (6 * d))), nx = -(by - ay) / L, ny = (bx - ax) / L, J = 0.55 * d;
    let px = ax, py = ay;
    for (let i = 1; i <= n; i++) {
      const f = i / n, j = i === n ? 0 : (rnd(seed * 131 + i) - 0.5) * J * 2;
      const X = ax + (bx - ax) * f + nx * j, Y = ay + (by - ay) * f + ny * j;
      if (halo || rnd(seed * 17 + i * 3) > drop) {
        x.lineWidth = (w0 + (w1 - w0) * f) * d * (halo ? 1 : 0.7 + 0.6 * rnd(seed * 7 + i)) + (halo ? 4 * d : 0);
        x.beginPath(); x.moveTo(px, py); x.lineTo(X, Y); x.stroke();
      }
      px = X; py = Y;
    }
  }

  /* 탑 전체를 한 번: P(u, v) 인장 단위 → 화소 */
  function build(x, w, h, ox, oy, s, d, ground, halo) {
    const P = (u, v) => [ox + u * s, oy + v * s];
    const Ht = (ground - (oy + TIP * s)) / s; if (Ht < 200) return;
    const Wb = 0.3 * Ht, hw = f => 8 + Wb * Math.pow(f, 1.85), Y = f => TIP + f * Ht;
    let sd = 1;
    const seg = (u0, v0, u1, v1, w0, w1 = w0, drop) => { const [a, b] = P(u0, v0), [c, e] = P(u1, v1); cut(x, d, halo, a, b, c, e, w0, w1, sd++, drop); };
    const legW = f => 1.3 + 1.9 * f;

    /* 다리 둘: 칼끝에서 땅까지, 아래로 갈수록 벌어지고 굵어진다 */
    const NL = 40;
    for (let i = 0; i < NL; i++) { const f0 = i / NL, f1 = (i + 1) / NL;
      for (const sg of [-1, 1]) seg(sg * hw(f0), Y(f0), sg * hw(f1), Y(f1), legW(f0), legW(f1), 0.015); }

    /* 칸: 위는 좁아서 지그재그, 아래는 X자 가새 + 가로대 */
    const NP = 15, fs = []; for (let i = 0; i <= NP; i++) fs.push(Math.pow(i / NP, 1.22));
    for (let i = 0; i < NP; i++) {
      const a = fs[i], b = fs[i + 1], wa = hw(a), wb = hw(b), bw = 0.55 + 0.6 * a;
      if (i > 0) seg(-wa, Y(a), wa, Y(a), bw + 0.2);
      if (wa < 45) seg(i % 2 ? -wa : wa, Y(a), i % 2 ? wb : -wb, Y(b), bw);
      else { seg(-wa, Y(a), wb, Y(b), bw); seg(wa, Y(a), -wb, Y(b), bw);
        if (wa > 150) {                                   // 아래 큰 칸은 가새를 한 번 더 나눈다
          const m = (a + b) / 2, wm = hw(m); seg(-wm, Y(m), -wm * 0.15, Y(m), bw * 0.8); seg(wm, Y(m), wm * 0.15, Y(m), bw * 0.8);
        }
      }
    }

    /* 두 팔: 인장의 십자를 탑에서 한 번 더. 끝에서 애자(묵주알)가 늘어진다 */
    for (const [f, reach] of [[0.2, 0.15 * Ht], [0.38, 0.2 * Ht]]) {
      const yv = Y(f), w0 = hw(f), dep = (0.022 + 0.016 * f) * Ht;
      for (const sg of [-1, 1]) {
        const tip = sg * (w0 + reach);
        seg(sg * w0, yv, tip, yv, 1.1, 0.8);                       // 윗줄
        seg(sg * hw(f + dep / Ht), yv + dep, tip, yv, 1.0, 0.7);   // 아랫줄 (끝으로 모인다)
        const nb = 6; for (let k = 0; k < nb; k++) {               // 지그재그
          const g0 = k / nb, g1 = (k + 1) / nb, u0 = sg * w0 + (tip - sg * w0) * g0, u1 = sg * w0 + (tip - sg * w0) * g1;
          seg(u0, k % 2 ? yv + dep * (1 - g0) : yv, u1, k % 2 ? yv : yv + dep * (1 - g1), 0.5);
        }
        /* 애자: 짧은 줄과 다섯 알 */
        const L = 0.048 * Ht, q = L / 6; seg(tip, yv, tip, yv + L, 0.6, 0.6, 0);
        if (!halo) { x.beginPath(); for (let k = 0; k < 5; k++) { const [cx, cy] = P(tip, yv + q * (1.4 + k)), r = Math.max(1.6 * d, q * 0.5 * s);
          x.moveTo(cx + r, cy); x.ellipse(cx, cy, r, r * 0.38, 0, 0, Math.PI * 2); } x.fill(); }
      }
    }

    /* 지지 와이어: 두 높이에서 땅의 닻으로, 조금 처진다 */
    for (const sg of [-1, 1]) {
      const anchor = sg * (Wb + 0.3 * Ht);
      for (const f of [0.09, 0.3]) {
        const [a, b] = P(sg * hw(f), Y(f)), [c, e] = P(anchor, Y(1)), n = 48;
        let px = a, py = b;
        for (let k = 1; k <= n; k++) { const t = k / n, X = a + (c - a) * t, Yy = b + (e - b) * t + Math.sin(Math.PI * t) * 0.018 * Math.hypot(c - a, e - b);
          cut(x, d, halo, px, py, X, Yy, 0.55, 0.55, sd++, 0.06); px = X; py = Yy; }
      }
      /* 닻: 작은 돌 하나 */
      const [ax, ay] = P(anchor, Y(1)); if (!halo) x.fillRect(ax - 6 * d, ay - 3 * d, 12 * d, 3 * d);
    }
    /* 다리 발: 주춧돌 */
    for (const sg of [-1, 1]) { const [fx, fy] = P(sg * hw(1), Y(1)); if (!halo) x.fillRect(fx - 9 * d, fy - 4 * d, 18 * d, 4 * d); }

    /* 땅: 판화의 해칭. 아래로 갈수록 짧아지고 끊긴다 */
    if (!halo) {
      const [gx] = P(0, 0), G = (Wb + 0.4 * Ht) * s;
      for (let k = 0; k < 6; k++) {
        const yy = ground + k * 4 * d, half = G * (1 - k * 0.16);
        let u = gx - half;
        while (u < gx + half) { const len = (14 + rnd(sd++) * 60) * d * (1 - k * 0.1), gap = (3 + rnd(sd++) * (6 + k * 8)) * d;
          cut(x, d, false, u, yy, Math.min(gx + half, u + len), yy, 0.9 - k * 0.1, 0.9 - k * 0.1, sd++, 0.02); u += len + gap; }
      }
    }
  }

  /* 탑을 x(전파 캔버스)에 붙인다. L: 그 캔버스의 인장 자리(css px, 여럿이면 L.src) + ground (+ horizon: 화면 끝에서 끝까지 지평선) */
  function paint(x, cv, L, d, ink, bg) {
    if (!L || !L.ground) return;
    const S = L.src || [{ x: L.x, y: L.y }];
    const w = cv.width, h = cv.height, key = [w, h, S.map(p => p.x + ":" + p.y).join(";"), L.s, L.ground, d, ink, !!L.horizon].join(",");
    if (!cache || cache.key !== key) {
      const c = cache && cache.c.width === w && cache.c.height === h ? cache.c : document.createElement("canvas");
      c.width = w; c.height = h;
      const t = c.getContext("2d"); t.clearRect(0, 0, w, h); t.lineCap = "round";
      for (const halo of [true, false]) { t.strokeStyle = t.fillStyle = halo ? bg : ink;
        /* 지평선 — 이 사이트의 단 하나의 선이자, 여백을 넘어 화면 끝에서 끝까지 가는 단 하나의 것. 두 탑이 같은 땅(말쿠트)에 선다 */
        if (L.horizon) { const gy = L.ground * d; let u = 0, k = 0;
          while (u < w) { const len = (90 + rnd(7000 + k) * 260) * d, gap = rnd(7300 + k) < 0.16 ? (2 + rnd(7600 + k) * 5) * d : 0;
            cut(t, d, halo, u, gy, Math.min(w, u + len), gy, 1.05, 1.05, 9000 + k, 0.01); u += len + gap; k++; } }
        for (const p of S) build(t, w, h, p.x * d, p.y * d, L.s * d, d, L.ground * d, halo); }
      cache = { key, c };
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(cache.c, 0, 0);
  }
  return { paint, TIP };
})();
