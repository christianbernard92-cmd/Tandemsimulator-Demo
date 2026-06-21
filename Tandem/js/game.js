// ===== Tandem – Haupt-Engine =====
const Game = (() => {
  const cv = document.getElementById('world');
  const ctx = cv.getContext('2d');

  let state = 'menu';            // menu | play | ended
  let curMap = World;            // aktuelle Karte (World = drinnen, Outside = draußen)
  let camX = 0, camY = 0;
  let powerOut = false;         // Stromausfall aktiv -> Sicherung im Klo nötig
  let lastTileX = -1, lastTileY = -1, stepCount = 0;   // Schrittzähler: 3 Schritte = 1 Minute
  let lastRegion = '';                  // 'main' | 'stair' | ... für Heimweg-Erkennung
  let goingHome = false;                // Heimweg-Dialog läuft gerade
  const keys = {};

  const player = {
    x: World.spawn.x, y: World.spawn.y,   // Pixel, Fußmitte
    dir: 3, frame: 0, animT: 0, moving: false,
    path: [], pendingInter: null, pendingNpc: null,
    nearInter: null, nearNpc: null,
  };

  // ---------- Partikel & Effekte ----------
  const parts = [];
  const CONF_COLORS = ['#e85a5a', '#ffd24a', '#8fbf4d', '#4ad0e8', '#c44ab0', '#e8843d'];

  function fxText(text, color) {
    if (state !== 'play') return;
    parts.push({ type: 't', x: player.x, y: player.y - 28, vy: -16, life: 1.3, text, color: color || '#ffe9bd' });
  }
  function confetti(n) {
    if (state !== 'play') return;
    for (let i = 0; i < (n || 26); i++) {
      parts.push({
        type: 'c',
        x: player.x + (Math.random() * 20 - 10), y: player.y - 16,
        vx: Math.random() * 90 - 45, vy: -70 - Math.random() * 50,
        life: 0.9 + Math.random() * 0.6,
        color: pick(CONF_COLORS),
      });
    }
  }
  function powerOutage() { powerOut = true; }
  function fixFuse() {
    if (!powerOut) {
      UI.dialog({ title: '🔌 Sicherungskasten', text: 'Alles in Ordnung – die Sicherungen sitzen fest.' });
      return;
    }
    powerOut = false;
    Sfx.level();
    Stats.addXP('quatschen', 15);
    UI.toast('💡 Licht wieder an! +15 XP');
    UI.dialog({ title: '🔌 Sicherung repariert', text: 'Du schraubst die durchgebrannte Sicherung wieder rein – *klick* – und das Licht flackert zurück. Held des Abends! 💡' });
  }

  function updateParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.type === 't') { p.y += p.vy * dt; }
      else { p.vy += 170 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    }
  }
  function drawParts(g) {
    for (const p of parts) {
      g.globalAlpha = clamp(p.life, 0, 1);
      if (p.type === 't') {
        g.font = 'bold 8px monospace'; g.textAlign = 'center';
        g.fillStyle = '#2a1a10';
        g.fillText(p.text, p.x + 1, p.y + 1);
        g.fillStyle = p.color;
        g.fillText(p.text, p.x, p.y);
      } else {
        g.fillStyle = p.color;
        g.fillRect(p.x, p.y, 2, 2);
      }
    }
    g.globalAlpha = 1;
  }

  // ---------- Größe / Skalierung ----------
  function resize() {
    const scale = Math.max(2, Math.floor(Math.min(innerWidth / 360, innerHeight / 240)));
    cv.width = Math.ceil(innerWidth / scale);
    cv.height = Math.ceil(innerHeight / scale);
  }
  window.addEventListener('resize', resize);

  function overlayOpen() { return !!document.querySelector('.overlay:not(.hidden)'); }

  // ---------- Bewegung & Kollision ----------
  function feetFree(px, py) {
    for (const [ox, oy] of [[-5, -5], [4, -5], [-5, 0], [4, 0]]) {
      if (curMap.isSolid(Math.floor((px + ox) / TILE), Math.floor((py + oy) / TILE))) return false;
    }
    return true;
  }
  function tryMove(dx, dy) {
    if (dx !== 0 && feetFree(player.x + dx, player.y)) player.x += dx;
    if (dy !== 0 && feetFree(player.x, player.y + dy)) player.y += dy;
  }

  // ---------- Pathfinding (BFS auf aktueller Karte) ----------
  function bfsPath(targetTest) {
    const W = curMap.W;
    const sx = Math.floor(player.x / TILE), sy = Math.floor(player.y / TILE);
    const prev = new Map();
    const start = curMap.idx(sx, sy);
    if (targetTest(sx, sy)) return [];
    const q = [start];
    prev.set(start, -1);
    let foundId = -1;
    while (q.length) {
      const id = q.shift();
      const x = id % W, y = (id / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx2 = x + dx, ny2 = y + dy;
        if (curMap.isSolid(nx2, ny2)) continue;
        const nid = curMap.idx(nx2, ny2);
        if (prev.has(nid)) continue;
        prev.set(nid, id);
        if (targetTest(nx2, ny2)) { foundId = nid; q.length = 0; break; }
        q.push(nid);
      }
    }
    if (foundId < 0 || foundId === start) return null;
    const path = [];
    let cur = foundId;
    while (cur !== -1 && cur !== start) {
      path.unshift([(cur % W) * TILE + 8, ((cur / W) | 0) * TILE + 8]);
      cur = prev.get(cur);
    }
    return path;
  }

  function pathToTile(tx, ty) {
    if (curMap.isSolid(tx, ty)) {
      const alt = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [tx + dx, ty + dy])
        .find(([x, y]) => !curMap.isSolid(x, y));
      if (!alt) return;
      tx = alt[0]; ty = alt[1];
    }
    const p = bfsPath((x, y) => x === tx && y === ty);
    if (p && p.length) { player.path = p; player.pendingInter = null; player.pendingNpc = null; }
  }

  function walkToInter(it) {
    const ptx = Math.floor(player.x / TILE), pty = Math.floor(player.y / TILE);
    if (it.adj.has(curMap.idx(ptx, pty))) { interact(it); return; }
    const p = bfsPath((x, y) => it.adj.has(curMap.idx(x, y)));
    if (p && p.length) { player.path = p; player.pendingInter = it; player.pendingNpc = null; }
  }

  function walkToNpc(npc) {
    const adj = new Set();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      const nx = npc.spot[0] + dx, ny = npc.spot[1] + dy;
      if (!curMap.isSolid(nx, ny)) adj.add(curMap.idx(nx, ny));
    });
    const ptx = Math.floor(player.x / TILE), pty = Math.floor(player.y / TILE);
    if (adj.has(curMap.idx(ptx, pty)) || Math.hypot(player.x - npc.px, player.y - npc.py) < 24) {
      NPCs.talk(npc); return;
    }
    const p = bfsPath((x, y) => adj.has(curMap.idx(x, y)));
    if (p && p.length) { player.path = p; player.pendingNpc = npc; player.pendingInter = null; }
  }

  // ---------- Update ----------
  function update(dt) {
    if (state !== 'play') return;
    const d = Stats.data;
    const blocked = overlayOpen() || UI.isDialogOpen();

    updateParts(dt);

    // Plot-Ende: 03:00 erreicht und immer noch da -> Jonny ist sauer (Punktabzug)
    if (Stats.isOver()) { endNight('kicked'); return; }
    // Sperrstunden-Ansagen von Jonny
    if (d.minutes >= 300 && !(d.jonnyWarn & 1)) {
      d.jonnyWarn |= 1;
      UI.banner('🍺', 'Jonny', '„In einer Stunde sperr ich zu! Wer heim will: ab durchs Treppenhaus."');
    }
    if (d.minutes >= 330 && !(d.jonnyWarn & 2)) {
      d.jonnyWarn |= 2;
      UI.banner('🍺', 'Jonny', '„In einer halben Stunde is Schluss, Leute!"');
    }
    NPCs.tickPresence();
    NPCs.tick(dt, curMap.id, player);
    Events.tick();
    Events.dogTick(dt, player, curMap.id);
    if (window.Story) Story.tick();   // Samok-Arc: Späher/Boss-Auftritte

    let vx = 0, vy = 0;
    if (!blocked) {
      if (keys.ArrowLeft || keys.a) vx -= 1;
      if (keys.ArrowRight || keys.d) vx += 1;
      if (keys.ArrowUp || keys.w) vy -= 1;
      if (keys.ArrowDown || keys.s) vy += 1;
    }
    const speed = 72 * (1 + 0.06 * d.skills.tempo);

    if (vx !== 0 || vy !== 0) {
      player.path = []; player.pendingInter = null; player.pendingNpc = null;
      const len = Math.hypot(vx, vy); vx /= len; vy /= len;
      if (d.schwips > 2) {
        const sway = Math.sin(performance.now() / 280) * Math.min(0.5, d.schwips * 0.06);
        const tmp = vx; vx += -vy * sway; vy += tmp * sway;
      }
      tryMove(vx * speed * dt, vy * speed * dt);
      player.moving = true;
      player.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 1) : (vy > 0 ? 0 : 3);
    } else if (!blocked && player.path.length) {
      const [tx, ty] = player.path[0];
      const dx = tx - player.x, dy = ty - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) {
        player.path.shift();
        if (!player.path.length) arrivedAtTarget();
      } else {
        const step = Math.min(speed * dt, dist);
        tryMove(dx / dist * step, dy / dist * step);
        player.moving = true;
        player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3);
      }
    } else {
      player.moving = false;
    }

    if (player.moving) { player.animT += dt * 7; player.frame = [0, 1, 0, 2][Math.floor(player.animT) % 4]; }
    else { player.frame = 0; player.animT = 0; }

    const ptx = Math.floor(player.x / TILE), pty = Math.floor(player.y / TILE);

    // Zeit vergeht langsamer beim Laufen: erst jeder 3. Schritt kostet eine Minute
    if (ptx !== lastTileX || pty !== lastTileY) {
      if (lastTileX !== -1) { stepCount++; if (stepCount % 3 === 0) Stats.tickMinute(); }
      lastTileX = ptx; lastTileY = pty;
    }

    // Heimweg übers Treppenhaus (ab 02:00) – beim Runtergehen ins Treppenhaus
    if (curMap.id === 'inside') {
      let region = lastRegion;
      if (pty >= 25 && ptx < 28) region = 'stair';
      else if (pty <= 23) region = 'main';
      if (region === 'stair' && lastRegion === 'main' && d.minutes >= 300 && !UI.isDialogOpen()) {
        goHomePrompt();
      }
      lastRegion = region;
    }

    // Versteckten Nebenraum-Schlüssel aufsammeln (nur drinnen)
    if (curMap.id === 'inside') {
      const sr = d.sideRoom;
      if (sr && sr.mode === 'hidden' && !sr.hasKey && sr.keyTile &&
        Math.hypot(player.x - (sr.keyTile[0] * TILE + 8), player.y - (sr.keyTile[1] * TILE + 8)) < 14) {
        sr.hasKey = true;
        Sfx.coin(); confetti();
        UI.toast('🔑 Schlüssel zum Nebenraum gefunden!');
        Stats.save();
      }
    }

    // Interaktions-/NPC-Hinweis
    if (!blocked) {
      const npc = NPCs.nearest(curMap.id, player.x, player.y);
      const it = npc ? null : curMap.adjacentInter(ptx, pty);
      player.nearNpc = npc; player.nearInter = it;
      UI.hint(npc ? (npc.rival ? `⚔️ ${npc.name} (Samok) herausfordern` : `💬 Mit ${npc.name} reden`) : (it ? (typeof it.prompt === 'function' ? it.prompt() : it.prompt) : null));
    } else {
      UI.hint(null); player.nearInter = null; player.nearNpc = null;
    }
  }

  function arrivedAtTarget() {
    const ptx = Math.floor(player.x / TILE), pty = Math.floor(player.y / TILE);
    if (player.pendingNpc) {
      const npc = player.pendingNpc; player.pendingNpc = null;
      player.dir = ptx < npc.spot[0] ? 2 : (ptx > npc.spot[0] ? 1 : (pty < npc.spot[1] ? 0 : 3));
      NPCs.talk(npc);
    } else if (player.pendingInter) {
      const it = player.pendingInter; player.pendingInter = null;
      if (it.adj.has(curMap.idx(ptx, pty))) {
        for (const [mx, my] of it.tiles) {
          if (Math.abs(mx - ptx) + Math.abs(my - pty) === 1) {
            player.dir = mx > ptx ? 2 : (mx < ptx ? 1 : (my > pty ? 0 : 3));
            break;
          }
        }
        interact(it);
      }
    }
  }

  // ---------- Render ----------
  function render() {
    ctx.imageSmoothingEnabled = false;
    if (state === 'menu') { drawTowerScene(); return; }
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(0, 0, cv.width, cv.height);
    if (state !== 'play') return;

    const worldW = curMap.W * TILE, worldH = curMap.H * TILE;
    let wob = 0;
    if (Stats.data.schwips > 4) wob = Math.sin(performance.now() / 400) * 2;
    camX = Math.round(clamp(player.x - cv.width / 2 + wob, 0, Math.max(0, worldW - cv.width)));
    camY = Math.round(clamp(player.y - cv.height / 2, 0, Math.max(0, worldH - cv.height)));
    if (worldW < cv.width) camX = -((cv.width - worldW) / 2) | 0;
    if (worldH < cv.height) camY = -((cv.height - worldH) / 2) | 0;

    ctx.save();
    ctx.translate(-camX, -camY);
    ctx.drawImage(curMap.floorCanvas, 0, 0);

    const list = curMap.sprites.slice();
    for (const s of NPCs.spritesFor(curMap.id)) list.push(s);
    if (curMap.id === 'inside') {
      const dg = Events.dogSprite();
      if (dg) list.push(dg);
    }
    list.push({
      base: player.y,
      draw: g => drawCharacter(g, Math.round(player.x) - 8, Math.round(player.y) - 22, player.dir, player.frame, Stats.data.look)
    });
    list.sort((a, b) => a.base - b.base);
    for (const sObj of list) sObj.draw(ctx);

    // Nebenraum: versteckter Schlüssel (glitzert) + Dunkelheit bis betreten
    if (curMap.id === 'inside') {
      const sr = Stats.data.sideRoom;
      if (sr && sr.mode === 'hidden' && !sr.hasKey && sr.keyTile) {
        const kx = sr.keyTile[0] * TILE + 8, ky = sr.keyTile[1] * TILE + 8;
        const tw = (Math.sin(performance.now() / 250) + 1) / 2;
        ctx.globalAlpha = 0.5 + tw * 0.5;
        ctx.fillStyle = '#e8c84f';
        ctx.fillRect(kx - 1, ky - 3, 2, 4); ctx.fillRect(kx - 2, ky + 1, 4, 2);
        ctx.fillStyle = '#fff6c8';
        ctx.fillRect(kx - 3 + (tw * 6 | 0), ky - 4, 1, 1);
        ctx.globalAlpha = 1;
      }
      if (!sr || !sr.entered) {
        const b = World.SIDE_BOUNDS;
        ctx.fillStyle = '#0a0a10';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(120,120,150,.10)';
        ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center';
        ctx.fillText('?', b.x + b.w / 2, b.y + b.h / 2);
      }
    }

    drawParts(ctx);
    ctx.restore();

    // Sanfter Vignette-/Lichtschein für die DS-typische Raumstimmung
    const vg = ctx.createRadialGradient(cv.width / 2, cv.height * 0.42, cv.height * 0.22, cv.width / 2, cv.height * 0.5, cv.height * 0.82);
    vg.addColorStop(0, 'rgba(255,238,196,0.06)');     // warmer Lichtkern
    vg.addColorStop(0.55, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(18,9,4,0.40)');           // abgedunkelte Ränder
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, cv.width, cv.height);

    // Stromausfall – bleibt dunkel, bis die Sicherung im Klo repariert ist
    if (powerOut) {
      const flick = 0.86 + Math.sin(performance.now() / 90) * 0.04;
      ctx.fillStyle = `rgba(4,4,10,${flick})`;
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#ffe9bd';
      ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
      ctx.fillText('⚡ STROMAUSFALL', cv.width / 2, cv.height / 2 - 6);
      ctx.font = 'bold 9px monospace'; ctx.fillStyle = '#cdb';
      ctx.fillText('Sicherung im Klo (🔌) reparieren!', cv.width / 2, cv.height / 2 + 8);
    }
  }

  let lastT = 0, loopAlive = false;
  function loop(t) {
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    try { update(dt); } catch (e) { console.error('update', e); }
    try { render(); } catch (e) { console.error('render', e); }
    requestAnimationFrame(loop);
  }
  function ensureLoop() { if (!loopAlive) { loopAlive = true; lastT = 0; requestAnimationFrame(loop); } }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { lastT = 0; try { render(); } catch (e) { } }
  });

  // ---------- Wasserturm-Startbildschirm (Pixel-Art) ----------
  let towerCv = null;
  function buildTowerScene() {
    const W = 200, H = 150;
    towerCv = document.createElement('canvas'); towerCv.width = W; towerCv.height = H;
    const g = towerCv.getContext('2d');
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#171a2c'); sky.addColorStop(0.6, '#27314a'); sky.addColorStop(1, '#3a4a4a');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    R(158, 18, 16, 16, '#e9ecc8'); R(156, 20, 16, 14, '#e9ecc8');
    g.fillStyle = '#27314a'; g.fillRect(150, 16, 9, 11);
    for (let i = 0; i < 70; i++) {
      const sx = (hash2(i, 5) * W) | 0, sy = (hash2(i, 9) * 95) | 0;
      R(sx, sy, 1, 1, hash2(i, 2) > 0.6 ? '#cfd6f0' : '#7f8cb0');
    }
    R(0, 122, W, H - 122, '#1d2a18');
    R(0, 122, W, 2, '#27381f');
    g.fillStyle = '#2c2f33';
    g.beginPath(); g.moveTo(90, H); g.lineTo(110, H); g.lineTo(104, 124); g.lineTo(96, 124); g.fill();
    function tree(x, base, h) {
      R(x, base - h, 3, h, '#0f1610');
      g.strokeStyle = '#0f1610'; g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + 1, base - h + 6); g.lineTo(x - 8, base - h - 6);
      g.moveTo(x + 2, base - h + 12); g.lineTo(x + 12, base - h - 2);
      g.moveTo(x + 1, base - h + 3); g.lineTo(x + 9, base - h - 10);
      g.moveTo(x + 2, base - h + 16); g.lineTo(x - 6, base - h + 6);
      g.stroke();
    }
    tree(20, 124, 70); tree(178, 124, 78); tree(8, 124, 50);
    const cx = 100, top = 26, base = 126;
    const front = '#8c9a82', left = '#67735d', right = '#7c8972', edge = '#525c49';
    R(cx - 18, top, 36, base - top, front);
    R(cx - 32, top + 3, 14, base - top - 3, left);
    R(cx + 18, top + 3, 14, base - top - 3, right);
    for (let x = cx - 32; x < cx + 32; x += 3) {
      const c = (x % 6 === 0) ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.06)';
      R(x, top + 3, 1, base - top - 3, c);
    }
    for (let y = top + 12; y < base; y += 16) R(cx - 32, y, 64, 1, 'rgba(0,0,0,.18)');
    R(cx - 18, top, 1, base - top, edge); R(cx + 17, top, 1, base - top, edge);
    R(cx - 32, top + 3, 1, base - top - 3, edge); R(cx + 31, top + 3, 1, base - top - 3, edge);
    R(cx - 34, top - 6, 68, 8, '#39424e');
    for (let x = cx - 32; x <= cx + 32; x += 5) R(x, top - 11, 1, 5, '#2c333c');
    R(cx - 34, top - 11, 68, 1, '#2c333c');
    R(cx - 1, top - 24, 2, 14, '#222831');
    R(cx - 5, top - 22, 10, 1, '#222831'); R(cx - 3, top - 18, 6, 1, '#222831');
    R(cx + 9, top - 4, 1, 8, '#222831');
    R(cx + 8, top - 6, 3, 3, '#5a3a2a');
    const winRows = [44, 62, 80, 98];
    winRows.forEach((wy, ri) => {
      [[-12, 0], [4, 0]].forEach(([wx], wi) => {
        const lit = ((ri + wi) % 3 !== 0);
        R(cx + wx, wy, 8, 7, '#cfd8de');
        R(cx + wx + 1, wy + 1, 6, 5, lit ? '#ffd86a' : '#2a3340');
      });
      R(cx - 28, wy + 2, 5, 6, '#cfd8de'); R(cx - 27, wy + 3, 3, 4, (ri % 2 ? '#ffd86a' : '#2a3340'));
      R(cx + 23, wy + 2, 5, 6, '#cfd8de'); R(cx + 24, wy + 3, 3, 4, (ri % 2 ? '#2a3340' : '#ffd86a'));
    });
    R(cx - 16, base - 22, 32, 22, '#7c8972');
    for (let i = 0; i < 12; i++) { R(cx - i * 2, base - 24 + i, 4, 1, '#6e7e88'); R(cx + i * 2, base - 24 + i, 4, 1, '#5d6d77'); }
    R(cx - 3, base - 26, 6, 3, '#7e8e98');
    R(cx - 7, base - 14, 14, 14, '#161b22');
    R(cx - 6, base - 13, 6, 13, '#ffdf9e');
    R(cx + 1, base - 13, 5, 13, '#ffd684');
    g.fillStyle = 'rgba(255,210,120,.18)'; g.fillRect(cx - 18, base - 18, 36, 20);
    const vg = g.createRadialGradient(cx, 70, 40, cx, 80, 150);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  function drawTowerScene() {
    if (!towerCv) buildTowerScene();
    ctx.fillStyle = '#0c0a12'; ctx.fillRect(0, 0, cv.width, cv.height);
    const sc = Math.max(cv.width / towerCv.width, cv.height / towerCv.height);
    const w = towerCv.width * sc, h = towerCv.height * sc;
    ctx.drawImage(towerCv, (cv.width - w) / 2 | 0, (cv.height - h) / 2 | 0, w | 0, h | 0);
  }

  // ---------- Aktionen ----------
  // Gegner für ein Tisch-Minispiel bestimmen (gegner-abhängige Schwierigkeit):
  // bevorzugt der/die Geber:in einer angenommenen Sieg-/Spiel-Quest dieser Kategorie.
  function minigameOpponent(cat) {
    if (!window.NPCs) return null;
    for (const n of NPCs.ROSTER) {
      const st = Stats.data.quests[n.id];
      if (!st || !st.taken) continue;
      const q = NPCs.activeQuest(n);
      if (q && (q.type === 'win' || q.type === 'play') && q.cat === cat) return n;
    }
    return null;
  }
  function oppStrength(npc) {
    if (npc && window.Combat && Combat.strengthOf) return Combat.strengthOf(npc);
    return clamp(2 + Math.floor((Stats.data.night || 1) / 4), 1, 5);   // ohne Gegner: steigt langsam mit den Nächten
  }

  function afterMinigame(catId, res) {
    const d = Stats.data;
    d.plays[catId] = (d.plays[catId] || 0) + 1;
    d.life.plays++;
    if (res.win) {
      d.wins[catId] = (d.wins[catId] || 0) + 1;
      d.nightWins++; d.life.wins++;
    }
    // Rekorde
    let recMsg = '';
    if (res.record && res.record.value > (d.records[res.record.key] || 0)) {
      d.records[res.record.key] = res.record.value;
      recMsg = '\n🏅 NEUER REKORD!';
      confetti(40);
      Sfx.fanfare();
    }
    // Kicker-Turnier-Bonus
    if (catId === 'kicker' && res.win && Events.hasActive('turnier')) {
      Stats.addCoins(5);
      recMsg += '\n🏆 Turnier-Sieg: +5 🪙!';
    }
    const adv = Stats.addTime(res.minutes);
    Stats.addXP(catId, res.xp);
    NPCs.onEvent();
    UI.dialog({ title: 'Ergebnis', text: `${res.text}${recMsg}\n+${res.xp} XP · ${adv} Minuten vergangen.` });
  }

  // Getränke an der Bar (Wasser gibt's am Waschbecken im Klo!)
  const DRINKS = [
    { id: 'tann', n: '🍺 Tannenzäpfle (Helles)', xp: 18, min: 25, sw: 2, kind: 'beer', heal: 22, buff: 'kraft', msgs: ['Zisch... Ahhh!', 'Süffig, das Kleine.'] },
    { id: 'fass', n: '🍺 Helles vom Fass', xp: 18, min: 25, sw: 2, kind: 'beer', heal: 22, buff: 'tough', msgs: ['Frisch gezapft – perfekt.', 'Hopfen und Malz, Prost!'] },
    { id: 'spezi', n: '🥤 Spezi', xp: 9, min: 18, sw: 0, kind: 'soft', stock: 'spezi', heal: 40, buff: 'crit', msgs: ['Cola trifft Orange. Klassiker.', 'Erfrischend!'] },
    { id: 'mate', n: '🧉 Club Mate', xp: 11, min: 18, sw: 0, kind: 'soft', stock: 'mate', boost: true, heal: 18, buff: 'crit', msgs: ['Wach wie ein Uhu jetzt.', 'Bitter, aber wirkt.'] },
    { id: 'ipa', n: '🍺 IPA (heute frisch!)', xp: 28, min: 30, sw: 3.2, kind: 'beer', ipa: true, heal: 26, buff: 'ipa', msgs: ['Wow, diese Zitrusbombe! 🤩', 'Hopfig bis zum Anschlag.'] },
  ];

  function filmriss() {
    const d = Stats.data;
    d.schwips = 4;
    const adv = Stats.addTime(30);
    if (curMap.id !== 'inside') { curMap = World; }
    player.x = 31 * TILE + 8; player.y = 26 * TILE + 8;
    player.path = []; player.pendingInter = null; player.pendingNpc = null;
    UI.dialog({
      title: '🥴 FILMRISS!',
      text: `Schwarz. Einfach schwarz.\n\nDu kommst auf der Toilette wieder zu dir. Dein Kopf brummt, ${adv} Minuten sind weg und niemand will dir erzählen, was du auf dem Tisch gesungen hast.\n\nVielleicht mal ein Wasser am Waschbecken?`
    });
  }

  function drinkMenu() {
    const d = Stats.data;
    const choices = [];
    DRINKS.forEach(dr => {
      if (dr.ipa && !d.ipaNight) return;             // IPA nur an manchen Abenden
      const buffInfo = (dr.buff && window.Combat && Combat.DRINK_BUFFS[dr.buff]) ? Combat.DRINK_BUFFS[dr.buff] : null;
      const extra = `❤️+${dr.heal}` + (buffInfo ? ` · 🍹${buffInfo.name} ${buffInfo.tag}` : '');
      let sub, disabled = false;
      if (dr.stock) {
        const left = d.barStock[dr.stock];
        sub = left > 0 ? `noch ${left} · ${extra}` : 'ausverkauft 😢';
        disabled = left <= 0;
      } else {
        sub = `${dr.ipa ? 'nur heute!' : 'reichlich da'} · ${extra}`;
      }
      choices.push({
        label: dr.n, sub, disabled,
        fn: () => {
          const gain = dr.sw * Math.max(0.1, 1 - 0.09 * d.skills.trinkfest);
          d.schwips = clamp(d.schwips + gain, 0, 10);
          if (dr.kind === 'beer') { d.drinks++; d.life.drinks++; }
          if (dr.stock) d.barStock[dr.stock] = Math.max(0, d.barStock[dr.stock] - 1);
          Sfx.sip();
          Stats.addTime(dr.min);
          Stats.addXP('trinken', dr.xp);
          // Mojo nachladen (bleibt über den Abend) + Buff fürs nächste Duell
          let healed = 0;
          if (dr.heal && window.Combat && Combat.heal) healed = Combat.heal(dr.heal);
          if (dr.buff && window.Combat && Combat.DRINK_BUFFS[dr.buff]) {
            d.drinkBuff = dr.buff; Stats.save();
            const b = Combat.DRINK_BUFFS[dr.buff];
            UI.toast(`🍹 Bonus fürs nächste Duell: ${b.name} ${b.tag}`);
          }
          UI.updateHUD();
          NPCs.onEvent();
          // Bar-Fetch-Quest: Spezi kaufen zählt als "besorgt"
          if (dr.id === 'spezi' && window.NPCs) {
            for (const npc of NPCs.ROSTER) {
              const sq = d.quests[npc.id];
              if (!sq || !sq.taken || sq.got) continue;
              const sq_q = NPCs.activeQuest(npc);
              if (sq_q && sq_q.type === 'fetch' && sq_q.from === 'bar' && sq_q.item === 'Spezi') {
                sq.got = true; Stats.save(); NPCs.evaluate();
              }
            }
          }
          if (dr.kind === 'beer' && d.schwips >= 8.4 && Math.random() < 0.4) { filmriss(); return; }
          let msg = pick(dr.msgs);
          if (healed > 0) msg += `\n\n❤️ +${healed} Mojo aufgeladen.`;
          if (d.schwips > 7.5) msg += '\n\n⚠️ Der Raum dreht sich GEFÄHRLICH... noch einer könnte böse enden. 🥴';
          else if (d.schwips > 6) msg += '\n\nDer Raum dreht sich ein bisschen... 🥴';
          else if (d.schwips > 3) msg += '\n\nDir ist angenehm warm. 😄';
          UI.dialog({ title: '🍺 Bar', text: msg });
        }
      });
    });
    const giftsLeft = (d.giftShop || []).filter(id => !NPCs.ownsGift(id)).length;
    choices.push({ label: `🎁 Geschenke kaufen${giftsLeft ? ` (${giftsLeft})` : ''}`, sub: 'Für deine Freunde – wechselt täglich', keep: true, fn: () => NPCs.openGiftShop() });
    if (window.Combat) choices.push({ label: '🎒 Kampf-Vorrat (Bag)', sub: 'Items für Stimmungs-Duelle', keep: true, fn: () => Combat.barShop() });
    choices.push({ label: 'Doch nichts' });
    UI.dialog({ title: '🍺 Bar', text: 'Was darf\'s sein? (Wasser gibt\'s am Waschbecken im Klo)', choices });
  }

  function sinkWaterAction() {
    const d = Stats.data;
    d.waters++; d.life.waters++;
    d.schwips = Math.max(0, d.schwips - 2);
    const adv = Stats.addTime(8);
    NPCs.onEvent();
    if (window.Achieve) Achieve.check();
    UI.dialog({ title: '💧 Waschbecken', text: `Du trinkst eine Handvoll kühles Wasser direkt aus dem Hahn. Der Kopf wird klarer.\n\n${adv} Minuten vergangen.` });
  }

  // Gesprächs-Themen: %A / %B werden durch anwesende NPC-Namen ersetzt,
  // dazu kommt ein lore-basierter Gossip über jemanden, der gerade da ist.
  const TALKS = {
    '🍻 Über die Runde': [
      'Ihr lästert genüsslich über den Abend. %G',
      '%A erzählt eine Geschichte, %B kann sie nicht glauben. %G',
      'Ein Toast auf alle Anwesenden! %G',
    ],
    '⚽ Fußball': [
      'Hitzige Abseits-Debatte. %A baut die Szene mit Bierdeckeln nach – es bleibt unklar.',
      '%A und %B sind sich einig: früher war mehr Dribbling. %G',
      'Niemand traut sich, das Thema vor Jonny zu vertiefen. %G',
    ],
    '💼 Arbeit & Leben': [
      '%A erzählt vom Meeting, das eine E-Mail hätte sein können. Ihr schweigt betroffen.',
      '%A und %B gründen im Scherz eine Firma: „Tandem GmbH". %G',
      'Ihr philosophiert kurz über den Sinn von allem. %G',
    ],
    '🍿 Klatsch & Tratsch': [
      '%G',
      'Es geht um die Frage, wer nie seinen Becher wegräumt. Alle schauen zu %A. %G',
      '%A flüstert was über den Nebenraum. Du tust ahnungslos. 👀',
    ],
  };

  function talkMenu() {
    UI.dialog({
      title: '💬 Sofa-Ecke', text: 'Du lässt dich aufs Sofa fallen. Worüber wird gequatscht?',
      choices: [
        ...Object.keys(TALKS).map(topic => ({
          label: topic, sub: '~20 XP',
          fn: () => {
            const [a, b] = NPCs.twoNames();
            const line = pick(TALKS[topic])
              .replace('%A', a).replace('%B', b).replace('%G', NPCs.gossip()).trim();
            const xp = 16 + rint(9);
            Stats.data.talks++; Stats.data.life.talks++;
            Stats.addTime(30);
            Stats.addXP('quatschen', xp);
            NPCs.onEvent();
            UI.dialog({ title: topic, text: line });
          }
        })),
        { label: 'Doch lieber Ruhe' },
      ]
    });
  }

  function tvAction() {
    const programs = [
      'Es läuft eine Doku über Faultiere. Sehr meditativ.',
      'Werbung. Nur Werbung. Seit 10 Minuten.',
      'Ein Krimi! Der Gärtner war\'s. Du hast es sofort gewusst.',
      'Sportschau! Alle schauen kurz hin und reden dann doch weiter.',
      'Irgendeine Kochshow. Jetzt hast du Hunger.',
    ];
    const adv = Stats.addTime(15);
    UI.dialog({ title: '📺 Fernseher', text: pick(programs) + `\n\n${adv} Minuten vergangen.` });
  }

  function wcAction() {
    const d = Stats.data;
    Stats.addTime(5);
    if (d.schwips > 1) {
      d.schwips = Math.max(0, d.schwips - (Stats.hasUpgrade('wc') ? 4.5 : 2.5));
      UI.updateHUD(); Stats.save();
      UI.dialog({ title: '🚽 Toilette', text: 'Erleichterung! Der Kopf wird wieder klarer.' });
    } else {
      UI.dialog({ title: '🚽 Toilette', text: 'Du wäschst dir die Hände und bewunderst dich kurz im Spiegel. Sieht gut aus.' });
    }
  }

  // Möbel im Nebenraum öffnen (Inhalt variiert pro Abend: Truhe/Kühlschrank/Vitrine)
  function sideContentAction() {
    const sr = Stats.data.sideRoom;
    if (!sr) return;
    if (!sr.entered) {
      UI.dialog({ title: '🔒 Nebenraum', text: 'Erst musst du durch die Nebenraum-Tür gehen.' });
      return;
    }
    if (!sr.looted) {
      sr.looted = true;
      applySideContent(sr);
      Stats.save();
    } else {
      UI.dialog({ title: '🚪 ' + (sr._title || 'Nebenraum'), text: (sr._desc || 'Schon geplündert.') + '\n\nHier gibt\'s heute nichts mehr zu holen – nächsten Donnerstag wartet was Neues.' });
    }
  }

  function smokeAction() {
    const d = Stats.data;
    d.smokes++; d.life.smokes++;
    const maxBff = NPCs.isBff('max');
    d.schwips = Math.max(0, d.schwips - (maxBff ? 2.5 : 1));
    if (maxBff) Stats.addCoins(1);
    const adv = Stats.addTime(20);
    NPCs.onEvent();
    if (window.Achieve) Achieve.check();
    const msgs = [
      'Du lehnst an der kalten Turmwand und ziehst genüsslich. Die Nacht ist still.',
      'Ein paar Sterne, frische Luft, eine Kippe. Kurze Auszeit vom Trubel.',
      'Von hier siehst du die ganze Stadt schlafen. Ganz schön friedlich.',
    ];
    UI.dialog({ title: '🚬 Raucherpause', text: pick(msgs) + `\n\n${adv} Minuten vergehen.` });
  }

  // ---------- Nebenraum (Inhalt variiert pro Abend) ----------
  // Pokal-Stufen für die Vitrine (Seltenheit -> XP für die Abendwertung)
  const POKALE = {
    bronze: { icon: '🥉', name: 'Bronze-Pokal', xp: 100 },
    silber: { icon: '🥈', name: 'Silber-Pokal', xp: 200 },
    gold: { icon: '🥇', name: 'Gold-Pokal', xp: 350 },
    leg: { icon: '🏆', name: 'Legendärer Pokal', xp: 500 },
  };
  // Würfelt den Nebenraum-Inhalt: Münz-Truhe, Getränke-Kühlschrank oder Pokal-Vitrine
  function rollSideContent() {
    const r = nrand(55);
    if (r < 0.34) return { content: 'chest', coins: 5 + Math.floor(nrand(56) * 6) };   // 5–10 Münzen
    if (r < 0.67) {
      const ids = (window.Combat && Combat.ITEMS) ? Object.keys(Combat.ITEMS) : [];
      const count = 1 + (nrand(57) < 0.5 ? 0 : 1);
      const items = [];
      for (let i = 0; i < count && ids.length; i++) items.push(ids[Math.floor(nrand(58 + i) * ids.length) % ids.length]);
      return { content: 'fridge', items };
    }
    // Pokal-Vitrine: Bronze am häufigsten, Legendär am seltensten
    const pr = nrand(59);
    const tier = pr < 0.50 ? 'bronze' : (pr < 0.78 ? 'silber' : (pr < 0.95 ? 'gold' : 'leg'));
    return { content: 'trophy', tier };
  }

  // sauberer, gut gemischter Per-Abend-Zufall (deterministisch je Donnerstag)
  function nrand(salt) {
    let h = (Stats.data.night * 2654435761 + salt * 40503) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function setupSideRoom() {
    const d = Stats.data;
    const r = nrand(3);
    let mode = r < 0.2 ? 'closed' : (r < 0.6 ? 'quest' : 'hidden');
    // Generalschlüssel-Upgrade oder Madita als beste Freundin -> nie ganz geschlossen
    if (mode === 'closed' && (Stats.hasUpgrade('masterkey') || (window.NPCs && NPCs.isBff('madita')))) {
      mode = nrand(44) < 0.5 ? 'quest' : 'hidden';
    }
    let keyFrom = null, keyTile = null;
    if (mode === 'quest') {
      // Schlüssel-Geber muss heute auch anwesend sein
      const cands = ['jonny', 'erci', 'kili', 'franzi', 'micha'].filter(id => d.attending.includes(id));
      if (cands.length) keyFrom = cands[Math.floor(nrand(33) * cands.length) % cands.length];
      else { mode = 'hidden'; keyTile = randomKeyTile(); }
    } else if (mode === 'hidden') {
      keyTile = randomKeyTile();
    }
    d.sideRoom = Object.assign({ mode, keyFrom, keyTile, hasKey: false, entered: false, looted: false }, rollSideContent());
  }
  function randomKeyTile() {
    for (let i = 0; i < 80; i++) {
      const tx = 18 + rint(21), ty = 2 + rint(20);
      if (!World.isSolid(tx, ty)) return [tx, ty];
    }
    return [25, 12];
  }

  function setupNight() {
    const d = Stats.data;
    if (d.nightSetup !== d.night) {
      d.nightSetup = d.night;
      const stockMul = Stats.hasUpgrade('barstock') ? 2 : 1;
      d.barStock = { spezi: (3 + rint(3)) * stockMul, mate: (3 + rint(3)) * stockMul };
      d.ipaNight = Stats.hasUpgrade('ipatap') ? true : (nrand(71) < 0.35);
      d.attending = NPCs.rollAttendance();  // wer ist heute überhaupt da
      if (window.Story) Story.applyNightStart();   // von Samok abgeworbener Stammgast fehlt heute
      NPCs.rollOfferSlots();               // max 3 NPCs zeigen heute "!"
      d.giftShop = NPCs.rollGiftShop();    // heutiges Geschenk-Angebot an der Bar
      setupSideRoom();
      Stats.save();
      // Hinweis zum Nebenraum
      const sr = d.sideRoom;
      setTimeout(() => {
        if (sr.mode === 'hidden') UI.toast('🔑 Irgendwo im Tandem ist heute ein Schlüssel versteckt...');
        else if (sr.mode !== 'closed') UI.toast('🔑 Jemand hat heute den Schlüssel zum Nebenraum. Wer wohl?');
      }, 1400);
    }
    applySideDoorState();
  }
  function applySideDoorState() {
    const sr = Stats.data.sideRoom;
    if (sr && sr.entered) World.openSideDoor(); else World.closeSideDoor();
  }

  function sideRoomDoor() {
    const sr = Stats.data.sideRoom;
    if (!sr) return;
    if (sr.entered) { World.openSideDoor(); return; }
    if (sr.mode === 'closed') {
      UI.dialog({ title: '🚪 Nebenraum', text: 'Die Tür ist heute fest verriegelt und sogar zugenagelt. Vielleicht nächsten Donnerstag wieder.' });
      return;
    }
    if (!sr.hasKey) {
      const hint = sr.mode === 'hidden'
        ? 'Irgendwo hier im Tandem soll ein Schlüssel versteckt sein – halt die Augen offen. 🔍'
        : 'Jemand hier hat heute den Schlüssel. Vielleicht hilft eine erledigte Quest? 🔑';
      UI.dialog({ title: '🔒 Nebenraum', text: 'Abgeschlossen. Du brauchst den Schlüssel.\n\n' + hint });
      return;
    }
    // Aufschließen & betreten – der Inhalt wird drinnen am Möbel geöffnet
    sr.entered = true;
    Stats.data.secretFound = true;
    World.openSideDoor();
    if (window.Achieve) Achieve.check();
    const noun = sr.content === 'fridge' ? 'ein gut gefüllter Kühlschrank 🧊'
      : sr.content === 'trophy' ? 'eine glänzende Pokalvitrine 🏆'
        : 'eine alte Schatztruhe 📦';
    UI.dialog({ title: '🚪 Nebenraum offen!', text: `Die Tür schwingt auf. Hinten im Raum steht ${noun} – geh hin und schau nach, was drin ist!` });
    Stats.save();
  }

  function applySideContent(sr) {
    if (!sr.content) Object.assign(sr, rollSideContent());   // Alt-Spielstände absichern
    let title, desc, extra = '';
    if (sr.content === 'chest') {
      Stats.addCoins(sr.coins);
      title = '🪙 Schatztruhe'; desc = 'Eine alte Truhe – randvoll mit Münzen!';
      extra = `\n+${sr.coins} 🪙`;
    } else if (sr.content === 'fridge') {
      const names = [];
      (sr.items || []).forEach(id => {
        const it = window.Combat && Combat.ITEMS[id];
        if (it) { Stats.data.bag[id] = (Stats.data.bag[id] || 0) + 1; names.push(`${it.icon} ${it.name}`); }
      });
      Stats.save();
      title = '🧊 Getränke-Kühlschrank'; desc = 'Ein prall gefüllter Kühlschrank – Nachschub für deine Tasche!';
      extra = '\nErhalten: ' + (names.join(', ') || '–');
    } else {  // trophy
      const p = POKALE[sr.tier] || POKALE.bronze;
      Stats.data.nightXP = (Stats.data.nightXP || 0) + p.xp; Stats.save();
      title = '🏆 Pokal-Vitrine'; desc = `In der Vitrine glänzt ein ${p.icon} ${p.name} – den nimmst du natürlich mit!`;
      extra = `\n+${p.xp} Punkte für die Abendwertung ${p.icon}`;
    }
    sr._title = title; sr._desc = desc;
    confetti(sr.content === 'trophy' && sr.tier === 'leg' ? 50 : 20);
    UI.dialog({ title: '🚪 ' + title, text: desc + extra });
  }

  function enterMap(map, spawn) {
    curMap = map;
    player.x = spawn.x; player.y = spawn.y;
    player.path = []; player.pendingInter = null; player.pendingNpc = null;
    player.dir = 0; player.moving = false;
    lastTileX = -1; lastTileY = -1; lastRegion = '';
    NPCs.syncSeen();
    if (map.id === 'outside') UI.toast('🌙 Frische Nachtluft vor dem Turm.');
    else UI.toast('🚪 Zurück im warmen Tandem.');
  }

  function goHomePrompt() {
    UI.dialog({
      title: '🚪 Treppenhaus',
      text: 'Du stehst an der Treppe Richtung Ausgang. Es ist schon nach 2 – schon Feierabend machen und heimgehen?',
      choices: [
        { label: '🏠 Ja, ab nach Hause', fn: () => endNight('home') },
        { label: 'Doch noch bleiben', fn: () => { /* bleibt, lastRegion=stair verhindert Doppel-Trigger */ } },
      ]
    });
  }

  function bikeHome() {
    UI.dialog({
      title: '🚲 Nach Hause?',
      text: 'Willst du den Abend beenden und heimradeln?',
      choices: [
        { label: '🚲 Ja, heimfahren', fn: () => { UI.toast('🚲 Du radelst durch die Nacht nach Hause...'); setTimeout(() => endNight('home'), 500); } },
        { label: 'Doch noch bleiben' },
      ]
    });
  }

  function combatInfo() {
    UI.dialog({
      title: '⚔️ Stimmungs-Duelle – so geht\'s',
      html:
        `<div class="dlg-text">Fordere Leute übers Gesprächs-Menü heraus (⚔️). Statt Lebenspunkten gibt's <b>Mojo</b> – wer zuerst bei 0 ist, gibt auf. Pro Person geht ein Duell <b>einmal pro Abend</b>.</div>` +
        `<div class="q-head">Typen (Schere-Stein-Papier)</div>` +
        `<div class="dlg-text">🍺 Party &gt; 🎯 Reflex &gt; 💬 Charme &gt; 🍺 Party.<br>🕹️ Köpfchen ist neutral, aber zäh (nimmt weniger Schaden).</div>` +
        `<div class="q-head">Im Kampf</div>` +
        `<div class="dlg-text">⚔️ <b>Attacke</b> (max. 4 ausgerüstet) · 🎒 <b>Tasche</b> (Items von der Bar) · 💬 <b>Quatschen</b> (deeskalieren – klappt nicht immer) · 🏃 <b>Abhauen</b>.</div>` +
        `<div class="q-head">Stärker werden</div>` +
        `<div class="dlg-text">• <b>Attacken lernen</b> bei Freunden (mehr ♥ = stärkere Moves).<br>• <b>Skillen</b> am Skill-Sofa: 💪 Schlagkraft, ❤️ Ausdauer, 🧱 Deckung.<br>• <b>Getränke</b> an der Bar geben einen Bonus fürs nächste Duell.<br>• Vor jedem Duell siehst du die <b>Gegnerstärke</b> (1–5 ⭐).</div>` +
        `<div class="q-head">Samok-Bosse</div>` +
        `<div class="dlg-text">Die Rivalen von Samok kann man <b>nicht</b> deeskalieren. <b>Verlierst du, ist der Abend vorbei!</b> Gut vorbereiten lohnt sich.</div>`,
    });
  }

  function interact(it) {
    if (overlayOpen() || UI.isDialogOpen()) return;
    Sfx.unlock();
    switch (it.id) {
      case 'pong': { const opp = minigameOpponent('tischtennis'); Pong.open(res => afterMinigame('tischtennis', res), oppStrength(opp), opp ? opp.name : ''); break; }
      case 'kicker': Kicker.open(res => afterMinigame('kicker', res)); break;
      case 'tetris': Tetris.open(res => afterMinigame('tetris', res)); break;
      case 'darts': Darts.open(res => afterMinigame('darts', res)); break;
      case 'drink': drinkMenu(); break;
      case 'talk': talkMenu(); break;
      case 'skill': UI.skillShop(); break;
      case 'upgrades': Upgrades.shop(); break;
      case 'combatinfo': combatInfo(); break;
      case 'tv': tvAction(); break;
      case 'wc': wcAction(); break;
      case 'sinkwater': sinkWaterAction(); break;
      case 'sidecontent': sideContentAction(); break;
      case 'smoke': smokeAction(); break;
      case 'sideroom': sideRoomDoor(); break;
      case 'fuse': fixFuse(); break;
      case 'bike': bikeHome(); break;
      case 'exit': enterMap(Outside, Outside.spawn); break;
      case 'enter': enterMap(World, World.spawnFromOutside); break;
    }
  }

  function doAction() {
    if (player.nearNpc) NPCs.talk(player.nearNpc);
    else if (player.nearInter) interact(player.nearInter);
  }

  // ---------- Eingaben ----------
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (state !== 'play') return;
    if (overlayOpen()) {
      if (UI.isDialogOpen() && (e.key === 'Escape' || e.key === 'Enter')) UI.closeDialog();
      return;
    }
    keys[e.key] = true;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
    if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') doAction();
  });
  window.addEventListener('keyup', e => { keys[e.key] = false; });

  cv.addEventListener('pointerdown', e => {
    if (state !== 'play' || overlayOpen() || UI.isDialogOpen()) return;
    Sfx.unlock();
    const rect = cv.getBoundingClientRect();
    const wx = (e.clientX - rect.left) * (cv.width / rect.width) + camX;
    const wy = (e.clientY - rect.top) * (cv.height / rect.height) + camY;
    const npc = NPCs.npcAtPixel(curMap.id, wx, wy);
    if (npc) { walkToNpc(npc); return; }
    const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
    const it = curMap.interAt(tx, ty);
    if (it) walkToInter(it);
    else pathToTile(tx, ty);
  });

  document.getElementById('actionBtn').addEventListener('click', doAction);
  document.getElementById('hudStats').addEventListener('click', () => {
    if (state === 'play' && !UI.isDialogOpen()) UI.statsPanel();
  });
  document.getElementById('hudQuests').addEventListener('click', () => {
    if (state === 'play' && !UI.isDialogOpen()) UI.questLog(NPCs.ROSTER);
  });
  document.getElementById('hudChapter').addEventListener('click', () => {
    if (state === 'play' && !UI.isDialogOpen() && window.Story) Story.panel();
  });
  const musicBtn = document.getElementById('hudMusic');
  function updateMusicBtn() { musicBtn.textContent = Music.playing() ? '🎵' : '🔇'; }
  musicBtn.addEventListener('click', () => {
    Sfx.unlock();
    Music.toggle();
    updateMusicBtn();
  });

  // ---------- Plot-Ende mit Abend-Score, Renommee & Monatsziel ----------
  function endNight(reason) {
    if (state === 'ended') return;
    state = 'ended';
    UI.hint(null);
    const d = Stats.data;
    const kicked = reason === 'kicked' || reason === 'bossloss';
    const bossLost = reason === 'bossloss';
    let score = d.nightXP + d.questsDone * 50 + d.nightCoins * 5 + d.nightWins * 30;
    // Punktabzug, wenn der Abend schiefgeht (Jonny wirft raus / Boss-Niederlage)
    let penalty = 0;
    if (kicked) { penalty = Math.round(score * 0.3) + 50; score = Math.max(0, score - penalty); }
    // Rang: höhere Schwellen; bei Rauswurf / Boss-Niederlage höchstens Bronze
    let tier = 'bronze';
    if (!kicked) {
      if (score >= 2500) tier = 'leg';
      else if (score >= 1300) tier = 'gold';
      else if (score >= 600) tier = 'silber';
    }
    const rank = { bronze: '🥉 Bronze-Abend', silber: '🥈 Silber-Abend', gold: '🥇 Gold-Abend', leg: '🌟 LEGENDÄRER ABEND' }[tier];
    const isRecord = score > (d.records.night || 0);
    if (isRecord) d.records.night = score;

    // Abend in die Historie schreiben
    const hc = Stats.cal();
    d.history = d.history || [];
    d.history.push({ night: d.night, score, rank, thu: hc.thu, month: hc.month, year: hc.year });
    if (d.history.length > 300) d.history.shift();

    // Renommee fürs Tandem (deutlich seltener als früher; Boni: Neon-Schild, Streetworker)
    const tiBefore = Stats.tandemInfo().level;
    let renown = { bronze: 5, silber: 10, gold: 15, leg: 25 }[tier];
    if (Stats.hasUpgrade('neon')) renown = Math.round(renown * 1.1);
    if (NPCs.isBff('street')) renown += 2;
    Stats.addRenown(renown);
    const tiAfter = Stats.tandemInfo();
    const leveledUp = tiAfter.level > tiBefore;

    // Monatsziel-Check am 4. Donnerstag
    const cal = Stats.cal();
    let monthResult = null;
    if (cal.thu === 4) {
      const goal = Stats.monthGoal();
      monthResult = { reached: d.monthRenown >= goal, earned: d.monthRenown, goal };
      if (monthResult.reached) { Stats.addCoins(10); Stats.addRenown(5); }
    }
    // Monatsziel verfehlt → Räumungsbescheid, Laden geschlossen → Game Over (Neuanfang)
    const monthFailed = !!(monthResult && !monthResult.reached);

    d.pos = null;
    Stats.save();
    if (window.Achieve) Achieve.check();
    UI.endingScreen(
      { score, rank, isRecord, renown, tandem: tiAfter, leveledUp, monthResult, monthFailed, kicked, penalty, bossLost },
      () => {
        Stats.newNight();
        // Monatswechsel: Monats-Renommee zurücksetzen
        const c = Stats.cal(), key = `${c.year}-${c.month}`;
        if (Stats.data.monthKey !== key) { Stats.data.monthRenown = 0; Stats.data.monthKey = key; Stats.save(); }
        state = 'play'; startPlay(true, true);
      },
      () => { location.reload(); },
      () => { Stats.reset(); location.reload(); }   // Game Over: Spielstand löschen & neu beginnen
    );
  }

  // ---------- Spielstart ----------
  function showIntro() {
    const ti = Stats.tandemInfo();
    const d = Stats.data;
    const goal = Stats.monthGoal();
    const cal = Stats.cal();
    const thursLeft = 4 - cal.thu;   // verbleibende Donnerstage bis zum Monatsende
    const goalLine = d.monthRenown >= goal
      ? `✅ Das Monatsziel (${goal} Renommee) ist diesen Monat schon geschafft – jeder weitere Abend ist Vorsprung.`
      : `🎯 Die Stadt schaut zu: Bis Monatsende brauchst du <b>${goal} Renommee</b> (aktuell ${d.monthRenown}). Noch ${thursLeft === 0 ? 'HEUTE ist der letzte' : thursLeft + ' Donnerstag(e)'} – sonst droht der Räumungsbescheid.`;
    UI.dialog({
      title: `🗓️ Tandem-Donnerstag – 21:00 Uhr`,
      html: `<div class="dlg-text">${Stats.dayLabel()}.</div>` +
        `<div class="dlg-text">Das letzte Wasserturm-Tandem steht auf der Kippe – die Stadt will den Laden dichtmachen. 🏚️ Deine Mission: ihn Donnerstag für Donnerstag <b>zur Legende machen</b>, bevor es zu spät ist.</div>` +
        `<div class="dlg-text">🏛️ Aktuell: Stufe <b>${ti.level}</b> – „${ti.title}". Jede Freundschaft, jede Quest, jeder Sieg bringt <b>Renommee</b> und hebt den Laden.</div>` +
        `<div class="dlg-text">${goalLine}</div>` +
        `<div class="dlg-text">Im Laufe des Abends trudeln die Leute ein – gewinn sie für dich, lern ihre Tricks, pass auf den Schwips auf. Um 03:00 ist Schluss. Auf geht's! 🍻</div>`,
    });
  }

  function startPlay(isNew, freshNight) {
    const d = Stats.data;
    curMap = World;
    if (d.pos && !isNew && !freshNight) { player.x = d.pos.x; player.y = d.pos.y; }
    else { player.x = World.spawn.x; player.y = World.spawn.y; }
    player.dir = 3; player.path = []; player.pendingInter = null; player.pendingNpc = null;
    powerOut = false;
    lastTileX = -1; lastTileY = -1; lastRegion = '';
    state = 'play';
    document.getElementById('hud').classList.remove('hidden');
    setupNight();                          // Bar-Vorrat, IPA-Abend & Nebenraum würfeln
    if (!d.events || !d.events.length) Events.schedule();
    Events.restore();
    NPCs.syncSeen();
    UI.updateHUD();
    if ((Music.wanted() || Stats.hasUpgrade('jukebox')) && !Music.playing()) Music.start();
    updateMusicBtn();
    ensureLoop();
    try { render(); } catch (e) { }
    if (isNew || freshNight || !d.introSeen) {
      d.introSeen = true; Stats.save();
      setTimeout(showIntro, 400);
    } else {
      UI.toast(`Willkommen zurück, ${d.name}!`);
    }
  }

  setInterval(() => {
    if (state === 'play' && Stats.data) { Stats.data.pos = { x: player.x, y: player.y }; Stats.save(); }
  }, 4000);
  window.addEventListener('beforeunload', () => {
    if (state === 'play' && Stats.data) { Stats.data.pos = { x: player.x, y: player.y }; Stats.save(); }
  });

  function init() {
    resize();
    const ovStart = document.getElementById('ovStart');
    const btnC = document.getElementById('btnContinue');
    if (Stats.hasSave()) btnC.classList.remove('hidden');
    ovStart.classList.remove('hidden');

    btnC.onclick = () => {
      Sfx.unlock(); Sfx.click();
      if (Stats.load()) { ovStart.classList.add('hidden'); startPlay(false); }
    };
    document.getElementById('btnNew').onclick = () => {
      Sfx.unlock(); Sfx.click();
      ovStart.classList.add('hidden');
      Creator.open((look, name) => {
        Stats.reset(); Stats.newGame(look, name); startPlay(true);
      });
    };

    ensureLoop();
  }

  init();
  function applyUpgrade(id) {
    if (id === 'jukebox' && !Music.playing()) { Music.start(); updateMusicBtn(); }
    try { render(); } catch (e) { }
  }

  return {
    interact, fxText, confetti, powerOutage, applyUpgrade,
    mapId: () => curMap.id,
    forceRender: render,
    setupNight, sideRoomDoor, endNight,
    player,
    // Startbildschirm-Wasserturm (Pixel-Art) für die Kampf-Bühne wiederverwenden
    towerCanvas: () => { if (!towerCv) buildTowerScene(); return towerCv; },
  };
})();
window.Game = Game;
