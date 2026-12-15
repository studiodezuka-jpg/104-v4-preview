/* =========================================================
   104 — 찬송 (v5.2 · v5.3부터 소리는 radio.js 가 맡는다 — 페이지를 옮겨도 이어진다)
   21일마다 셋리스트 하나, 그 안에 세 곡. 성가 k = 셋리스트 k (data.js 의 HYMNS, tracks 세 곡)
   한 줄: 찬송 · 지금 곡 · 크기(− n +) · |◀ 처음으로 · ▶/❚❚ 재생·멈춤 · ▶| 다음 곡 (전형적인 조작 기호, radio.js 의 ICON). 찬송을 누르면 세상이 흐려지고 셋리스트들이 펼쳐진다(자리는 페이지가 정한다)
   목록: 새 셋리스트가 위. 줄마다 번호 · 곡, 오른쪽에 그 셋리스트의 로마 숫자 · 주제 · 불리는 날
   ========================================================= */
Radio.own = true;   // 이 페이지에는 플레이어가 있다 — 머리의 라디오는 쓰지 않는다
const Hymnal = (() => {
  const same = (a, b) => !!(a && b && a.k === b.k && a.i === b.i);
  const current = () => Radio.current();
  const isOn = p => Radio.isOn(p);

  /* ---------- 글 ---------- */
  const W = { hymnal: ["Hymnal", "찬송"], play: ["Play", "재생"], pause: ["Pause", "멈춤"], again: ["Again", "처음"], next: ["Next", "다음"],
    vol: ["Volume", "소리 크기"], down: ["Softer", "작게"], up: ["Louder", "크게"] };
  const w = k => W[k][KO() ? 1 : 0];
  const title = p => (p ? esc(L(Radio.track(p), "title")) : "");

  const openBtn = () => `<button type="button" class="hm-open" aria-expanded="false" aria-controls="hymnal">${w("hymnal")}</button>`;
  const nowBtn = () => { const p = current(); return `<button type="button" class="hm-now${isOn(p) ? " on" : ""}" aria-pressed="${isOn(p)}">${title(p)}</button>`; };
  const controls = () => `<span class="hm-c hm-vo" role="group" aria-label="${w("vol")}"><button type="button" class="hm-vd" aria-label="${w("down")}">−</button><span class="hm-vn">${Tone.volume}</span><button type="button" class="hm-vu" aria-label="${w("up")}">+</button></span>`
    + `<button type="button" class="hm-c hm-rs ib" aria-label="${iconSay("prev")}">${ICON("prev")}</button>`
    + `<button type="button" class="hm-c hm-pp ib" aria-label="${iconSay(Radio.playing ? "pause" : "play")}">${ICON(Radio.playing ? "pause" : "play")}</button>`
    + `<button type="button" class="hm-c hm-nx ib" aria-label="${iconSay("next")}">${ICON("next")}</button>`;
  function list() {
    return Radio.sets().map(s => `<div class="hm-set">${s.data.tracks.map((t, i) => {
      const on = isOn({ k: s.k, i });
      return `<button type="button" class="hm-tr" data-k="${s.k}" data-i="${i}" aria-pressed="${on}" style="--r:${i + 1}"><span class="n">${String(i + 1).padStart(2, "0")}</span><span class="tt${on ? " on" : ""}">${esc(L(t, "title"))}</span></button>`;
    }).join("")}<span class="hm-st" style="--r:1 / span ${s.data.tracks.length}"><span class="hm-rm">${ROMAN(s.k)}</span><span class="hm-th">${esc(L(s.data, "theme"))}</span><span class="hm-dt">${ymd(s.t)}</span></span></div>`).join("");
  }

  /* 상태를 화면에: 다시 그리지 않고 글자만 바꾼다(초점이 남도록) */
  function sync() {
    const p = current(), on = isOn(p);
    for (const b of document.querySelectorAll(".hm-now")) { b.innerHTML = title(p); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }
    const k = Radio.playing ? "pause" : "play";
    for (const b of document.querySelectorAll(".hm-pp")) if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = ICON(k); b.setAttribute("aria-label", iconSay(k)); }
    for (const n of document.querySelectorAll(".hm-vn")) n.textContent = Tone.volume;
    for (const b of document.querySelectorAll(".hm-tr")) {
      const o = isOn({ k: +b.dataset.k, i: +b.dataset.i });
      b.setAttribute("aria-pressed", o); b.querySelector(".tt").classList.toggle("on", o);
    }
    document.dispatchEvent(new Event("hymnal-sync"));
  }
  document.addEventListener("radio", sync);

  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("button"); if (!t) return;
    if (t.matches(".hm-now, .hm-pp")) Radio.toggle();
    else if (t.matches(".hm-rs")) Radio.again();
    else if (t.matches(".hm-nx")) Radio.next();
    else if (t.matches(".hm-vd")) Radio.vol(-1);
    else if (t.matches(".hm-vu")) Radio.vol(1);
    else if (t.matches(".hm-tr")) Radio.pick(+t.dataset.k, +t.dataset.i);
  });

  return { sets: Radio.sets, current, list, controls, openBtn, nowBtn, sync, word: w, get playing() { return Radio.playing; } };
})();
