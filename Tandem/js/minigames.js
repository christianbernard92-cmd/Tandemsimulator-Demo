// ===== Tandem – Minigames: Tischtennis & Kicker =====

// ---------- Tischtennis (Pong) ----------
const Pong = (() => {
  const ov = document.getElementById('ovPong');
  const cv = document.getElementById('pongCanvas');
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height;

  let raf = 0, done = null, state = null, keys = {};
  let oppDiff = 1, oppName = '';      // Gegnerstärke 1–5 (gegner-abhängig) + Name

  function newState() {
    const pw = 36 + 5 * Stats.data.skills.reflexe;
    const d01 = clamp((oppDiff - 1) / 4, 0, 1);
    return {
      px: W / 2, pw,                          // Spieler unten
      ax: W / 2, aw: 34 + Math.round(14 * d01), // stärkerer Gegner = breiterer Schläger
      bx: W / 2, by: H / 2, bvx: 60, bvy: 115 + 75 * d01,
      myScore: 0, aiScore: 0, d01,
      msg: 'Los!', msgT: 1,
      over: false, finished: false,
    };
  }

  function serve(s, dir) {
    s.bx = W / 2; s.by = H / 2;
    s.bvx = (Math.random() * 80 - 40);
    s.bvy = (115 + 75 * s.d01) * dir;
  }

  function update(dt) {
    const s = state;
    if (s.over) return;
    if (keys.ArrowLeft) s.px -= 170 * dt;
    if (keys.ArrowRight) s.px += 170 * dt;
    s.px = clamp(s.px, s.pw / 2, W - s.pw / 2);

    // Gegner-KI: stärkerer Gegner ist schneller und verfolgt den Ball fast immer (nicht nur oben)
    const aiSpeed = (108 + 130 * s.d01) + 6 * (s.myScore + s.aiScore);
    const approaching = s.bvy < 0;                              // Ball kommt auf den Gegner zu
    const target = approaching ? s.bx : W / 2 + (s.bx - W / 2) * 0.25;
    if (s.ax < target - 3) s.ax += aiSpeed * dt;
    else if (s.ax > target + 3) s.ax -= aiSpeed * dt;
    s.ax = clamp(s.ax, s.aw / 2, W - s.aw / 2);

    s.bx += s.bvx * dt; s.by += s.bvy * dt;
    if (s.bx < 4) { s.bx = 4; s.bvx = Math.abs(s.bvx); }
    if (s.bx > W - 4) { s.bx = W - 4; s.bvx = -Math.abs(s.bvx); }

    // Spieler-Schläger (unten)
    if (s.by > H - 22 && s.by < H - 10 && s.bvy > 0 && Math.abs(s.bx - s.px) < s.pw / 2 + 4) {
      s.bvy = -Math.abs(s.bvy) * (1.05 + 0.03 * s.d01);
      s.bvx += (s.bx - s.px) * 4;
      Sfx.plop();
    }
    // Gegner-Schläger (oben)
    if (s.by < 22 && s.by > 10 && s.bvy < 0 && Math.abs(s.bx - s.ax) < s.aw / 2 + 4) {
      s.bvy = Math.abs(s.bvy) * (1.05 + 0.03 * s.d01);
      s.bvx += (s.bx - s.ax) * 4;
      Sfx.plop();
    }
    s.bvx = clamp(s.bvx, -260, 260);
    s.bvy = clamp(s.bvy, -300, 300);

    if (s.by > H + 8) { s.aiScore++; point(s, 'Punkt für den Gegner!', 1); }
    if (s.by < -8) { s.myScore++; point(s, 'Dein Punkt!', -1); Sfx.goal(); }
  }

  function point(s, msg, dir) {
    s.msg = msg; s.msgT = 1;
    if (s.myScore >= 5 || s.aiScore >= 5) {
      s.over = true; s.finished = true;
      setTimeout(() => finish(), 900);
    } else serve(s, dir);
  }

  function render() {
    const s = state;
    g.fillStyle = '#1e6b3a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2e8b4f'; g.fillRect(6, 6, W - 12, H - 12);
    g.fillStyle = '#e8f4ec';
    g.fillRect(6, H / 2 - 2, W - 12, 4);
    g.fillRect(6, 6, W - 12, 2); g.fillRect(6, H - 8, W - 12, 2);
    // Schläger
    g.fillStyle = '#ffd24a'; g.fillRect(s.px - s.pw / 2, H - 16, s.pw, 6);
    g.fillStyle = '#e87a7a'; g.fillRect(s.ax - s.aw / 2, 10, s.aw, 6);
    // Ball
    g.fillStyle = '#ffffff'; g.fillRect(s.bx - 3, s.by - 3, 6, 6);
    // Punkte
    g.font = 'bold 16px monospace'; g.textAlign = 'center';
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillText(`${s.aiScore}`, W / 2, H / 2 - 12);
    g.fillText(`${s.myScore}`, W / 2, H / 2 + 24);
    if (s.msgT > 0) {
      s.msgT -= 0.015;
      g.fillStyle = '#ffe9bd';
      g.fillText(s.msg, W / 2, 44);
    }
    if (oppName) {
      g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.7)';
      g.fillText(`vs ${oppName} ${'⭐'.repeat(oppDiff)}`, W / 2, H - 14);
    }
  }

  let lastT = 0;
  function loop(t) {
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016);
    lastT = t;
    update(dt);
    render();
    raf = requestAnimationFrame(loop);
  }

  function onKey(e) {
    if (e.type === 'keydown' && e.key === 'Escape') { finish(); return; }
    keys[e.key] = e.type === 'keydown';
  }
  function onPointer(e) {
    const r = cv.getBoundingClientRect();
    state.px = clamp((e.clientX - r.left) / r.width * W, state.pw / 2, W - state.pw / 2);
  }

  function open(cb, diff, name) {
    done = cb;
    oppDiff = diff || 1; oppName = name || '';
    state = newState();
    serve(state, Math.random() < 0.5 ? 1 : -1);
    ov.classList.remove('hidden');
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    cv.addEventListener('pointermove', onPointer);
    cv.addEventListener('pointerdown', onPointer);
    lastT = 0;
    raf = requestAnimationFrame(loop);
  }

  function finish() {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    cv.removeEventListener('pointermove', onPointer);
    cv.removeEventListener('pointerdown', onPointer);
    ov.classList.add('hidden');
    const s = state;
    const win = s.myScore >= 5;
    const xp = s.myScore * 14 + (win ? 30 : 0);
    const text = s.finished
      ? (win ? `Gewonnen! ${s.myScore}:${s.aiScore} 🏆` : `Verloren… ${s.myScore}:${s.aiScore}`)
      : `Abgebrochen beim Stand von ${s.myScore}:${s.aiScore}.`;
    done({ xp, minutes: s.finished ? 45 : 15, text, win });
  }

  document.querySelector('[data-close="pong"]').onclick = () => finish();
  return { open };
})();

