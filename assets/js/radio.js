/* =========================================================
   104 — 라디오 (v5.3)
   사이트 어디를 가도 찬송이 이어진다. 한 탭 안에서 지금 곡 · 자리 · 재생 여부를 들고 다닌다(sessionStorage).
   - 기본은 재생: 사이트에 들어오면 첫 곡부터 흐르고, 멈춤을 누르기 전까지는 어느 페이지에서나 계속된다(멈춘 것도 기억한다).
   - 페이지를 떠날 때 지금 자리를 적어 두고, 새 페이지가 열리면 그 자리(+ 옮겨 가는 동안 흐른 시간)에서 이어서 튼다.
   - 브라우저가 손길 없이 소리 내는 것을 막으면(파일로 열었을 때 · 일부 브라우저), 그 페이지의 첫 손길(누름 · 키)에 이어진다.
   - 곡은 셋리스트 순서대로(새 셋리스트가 위), 끝나면 다음 곡, 마지막에서 처음으로.
   - 음원이 아직 없는 곡은 104의 음을 곡마다 다른 바탕음(104 · 156 · 208)에서 dur(없으면 104초) 동안.
   - 플레이어가 없는 페이지(행전 · 신화)에서는 머리에 ▶/❚❚ + 지금 곡. 누르면 재생 · 멈춤.
     플레이어가 있는 페이지는 Radio.own = true 로 그것을 끈다.
   - 첫 손길이 라디오의 단추(재생 · 곡 · 다음 …)면 그 단추가 하는 일을 따른다(이어 틀자마자 멈추지 않도록).
   - 책 모드(Radio.book = true, v3 · v4): 일곱 꾸러미 전부를 I부터 차례로. 아직 불리지 않은 꾸러미는 104의 음으로 그 길이만큼.
   ICON(k): 전형적인 조작 기호 — play ▶ · pause ❚❚ · prev |◀ (처음으로) · next ▶| (다음 곡). 9×9px, 글자색. 줄 높이(15)를 늘리지 않는다
   ========================================================= */
const ICONS = {
  play: '<path d="M1 0.5 L8.5 4.5 L1 8.5 Z"/>',
  pause: '<rect x="1" y="0.5" width="2.6" height="8"/><rect x="5.4" y="0.5" width="2.6" height="8"/>',
  prev: '<rect x="0.5" y="0.5" width="1.6" height="8"/><path d="M8.5 0.5 L2.6 4.5 L8.5 8.5 Z"/>',
  next: '<rect x="6.9" y="0.5" width="1.6" height="8"/><path d="M0.5 0.5 L6.4 4.5 L0.5 8.5 Z"/>',
};
const ICON = k => `<svg class="ic ic-${k}" viewBox="0 0 9 9" aria-hidden="true" focusable="false">${ICONS[k]}</svg>`;
/* 조작의 이름(읽어 주는 말) */
const ICON_SAY = { play: ["Play", "재생"], pause: ["Pause", "멈춤"], prev: ["Restart", "처음으로"], next: ["Next track", "다음 곡"] };
const iconSay = k => ICON_SAY[k][typeof KO === "function" && KO() ? 1 : 0];

