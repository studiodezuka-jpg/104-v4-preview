/* =========================================================
   104 — 인장(印章) 그리기
   같은 두 경로(seal-data.js)를 여덟 가지 질감으로. 시간(서울의 시과)이 질감을 고른다.
   좌표: 인장 단위(viewBox -878 -898 1756 2188), 매듭 가운데 = (0, 0)
   ========================================================= */
const Seal = (() => {
  const [BX, BY, BW, BH] = SEAL.box;
  let P_BODY, P_LINE;
  const paths = () => { if (!P_BODY) { P_BODY = new Path2D(SEAL.BODY); P_LINE = new Path2D(SEAL.LINE); } };

  /* 질감 여덟 — 시과(canonical hour, 3시간)마다 하나. night = 검은 바탕 */
  const KINDS = {
    point:     { en: "Point",       ko: "점",       night: false },
    light:     { en: "Light",       ko: "빛",       night: true },
    line:      { en: "Line",        ko: "선",       night: false },
    engraving: { en: "Engraving",   ko: "판각",     night: false },
    shadow:    { en: "Shadow",      ko: "그림자",   night: false },
    grain:     { en: "Grain",       ko: "입자",     night: false },
    micro:     { en: "Micrography", ko: "미세 문자", night: false },
    halftone:  { en: "Halftone",    ko: "망점",     night: false },
  };

  /* 만돌라(아몬드 광배): 두 원의 렌즈, 중심거리 ÷ 반지름 = 1.094 (심볼 · 엠블럼과 같은 비례) */
  const MR = 1150, MD = 1.094 * MR, MCY = 196;

  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  /* 캔버스(CSS 크기 × 화소 배율)에 인장이 들어갈 자리 */
  function geo(cssW, cssH, d, inset = 0.9) {
    const w = Math.max(1, Math.round(cssW * d)), h = Math.max(1, Math.round(cssH * d));
    const k = Math.min(w / BW, h / BH) * inset;
    return { w, h, d, k, ox: w / 2 - (BX + BW / 2) * k, oy: h / 2 - (BY + BH / 2) * k };
  }
  function draw(g, fn) { const c = mk(g.w, g.h), x = c.getContext("2d"); x.setTransform(g.k, 0, 0, g.k, g.ox, g.oy); fn(x); return c; }
  function alphaOf(c) { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, a = new Float32Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255; return a; }

  /* 상자 흐림 세 번 ≈ 가우스. 바깥은 0 */
  function blur(src, w, h, r) {
    r = Math.max(1, Math.round(r));
    let a = Float32Array.from(src), b = new Float32Array(a.length);
    const inv = 1 / (2 * r + 1);
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < h; y++) { const o = y * w; let s = 0;
        for (let x = -r; x <= r; x++) if (x >= 0 && x < w) s += a[o + x];
        for (let x = 0; x < w; x++) { b[o + x] = s * inv; const xa = x + r + 1, xr = x - r; if (xa < w) s += a[o + xa]; if (xr >= 0) s -= a[o + xr]; } }
      for (let x = 0; x < w; x++) { let s = 0;
        for (let y = -r; y <= r; y++) if (y >= 0 && y < h) s += b[y * w + x];
        for (let y = 0; y < h; y++) { a[y * w + x] = s * inv; const ya = y + r + 1, yr = y - r; if (ya < h) s += b[ya * w + x]; if (yr >= 0) s -= b[yr * w + x]; } }
    }
    return a;
  }

  /* 장(場): 실루엣 · 선 · 조각 · 높이(부조) · 명암 · 광배. 크기마다 한 번 계산해 둔다 */
  const cache = new Map();
  function fields(g) {
    const key = g.w + "x" + g.h + "@" + g.k.toFixed(5);
    if (cache.has(key)) return cache.get(key);
    paths();
    const { w, h, k } = g, n = w * h;
    const sil = alphaOf(draw(g, x => { x.fill(P_BODY); x.fill(P_LINE, "evenodd"); }));
    const lin = alphaOf(draw(g, x => x.fill(P_LINE, "evenodd")));
    const pcs = new Float32Array(n); for (let i = 0; i < n; i++) pcs[i] = Math.max(0, sil[i] - lin[i]);
    const H = blur(pcs, w, h, 9 * k);                       // 높이: 조각 가운데가 높다
    const o = Math.max(1, Math.round(7 * k)), rel = new Float32Array(n);   // 빛은 왼쪽 위에서
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, a = (y >= o && x >= o) ? H[i - o * w - o] : 0, b = (y + o < h && x + o < w) ? H[i + o * w + o] : 0;
      rel[i] = b - a;                                         // 오른쪽 아래를 향한 면일수록 + (어둡다)
    }
    const G = blur(sil, w, h, 30 * k);
    const halo = new Float32Array(n), mand = new Float32Array(n), qmin = MD / 2 / MR;
    for (let y = 0; y < h; y++) { const vy = (y - g.oy) / k - MCY;
      for (let x = 0; x < w; x++) { const vx = (x - g.ox) / k, i = y * w + x;
        const q = Math.max(Math.hypot(vx + MD / 2, vy), Math.hypot(vx - MD / 2, vy)) / MR;
        const m = q < 1 ? (1 - q) / (1 - qmin) : -1;
        mand[i] = m;
        halo[i] = Math.max(0.3 * G[i], m >= 0 ? 0.07 + 0.3 * Math.pow(m, 1.4) : 0);
      } }
    const F = { sil, lin, pcs, H, rel, halo, mand };
    cache.set(key, F); if (cache.size > 6) cache.delete(cache.keys().next().value);
    return F;
  }

  /* 그리기: kind 질감으로 canvas 에. ink = 글자색(낮 #000, 밤 #fff) */
  function render(cv, kind, opt = {}) {
    paths();
    const r = { width: cv.clientWidth, height: cv.clientHeight }, d = Math.min(3, opt.dpr || devicePixelRatio || 1);
    const g = geo(r.width, r.height, d, opt.inset);
    if (cv.width !== g.w) cv.width = g.w; if (cv.height !== g.h) cv.height = g.h;
    const night = opt.night ?? KINDS[kind].night, ink = night ? "#fff" : "#000", rgb = night ? 255 : 0;
    const x = cv.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, g.w, g.h); x.globalCompositeOperation = "source-over";
    const inSeal = () => x.setTransform(g.k, 0, 0, g.k, g.ox, g.oy);
    const cutLines = () => { inSeal(); x.globalCompositeOperation = "destination-out"; x.fill(P_LINE, "evenodd"); x.globalCompositeOperation = "source-over"; x.setTransform(1, 0, 0, 1, 0, 0); };
    const css = g.d;   // CSS 1px = 화소 css 개

    if (kind === "point") {                     // 조하르의 첫 점: 인장은 한 점으로 줄어 있다
      x.fillStyle = ink; x.beginPath(); x.arc(g.ox, g.oy, 2 * css, 0, Math.PI * 2); x.fill();
    }
    else if (kind === "line") {                 // 원본 그대로: 선만
      inSeal(); x.fillStyle = ink; x.fill(P_LINE, "evenodd");
    }
    else if (kind === "shadow") {               // 정오의 그림자: 조각을 채우고 선은 틈으로 (실루엣 − 선, 가장자리에 회색 테가 남지 않게)
      const F = fields(g), img = x.createImageData(g.w, g.h), D = img.data;
      for (let i = 0; i < F.pcs.length; i++) { const a = F.pcs[i]; if (a > 0) { D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = rgb; D[i * 4 + 3] = Math.min(255, a * 1.15 * 255); } }
      x.putImageData(img, 0, 0);
    }
    else if (kind === "light") {                // 스테인드글라스: 조각이 빛나고 선은 납선. 번짐
      const F = fields(g), img = x.createImageData(g.w, g.h), D = img.data, G2 = F.glow || (F.glow = blur(F.sil, g.w, g.h, 14 * g.k));
      for (let i = 0; i < F.sil.length; i++) { const a = Math.min(1, Math.max(F.pcs[i], 0.55 * G2[i] + 0.35 * F.halo[i] * 0.5)); D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = 255; D[i * 4 + 3] = a * 255; }
      x.putImageData(img, 0, 0); cutLines();
      if (opt.point) { x.fillStyle = "#fff"; x.beginPath(); x.arc(g.ox, g.oy, 1.5 * css, 0, Math.PI * 2); x.fill(); }   // 응시점: 세 구 사이
    }
    else if (kind === "halftone") {             // 망점 15°: 부조 명암 + 만돌라
      const F = fields(g), cell = Math.max(3, Math.min(6, r.width / 100)) * css, Ts = (F.thc === cell && F.th) || (F.thc = cell, F.th = blur(tone(F, g, 0.5), g.w, g.h, cell * 0.35));
      const th = 15 * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), R = Math.hypot(g.w, g.h);
      x.fillStyle = ink; x.beginPath();
      for (let v = -R; v < R; v += cell) for (let u = -R; u < R; u += cell) {
        const px = g.w / 2 + u * c - v * s, py = g.h / 2 + u * s + v * c;
        if (px < 0 || py < 0 || px >= g.w || py >= g.h) continue;
        const t = Ts[(py | 0) * g.w + (px | 0)]; if (t < 0.02) continue;
        const rr = cell * 0.62 * Math.sqrt(t); x.moveTo(px + rr, py); x.arc(px, py, rr, 0, Math.PI * 2);
      }
      x.fill(); cutLines();
    }
    else if (kind === "grain") {                // 입자: 확률로 찍은 점. seed 로 매 순간 다르게
      const F = fields(g), T = F.tg || (F.tg = tone(F, g, 0.42)), img = x.createImageData(g.w, g.h), D = img.data;
      let s = (opt.seed || 1) >>> 0 || 1;
      for (let i = 0; i < T.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const rnd = (s >>> 0) / 4294967296;
        if (rnd < Math.pow(T[i], 1.25)) { D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = rgb; D[i * 4 + 3] = 255; } }
      x.putImageData(img, 0, 0); cutLines();
    }
    else if (kind === "engraving") {            // 콜라스 기계 판각: 평행선이 부조의 높이만큼 휜다 (19세기 메달 판화)
      const F = fields(g), p = 3 * css, img = x.createImageData(g.w, g.h), D = img.data, amp = 2.2 * p;
      for (let y = 0; y < g.h; y++) for (let xx = 0; xx < g.w; xx++) {
        const i = y * g.w + xx, m = F.mand[i], inS = F.sil[i];
        const T = inS > 0.01 ? Math.min(1, 0.34 + 1.9 * Math.max(0, F.rel[i]) + 0.12 * F.H[i]) * inS + (1 - inS) * (m >= 0 ? 0.2 : 0)
                             : (m >= 0 ? 0.12 + 0.16 * m : 0);
        if (T < 0.02) continue;
        const yy = y - amp * F.H[i], ph = ((yy / p) % 1 + 1) % 1, half = T * 0.5;
        const cov = Math.max(0, Math.min(1, (half - Math.abs(ph - 0.5)) * p + 0.5));
        if (cov > 0) { D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = rgb; D[i * 4 + 3] = cov * 255; }
      }
      x.putImageData(img, 0, 0);
      inSeal(); x.fillStyle = ink; x.fill(P_LINE, "evenodd");
    }
    else if (kind === "micro") {                // 미세 문자: 선 없이 글자로만 (중세 히브리 필사본의 마이크로그래피)
      const text = (opt.text || (typeof litany === "function" ? litany() : "104 ")).replace(/\s+/g, " ");
      const sz = Math.max(3.2, Math.min(4.6, r.width / 90));
      const write = (fs, lh, shift, clip) => {
        const t = mk(g.w, g.h), tx = t.getContext("2d");
        tx.fillStyle = ink; tx.font = `${fs}px "104 Sans", "Noto Sans KR", sans-serif`; tx.textBaseline = "alphabetic";
        let off = shift;
        for (let y = lh * (1 + shift % 2 * 0.5); y < g.h + lh; y += lh) { tx.fillText(text.slice(off) + " " + text + " " + text, -((off * 7) % 50), y); off = (off + 37) % Math.max(1, text.length); }
        const m = mk(g.w, g.h), mx = m.getContext("2d"); mx.setTransform(g.k, 0, 0, g.k, g.ox, g.oy); clip(mx);   // 가면(합집합)
        tx.globalCompositeOperation = "destination-in"; tx.drawImage(m, 0, 0);
        x.drawImage(t, 0, 0);
      };
      write(sz * css, sz * 1.15 * css, 0, tx => { tx.fill(P_BODY); tx.globalCompositeOperation = "destination-out"; tx.fill(P_LINE, "evenodd"); });
      // 조각만 글로 채운다. 윤곽선은 그리지 않고 비워 둔다 — 글이 멈추는 가는 틈이 매듭과 칼의 결을 드러낸다
    }
    return g;
  }

  /* 명암(0 흰 – 1 검): 조각 = base + 부조, 바깥 = 광배 */
  function tone(F, g, base) {
    const n = F.sil.length, T = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = F.pcs[i], inS = F.sil[i];
      const v = Math.min(1, base + 1.7 * F.rel[i] + 0.25 * F.H[i]);
      T[i] = Math.max(0, p * v + (1 - p) * F.halo[i] * (1 - inS * 0.5));
    }
    return T;
  }

  return { KINDS, render, fields, geo, box: SEAL.box, MAND: { MR, MD, MCY } };
})();