// ---------- Kicker (2-Tap: Position + Genauigkeit, mit Schütze & Torwart) ----------
const Kicker = (() => {
  const ov = document.getElementById('ovKicker');
  const cv = document.getElementById('kickerCanvas');
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const GW = Math.min(190, W - 30), GX = (W - GW) / 2, GY = 16, GH = 46;
  const reach0 = () => Math.max(0.06, 0.24 - 0.015 * Stats.data.skills.reflexe);

  let raf = 0, done = null, s = null, lastT = 0;

  function newState() {
    return {
      phase: 'aim',
      t: 0, kp: 0, shot: 0, goals: 0,  // kp = keeper phase (never resets)
      aimSpeed: 2.0, powSpeed: 2.6,
      window: 0.2 + 0.03 * Stats.data.skills.reflexe,
      aimX: 0, acc: 1, onTarget: false, perfect: false,
      keeperX: 0,  // smooth keeper position
      diveX: 0, fly: 0, outcome: '', kick: 0,
      over: false, finished: false,
    };
  }

  // Nicht-lineare Balken: überlagerte Sinus-Schwingungen → ungleichmäßige Geschwindigkeit
  const aimMarker = () => {
    const p = s.t * s.aimSpeed;
    return Math.sin(p + Math.sin(p * 0.43) * 0.85);
  };
  const powMarker = () => {
    const p = s.t * s.powSpeed;
    return Math.sin(p + Math.sin(p * 0.37) * 0.65 + Math.cos(p * 0.61) * 0.28);
  };
  const goalX = ax => W / 2 + ax * (GW / 2 - 14);

  function tap() {
    if (s.over) return;
    if (s.phase === 'aim') {
      s.aimX = clamp(aimMarker(), -1, 1);
      s.phase = 'power'; s.t = 0;
      Sfx.click();
    } else if (s.phase === 'power') {
      const p = Math.abs(powMarker());
      s.onTarget = p <= s.window;
      s.perfect = p <= s.window * 0.4;
      // Torwart ANTIZIPIERT oft die Schussrichtung (deutlich schwerer) – nur saubere,
      // platzierte Schüsse in die Ecke gehen rein. Reflexe-Skill senkt seine Trefferquote.
      const ant = clamp(0.30 - 0.025 * Stats.data.skills.reflexe, 0.18, 0.5);
      let dv;
      if (Math.random() < ant) dv = s.aimX + (Math.random() - 0.5) * 0.5;   // richtige Ecke erahnt
      else dv = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.5);
      s.diveX = clamp(dv, -0.95, 0.95);
      s.phase = 'fly'; s.fly = 0; s.kick = 1; s.shot++;
    }
  }

  function resolveShot() {
    const reach = (s.perfect ? reach0() * 0.6 : reach0());
    if (!s.onTarget) { s.outcome = 'wide'; Sfx.miss(); }
    else if (Math.abs(s.aimX - s.diveX) < reach) { s.outcome = 'save'; Sfx.miss(); }
    else { s.outcome = 'goal'; s.goals++; Sfx.goal(); Stats.addCoins(1); }
  }

  function update(dt) {
    s.t += dt;
    s.kp += dt;  // Keeper-Phase läuft immer weiter, egal was passiert
    if (s.kick > 0) s.kick = Math.max(0, s.kick - dt * 3);

    // Torwart bewegt sich deutlich schneller & wuseliger (schwerer einzuschätzen)
    const gkTarget = (s.phase === 'fly') ? s.diveX : Math.sin(s.kp * 3.4) * 0.62;
    const gkSpeed = (s.phase === 'fly') ? 11 : 4.5;
    s.keeperX += (gkTarget - s.keeperX) * Math.min(1, dt * gkSpeed);

    if (s.phase === 'fly') {
      s.fly += dt * 1.7;
      if (s.fly >= 1) {
        s.fly = 1;
        if (!s.outcome) {
          resolveShot();
          s.aimSpeed += 0.25; s.powSpeed += 0.3;
          setTimeout(() => {
            if (s.shot >= 5) { s.over = true; s.finished = true; finish(); }
            else { s.phase = 'aim'; s.outcome = ''; s.fly = 0; }
            // s.t läuft weiter → kein Snap zur Mitte
          }, 850);
        }
      }
    }
  }

  // ---- Figuren ----
  function drawKeeper(g, cx, cy, dive, jump) {
    // dive: -1..1 horizontale Hechtbewegung, jump: 0..1 Sprunghöhe
    const x = cx + dive * (GW / 2 - 12);
    const y = cy - jump * 10;
    const lean = dive * 6;
    g.save();
    g.fillStyle = '#1c1c22'; g.fillRect(x - 6, y - 14, 12, 3);       // Mütze
    g.fillStyle = '#f0c89a'; g.fillRect(x - 4, y - 12, 8, 6);        // Kopf
    g.fillStyle = '#2e8b4f'; g.fillRect(x - 6, y - 6, 12, 12);       // Trikot
    g.fillStyle = '#1f5e36';
    // ausgestreckte Arme (Richtung Hechtsprung)
    g.fillRect(x - 12 + lean, y - 6, 8, 3);
    g.fillRect(x + 4 + lean, y - 6, 8, 3);
    g.fillStyle = '#f0c89a';
    g.fillRect(x - 13 + lean, y - 7, 3, 3); g.fillRect(x + 11 + lean, y - 7, 3, 3); // Handschuhe
    g.fillStyle = '#1c1c22'; g.fillRect(x - 5, y + 6, 4, 6); g.fillRect(x + 1, y + 6, 4, 6); // Beine
    g.restore();
  }

  function drawShooter(g, cx, cy, kick) {
    const lean = kick * 5;
    g.fillStyle = '#3a2a18'; g.fillRect(cx - 4, cy - 16, 8, 5);       // Haare
    g.fillStyle = '#f0c89a'; g.fillRect(cx - 3, cy - 12, 7, 6);       // Kopf
    g.fillStyle = '#c0392b'; g.fillRect(cx - 5, cy - 6, 10, 11);      // Trikot
    g.fillStyle = '#8a2a20'; g.fillRect(cx - 5 + lean, cy - 5, 4, 3); // Arm
    g.fillStyle = '#2b3a8c'; g.fillRect(cx - 5, cy + 5, 4, 7);        // Standbein
    // Schussbein
    g.save(); g.translate(cx + 2, cy + 6); g.rotate(-kick * 0.9);
    g.fillStyle = '#2b3a8c'; g.fillRect(0, 0, 4, 8);
    g.fillStyle = '#1c1c22'; g.fillRect(0, 7, 5, 3);
    g.restore();
  }

  function render() {
    g.fillStyle = '#1e6b3a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2e8b4f'; g.fillRect(6, 6, W - 12, H - 12);
    g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 1;
    g.strokeRect(GX - 6, GY - 2, GW + 12, GH + 30);
    // Tor + Netz
    g.fillStyle = '#eef4ee';
    g.fillRect(GX, GY, GW, 4); g.fillRect(GX, GY, 4, GH); g.fillRect(GX + GW - 4, GY, 4, GH);
    g.strokeStyle = 'rgba(255,255,255,.18)';
    for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(GX + i * GW / 8, GY); g.lineTo(GX + i * GW / 8, GY + GH); g.stroke(); }
    for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(GX, GY + j * GH / 4); g.lineTo(GX + GW, GY + j * GH / 4); g.stroke(); }

    const restY = GY + GH - 6;
    const shooterY = H - 26;

    // Torwart: fließende Bewegung über s.keeperX
    const jump = (s.phase === 'fly') ? Math.sin(s.fly * Math.PI) : 0;
    drawKeeper(g, W / 2, restY, s.keeperX, jump);

    // Ball
    let bx = W / 2, by = shooterY - 8;
    if (s.phase === 'fly') {
      bx = W / 2 + (goalX(s.aimX) - W / 2) * s.fly;
      by = (shooterY - 8) + (GY + GH / 2 - (shooterY - 8)) * s.fly;
      if (s.outcome === 'wide') bx += (s.aimX >= 0 ? 1 : -1) * 26 * s.fly; // Fehlschuss zieht vorbei
    }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 5, 0, 7); g.fill();
    g.fillStyle = '#222'; g.fillRect(bx - 1, by - 1, 2, 2);

    // Schütze
    drawShooter(g, W / 2, shooterY, s.kick);

    // Phasen-Hilfen
    if (s.phase === 'aim') {
      const ax = goalX(aimMarker());
      g.fillStyle = '#ffd24a'; g.fillRect(ax - 2, GY - 4, 4, GH + 8);
      g.fillStyle = '#1c1c22'; g.fillRect(ax - 4, GY - 8, 8, 4);
    } else if (s.phase === 'power') {
      // Zielmarke fix anzeigen
      const ax = goalX(s.aimX);
      g.fillStyle = 'rgba(255,210,74,.6)'; g.fillRect(ax - 2, GY, 4, GH);
      // Timing-Leiste
      const barW = W - 50, barX = 25, barY = H - 16;
      g.fillStyle = '#33262a'; g.fillRect(barX, barY, barW, 12);
      const winPx = s.window * barW / 2, goldPx = winPx * 0.4;
      g.fillStyle = '#8fbf4d'; g.fillRect(barX + barW / 2 - winPx, barY, winPx * 2, 12);
      g.fillStyle = '#ffd24a'; g.fillRect(barX + barW / 2 - goldPx, barY, goldPx * 2, 12);
      const mx = barX + barW / 2 + powMarker() * (barW / 2 - 3);
      g.fillStyle = '#fff'; g.fillRect(mx - 2, barY - 3, 4, 18);
    }

    // Kopf-Anzeige
    g.font = 'bold 12px monospace'; g.textAlign = 'center'; g.fillStyle = '#ffe9bd';
    g.fillText(`Schuss ${Math.min(s.shot + (s.phase === 'aim' ? 1 : 0), 5)}/5  ⚽${s.goals}  🏆${Stats.data.records.kicker}/5`, W / 2, 12);
    g.font = 'bold 11px monospace'; g.fillStyle = '#cfe8d4';
    if (s.phase === 'aim') g.fillText('1) Tippen: Position wählen', W / 2, H - 4);
    else if (s.phase === 'power') g.fillText('2) Tippen: genau zielen!', W / 2, H - 22);
    if (s.phase === 'fly' && s.fly > 0.55 && s.outcome) {
      g.font = 'bold 20px monospace';
      g.fillStyle = s.outcome === 'goal' ? '#b8e07e' : '#e87a7a';
      g.fillText(s.outcome === 'goal' ? 'TOOOR! +1🪙' : (s.outcome === 'save' ? 'Gehalten!' : 'Daneben!'), W / 2, H / 2);
    }
  }

  function loop(t) {
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016);
    lastT = t; update(dt); render();
    raf = requestAnimationFrame(loop);
  }

  function onKey(e) {
    if (e.key === 'Escape') { finish(); return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(); }
  }
  function onTap(e) { e.preventDefault(); tap(); }

  function open(cb) {
    done = cb; s = newState();
    ov.classList.remove('hidden');
    window.addEventListener('keydown', onKey);
    cv.addEventListener('pointerdown', onTap);
    lastT = 0; raf = requestAnimationFrame(loop);
  }

  function finish() {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    cv.removeEventListener('pointerdown', onTap);
    ov.classList.add('hidden');
    const xp = s.goals * 12 + (s.goals === 5 ? 20 : 0);
    const text = s.finished
      ? (s.goals === 5 ? `Perfekt! ${s.goals}/5 Tore! 🎉` : `${s.goals}/5 Tore.`)
      : `Abgebrochen – ${s.goals} Tore.`;
    done({ xp, minutes: s.finished ? 30 : 10, text, win: s.goals >= 4, record: { key: 'kicker', value: s.goals } });
  }

  document.querySelector('[data-close="kicker"]').onclick = () => finish();
  return { open };
})();

