/* =========================================================
   104 — 소리
   성가가 불리기 전, 또는 음원이 없을 때는 104의 음: 104 Hz(G♯2 근처) 위의 자연 배음
   1 · 3/2 · 2 · 3 · 4 · 6 + 아래 옥타브(52 Hz) + 1/3 Hz 어긋난 쌍둥이(3초에 한 번 맥놀이).
   크기는 숨(9초: 셋에 들이쉬고 여섯에 내쉼)을 따른다. 그 숨은 모든 방문자에게 같은 박자
   음원이 있으면 그걸 튼다. Tone.level() = 지금 소리의 크기(0–1) — 전파(wave.js)가 이걸 퍼뜨린다
   v5.2 찬송: 셋리스트의 세 곡 — 재생 · 멈춤 · 처음부터 · 크기(0–10, 이 브라우저에 남는다)
     음원이 아직 없는 곡은 104의 음을 그 곡의 바탕음(base)에서 낸다: 104 · 156(3/2) · 208(옥타브)
     크기는 분석기 뒤에서 줄인다 — 전파는 소리를 줄여도 노래의 모양 그대로 퍼진다
   ========================================================= */
const Tone = (() => {
  let ac = null, master = null, an = null, out = null, buf = null, oscs = [], on = false, audio = null, src = null, lvl = 0;
  let kind = null, base = 104;                                         // 지금 걸린 소리: "audio" | "tone" | null
  let vol = (() => { const v = parseInt(localStorage.getItem("104-vol"), 10); return Number.isFinite(v) ? Math.max(0, Math.min(10, v)) : 8; })();
  const gainOf = v => (v / 10) ** 2;                                   // 귀는 곱으로 듣는다
  const ctx = () => {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      an = ac.createAnalyser(); an.fftSize = 1024; buf = new Float32Array(an.fftSize);
      out = ac.createGain(); out.gain.value = gainOf(vol); an.connect(out); out.connect(ac.destination);
    }
    ac.resume(); return ac;
  };
  function startTone(b = base) {
    ctx(); base = b;
    master = ac.createGain(); master.gain.value = 0;
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400; lp.Q.value = 0.3;
    master.connect(lp); lp.connect(an);
    const P = [[104, 0.5], [104 + 1 / 3, 0.35], [156, 0.28], [208, 0.22], [312, 0.12], [416, 0.07], [624, 0.035], [52, 0.25]];
    for (const [f, a] of P) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f * base / 104; g.gain.value = a * 0.5;
      o.connect(g); g.connect(master); o.start(); oscs.push(o);
    }
    on = true; loop();
  }
  function loop() {
    if (!on) return;
    master.gain.setTargetAtTime(0.22 + 0.34 * breath().v, ac.currentTime, 0.3);
    requestAnimationFrame(loop);
  }
  function stopTone() {
    on = false; if (!master) return;
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setTargetAtTime(0, ac.currentTime, 0.5);
    const os = oscs; oscs = []; setTimeout(() => os.forEach(o => o.stop()), 3000);
  }
  /* 음원은 웹 주소(http/https)에서만 분석기를 거친다 — 파일로 열면(file://) 분석하는 순간 소리가 막히므로 그대로 튼다 */
  const canTap = /^https?:$/.test(location.protocol);
  function load(url) {
    if (audio && audio.src.endsWith(url)) return;
    if (audio) audio.pause();
    audio = new Audio(url); if (canTap) audio.crossOrigin = "anonymous";
    audio.volume = canTap ? 1 : gainOf(vol);
    audio.onended = () => document.dispatchEvent(new Event("hymn-ended"));
    src = null;
    if (canTap) { try { ctx(); src = ac.createMediaElementSource(audio); src.connect(an); } catch (e) { src = null; audio.volume = gainOf(vol); } }
  }
  return {
    get playing() { return !!(on || (audio && !audio.paused)); },
    get volume() { return vol; },
    /* 정말 들리는가: 브라우저가 소리를 막았으면(사용자의 손길 전) false */
    get audible() { return kind === "tone" ? !!(on && ac && ac.state === "running") : !!(audio && !audio.paused); },
    /* 음원의 자리 · 길이(초). 104의 음이면 null */
    get position() { return kind === "audio" && audio ? audio.currentTime : null; },
    get length() { return kind === "audio" && audio && isFinite(audio.duration) ? audio.duration : null; },
    stop() { if (on) stopTone(); if (audio) audio.pause(); },
    /* 한 곡을 처음부터: url 이 있으면 음원, 없으면 b(바탕음)에서 104의 음 */
    play(url, b = 104, at = 0) {   // at = 몇 초부터(방송에 합류할 때)
      this.stop();
      if (url) {
        kind = "audio"; load(url);
        const seek = () => { try { audio.currentTime = at; } catch (e) {} };
        if (audio.readyState >= 1) seek(); else audio.addEventListener("loadedmetadata", seek, { once: true });
        audio.play().catch(() => {});
      }
      else { kind = "tone"; startTone(b); }
    },
    pause() { if (on) stopTone(); if (audio) audio.pause(); },
    resume() {
      if (kind === "audio" && audio) { audio.play().catch(() => {}); return; }
      if (kind === "tone" && !on) startTone(base);
    },
    restart() {
      if (kind === "audio" && audio) { audio.currentTime = 0; audio.play().catch(() => {}); return; }
      if (kind === "tone" && !on) startTone(base);
    },
    /* 크기 0–10 */
    setVolume(v) {
      vol = Math.max(0, Math.min(10, Math.round(v))); localStorage.setItem("104-vol", vol);
      if (out) out.gain.setTargetAtTime(gainOf(vol), ac.currentTime, 0.05);
      if (audio && !src) audio.volume = gainOf(vol);
      return vol;
    },
    /* 예전 몸짓(누르면 켜고 다시 누르면 끔) */
    toggle(url) {
      if (this.playing) { this.pause(); return false; }
      this.play(url); return true;
    },
    /* 지금 소리의 크기 0–1 (부드럽게). 분석할 수 없는 음원이면 숨으로 대신한다 */
    level() {
      if (!this.playing) return (lvl = 0);
      let v;
      if (on || src) { an.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; v = Math.min(1, Math.sqrt(s / buf.length) * 5); }
      else v = 0.4 + 0.6 * breath().v;
      lvl += (v - lvl) * 0.25; return lvl;
    },
  };
})();
