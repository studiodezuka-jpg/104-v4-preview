/* =========================================================
   104 — 공통 (v4: 미니멀 7 · 필요정보 3, 세 갈래)
   104 = 디제이 · 가수 · 디자이너의 크루. 세 갈래: 성가(크리에이티브) · 행전(외주) · 신화(우리)
   화면에 쓰는 글은 필요한 정보뿐: 이름 · 메뉴 · 언어 · 성가의 번호 · 제목 · 날짜 · 트랙 · 행전 · 연락처.
   설명은 쓰지 않는다. 시간에 따라 바뀌는 인장, 모두와 같은 숨, 가만히 있을 때의 의식, 1/30초의 문장은 말없이 일어난다.
   원칙: 사이트에는 자기 상태가 없다. 모든 것은 시간의 함수 — 같은 순간이면 누구에게나 같은 화면.
   단 하나의 예외는 인장이다. 여덟 성호 중 하나가 접속할 때마다 같은 확률로 내려온다(제비뽑기). 숨 · 전파의 박자 · 날짜는 여전히 모두에게 같다
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- 언어: 고른 적 없으면 브라우저 언어 ---------- */
let LANG = localStorage.getItem("104-lang") || (/^ko\b/i.test(navigator.language || "") ? "ko" : "en");
const KO = () => LANG === "ko";
const L = (o, f) => (KO() && o[f + "Ko"] != null ? o[f + "Ko"] : o[f]);
const UI = { hymns: ["Hymns", "성가"], acts: ["Acts", "행전"], myth: ["Myth", "신화"], email: ["Email", "메일"], sound: ["Sound", "소리"], prev: ["Previous", "이전"], next: ["Next", "다음"], index: ["Index", "목록"] };
const T = k => UI[k][KO() ? 1 : 0];
const tr = s => (KO() ? String(s).split(", ").map(x => DICT[x] || x).join(", ") : s);
const ROMAN = n => { let s = ""; for (const [a, r] of [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= a) { s += r; n -= a; } return s; };

/* ---------- 시간 ----------
   첫째 날 00:00 서울 = EPOCH. 검토용: ?d=날 · ?h=시(서울), 이 탭 동안 유지, ?now 로 되돌림 */
const DAY = 864e5, SEOUL = 9 * 36e5;
const EPOCH = Date.UTC(GROUP.first[0], GROUP.first[1] - 1, GROUP.first[2]) - SEOUL;
const CYC = GROUP.cycle;
let OFF = 0;
(() => {
  const q = new URLSearchParams(location.search);
  if (q.has("now")) { sessionStorage.removeItem("104-d"); sessionStorage.removeItem("104-h"); }
  if (q.has("d")) sessionStorage.setItem("104-d", q.get("d"));
  if (q.has("h")) sessionStorage.setItem("104-h", q.get("h"));
  const D = sessionStorage.getItem("104-d"), H = sessionStorage.getItem("104-h");
  if (D == null && H == null) return;
  const t = Date.now(), n = Math.floor((t - EPOCH) / DAY), inDay = t - EPOCH - n * DAY;
  const n2 = D == null ? n : (+D > 0 ? +D - 1 : +D);
  const in2 = H == null ? inDay : (+H % 24) * 36e5 + (inDay % 36e5);
  OFF = (n2 - n) * DAY + (in2 - inDay);
})();
const now = () => Date.now() + OFF;

/* 인장(성호): 접속마다 여덟 중 하나, 같은 확률.
   - 새로 들어오거나 새로 고치면 다시 뽑는다. 사이트 안의 링크 · 뒤로 가기로 옮겨 다니는 동안에는 같은 성호(바탕도 같이)
   - 검토용: ?seal=micro 처럼 이름으로 고정, ?h=시 는 그 시과의 성호(예전처럼), ?now 로 둘 다 풂 */
const SEAL_PICK = (() => {
  const q = new URLSearchParams(location.search), ks = HOURS.map(h => h.seal);
  if (q.has("now")) sessionStorage.removeItem("104-fix");
  if (q.has("seal") && ks.includes(q.get("seal"))) sessionStorage.setItem("104-fix", q.get("seal"));
  const fix = sessionStorage.getItem("104-fix");
  if (fix) return HOURS.find(h => h.seal === fix);
  if (sessionStorage.getItem("104-h") != null) return null;                     // ?h 검토: 시각이 정한다
  const nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0] || {}).type;
  const carry = sessionStorage.getItem("104-carry") === "1", kept = sessionStorage.getItem("104-seal");
  sessionStorage.removeItem("104-carry");
  if (kept && ks.includes(kept) && (carry || nav === "back_forward")) return HOURS.find(h => h.seal === kept);
  const r = new Uint32Array(1); crypto.getRandomValues(r);
  const h = HOURS[r[0] % HOURS.length];                                        // 2^32 는 8로 나누어떨어진다: 정확히 같은 확률
  sessionStorage.setItem("104-seal", h.seal);
  return h;
})();
/* 사이트 안의 링크로 옮길 때만 성호를 이어 간다 */
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a[href]");
  if (a && !a.target && /^(?!mailto:|https?:)/.test(a.getAttribute("href"))) sessionStorage.setItem("104-carry", "1");
}, true);

