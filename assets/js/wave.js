/* =========================================================
   104 — 전파(電波)
   Figma 126:39 — 매듭은 붉은 자리(아치) 셋으로 나뉜다. 세 아치 = 세 뱀 = 디제이 · 가수 · 디자이너.
   각 아치를 같은 중심의 더 큰 아치로 계속 내보낸다: 안테나에서 나가는 전파처럼.
   기하(mark.svg 단위 = 인장 단위): 고리 반지름 200 · 굵기 34 · 고리 중심은 매듭 가운데서 125.28.
     아치 k: 중심 c_k, 바깥 방향 a_k, 폭 ±90°. 전파는 꼭대기가 두껍고 발끝이 얇다 (붉은 스케치처럼)
   시간: 반지름 ρ 에 있는 전파는 τ = t − (ρ − 217)/속도 에 매듭을 떠난 것. 그 순간의 숨(또는 소리의 크기)이 그 전파의 세기.
     숨이 기준이면 세계 어디서 열어도 같은 전파가 같은 자리에 있다. 소리가 나면 그 소리가 전파가 되어 퍼진다
   질감(screen): 성호(인장)의 결을 그대로 따른다 — 점 point · 빛 glow · 선 line · 판각 engrave · 그림자 shadow · 입자 grain · 글 text · 망점 dot
   ========================================================= */