const Radio = (() => {
  const KEY = "104-radio", BASES = [104, 156, 208];
  const CONTROLS = ".rd-head, .hb button, .hm-now, .hm-pp, .hm-rs, .hm-nx, .hm-tr, .t-rs, .t-pp, .t-nx, .tk, .ht";
  const secs = d => { const m = /^(\d+):(\d{2})$/.exec(d || ""); return m ? +m[1] * 60 + +m[2] : 0; };
  const same = (a, b) => !!(a && b && a.k === b.k && a.i === b.i);
  let cur = null, playing = false, t0 = 0, pos = 0, waiting = false;

  function sets(c = cal()) {
    const out = [];
    for (let k = 1; hymnState(k, c).given; k++) { const s = hymnState(k, c); if (s.data && s.data.tracks && s.data.tracks.length) out.push(s); }
    return out.reverse();
  }
  /* 책: 데이터에 있는 모든 꾸러미(아직 주어지지 않은 것까지), I부터. Radio.book = true 인 페이지(v3 · v4)는 이 순서로 튼다 */
  const all = (c = cal()) => HYMNS.filter(h => h.tracks && h.tracks.length).map(h => hymnState(h.n, c)).sort((a, b) => a.k - b.k);
  const order = () => (A.book ? all() : sets()).flatMap(s => s.data.tracks.map((_, i) => ({ k: s.k, i })));
  const track = p => p && hymnState(p.k).data && hymnState(p.k).data.tracks[p.i];
  const urlOf = p => { const s = hymnState(p.k), t = s.data.tracks[p.i]; return s.heard && t.src ? t.src : null; };
  const isAudio = p => !!(p && urlOf(p));
  /* 지금 곡. 없으면 가장 새로 주어진 꾸러미의 첫 곡 */
  function current() { const o = order(); if (!(cur && o.some(x => same(x, cur)))) { const s = sets()[0]; cur = s ? { k: s.k, i: 0 } : o[0] || null; } return cur; }
  /* 지금 곡의 자리와 길이(초) */
  function elapsed() {
    if (playing && isAudio(cur) && Tone.position != null) return Tone.position;
    return playing ? (performance.now() - t0) / 1000 : pos;
  }
  const length = p => (isAudio(p) && same(p, cur) && Tone.length) || secs(track(p) && track(p).dur) || (isAudio(p) ? 0 : 104);
  const nextOf = p => { const o = order(); return o[(o.findIndex(x => same(x, p)) + 1) % o.length]; };

  const emit = () => document.dispatchEvent(new Event("radio"));
  function save() {
    if (!cur) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ k: cur.k, i: cur.i, playing: playing || waiting, pos: elapsed(), at: Date.now() })); } catch (e) {}
  }

  function play(p, from = 0) {
    cur = p; waiting = false; playing = true; t0 = performance.now() - from * 1000; pos = from;
    Tone.play(urlOf(p), BASES[p.i % BASES.length], from);
    save(); emit();
    setTimeout(check, 450);
  }
  /* 막혔으면: 소리는 멈춰 두고, 이 페이지의 첫 손길에 이어서 튼다 */
  function check() {
    if (!playing || Tone.audible) return;
    pos = elapsed(); playing = false; waiting = true; Tone.pause(); emit();
    const go = e => { off(); if (waiting && !(e.target.closest && e.target.closest(CONTROLS))) play(cur, pos); };
    const off = () => { for (const t of ["pointerdown", "keydown"]) document.removeEventListener(t, go, true); };
    for (const t of ["pointerdown", "keydown"]) document.addEventListener(t, go, true);
  }
  function pause() { pos = elapsed(); playing = false; waiting = false; Tone.pause(); save(); emit(); }

  const A = {
    toggle() { const p = current(); if (!p) return; playing ? pause() : play(p, pos); },
    pick(k, i) { const p = { k, i }; if (same(p, cur)) { playing ? pause() : play(p, pos); } else play(p, 0); },
    next() { const p = current(); if (p) play(nextOf(p), 0); },
    again() { const p = current(); if (p) play(p, 0); },
    vol(d) { Tone.setVolume(Tone.volume + d); emit(); },
  };

  /* 곡이 끝나면 다음 곡: 음원은 끝남 소식으로, 104의 음은 길이로 */
  document.addEventListener("hymn-ended", () => { if (playing) A.next(); });
  setInterval(() => { if (playing && !isAudio(cur) && elapsed() >= length(cur)) A.next(); }, 250);
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); });

  /* 이어 듣기: 앞 페이지에서 적어 둔 자리 + 옮겨 가는 동안 흐른 시간 (104의 음이면 그만큼 다음 곡으로 넘어가 있을 수도) */
  function restore() {
    let st = null; try { st = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!st || !order().some(x => same(x, st))) { const p = current(); if (p) play(p, 0); return; }   // 처음 온 사람: 첫 곡부터
    cur = { k: st.k, i: st.i }; pos = Math.max(0, st.pos || 0);
    if (!st.playing) { emit(); return; }
    pos += Math.max(0, (Date.now() - st.at) / 1000);
    let guard = 0;
    while (!isAudio(cur) && pos >= length(cur) && guard++ < 50) { pos -= length(cur); cur = nextOf(cur); }
    play(cur, pos);
  }

  /* 머리의 라디오(플레이어가 없는 페이지): 그림 + 지금 곡 */
  function headSlot(head) {
    if (A.own || !head || !current()) return;
    head.insertAdjacentHTML("beforeend", `<button type="button" class="rd-head" aria-pressed="false"><span class="ri"></span><span class="rt"></span></button>`);
    paintHead();
  }
  function paintHead() {
    const b = document.querySelector(".rd-head"); if (!b) return;
    const p = current(); b.querySelector(".rt").textContent = p ? L(track(p), "title") : "";
    b.classList.toggle("dim", !(playing || waiting)); b.setAttribute("aria-pressed", playing);
    const k = playing ? "pause" : "play", ri = b.querySelector(".ri"); if (ri.dataset.k !== k) { ri.dataset.k = k; ri.innerHTML = ICON(k); } b.setAttribute("aria-label", iconSay(k) + " — " + b.querySelector(".rt").textContent);
  }
  document.addEventListener("radio", paintHead);
  document.addEventListener("click", e => { if (e.target.closest(".rd-head")) A.toggle(); });

  document.addEventListener("DOMContentLoaded", () => setTimeout(restore, 0));
  Object.assign(A, { own: false, book: false, sets, all, order, current, track, elapsed, length, headSlot, BASES, isOn: p => playing && same(p, cur) });
  Object.defineProperties(A, { playing: { get: () => playing }, waiting: { get: () => waiting } });   // assign 은 게터의 값만 베낀다
  return A;
})();
