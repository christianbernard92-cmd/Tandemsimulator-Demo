// ===== Tandem – Kampf-Cutscene (Pokémon-Stil: Blitzen, Pixelwirbel, Großansicht) =====
// Zeigt während eines Duells eine Bühne vor dem Wasserturm: links der eigene
// Charakter (schaut nach rechts), rechts der Gegner (schaut nach links). Das
// Duell-Menü liegt darüber in der Mitte. Start mit Blink + rotierendem Pixelwirbel.
const BattleScene = (() => {
  let ov, cv, g, raf = 0, phase = 'off', tPhase = 0, scene = null, onReady = null, onExit = null;

  // ---- Attacken-Effekte (Pokémon-Stil) ----
  let particles = [], flash = 0, shakeMag = 0, shakeSide = null, lastNow = 0;

  const off = document.createElement('canvas');       // volle Szene (für den Wirbel)
  const offc = off.getContext('2d');
  const low = document.createElement('canvas');        // grob-pixelige Zwischenstufe
  const lowc = low.getContext('2d'); lowc.imageSmoothingEnabled = false;
  const fig = document.createElement('canvas'); fig.width = 32; fig.height = 40;
  const figc = fig.getContext('2d'); figc.imageSmoothingEnabled = false;

  const BLINK = 380, SWIRL_IN = 760, FADE_OUT = 320;   // Wirbel nur am Anfang; am Ende nur kurzer Fade

  function grab() {
    ov = document.getElementById('ovBattle');
    cv = document.getElementById('battleCanvas');
    g = cv.getContext('2d');
  }
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    cv.width = w; cv.height = h;
    off.width = w; off.height = h;
  }

  // ---- deterministischer Sternenhimmel ----
  function hash(n) { n = (n << 13) ^ n; return ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 0x7fffffff; }

  function paintSky(ctx, w, h) {
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#0c1120'); grd.addColorStop(0.55, '#16213a'); grd.addColorStop(1, '#243450');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
    // Sterne
    for (let i = 0; i < 90; i++) {
      const x = hash(i * 2 + 1) * w, y = hash(i * 3 + 7) * h * 0.62;
      const s = hash(i * 5 + 3) > 0.85 ? 2 : 1;
      ctx.fillStyle = `rgba(255,255,240,${0.4 + hash(i * 7) * 0.5})`;
      ctx.fillRect(Math.round(x), Math.round(y), s, s);
    }
    // Mond
    const mx = w * 0.80, my = h * 0.16, mr = Math.max(16, Math.min(w, h) * 0.05);
    ctx.fillStyle = '#f2ecd0'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.beginPath(); ctx.arc(mx + mr * 0.4, my - mr * 0.25, mr * 0.7, 0, Math.PI * 2); ctx.fill();
  }

  // ---- Wasserturm im Hintergrund ----
  function paintTower(ctx, cx, baseY, hgt) {
    const wTank = hgt * 0.62, hTank = hgt * 0.5;
    const legTop = baseY - hgt * 0.62, legSpread = wTank * 0.42;
    // Beine (Fachwerk)
    ctx.strokeStyle = '#3c4a39'; ctx.lineWidth = Math.max(3, hgt * 0.012);
    const legs = [[-legSpread, -wTank * 0.30], [legSpread, wTank * 0.30]];
    legs.forEach(([bx, tx]) => {
      ctx.beginPath(); ctx.moveTo(cx + bx, baseY); ctx.lineTo(cx + tx, legTop); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(cx - legSpread, baseY); ctx.lineTo(cx - legSpread * 0.3, baseY - hgt * 0.30); ctx.lineTo(cx + legSpread, baseY); ctx.stroke();
    // Querstreben
    ctx.lineWidth = Math.max(2, hgt * 0.008);
    for (let k = 1; k <= 3; k++) {
      const yy = baseY - (baseY - legTop) * k / 4;
      const spread = legSpread * (1 - k / 5);
      ctx.beginPath(); ctx.moveTo(cx - spread, yy); ctx.lineTo(cx + spread, yy); ctx.stroke();
    }
    // Tank (gewelltes grünes Blech)
    const tankTop = legTop - hTank;
    ctx.fillStyle = '#7c8772';
    ctx.fillRect(cx - wTank / 2, tankTop, wTank, hTank);
    for (let i = 0; i < wTank; i += Math.max(4, hgt * 0.02)) {
      ctx.fillStyle = '#6b7563'; ctx.fillRect(cx - wTank / 2 + i, tankTop, 1, hTank);
      ctx.fillStyle = '#8a957f'; ctx.fillRect(cx - wTank / 2 + i + 1, tankTop, 1, hTank);
    }
    // Rundungen oben/unten
    ctx.fillStyle = '#6b7563';
    ctx.fillRect(cx - wTank / 2, legTop - 4, wTank, 4);
    ctx.fillStyle = '#8a957f';
    ctx.fillRect(cx - wTank / 2, tankTop, wTank, 3);
    // Fenster
    ctx.fillStyle = '#ffd98a';
    const fw = Math.max(5, wTank * 0.07);
    for (let i = -1; i <= 1; i++) ctx.fillRect(cx + i * wTank * 0.26 - fw / 2, tankTop + hTank * 0.4, fw, fw * 1.4);
    // Kegeldach
    ctx.fillStyle = '#4a3a2c';
    ctx.beginPath();
    ctx.moveTo(cx - wTank / 2 - 4, tankTop);
    ctx.lineTo(cx + wTank / 2 + 4, tankTop);
    ctx.lineTo(cx, tankTop - hTank * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5e4a38';
    ctx.beginPath();
    ctx.moveTo(cx - wTank / 2 - 4, tankTop);
    ctx.lineTo(cx, tankTop - hTank * 0.55);
    ctx.lineTo(cx - wTank * 0.12, tankTop);
    ctx.closePath(); ctx.fill();
    // Spitze
    ctx.fillStyle = '#2c2018'; ctx.fillRect(cx - 2, tankTop - hTank * 0.55 - hgt * 0.04, 4, hgt * 0.05);
    ctx.fillStyle = '#e8c84f'; ctx.fillRect(cx - 3, tankTop - hTank * 0.55 - hgt * 0.055, 6, 4);
  }

  function paintPlatform(ctx, cx, cy, rw) {
    ctx.fillStyle = 'rgba(40,60,40,.55)';
    ctx.beginPath(); ctx.ellipse(cx, cy, rw, rw * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(70,100,66,.5)';
    ctx.beginPath(); ctx.ellipse(cx, cy - rw * 0.06, rw * 0.92, rw * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  }

  function paintFighter(ctx, look, cx, baseY, dir, scale, bobPhase, label) {
    if (!look) return;
    figc.clearRect(0, 0, 32, 40);
    drawCharacter(figc, 8, 8, dir, 0, look);
    const w = 32 * scale, h = 40 * scale;
    const bob = Math.sin(bobPhase) * scale * 1.4;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fig, Math.round(cx - w / 2), Math.round(baseY - h + bob), Math.round(w), Math.round(h));
    if (label) {
      ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      const ly = Math.round(baseY - h + bob - 8);
      ctx.fillStyle = 'rgba(12,10,18,.7)';
      const tw = ctx.measureText(label).width + 12;
      ctx.fillRect(Math.round(cx - tw / 2), ly - 12, Math.round(tw), 16);
      ctx.fillStyle = '#ffe9bd'; ctx.fillText(label, cx, ly);
    }
  }

  // Hintergrund = der vollständige Wasserturm aus dem Startbildschirm
  function paintBackdrop(ctx, w, h) {
    const tc = (window.Game && Game.towerCanvas) ? Game.towerCanvas() : null;
    if (tc) {
      ctx.fillStyle = '#0c0a12'; ctx.fillRect(0, 0, w, h);
      const sc = Math.max(w / tc.width, h / tc.height);    // Cover-Scale wie im Startbildschirm
      const dw = tc.width * sc, dh = tc.height * sc;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tc, Math.round((w - dw) / 2), Math.round((h - dh) / 2), Math.round(dw), Math.round(dh));
    } else {
      paintSky(ctx, w, h);
      paintTower(ctx, w * 0.5, h * 0.55, Math.min(h * 0.5, w * 0.5));
      const gy = h * 0.6;
      const gg = ctx.createLinearGradient(0, gy, 0, h);
      gg.addColorStop(0, '#1c2b1a'); gg.addColorStop(1, '#0e160c');
      ctx.fillStyle = gg; ctx.fillRect(0, gy, w, h - gy);
    }
  }

  function paintScene(ctx, w, h, now) {
    paintBackdrop(ctx, w, h);
    // Kämpfer stehen unten auf dem Boden. Das Duell-Fenster liegt links oben (CSS).
    const scale = Math.max(2.0, Math.min(Math.min(w, h) / 300, 4.0));
    const bob = now / 320;
    // Spieler vorne-links unten, Gegner rechts leicht dahinter – beide am Boden.
    const pX = w * 0.30, pBase = h * 0.82, eX = w * 0.72, eBase = h * 0.72, eScale = scale * 0.9;
    paintPlatform(ctx, eX, eBase + 4, 42 * eScale * 0.6);
    paintPlatform(ctx, pX, pBase + 6, 46 * scale * 0.6);
    // Trefferzittern auf der getroffenen Seite
    const shP = (shakeMag > 0 && shakeSide === 'player') ? (Math.random() - 0.5) * shakeMag : 0;
    const shE = (shakeMag > 0 && shakeSide === 'enemy') ? (Math.random() - 0.5) * shakeMag : 0;
    // Gegner schaut nach links (dir 1), Spieler nach rechts (dir 2)
    paintFighter(ctx, scene.npcLook, eX + shE, eBase, 1, eScale, bob + 1.4, scene.npcName);
    if (scene.npcPair) paintFighter(ctx, scene.npcPair, eX + 6 * eScale + shE, eBase - 6 * eScale * 0.5, 1, eScale * 0.9, bob + 2.1, null);
    paintFighter(ctx, scene.playerLook, pX + shP, pBase, 2, scale, bob, 'Du');
    // Effekt-Anker (Körpermitte) merken
    scene.pos = {
      player: { x: pX, y: pBase - 40 * scale * 0.55 },
      enemy: { x: eX, y: eBase - 40 * eScale * 0.55 },
    };
  }

  // ---- Effekt-Partikel je Attacken-Typ ----
  const TYPE_FX = {
    party: { colors: ['#ffd86a', '#fff3c0', '#e8a33d'], shape: 'drop' },
    reflex: { colors: ['#7fe0ff', '#ffffff', '#4ad0e0'], shape: 'slash' },
    charme: { colors: ['#ff9ec7', '#ffd0e4', '#ff6aa8'], shape: 'heart' },
    koepfchen: { colors: ['#9ad0ff', '#ffffff', '#6aa8ff'], shape: 'block' },
    uni: { colors: ['#ffffff', '#ffe9bd', '#ffd86a'], shape: 'star' },
    heal: { colors: ['#7ef08a', '#d6ffd0', '#4ad06a'], shape: 'plus' },
    shield: { colors: ['#bfe0ff', '#ffffff', '#8fbfff'], shape: 'ring' },
  };

  // wird aus combat.js bei jeder Attacke aufgerufen: opts = {side:'player'|'enemy', type, crit}
  function fx(opts) {
    if (phase !== 'battle' || !scene || !scene.pos) return;
    const p = scene.pos[opts.side]; if (!p) return;
    const def = TYPE_FX[opts.type] || TYPE_FX.uni;
    const n = opts.crit ? 24 : 15;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (45 + Math.random() * 165) * (opts.crit ? 1.3 : 1);
      particles.push({
        x: p.x + (Math.random() - 0.5) * 18, y: p.y + (Math.random() - 0.5) * 26,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 35,
        life: 1, max: 0.5 + Math.random() * 0.35,
        col: def.colors[i % def.colors.length], shape: def.shape,
        sz: (opts.crit ? 5 : 4) + Math.random() * 3, rot: Math.random() * Math.PI,
      });
    }
    flash = opts.crit ? 0.55 : 0.3;
    shakeMag = opts.crit ? 11 : 6; shakeSide = opts.side;
  }

  function tickFx(dt) {
    for (const pt of particles) {
      pt.life -= dt / pt.max;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vy += 260 * dt; pt.vx *= 0.985;
    }
    particles = particles.filter(p => p.life > 0);
    if (flash > 0) flash = Math.max(0, flash - dt * 2.2);
    if (shakeMag > 0) shakeMag = Math.max(0, shakeMag - dt * 30);
  }

  function drawHeart(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.6);
    ctx.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.3, y - s, x, y - s * 0.4);
    ctx.bezierCurveTo(x + s * 0.3, y - s, x + s, y - s * 0.3, x, y + s * 0.6);
    ctx.fill();
  }
  function drawStar(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * s * 0.4, Math.sin(a + Math.PI / 4) * s * 0.4);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawParticle(ctx, p) {
    const s = p.sz;
    switch (p.shape) {
      case 'slash':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillRect(-s * 1.6, -s * 0.25, s * 3.2, s * 0.5); ctx.restore(); break;
      case 'block':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillRect(-s * 0.6, -s * 0.6, s * 1.2, s * 1.2); ctx.restore(); break;
      case 'plus':
        ctx.fillRect(p.x - s * 0.3, p.y - s, s * 0.6, s * 2);
        ctx.fillRect(p.x - s, p.y - s * 0.3, s * 2, s * 0.6); break;
      case 'ring':
        ctx.lineWidth = Math.max(1, s * 0.4);
        ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.stroke(); break;
      case 'heart': drawHeart(ctx, p.x, p.y, s); break;
      case 'star': drawStar(ctx, p.x, p.y, s, p.rot); break;
      default:
        ctx.beginPath(); ctx.arc(p.x, p.y, s * 0.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawFx(ctx) {
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
      ctx.fillStyle = pt.col; ctx.strokeStyle = pt.col;
      drawParticle(ctx, pt);
    }
    ctx.globalAlpha = 1;
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, cv.width, cv.height); }
  }

  function paintSwirl(prog, dir) {
    const w = cv.width, h = cv.height;
    g.fillStyle = '#0b0712'; g.fillRect(0, 0, w, h);
    const px = 0.07 + prog * 0.93;
    low.width = Math.max(2, Math.floor(w * px));
    low.height = Math.max(2, Math.floor(h * px));
    lowc.imageSmoothingEnabled = false;
    lowc.drawImage(off, 0, 0, low.width, low.height);
    const angle = (1 - prog) * Math.PI * 4 * (dir === 'in' ? 1 : -1);
    const scl = 0.12 + prog * 0.88;
    g.save();
    g.translate(w / 2, h / 2); g.rotate(angle); g.scale(scl, scl);
    g.globalAlpha = Math.min(1, prog * 1.25);
    g.imageSmoothingEnabled = false;
    g.drawImage(low, -w / 2, -h / 2, w, h);
    g.restore();
    g.globalAlpha = 1;
    if (dir === 'in' && prog < 0.28) {
      g.fillStyle = `rgba(255,255,255,${0.7 * (1 - prog / 0.28)})`;
      g.fillRect(0, 0, w, h);
    }
  }

  function frame(now) {
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    const t = now - tPhase, w = cv.width, h = cv.height;
    if (phase === 'blink') {
      g.fillStyle = (Math.floor(t / 85) % 2 === 0) ? '#ffffff' : '#140a1c';
      g.fillRect(0, 0, w, h);
      if (t >= BLINK) { phase = 'in'; tPhase = now; }
    } else if (phase === 'in') {
      paintScene(offc, w, h, now);
      paintSwirl(Math.min(1, t / SWIRL_IN), 'in');
      if (t >= SWIRL_IN) { phase = 'battle'; const cb = onReady; onReady = null; if (cb) cb(); }
    } else if (phase === 'battle') {
      tickFx(dt);
      paintScene(g, w, h, now);
      drawFx(g);
    } else if (phase === 'out') {
      // Kein Wirbel am Ende – nur ein kurzer Fade-to-dark.
      paintScene(g, w, h, now);
      drawFx(g);
      const a = Math.min(1, t / FADE_OUT);
      g.fillStyle = `rgba(11,7,18,${a})`; g.fillRect(0, 0, w, h);
      if (t >= FADE_OUT) { stop(); const cb = onExit; onExit = null; if (cb) cb(); return; }
    }
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf); raf = 0; phase = 'off';
    if (ov) ov.classList.add('hidden');
    document.body.classList.remove('battle-mode');
    window.removeEventListener('resize', resize);
    if (typeof Music !== 'undefined' && Music.setCombat) Music.setCombat(false);   // zurück zur Alltagsmusik
    scene = null; particles.length = 0; flash = 0; shakeMag = 0;
  }

  // opts: { playerLook, npcLook, npcPair, npcName }
  function enter(opts, ready) {
    grab();
    scene = {
      playerLook: opts.playerLook,
      npcLook: opts.npcLook || opts.playerLook,
      npcPair: opts.npcPair || null,
      npcName: opts.npcName || '',
    };
    onReady = ready; onExit = null;
    ov.classList.remove('hidden');
    document.body.classList.add('battle-mode');
    resize();
    window.addEventListener('resize', resize);
    particles.length = 0; flash = 0; shakeMag = 0; shakeSide = null; lastNow = 0;
    if (typeof Music !== 'undefined' && Music.setCombat) Music.setCombat(true);   // aufregendere Kampfmusik
    phase = 'blink'; tPhase = performance.now();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function exit(done) {
    if (phase === 'off') { if (done) done(); return; }
    if (phase === 'out') { onExit = done; return; }
    onExit = done; phase = 'out'; tPhase = performance.now();
  }

  function active() { return phase !== 'off'; }

  return { enter, exit, active, fx };
})();
window.BattleScene = BattleScene;