/* 날 n(0부터) → 표기(1부터, 0은 없음). 첫째 날 이전은 음수 */
const dayLabel = n => (n >= 0 ? String(n + 1) : "−" + String(-n));
const ymd = t => { const d = new Date(t + SEOUL); return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${String(d.getUTCDate()).padStart(2, "0")}`; };

function cal(t = now()) {
  const n = Math.floor((t - EPOCH) / DAY);
  const hr = SEAL_PICK || HOURS[Math.floor(new Date(t + SEOUL).getUTCHours() / 3)];
  return { t, n, hr, night: hr.night };
}
/* 성가 k: 주기 k 동안 쓰이고, 주기 k+1 의 첫날(일요일)에 불린다 */
function hymnState(k, c = cal()) {
  const start = (k - 1) * CYC, heardN = k * CYC;
  return { k, start, heardN, t: EPOCH + heardN * DAY, given: c.n >= start, heard: c.n >= heardN, data: HYMNS.find(h => h.n === k) };
}
/* 숨: 9초 = 셋에 들이쉬고 여섯에 내쉼. 1970년부터 센 같은 박자 — 이 페이지를 연 모두가 함께 */
function breath(t = now()) {
  const p = (((t % 9000) + 9000) % 9000) / 9000, ease = x => 0.5 - 0.5 * Math.cos(Math.PI * x);
  return p < 1 / 3 ? { inhale: true, v: ease(p * 3) } : { inhale: false, v: 1 - ease((p - 1 / 3) * 1.5) };
}

/* ---------- 페이지: 머리(104 · 성가 · 행전 · 신화 · 언어)와 꼬리(© · 채널 · 메일) ---------- */
const VIEW = { hourKey: null };
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
function page(render) {
  const draw = () => {
    const c = cal(), root = document.documentElement;
    root.lang = LANG; root.classList.toggle("night", c.night);
    VIEW.hourKey = c.n + ":" + c.hr.h;
    const file = location.pathname.split("/").pop() || "index.html";
    const nav = [["index.html", "hymns"], ["acts.html", "acts"], ["myth.html", "myth"]];
    $("#head").innerHTML = `
      <a class="brand" href="index.html">${GROUP.name}</a>
      <nav>${nav.map(([h, k]) => `<a class="nv${h === file ? " on" : ""}" href="${h}"${h === file ? ' aria-current="page"' : ""}>${T(k)}</a>`).join("")}</nav>
      <button class="lang" type="button" lang="${KO() ? "en" : "ko"}" aria-label="${KO() ? "View in English" : "한국어로 보기"}">${KO() ? "en." : "한."}</button>`;
    if (typeof Radio !== "undefined") Radio.headSlot($("#head"));   // 플레이어가 없는 페이지: 머리에 라디오 (이어 듣기)
    const out = (h, s) => `<a href="${h}" target="_blank" rel="noopener">${s}</a>`;
    $("#foot").innerHTML = `<span class="f1">© ${GROUP.name}</span>
      <span class="f3">${out(GROUP.instagram, "Instagram")}, ${out(GROUP.bandcamp, "Bandcamp")}, ${out(GROUP.youtube, "YouTube")}, <a href="mailto:${GROUP.email}">${T("email")}</a></span>`;
    render(c);
  };
  VIEW.draw = draw;
  document.addEventListener("DOMContentLoaded", () => {
    document.body.insertAdjacentHTML("afterbegin", `<header class="head g" id="head"></header>`);
    document.body.insertAdjacentHTML("beforeend", `<footer class="foot g" id="foot"></footer><div class="sub" id="sub" aria-hidden="true"></div>`);
    document.head.insertAdjacentHTML("beforeend", `<link rel="icon" href="assets/img/mark.svg">`);
    $("#head").addEventListener("click", e => {
      if (!e.target.closest(".lang")) return;
      LANG = KO() ? "en" : "ko"; localStorage.setItem("104-lang", LANG); draw();
      const b = $("#head .lang"); if (b) b.focus({ preventScroll: true });
    });
    draw();
    requestAnimationFrame(tick);
  });
}

/* 매 프레임: 숨, 시과가 바뀌면 다시 그림, 21초마다 역치 아래의 문장 */
let lastSub = -1, subOff = 0;
function tick() {
  const t = now(), c = cal(t);
  if (VIEW.hourKey && VIEW.hourKey !== c.n + ":" + c.hr.h) VIEW.draw();
  document.documentElement.style.setProperty("--breath", REDUCED ? 0 : breath(t).v.toFixed(4));
  subliminal(t, c);
  if (VIEW.onTick) VIEW.onTick(t);
  requestAnimationFrame(tick);
}

/* 역치 아래(閾下): 21초마다 가사 한 줄이 1/30초 동안 — 같은 순간 모두에게 같은 줄. 가사는 여기서만 글이 된다 */
function subliminal(t, c) {
  const el = $("#sub"); if (!el) return;
  const k = Math.floor(t / 21000);
  if (k !== lastSub && t % 21000 < 200 && !REDUCED) {
    lastSub = k;
    const pool = HYMNS.filter(h => c.n >= (h.n - 1) * CYC).flatMap(h => L(h, "lines"));
    if (pool.length) { el.textContent = pool[k % pool.length]; el.classList.add("flash"); subOff = performance.now() + 34; }
  } else if (el.classList.contains("flash") && performance.now() >= subOff) { el.classList.remove("flash"); el.textContent = ""; }
  if (k !== lastSub && t % 21000 >= 200) lastSub = k;
}

/* ---------- 행전 ---------- */
/* 색면(이미지 자리) */
function inkFor(hex) { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 150 ? "#000" : "#fff"; }
function ph(color, ratio = "4:5", label = "") {
  const [w, h] = ratio.split(":");
  return `<div class="ph" style="--c:${color};--ink:${inkFor(color)};--rw:${w};--rh:${h}" role="img" aria-label="${esc(label || "image")}"></div>`;
}
/* "2025.09.12–14" · "2023.06" · "2023.03–12" → 첫날의 날 번호 */
function actDay(a) {
  const m = /^(\d{4})(?:\.(\d{2}))?(?:\.(\d{2}))?/.exec(a.date), t = Date.UTC(+m[1], (+m[2] || 1) - 1, +m[3] || 1) - SEOUL;
  return Math.floor((t - EPOCH) / DAY);
}

/* ---------- 대지(16:9, 4–15칸): 그림을 대지 높이로 가로로 늘어놓는다 ----------
   휠을 내리면 오른쪽으로 · 끝에 닿으면 페이지가 이어서 내려간다 · 마우스로 끌어도 · 가로로 미는 손(트랙패드)은 그대로
   cols 가 있는 그림은 폭을 칸 수로 맞춘다(그림 속 자리가 칼럼 선에 떨어지게) */
function tracks(root = document) {
  for (const t of root.querySelectorAll(".track")) {
    for (const im of t.querySelectorAll("img:not(.cols)")) if (im.naturalWidth) im.classList.toggle("one", im.naturalWidth / im.naturalHeight <= 1.8);
    t.classList.toggle("can", t.scrollWidth - t.clientWidth > 1);
  }
}
/* 대지 위의 커서: 왼쪽 절반은 ← · 오른쪽 절반은 → (칼-화살) */
addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return;
  const t = e.target.closest && e.target.closest(".track.nav"); if (!t) return;
  const r = t.getBoundingClientRect(), left = e.clientX < r.left + r.width / 2;
  t.classList.toggle("l", left); t.classList.toggle("r", !left);
});
document.addEventListener("load", e => { const t = e.target.closest && e.target.closest(".track"); if (t) tracks(t.parentNode); }, true);
addEventListener("resize", () => tracks());
addEventListener("wheel", e => {
  const t = e.target.closest && e.target.closest(".track"); if (!t || e.ctrlKey) return;
  const max = t.scrollWidth - t.clientWidth; if (max < 2) return;
  if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
  const d = e.deltaY * (e.deltaMode === 1 ? 15 : e.deltaMode === 2 ? t.clientWidth : 1);
  const from = t._to ?? t.scrollLeft;
  if ((d < 0 && from <= 0.5) || (d > 0 && from >= max - 0.5)) return;
  e.preventDefault();
  t._to = Math.max(0, Math.min(max, from + d));
  if (REDUCED) { t.scrollLeft = t._to; t._to = null; return; }
  if (!t._raf) glide(t);
}, { passive: false });
function slideTo(t, x) { t._to = x; if (REDUCED) { t.scrollLeft = x; t._to = null; return; } if (!t._raf) glide(t); }
function glide(t) {
  t._raf = requestAnimationFrame(() => {
    if (t._to == null || !t.isConnected) { t._raf = 0; t._to = null; return; }
    const dx = t._to - t.scrollLeft;
    if (Math.abs(dx) < 1) { t.scrollLeft = t._to; t._to = null; t._raf = 0; return; }
    t.scrollLeft += Math.sign(dx) * Math.max(1, Math.abs(dx) * 0.18); glide(t);
  });
}
addEventListener("pointerdown", e => {
  const t = e.target.closest && e.target.closest(".track.can"); if (!t || e.pointerType !== "mouse" || e.button) return;
  e.preventDefault(); t._to = null; t._dragged = false;
  const x0 = e.clientX, s0 = t.scrollLeft;
  t.setPointerCapture(e.pointerId); t.classList.add("drag");
  const mv = ev => { const dx = ev.clientX - x0; if (Math.abs(dx) > 4) t._dragged = true; t.scrollLeft = s0 - dx; };   // 끌었으면 누름(넘기기)이 아니다
  const up = () => { t.classList.remove("drag"); t.removeEventListener("pointermove", mv); t.removeEventListener("pointerup", up); t.removeEventListener("pointercancel", up); };
  t.addEventListener("pointermove", mv); t.addEventListener("pointerup", up); t.addEventListener("pointercancel", up);
});

/* ---------- 칼-화살: 인장의 십자를 눕혀 칼날 쪽을 가리키게, 두 팔은 뒤로 젖힌다(가리키면 더 젖힌다) ----------
   seal-data.js 가 있는 페이지에서. dir 1 = 오른쪽(다음), −1 = 왼쪽(이전). 글자색을 따른다 */
function swordDefs() {
  if (typeof SEAL === "undefined" || document.getElementById("sw-all")) return;
  const C = 232, A = 230, B = 3000;   // 팔을 자르는 자리: 매듭 바깥(232) · 팔의 두께(±230)
  document.body.insertAdjacentHTML("beforeend", `<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
    <g id="sw-all"><path d="${SEAL.BODY}"/><path d="${SEAL.LINE}" fill-rule="evenodd"/></g>
    <clipPath id="sw-c"><rect x="${-C}" y="${-B}" width="${2 * C}" height="${2 * B}"/><rect x="${-B}" y="${-B}" width="${2 * B}" height="${B - A}"/><rect x="${-B}" y="${A}" width="${2 * B}" height="${B}"/></clipPath>
    <clipPath id="sw-r"><rect x="${C}" y="${-A}" width="${B}" height="${2 * A}"/></clipPath>
    <clipPath id="sw-l"><rect x="${-B - C}" y="${-A}" width="${B}" height="${2 * A}"/></clipPath>
  </defs></svg>`);
}
const sword = dir => `<svg class="sw" viewBox="${dir > 0 ? "-900" : "-1295"} -430 2195 860" preserveAspectRatio="${dir > 0 ? "xMaxYMid" : "xMinYMid"} meet" aria-hidden="true" focusable="false"><g transform="${dir < 0 ? "scale(-1 1) " : ""}scale(1 0.55) rotate(-90)"><use href="#sw-all" clip-path="url(#sw-c)"/><g class="ar"><use href="#sw-all" clip-path="url(#sw-r)"/></g><g class="al"><use href="#sw-all" clip-path="url(#sw-l)"/></g></g></svg>`;

/* 칼-화살 커서(그림): 글자색 화살에 바탕색 테. 1x · 2x, 끝(칼날 끝)이 가리키는 점 */
function swordCursors(night) {
  if (typeof SEAL === "undefined") return;
  const key = night ? "n" : "d"; if (swordCursors.k === key) return; swordCursors.k = key;
  swordCursors.P = swordCursors.P || { B: new Path2D(SEAL.BODY), L: new Path2D(SEAL.LINE) };
  const { B, L: LN } = swordCursors.P, ink = night ? "#fff" : "#000", halo = night ? "#000" : "#fff";
  const C = 232, A = 230, BIG = 3000, SW = 30 * Math.PI / 180;
  const arrow = (x, col) => {
    x.fillStyle = col; const all = () => { x.fill(B); x.fill(LN, "evenodd"); };
    x.save(); const r = new Path2D(); r.rect(-C, -BIG, 2 * C, 2 * BIG); r.rect(-BIG, -BIG, 2 * BIG, BIG - A); r.rect(-BIG, A, 2 * BIG, BIG); x.clip(r); all(); x.restore();
    for (const s of [1, -1]) { x.save(); x.rotate(-s * SW); const c = new Path2D(); c.rect(s > 0 ? C : -BIG - C, -A, BIG, 2 * A); x.clip(c); all(); x.restore(); }
  };
  const mk = (dir, s) => {
    const W = 56 * s, H = 24 * s, k = 50 * s / 2195, c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const at = (dx, dy, col) => { x.setTransform(1, 0, 0, 1, 0, 0); if (dir < 0) { x.translate(W, 0); x.scale(-1, 1); }
      x.translate(3 * s + 900 * k + dx, H / 2 + dy); x.scale(k, k * 0.55); x.rotate(-Math.PI / 2); arrow(x, col); };
    const o = 1.3 * s; for (const [dx, dy] of [[o, 0], [-o, 0], [0, o], [0, -o], [o, o], [-o, -o], [o, -o], [-o, o]]) at(dx, dy, halo);
    at(0, 0, ink); return c.toDataURL("image/png");
  };
  const rule = (dir, cls, fb) => { const a = mk(dir, 1), b = mk(dir, 2), hx = dir > 0 ? 53 : 3, hy = 12;
    return `.track.nav.${cls} { cursor: url("${a}") ${hx} ${hy}, ${fb}; cursor: -webkit-image-set(url("${a}") 1x, url("${b}") 2x) ${hx} ${hy}, ${fb}; }\n`; };
  let st = document.getElementById("cur"); if (!st) { st = document.createElement("style"); st.id = "cur"; document.head.appendChild(st); }
  st.textContent = rule(-1, "l", "w-resize") + rule(1, "r", "e-resize");
}