// ---------- Darts (3 Würfe, wandernde Zielhilfe) ----------
const Darts = (() => {
  const ov = document.getElementById('ovDarts');
  const cv = document.getElementById('dartsCanvas');
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const CX = W / 2, CY = H / 2 - 10;

  let raf = 0, done = null, s = null;

  function newState() {
    return {
      t: 0, dart: 0, score: 0,
      speed: 1.6 - 0.12 * Stats.data.skills.reflexe,
      hits: [],            // {x,y,pts}
      flash: 0, flashPts: 0,
      over: false, finished: false,
    };
  }

  function aimPos() {
    const a = s.t * 1.9 * (1 + s.dart * 0.25), b = s.t * 1.37 * (1 + s.dart * 0.25);
    return [CX + Math.sin(a / s.speed) * 72, CY + Math.cos(b / s.speed) * 62];
  }

  function ptsAt(x, y) {
    const r = Math.hypot(x - CX, y - CY);
    if (r <= 7) return 50;
    if (r <= 18) return 25;
    if (r <= 36) return 15;
    if (r <= 56) return 10;
    if (r <= 78) return 5;
    return 0;
  }

  function throwDart() {
    if (s.over || s.flash > 0) return;
    const [x, y] = aimPos();
    const pts = ptsAt(x, y);
    s.hits.push({ x, y, pts });
    s.score += pts;
    s.flash = 0.8; s.flashPts = pts;
    s.dart++;
    if (pts >= 25) Sfx.goal(); else if (pts > 0) Sfx.dart(); else Sfx.miss();
  }

  function update(dt) {
    s.t += dt;
    if (s.flash > 0) {
      s.flash -= dt;
      if (s.flash <= 0 && s.dart >= 3) {
        s.over = true; s.finished = true;
        setTimeout(() => finish(), 900);
      }
    }
  }

  function render() {
    g.fillStyle = '#23282e'; g.fillRect(0, 0, W, H);
    // Scheibe
    const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(CX, CY, r, 0, Math.PI * 2); g.fill(); };
    ring(84, '#1c1c22'); ring(78, '#e8e4d8'); ring(56, '#b5482a'); ring(36, '#e8e4d8'); ring(18, '#2e8b4f'); ring(7, '#e8c84f');
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(CX - 84, CY - 1, 168, 2); g.fillRect(CX - 1, CY - 84, 2, 168);
    // Punktzahlen-Legende
    g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.fillStyle = '#9aa4ae';
    g.fillText('50', CX, CY - 88);
    // getroffene Darts
    for (const h of s.hits) {
      g.fillStyle = '#1c1c22'; g.fillRect(h.x - 1, h.y - 6, 2, 7);
      g.fillStyle = '#e8c84f'; g.fillRect(h.x - 2, h.y - 9, 4, 4);
    }
    // Zielhilfe
    if (!s.over && s.dart < 3 && s.flash <= 0) {
      const [x, y] = aimPos();
      g.strokeStyle = '#ffd24a'; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ffd24a';
      g.fillRect(x - 1, y - 11, 2, 6); g.fillRect(x - 1, y + 5, 2, 6);
      g.fillRect(x - 11, y - 1, 6, 2); g.fillRect(x + 5, y - 1, 6, 2);
    }
    // Treffer-Einblendung
    if (s.flash > 0) {
      g.font = 'bold 22px monospace';
      g.fillStyle = s.flashPts >= 25 ? '#b8e07e' : (s.flashPts > 0 ? '#ffe9bd' : '#e87a7a');
      g.fillText(s.flashPts > 0 ? `+${s.flashPts}` : 'Daneben!', CX, 30);
    }
    g.font = 'bold 13px monospace'; g.fillStyle = '#ffe9bd';
    g.fillText(`Dart ${Math.min(s.dart + 1, 3)}/3 · Punkte: ${s.score}`, CX, H - 10);
    g.font = 'bold 10px monospace'; g.fillStyle = '#ffd24a'; g.textAlign = 'right';
    g.fillText(`🏆 Rekord: ${Stats.data.records.darts}`, W - 6, 12);
    g.textAlign = 'center';
  }

  let lastT = 0;
  function loop(t) {
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016);
    lastT = t;
    update(dt);
    render();
    raf = requestAnimationFrame(loop);
  }

  function onKey(e) {
    if (e.key === 'Escape') { finish(); return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); throwDart(); }
  }
  function onTap(e) { e.preventDefault(); throwDart(); }

  function open(cb) {
    done = cb;
    s = newState();
    ov.classList.remove('hidden');
    window.addEventListener('keydown', onKey);
    cv.addEventListener('pointerdown', onTap);
    lastT = 0;
    raf = requestAnimationFrame(loop);
  }

  function finish() {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    cv.removeEventListener('pointerdown', onTap);
    ov.classList.add('hidden');
    const xp = Math.round(s.score / 2);
    const text = s.finished
      ? (s.score >= 100 ? `Wahnsinn – ${s.score} Punkte! 🎯` : `${s.score} Punkte.`)
      : `Abgebrochen – ${s.score} Punkte.`;
    done({ xp, minutes: s.finished ? 25 : 10, text, win: s.score >= 90, record: { key: 'darts', value: s.score } });
  }

  document.querySelector('[data-close="darts"]').onclick = () => finish();
  return { open };
})();
