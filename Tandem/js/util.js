// ===== Tandem – Utilities & Konstanten =====
const TILE = 16;
const WORLD_W = 48;
const WORLD_H = 34;

const SKINS = ['#f8d8b8', '#eac393', '#d9a066', '#b07a4e', '#8d5a32', '#6b4226'];
const HAIRCOLS = ['#2b2117', '#5a3825', '#8c5a2b', '#c98a3d', '#e6c84f', '#b5482a', '#9e9e9e', '#4a72c4', '#3f9e4d', '#c44ab0'];
const SHIRTCOLS = ['#b5482a', '#3f6fae', '#3f9e4d', '#e6c84f', '#8a4f9e', '#e8843d', '#4ab0a8', '#c44a6e', '#6e6e6e', '#f2f2f2', '#2e2e2e', '#7a5230'];
const PANTSCOLS = ['#3a5a8c', '#2e2e38', '#6b4226', '#4a6e3a', '#8c3a3a', '#5a5a66', '#c9b08a', '#3a3a8c'];
const HAIRSTYLES = ['Kurz', 'Lang', 'Spikes', 'Locken', 'Glatze', 'Zopf', 'Irokese'];

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function rint(n) { return Math.floor(Math.random() * n); }
function pick(arr) { return arr[rint(arr.length)]; }

// Kleiner deterministischer Hash für Deko-Variation
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

// ===== Mini-Sound (WebAudio Bleeps) =====
const Sfx = (() => {
  let ctx = null;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when, slide) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + (when || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.linearRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    unlock() { ac(); },
    context() { return ac(); },
    click() { tone(660, 0.06, 'square', 0.05); },
    coin() { tone(880, 0.07, 'square', 0.07); tone(1320, 0.12, 'square', 0.07, 0.07); },
    level() { tone(523, 0.1, 'square', 0.08); tone(659, 0.1, 'square', 0.08, 0.1); tone(784, 0.18, 'square', 0.08, 0.2); },
    fanfare() {
      tone(523, 0.09, 'square', 0.08); tone(659, 0.09, 'square', 0.08, 0.09);
      tone(784, 0.09, 'square', 0.08, 0.18); tone(1047, 0.25, 'square', 0.09, 0.27);
      tone(784, 0.25, 'triangle', 0.07, 0.27);
    },
    goal() { tone(440, 0.08, 'square', 0.08); tone(660, 0.16, 'square', 0.08, 0.08); },
    miss() { tone(220, 0.2, 'sawtooth', 0.06, 0, 110); },
    line() { tone(740, 0.07, 'square', 0.07); tone(988, 0.12, 'square', 0.07, 0.06); },
    plop() { tone(300, 0.08, 'sine', 0.1, 0, 180); },
    sip() { tone(500, 0.05, 'sine', 0.07, 0, 350); tone(350, 0.08, 'sine', 0.07, 0.06, 250); },
    dart() { tone(900, 0.05, 'square', 0.06, 0, 500); },
  };
})();

// ===== Prozedurale Chiptune-Musik (Loop, pro Nacht anders) =====
const Music = (() => {
  let playing = false, nextT = 0, step = 0, timer = null, seed = 1, root = 110, combat = false;
  const ROOTS = [110, 98, 87.31, 123.47];
  const PENT = [0, 3, 5, 7, 10, 12, 15];
  const BASS = [0, 0, 7, 0, 5, 5, 3, 10];

  function note(f, t, d, type, v) {
    const c = Sfx.context(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + d + 0.02);
  }
  function sched() {
    const c = Sfx.context(); if (!c || !playing) return;
    // Im Kampf schneller (180 statt 138 BPM) und treibender als außerhalb
    const spb = 60 / (combat ? 180 : 138) / 2;
    while (nextT < c.currentTime + 0.4) {
      const s = step % 8;
      if (s % 2 === 0) note(root / 2 * Math.pow(2, BASS[s] / 12), nextT, combat ? 0.14 : 0.17, 'triangle', combat ? 0.12 : 0.085);
      // Kampf: durchgehender Offbeat-Bass für mehr Druck
      if (combat && s % 2 === 1) note(root / 2 * Math.pow(2, BASS[s] / 12), nextT, 0.10, 'triangle', 0.07);
      if (hash2(step, seed) > (combat ? 0.20 : 0.38)) {   // im Kampf dichtere Melodie
        const n = PENT[(hash2(step * 3, seed + 7) * PENT.length) | 0];
        note(root * 2 * Math.pow(2, n / 12), nextT, combat ? 0.10 : 0.13, 'square', combat ? 0.04 : 0.028);
      }
      if (s === 4) note(root * 6, nextT, 0.03, 'square', combat ? 0.026 : 0.016);
      // Kampf: heller Hi-Hat-Tick auf jedem Offbeat
      if (combat && s % 2 === 1) note(root * 8, nextT, 0.02, 'square', 0.014);
      step++; nextT += spb;
    }
  }
  // Kampfmodus umschalten (schnellere, aufregendere Variante derselben Loop)
  function setCombat(on) {
    on = !!on;
    if (combat === on) return;
    combat = on;
    const c = Sfx.context();
    if (c && playing) nextT = Math.max(nextT, c.currentTime + 0.05);   // sofort hörbar
  }
  function start() {
    const c = Sfx.context(); if (!c) return;
    stop();
    playing = true;
    seed = 1 + (Math.random() * 999 | 0);
    root = pick(ROOTS);
    nextT = c.currentTime + 0.1; step = 0;
    timer = setInterval(sched, 150);
  }
  function stop() { playing = false; if (timer) { clearInterval(timer); timer = null; } }
  function toggle() {
    if (playing) stop(); else start();
    try { localStorage.setItem('tandem_music', playing ? '1' : '0'); } catch (e) { }
    return playing;
  }
  function wanted() { try { return localStorage.getItem('tandem_music') !== '0'; } catch (e) { return true; } }
  return { start, stop, toggle, wanted, setCombat, playing: () => playing };
})();