const Wave = (() => {
  const R = 200, HW = 17, D = 125.28, RO = R + HW;
  /* 아치 + 구 머리 (mark.svg 의 세 경로). k = 0 꼭대기가 오른쪽 아래, 1 왼쪽 아래, 2 위 */
  const MARK = [
    "M0 -250.57A217 217 0 0 1 -217 125.28A217 217 0 0 1 -213.47 87.36A183 183 0 1 0 -31.08 -228.55A217 217 0 0 1 0 -250.57ZM19.81 36.84A44 44 0 1 1 107.81 36.84A44 44 0 1 1 19.81 36.84Z",
    "M217 125.28A217 217 0 0 1 0 -250.57A217 217 0 0 1 31.08 -228.55A183 183 0 1 0 213.47 87.36A217 217 0 0 1 217 125.28ZM-107.81 36.84A44 44 0 1 1 -19.81 36.84A44 44 0 1 1 -107.81 36.84Z",
    "M-217 125.28A217 217 0 0 1 217 125.28A217 217 0 0 1 182.4 141.19A183 183 0 1 0 -182.4 141.19A217 217 0 0 1 -217 125.28ZM-44 -73.68A44 44 0 1 1 44 -73.68A44 44 0 1 1 -44 -73.68Z",
  ];
  const ARMS = [210, 330, 90].map((deg, k) => { const a = deg * Math.PI / 180; return { k, cx: D * Math.cos(a), cy: D * Math.sin(a), ax: -Math.cos(a), ay: -Math.sin(a) }; });
  const BOX = { x0: -217, y0: -250.57, x1: 217, y1: 153.74 };   // 매듭의 테두리 상자
  let PATHS = null; const paths = () => PATHS || (PATHS = MARK.map(s => new Path2D(s)));
  /* 성호마다 그 결 그대로의 전파. 칸으로 그리는 것(망점 · 입자 · 빛)과 앞머리를 따라 그리는 것(점 · 선 · 판각 · 그림자 · 글) */
  const SCREEN = { point: "point", light: "glow", line: "line", engraving: "engrave", shadow: "shadow", grain: "grain", micro: "text", halftone: "dot" };
  const VECTOR = new Set(["point", "line", "engrave", "shadow", "text"]);
  const GLYPH = new Map();                                     // 글자 도장: 한 번 찍어 두고 붙인다
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => GLYPH.clear());

  const HZ = 30, N = HZ * 20, T0 = now() / 1000;
  const all = new Set();
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => { for (const e of es) for (const S of all) if (S.cv === e.target) S.vis = e.isIntersecting; }) : null;

  /* 숨에 맞춘 내보냄: 매 주기 P 초, 날숨이 시작되는 순간(9초 박의 3초)에 맞춘다 → 전 세계 같은 위상 */
  const idlePh = (o, t) => (t - 3) / o.idle.P;
  const idleLv = (o, t) => (o.still ? 0 : o.idle.level ? o.idle.level(t) : 1);

  function stage(cv, opt) {
    const o = Object.assign({ knot: false, speed: 280, reach: 1400, bw: 55, dir: 1, listen: true, still: false,
      idle: { P: 3 }, play: { P: 0.45 }, arms: [1, 1, 1], sep: [0, 0, 0], screen: "dot", fps: 60, edge: 45 }, opt);
    const S = { cv, o, ph: new Float64Array(N), lv: new Float32Array(N), rt: new Float32Array(N), first: -1, last: -1, acc: 0, lastT: 0,
      W: 0, H: 0, d: 1, L: null, vis: true, drawn: 0, dirty: true, seed: 1 };
    all.add(S); if (io) io.observe(cv);
    const h = { opt: o, relayout() { S.L = null; S.dirty = true; }, dispose() { all.delete(S); if (io) io.unobserve(cv); } };
    S.h = h; return h;
  }

  /* 내보냄 기록: 30칸/초, 20초 */
  function emit(S, t) {
    const o = S.o, b = Math.floor(t * HZ), listening = !o.still && o.listen && typeof Tone !== "undefined" && Tone.playing;
    let rate, lv;
    if (listening) { rate = 1 / o.play.P; S.acc += Math.min(0.25, Math.max(0, t - S.lastT)) * rate; lv = Math.max(0.12, Tone.level()); }   // 소리의 크기가 곧 전파의 세기 (아주 조용해도 실오라기는 남는다)
    else { rate = 1 / o.idle.P; S.acc = idlePh(o, t); lv = idleLv(o, t); }
    S.lastT = t;
    if (S.last < 0 || b - S.last > N) { S.last = b - 1; S.first = b; }
    for (let i = S.last + 1; i <= b; i++) { const j = i % N; S.ph[j] = S.acc - (b - i) / HZ * rate; S.lv[j] = lv; S.rt[j] = rate; }
    if (b > S.last) S.last = b;
    if (S.first < S.last - N + 2) S.first = S.last - N + 2;
  }

  /* 한 장을 그린다 */
  function draw(S, t) {
    const { cv, o } = S, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const d = Math.min(1.5, devicePixelRatio || 1);
    if (W !== S.W || H !== S.H || d !== S.d) { S.W = W; S.H = H; S.d = d; cv.width = Math.round(W * d); cv.height = Math.round(H * d); S.L = null; }
    if (!S.L) S.L = o.layout(W, H);
    const L = S.L; if (!L) return;
    const x = cv.getContext("2d"), w = cv.width, hh = cv.height, ox = L.x * d, oy = L.y * d, s = L.s * d;   // s: 화소/단위
    const night = document.documentElement.classList.contains("night"), ink = night ? "#fff" : "#000";
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, hh);
    const reach = L.reach || o.reach, RE = RO + reach, RE2 = RE * RE, RO2 = RO * RO, speed = L.speed || o.speed, bw = L.bw || o.bw;
    /* 원천: 보통은 매듭 하나. L.src 가 있으면 여럿 (성가 첫 화면의 두 탑) — 그 전파들이 서로 간섭한다 */
    const OS = (L.src || [{ x: L.x, y: L.y }]).map(p => [p.x * d, p.y * d]), NA = OS.length * 3;
    const scr = typeof o.screen === "function" ? o.screen() : o.screen, first = S.first, last = S.last;

    /* 칸의 기하(자리 · 가장자리 · 세 아치까지의 거리와 각)는 크기가 바뀔 때만 다시 잰다. 매 장에는 시간만 계산. 앞머리를 따라 그리는 결은 칸이 필요 없다 */
    const VEC = VECTOR.has(scr), moving = o.sep.some(v => Math.abs(v) > 0.01);
    const key = [w, hh, OS.join(";"), s, reach, scr, d].join(",");
    if (!VEC && (moving || S.key !== key || !S.cells)) { S.key = key; S.cells = cells(o, scr, w, hh, OS, s, d, RO2, RE2, RE); }
    const C = VEC ? null : S.cells, n = C ? C.n : 0, wA = o.arms;

    /* 반지름(1단위 간격)마다: 그 자리 전파의 앞머리까지 거리 DR(부호 SD) · 세기 LV · 멀어짐 AT · 꼴 FM · 몇 번째 전파인지 NE — 매 장 한 번만 */
    const NR = Math.ceil(RE) + 2;
    if (!S.DR || S.DR.length < NR) { S.DR = new Float32Array(NR); S.LV = new Float32Array(NR); S.AT = new Float32Array(NR); S.SD = new Float32Array(NR); S.FM = new Uint8Array(NR); S.NE = new Float64Array(NR); }
    const DR = S.DR, LV = S.LV, AT = S.AT, SD = S.SD, FM = S.FM, NE = S.NE;
    for (let rb = Math.floor(RO); rb < NR; rb++) {
      const tau = o.dir > 0 ? t - (rb - RO) / speed : t - (RE - rb) / speed;
      let ph, lv, rt;
      const bf = tau * HZ, bb = Math.floor(bf);
      if (first < 0 || bb < first || bb > last) { ph = idlePh(o, tau); rt = 1 / o.idle.P; lv = idleLv(o, tau); }
      else { const j = bb % N, p0 = S.ph[j]; lv = S.lv[j]; rt = S.rt[j];
        if (bb + 1 <= last) { const p1 = S.ph[(bb + 1) % N], dp = p1 - p0; ph = dp >= 0 && dp < 0.5 ? p0 + dp * (bf - bb) : p0; } else ph = p0 + (bf - bb) / HZ * rt; }
      const k = Math.min(1, Math.max(0, (rb - RO) / reach));
      const nE = Math.round(ph); SD[rb] = (ph - nE) / rt * speed; FM[rb] = ((nE * 2654435761) >>> 0) % 5; NE[rb] = nE;   // 전파마다 꼴이 다르다: 띠 · 끊긴 띠 · 두 줄 · 물결 · 띠
      DR[rb] = Math.abs(SD[rb]); LV[rb] = lv; AT[rb] = Math.pow(1 - k, 1.5) * (rb - RO < 40 ? Math.max(0, rb - RO) / 40 : 1);
    }

    if (!o.still && n) {
      const PX = C.px, PY = C.py, EF = C.ef, RH = C.rh, CC = C.cc;
      /* 칸 i 의 세기 0–1 */
      const field = i => {
        let val = 0;
        for (let a = 0; a < NA; a++) {
          const c = CC[i * NA + a], aw = wA[a % 3]; if (c <= 0 || aw <= 0.01) continue;
          const rho = RH[i * NA + a], rb = rho | 0, lv = LV[rb];
          if (lv <= 0.003) continue;
          const g = 0.45 + 0.55 * c, hb = bw * g * (0.55 + 0.45 * lv), fm = FM[rb];
          let dr = DR[rb];
          if (fm === 3) dr = Math.abs(SD[rb] + bw * 0.16 * Math.sin(rho * Math.acos(Math.min(1, c)) / (bw * 0.48)));   // 물결: 아날로그 신호처럼 일렁인다
          if (dr >= hb) continue;
          if (fm === 1 && Math.floor(rho * Math.acos(Math.min(1, c)) / (bw * 0.39)) % 2) continue;   // 끊긴 띠: 모스 부호처럼
          if (fm === 2 && dr < hb * 0.4) continue;                                                     // 두 줄: 가운데가 빈 띠
          let v = (1 - dr / hb) * (0.3 + 0.7 * lv) * aw * AT[rb];
          if (c < 0.3) v *= Math.pow(c / 0.3, 1.5);       // 발끝은 사라지듯 (앞머리의 결과 같은 스러짐) (매듭에서 막 떨어지는 순간은 AT 에)
          val = val + v - val * v;                        // 겹치면 밝아진다 (간섭)
        }
        return val * EF[i];
      };
      x.fillStyle = ink; x.beginPath();
      if (scr === "glow") {                          // 빛(스테인드글라스): 3px 칸의 세기를 작은 그림에 적고 부드럽게 키운다 — 번지는 빛의 띠
        const c = 3 * d, gw = Math.ceil(w / c), gh = Math.ceil(hh / c);
        if (!S.gl || S.gl.width !== gw || S.gl.height !== gh) { S.gl = document.createElement("canvas"); S.gl.width = gw; S.gl.height = gh; S.gd = S.gl.getContext("2d").createImageData(gw, gh); }
        const D = S.gd.data, v8 = night ? 255 : 0; D.fill(0);
        for (let i = 0; i < n; i++) { const v = field(i); if (v < 0.01) continue; const q = ((PY[i] / c | 0) * gw + (PX[i] / c | 0)) * 4; D[q] = D[q + 1] = D[q + 2] = v8; D[q + 3] = Math.min(255, Math.pow(v, 0.8) * 290); }
        S.gl.getContext("2d").putImageData(S.gd, 0, 0);
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.filter = `blur(${(0.9 * d).toFixed(2)}px)`; x.drawImage(S.gl, 0, 0, gw * c, gh * c); x.filter = "none";   // 칸의 계단이 보이지 않게 살짝 번진다
      } else if (scr === "grain") {                  // 입자: 칸마다 확률. 1초에 12번 새로 뿌림
        const c = 3 * d; let sd = (Math.floor(t * 12) * 2654435761) >>> 0 || 1;
        const rnd = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 0) / 4294967296; };
        for (let i = 0; i < n; i++) { const r1 = rnd(), r2 = rnd(), r3 = rnd(), v = field(i); if (v < 0.03 || r1 > Math.pow(v, 1.1)) continue;
          x.rect(PX[i] + (r2 - 0.5) * c, PY[i] + (r3 - 0.5) * c, d * 1.6, d * 1.6); }
      } else {                                       // 망점 15°
        const c = 6 * d;
        for (let i = 0; i < n; i++) { const f = field(i); if (f < 0.03) continue; const rr = c * 0.6 * Math.sqrt(f); x.moveTo(PX[i] + rr, PY[i]); x.arc(PX[i], PY[i], rr, 0, Math.PI * 2); }
      }
      x.fill();
    }
    if (!o.still && VEC) {
      /* 앞머리: 부호가 바뀌는 반지름 (중간의 반올림 자리에서 튀는 것은 뺀다) */
      const FR = [];
      for (let rb = Math.ceil(RO); rb < NR - 1; rb++) {
        const a = SD[rb], b = SD[rb + 1];
        if ((a >= 0) === (b >= 0) || Math.abs(a - b) > 12 || LV[rb] <= 0.003 || AT[rb] <= 0.002) continue;
        FR.push({ r: rb + a / (a - b), lv: LV[rb], at: AT[rb], fm: FM[rb], id: NE[rb] });
      }
      fronts(x, scr, FR, OS, o, s, d, bw, night, w, hh);
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.setLineDash([]);
      x.globalCompositeOperation = "destination-out";
      if (o.lens) { const { MR, MD, MCY } = o.lens;                   // 만돌라 안은 비운다 (인장의 자리)
        for (const [px, py] of OS) { x.save(); x.beginPath(); x.arc(px - MD / 2 * s, py + MCY * s, MR * s, 0, Math.PI * 2); x.clip();
          x.beginPath(); x.arc(px + MD / 2 * s, py + MCY * s, MR * s, 0, Math.PI * 2); x.fill(); x.restore(); } }
      const E = o.edge * d;                                          // 가장자리에서 스러지게
      if (E > 0) for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, 0, E, 0, 0, w, E], [0, hh, 0, hh - E, 0, hh - E, w, E], [0, 0, E, 0, 0, 0, E, hh], [w, 0, w - E, 0, w - E, 0, E, hh]]) {
        const gr = x.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(rx, ry, rw, rh); }
      x.globalCompositeOperation = "source-over";
    }
    if (L.wall && !o.still) wall(S, x, cv, L, d, t, w, hh);
    if (o.paint) o.paint(x, cv, L, d, ink, night ? "#000" : "#fff");   // 전파 위에 설 것 (성가 첫 화면의 송신탑)
    if (o.knot) {                                    // 매듭: 세 아치와 구 머리. sep 만큼 제 방향으로 떨어진다
      const P = paths(); x.fillStyle = ink;
      for (const m of ARMS) { const sp = o.sep[m.k]; x.setTransform(s, 0, 0, s, ox + m.ax * sp * s, oy + m.ay * sp * s); x.fill(P[m.k]); }
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (o.tear && !REDUCED) tear(x, cv, t, d);
  }

  /* 앞머리를 따라 그리는 다섯 결. 원천 j 의 아치 k 마다, 그 아치의 중심에서 반지름 r 의 반원(±90°).
     세기는 꼭대기가 1, 발끝으로 갈수록 스러진다(prof). 전파의 꼴(fm): 1 끊김 · 2 두 겹 · 3 물결 */
  function fronts(x, mode, FR, OS, o, s, d, bw, night, w, hh) {
    if (!FR.length) return;
    const rgb = night ? "255,255,255" : "0,0,0", ink = "rgb(" + rgb + ")", BW = bw * s, HP = Math.PI / 2;
    const prof = f => { const c = Math.cos(f); return c <= 0 ? 0 : (0.45 + 0.55 * c) * (c < 0.3 ? Math.pow(c / 0.3, 1.5) : 1); };   // 발끝은 마지막 17°에 걸쳐 스러진다 (칼로 자른 듯 끊기지 않게)
    const wob = (fr, f) => (fr.fm === 3 ? BW * 0.16 * Math.sin(fr.r * f / (bw * 0.48)) : 0);
    const radii = (fr, R, gap) => (fr.fm === 2 ? [R - gap, R + gap] : [R]);
    /* 글자를 하나씩 왼쪽에서 오른쪽으로 놓으므로, 히브리어(오른쪽에서 왼쪽) 구절은 미리 뒤집어 둔다 */
    const TXT = mode === "text" ? ((typeof litany === "function" ? litany() : "104") + "   ·   ").replace(/[\u0590-\u05FF](?:[\u0590-\u05FF ]*[\u0590-\u05FF])?/g, m => [...m].reverse().join("")) : "";
    const fs = 8.5 * d, font = `${fs}px "104 Sans", "Noto Sans KR", sans-serif`;
    const glyph = ch => { const k = ch + "|" + fs + "|" + rgb; let g = GLYPH.get(k); if (g) return g;
      const m = document.createElement("canvas").getContext("2d"); m.font = font; const aw = m.measureText(ch).width;
      const c = document.createElement("canvas"); c.width = Math.ceil(aw + 4); c.height = Math.ceil(fs * 1.5);
      const cx = c.getContext("2d"); cx.font = font; cx.fillStyle = ink; cx.textBaseline = "alphabetic"; cx.fillText(ch, 2, fs * 1.1);
      g = { c, aw, ox: 2 + aw / 2, oy: fs * 1.1 }; GLYPH.set(k, g); return g; };
    if (mode === "shadow") x.globalCompositeOperation = "xor";          // 그림자: 겹치면 서로를 지운다 — 간섭이 음화로
    const cuts = [];
    for (const [ox, oy] of OS) for (const A of ARMS) {
      const aw = o.arms[A.k]; if (aw <= 0.01) continue;
      const sp = o.sep[A.k], cx = ox + (A.cx + A.ax * sp) * s, cy = oy + (A.cy + A.ay * sp) * s, a0 = Math.atan2(A.ay, A.ax);
      let grad = ink;
      if (mode === "line" && x.createConicGradient) {     // 각도에 따른 세기를 원뿔 그라디언트로
        grad = x.createConicGradient(a0 - Math.PI, cx, cy); grad.addColorStop(0, `rgba(${rgb},0)`);
        for (let i = 0; i <= 16; i++) { const f = -HP + Math.PI * i / 16; grad.addColorStop((f + Math.PI) / (2 * Math.PI), `rgba(${rgb},${prof(f).toFixed(3)})`); }
        grad.addColorStop(1, `rgba(${rgb},0)`);
      }
      for (const fr of FR) {
        const R = fr.r * s, base = (0.3 + 0.7 * fr.lv) * fr.at * aw;
        if (R - BW > Math.hypot(Math.max(Math.abs(cx - w / 2) + w / 2, 0), Math.max(Math.abs(cy - hh / 2) + hh / 2, 0))) continue;   // 화면 밖
        if (cx + R + BW < 0 || cx - R - BW > w || cy + R + BW < 0 || cy - R - BW > hh) continue;
        const step = Math.max(0.004, 5 * d / R);
        const arcPath = r => { x.beginPath();
          if (fr.fm === 3) { for (let f = -HP; f <= HP + 1e-9; f += step) { const rr = r + wob(fr, f); const px = cx + rr * Math.cos(a0 + f), py = cy + rr * Math.sin(a0 + f); f === -HP ? x.moveTo(px, py) : x.lineTo(px, py); } }
          else x.arc(cx, cy, r, a0 - HP, a0 + HP); };
        if (mode === "line") {                       // 선: 머리카락 같은 한 줄 (두 겹 · 끊김 · 물결)
          x.strokeStyle = grad; x.globalAlpha = Math.min(1, base * 1.2); x.lineWidth = (0.7 + 0.7 * fr.lv) * d;
          x.setLineDash(fr.fm === 1 ? [BW * 0.39, BW * 0.39] : []);
          for (const r of radii(fr, R, BW * 0.2)) { arcPath(r); x.stroke(); }
        } else if (mode === "engrave") {             // 판각: 나란한 실선 다발. 가운데로 갈수록 촘촘해져 어둡다 (동판의 결)
          // 각도에 따른 스러짐은 스물네 조각의 단색으로 (원뿔 그라디언트는 선이 많으면 느리다)
          x.strokeStyle = ink; x.setLineDash(fr.fm === 1 ? [BW * 0.39, BW * 0.2] : []);
          x.lineWidth = d * (0.75 + 0.45 * fr.lv);
          const OFF = fr.lv > 0.6 ? [-1, -0.62, -0.34, -0.14, 0, 0.14, 0.34, 0.62, 1] : [-1, -0.5, -0.18, 0, 0.18, 0.5, 1], NS = 24;
          for (let g = 0; g < NS; g++) {
            const f0 = -HP + Math.PI * g / NS, f1 = f0 + Math.PI / NS, al = prof((f0 + f1) / 2) * Math.min(1, base * 1.3); if (al < 0.02) continue;
            x.globalAlpha = al; x.beginPath();
            for (const q of OFF) { if (fr.fm === 2 && Math.abs(q) < 0.2) continue; const r = R + q * BW * 0.5;
              if (fr.fm === 3) { let st = true; for (let f = f0; f <= f1 + 1e-9; f += Math.min(step, (f1 - f0) / 4)) { const rr = r + wob(fr, f), px = cx + rr * Math.cos(a0 + f), py = cy + rr * Math.sin(a0 + f); st ? (x.moveTo(px, py), st = false) : x.lineTo(px, py); } }
              else { x.moveTo(cx + r * Math.cos(a0 + f0), cy + r * Math.sin(a0 + f0)); x.arc(cx, cy, r, a0 + f0, a0 + f1); } }
            x.stroke();
          }
        } else if (mode === "point") {               // 점: 앞머리 위의 낱낱의 점. 꼭대기일수록 크다
          x.fillStyle = ink; x.globalAlpha = 1; x.beginPath();
          const gap = 11 * d;
          for (const r0 of radii(fr, R, BW * 0.25)) { const dt = gap / r0, m = Math.floor(HP / dt);
            for (let i = -m; i <= m; i++) { if (fr.fm === 1 && ((i % 4) + 4) % 4 === 3) continue;
              const f = i * dt, pr = prof(f); if (pr < 0.05) continue; const r = r0 + wob(fr, f), px = cx + r * Math.cos(a0 + f), py = cy + r * Math.sin(a0 + f);
              if (px < -4 || py < -4 || px > w + 4 || py > hh + 4) continue;
              const rr = d * (0.45 + 1.6 * pr * base); x.moveTo(px + rr, py); x.arc(px, py, rr, 0, Math.PI * 2); } }
          x.fill();
        } else if (mode === "shadow") {              // 그림자: 꽉 찬 먹의 띠, 꼭대기가 두껍다. 가운데에 선이 틈으로 남는다
          x.fillStyle = ink; x.globalAlpha = 1;
          for (const r0 of radii(fr, R, BW * 0.3)) {
            const hwf = f => BW * (fr.fm === 2 ? 0.22 : 0.42) * prof(f) * (0.45 + 0.55 * base);
            x.beginPath();
            for (let f = -HP; f <= HP + 1e-9; f += step) { const r = r0 + wob(fr, f) + hwf(f); x.lineTo(cx + r * Math.cos(a0 + f), cy + r * Math.sin(a0 + f)); }
            for (let f = HP; f >= -HP - 1e-9; f -= step) { const r = r0 + wob(fr, f) - hwf(f); x.lineTo(cx + r * Math.cos(a0 + f), cy + r * Math.sin(a0 + f)); }
            x.closePath();
            x.fill();
            if (hwf(0) > 2 * d) cuts.push([cx, cy, r0, a0, fr]);
          }
        } else if (mode === "text") {                // 글: 연도(連禱)가 앞머리를 따라 바깥으로 풀려 나간다. 전파마다 다른 구절에서 시작
          const len = TXT.length, c0 = ((fr.id * 53) % len + len) % len;
          for (const [ri, r0] of radii(fr, R, BW * 0.3).entries()) {
            const st = ri ? (c0 + (len >> 1)) % len : c0;
            for (const dir of [1, -1]) {
              let pos = dir > 0 ? 0 : -0.0001, i = dir > 0 ? st : (st - 1 + len) % len;
              for (let guard = 0; guard < 4000; guard++) {
                const ch = TXT[i], g = ch === " " ? null : glyph(ch), adv = (g ? g.aw : fs * 0.32) + 0.4 * d;
                const mid = pos + dir * adv / 2, f = mid / r0; if (Math.abs(f) > HP) break;
                pos += dir * adv; i = (i + dir + len) % len;
                if (!g) continue;
                const pr = prof(f); if (pr < 0.06) continue;
                const r = r0 + wob(fr, f), th = a0 + f, px = cx + r * Math.cos(th), py = cy + r * Math.sin(th);
                if (px < -fs || py < -fs || px > w + fs || py > hh + fs) continue;
                const ro = th + HP, co = Math.cos(ro), si = Math.sin(ro);
                x.globalAlpha = Math.min(1, pr * base * 1.25); x.setTransform(co, si, -si, co, px, py); x.drawImage(g.c, -g.ox, -g.oy);
              }
            }
          }
          x.setTransform(1, 0, 0, 1, 0, 0);
        }
      }
    }
    if (mode === "shadow") {                         // 선은 틈으로: 띠 가운데를 가늘게 비운다
      x.globalCompositeOperation = "destination-out"; x.lineWidth = 1.1 * d; x.strokeStyle = "#000";
      for (const [cx, cy, r0, a0, fr] of cuts) { x.beginPath(); for (let f = -HP * 0.92; f <= HP * 0.92; f += Math.max(0.004, 5 * d / r0)) { const r = r0 + wob(fr, f); x.lineTo(cx + r * Math.cos(a0 + f), cy + r * Math.sin(a0 + f)); } x.stroke(); }
    }
    x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
  }

  /* 벽(성가 첫 화면의 도련선 안쪽): 전파는 안으로 들어오지 못한다. 부딪힌 면에서 되돌아가다(거울에 비친 상) 곧 흩어진다.
     벽이 없었다면 그 너머에 있었을 전파를 면에 대고 뒤집어 바깥에 놓는다(상의 방법). 원천을 마주 보는 면만 비춘다.
     흩어짐: 면에서 멀어질수록 매끈하게 옅어지고, 면을 따라 조금씩 넓게 번진 세 겹(1 · 1.12 · 1.28배)이 겹쳐 퍼진다 — 조각내지 않는다 */
  function wall(S, x, cv, L, d, t, w, hh) {
    const B = L.wall, x0 = Math.round(B.x0 * d), y0 = Math.round(B.y0 * d), x1 = Math.round(B.x1 * d), y1 = Math.round(B.y1 * d), bw = x1 - x0, bh = y1 - y0;
    if (bw < 4 || bh < 4 || x1 <= 0 || y1 <= 0 || x0 >= w || y0 >= hh) return;
    const mk = k => { if (!S[k]) S[k] = document.createElement("canvas"); return S[k]; };
    const wb = mk("wb"); if (wb.width !== bw || wb.height !== bh) { wb.width = bw; wb.height = bh; }
    const b = wb.getContext("2d"); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = "copy"; b.drawImage(cv, x0, y0, bw, bh, 0, 0, bw, bh);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "destination-out"; x.fillStyle = "#000"; x.fillRect(x0, y0, bw, bh);
    x.globalCompositeOperation = "source-over";
    const SR = L.src || [{ x: L.x, y: L.y }], reach = (B.reach || 90) * d, wt = mk("wt"), q = wt.getContext("2d");
    const STOPS = [[0, 1], [0.2, 0.68], [0.45, 0.34], [0.7, 0.11], [1, 0]];   // (1 − k)^1.7 를 매끈하게
    const faces = [["l", SR.some(p => p.x * d < x0)], ["r", SR.some(p => p.x * d > x1)], ["t", SR.some(p => p.y * d < y0)], ["b", SR.some(p => p.y * d > y1)]];
    for (const [f, hit] of faces) {
      if (!hit) continue;
      const V = f === "l" || f === "r", Ld = Math.max(2, Math.round(Math.min(reach, V ? bw : bh))), tw = V ? Ld : bw, th = V ? bh : Ld;
      if (wt.width !== tw || wt.height !== th) { wt.width = tw; wt.height = th; }
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "copy";
      if (f === "l") { q.setTransform(-1, 0, 0, 1, Ld, 0); q.drawImage(wb, 0, 0, Ld, bh, 0, 0, Ld, bh); }
      else if (f === "r") { q.setTransform(-1, 0, 0, 1, Ld, 0); q.drawImage(wb, bw - Ld, 0, Ld, bh, 0, 0, Ld, bh); }
      else if (f === "t") { q.setTransform(1, 0, 0, -1, 0, Ld); q.drawImage(wb, 0, 0, bw, Ld, 0, 0, bw, Ld); }
      else { q.setTransform(1, 0, 0, -1, 0, Ld); q.drawImage(wb, 0, bh - Ld, bw, Ld, 0, 0, bw, Ld); }
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "destination-in";
      const g = f === "l" ? q.createLinearGradient(Ld, 0, 0, 0) : f === "r" ? q.createLinearGradient(0, 0, Ld, 0) : f === "t" ? q.createLinearGradient(0, Ld, 0, 0) : q.createLinearGradient(0, 0, 0, Ld);
      for (const [k, a] of STOPS) g.addColorStop(k, `rgba(0,0,0,${a})`);
      q.fillStyle = g; q.fillRect(0, 0, tw, th); q.globalCompositeOperation = "source-over";
      const px = f === "l" ? x0 - Ld : f === "r" ? x1 : x0, py = f === "t" ? y0 - Ld : f === "b" ? y1 : y0;
      for (const [sc, al] of [[1.28, 0.14], [1.12, 0.3], [1, 0.72]]) {      // 바깥 겹부터: 면을 따라 넓게 번진 옅은 상
        x.globalAlpha = al;
        if (V) x.drawImage(wt, px, py + th / 2 - th * sc / 2, tw, th * sc);
        else x.drawImage(wt, px + tw / 2 - tw * sc / 2, py, tw * sc, th);
      }
    }
    x.globalAlpha = 1;
  }

  /* 아날로그 신호의 찢김: 9초 숨마다 한 번쯤, 0.2초 동안 가로 띠 몇 개가 옆으로 밀린다. 시간으로 정해져 모두에게 같은 순간 */
  function tear(x, cv, t, d) {
    const slot = Math.floor(t / 9), h = i => { const v = Math.sin((slot * 7.13 + i) * 12.9898) * 43758.5453; return v - Math.floor(v); };
    if (h(0) > 0.55) return;
    const at = slot * 9 + 1 + h(1) * 6, k = t - at; if (k < 0 || k > 0.2) return;
    x.setTransform(1, 0, 0, 1, 0, 0);
    const nb = 1 + Math.floor(h(2) * 3);
    for (let i = 0; i < nb; i++) {
      const bh = Math.round((3 + h(3 + i) * 34) * d), by = Math.round(h(9 + i) * (cv.height - bh)), dx = Math.round((h(15 + i) - 0.5) * 48 * d * (1 - k * 3));
      if (bh > 0 && dx) x.drawImage(cv, 0, by, cv.width, bh, dx, by, cv.width, bh);
    }
  }

  /* 질감마다의 칸들 — 닿을 수 있고 가려지지 않은 칸만 남긴다 */
  function cells(o, scr, w, hh, OS, s, d, RO2, RE2, RE) {
    const pts = [];
    if (scr === "glow") { const c = 3 * d; for (let py = c / 2; py < hh; py += c) for (let px = c / 2; px < w; px += c) pts.push(px, py); }
    else if (scr === "grain") { const c = 3 * d; for (let py = c / 2; py < hh; py += c) for (let px = c / 2; px < w; px += c) pts.push(px, py); }
    else { const c = 6 * d, th = 15 * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th), Rg = Math.hypot(w, hh) / 2 + c;
      for (let v = -Rg; v < Rg; v += c) for (let u = -Rg; u < Rg; u += c) { const px = w / 2 + u * cs - v * sn, py = hh / 2 + u * sn + v * cs; if (px >= 0 && py >= 0 && px < w && py < hh) pts.push(px, py); } }
    const NA = OS.length * 3, m = pts.length / 2, PX = new Float32Array(m), PY = new Float32Array(m), EF = new Float32Array(m), RH = new Float32Array(m * NA), CC = new Float32Array(m * NA);
    const lim2 = Math.pow((RE + D + 160) * s, 2), E = o.edge * d;
    let n = 0;
    for (let k = 0; k < m; k++) {
      const px = pts[k * 2], py = pts[k * 2 + 1];
      let near = false, hid = false;
      for (const [ox, oy] of OS) { const dx = px - ox, dy = py - oy; if (dx * dx + dy * dy <= lim2) near = true; if (o.mask && o.mask(dx / s, dy / s)) hid = true; }
      if (!near || hid) continue;
      const ef = Math.min(1, Math.min(px, w - px, py, hh - py) / E); if (ef <= 0) continue;   // 가장자리에서 칼처럼 끊기지 않게 스러진다
      let any = false;
      OS.forEach(([ox, oy], j) => { const ux = (px - ox) / s, uy = (py - oy) / s;
        for (const A of ARMS) { const sp = o.sep[A.k], vx = ux - A.cx - A.ax * sp, vy = uy - A.cy - A.ay * sp, r2 = vx * vx + vy * vy, q = n * NA + j * 3 + A.k;
          let c = 0, rho = 0; if (r2 >= RO2 && r2 <= RE2) { rho = Math.sqrt(r2); c = (vx * A.ax + vy * A.ay) / rho; }
          RH[q] = rho; CC[q] = c > 0 ? c : 0; if (c > 0) any = true; } });
      if (!any) continue;
      PX[n] = px; PY[n] = py; EF[n] = ef; n++;
    }
    return { n, px: PX, py: PY, ef: EF, rh: RH, cc: CC };
  }

  function loop(ms) {
    const t = now() / 1000;
    for (const S of [...all]) {
      if (!S.cv.isConnected) { S.h.dispose(); continue; }
      if (S.o.onFrame) S.o.onFrame(t);
      emit(S, t);
      if (document.hidden || !S.vis) continue;
      if (REDUCED) { if (S.dirty || S.cv.clientWidth !== S.W || S.cv.clientHeight !== S.H) { draw(S, T0); S.dirty = false; } continue; }
      if (ms - S.drawn < 1000 / S.o.fps - 2) continue;
      S.drawn = ms; draw(S, t);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  return { stage, ARMS, BOX, MARK, SCREEN, R, D };
})();
