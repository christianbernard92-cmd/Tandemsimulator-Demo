// ===== Tandem – Tetris (Arcade-Automat) =====
const Tetris = (() => {
  const ov = document.getElementById('ovTetris');
  const cv = document.getElementById('tetCanvas');
  const g = cv.getContext('2d');
  const nx = document.getElementById('tetNext');
  const ng = nx.getContext('2d');
  const hx = document.getElementById('tetHold');
  const hg = hx.getContext('2d');
  const elScore = document.getElementById('tetScore');
  const elLines = document.getElementById('tetLines');
  const elBest = document.getElementById('tetBest');

  const COLS = 10, ROWS = 20, CELL = 14;
  const SHAPES = {
    I: { c: '#4ad0e8', m: [[0, 1], [1, 1], [2, 1], [3, 1]], size: 4 },
    O: { c: '#ffd24a', m: [[1, 0], [2, 0], [1, 1], [2, 1]], size: 4 },
    T: { c: '#b56ee8', m: [[1, 0], [0, 1], [1, 1], [2, 1]], size: 3 },
    S: { c: '#8fbf4d', m: [[1, 0], [2, 0], [0, 1], [1, 1]], size: 3 },
    Z: { c: '#e85a5a', m: [[0, 0], [1, 0], [1, 1], [2, 1]], size: 3 },
    J: { c: '#5a8ae8', m: [[0, 0], [0, 1], [1, 1], [2, 1]], size: 3 },
    L: { c: '#e8a33d', m: [[2, 0], [0, 1], [1, 1], [2, 1]], size: 3 },
  };
  const KEYS = Object.keys(SHAPES);

  let raf = 0, done = null, s = null, lastT = 0, acc = 0;

  function newPiece(kind) {
    const k = kind || KEYS[rint(KEYS.length)];
    const sh = SHAPES[k];
    return { k, c: sh.c, size: sh.size, cells: sh.m.map(p => [...p]), x: 3, y: -1 };
  }

  function newState() {
    return {
      board: Array.from({ length: ROWS }, () => new Array(COLS).fill(null)),
      cur: newPiece(), next: newPiece(),
      hold: null, canHold: true,
      score: 0, lines: 0, level: 1, maxClear: 0,
      dropMs: 800 + 60 * Stats.data.skills.koepfchen,
      over: false, finished: false,
    };
  }

  function doHold() {
    if (!s.canHold || s.over) return;
    const curKind = s.cur.k;
    if (s.hold) {
      s.cur = newPiece(s.hold);
    } else {
      s.cur = s.next; s.next = newPiece();
      s.cur.x = 3; s.cur.y = -1;
    }
    s.hold = curKind;
    s.canHold = false;
    Sfx.click();
    if (collides(s.cur, 0, 0)) gameOver();
  }

  function collides(p, dx, dy, cells) {
    const cs = cells || p.cells;
    for (const [cx, cy] of cs) {
      const X = p.x + cx + dx, Y = p.y + cy + dy;
      if (X < 0 || X >= COLS || Y >= ROWS) return true;
      if (Y >= 0 && s.board[Y][X]) return true;
    }
    return false;
  }

  function rotate() {
    const p = s.cur;
    if (p.k === 'O') return;
    const rc = p.cells.map(([cx, cy]) => [p.size - 1 - cy, cx]);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collides(p, kick, 0, rc)) { p.cells = rc; p.x += kick; Sfx.click(); return; }
    }
  }

  function move(dx) { if (!collides(s.cur, dx, 0)) s.cur.x += dx; }

  function step() {
    const p = s.cur;
    if (!collides(p, 0, 1)) { p.y++; return true; }
    // einrasten
    for (const [cx, cy] of p.cells) {
      const Y = p.y + cy;
      if (Y < 0) { gameOver(); return false; }
      s.board[Y][p.x + cx] = p.c;
    }
    clearLines();
    s.cur = s.next; s.next = newPiece();
    s.canHold = true;
    if (collides(s.cur, 0, 0)) gameOver();
    return false;
  }

  function hardDrop() {
    while (!s.over && step()) { s.score += 1; }
    Sfx.plop();
  }

  function clearLines() {
    let n = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (s.board[y].every(c => c)) {
        s.board.splice(y, 1);
        s.board.unshift(new Array(COLS).fill(null));
        n++; y++;
      }
    }
    if (n > 0) {
      const pts = [0, 100, 300, 500, 800][n] * s.level;
      s.score += pts;
      s.lines += n;
      s.maxClear = Math.max(s.maxClear, n);
      s.level = 1 + Math.floor(s.lines / 6);
      // Mit JEDER abgebauten Reihe spürbar schneller (geometrisch), bis zum Tempo-Limit
      const base = 800 + 60 * Stats.data.skills.koepfchen;
      s.dropMs = Math.max(90, Math.round(base * Math.pow(0.90, s.lines)));
      if (n >= 4) Sfx.fanfare(); else Sfx.line();
    }
  }

  function gameOver() {
    s.over = true; s.finished = true;
    Sfx.miss();
    setTimeout(() => finish(), 1100);
  }

  function render() {
    g.fillStyle = '#14101e'; g.fillRect(0, 0, cv.width, cv.height);
    // Gitter
    g.fillStyle = '#1e1830';
    for (let x = 1; x < COLS; x++) g.fillRect(x * CELL, 0, 1, ROWS * CELL);
    for (let y = 1; y < ROWS; y++) g.fillRect(0, y * CELL, COLS * CELL, 1);
    const cell = (x, y, c) => {
      g.fillStyle = c;
      g.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
      g.fillStyle = 'rgba(255,255,255,.3)';
      g.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, 3);
    };
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (s.board[y][x]) cell(x, y, s.board[y][x]);
    }
    if (!s.over) {
      // Geist
      let gy = 0;
      while (!collides(s.cur, 0, gy + 1)) gy++;
      g.fillStyle = 'rgba(255,255,255,.12)';
      for (const [cx, cy] of s.cur.cells) {
        if (s.cur.y + cy + gy >= 0) g.fillRect((s.cur.x + cx) * CELL + 1, (s.cur.y + cy + gy) * CELL + 1, CELL - 2, CELL - 2);
      }
      for (const [cx, cy] of s.cur.cells) {
        if (s.cur.y + cy >= 0) cell(s.cur.x + cx, s.cur.y + cy, s.cur.c);
      }
    } else {
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, cv.width, cv.height);
      g.font = 'bold 16px monospace'; g.textAlign = 'center'; g.fillStyle = '#ffe9bd';
      g.fillText('GAME OVER', cv.width / 2, cv.height / 2);
    }
    // Vorschau
    ng.fillStyle = '#14101e'; ng.fillRect(0, 0, nx.width, nx.height);
    const p = s.next, off = p.size === 4 ? 0 : 7;
    for (const [cx, cy] of p.cells) {
      ng.fillStyle = p.c;
      ng.fillRect(off + cx * 14 + 2, 14 + cy * 14 + 2, 11, 11);
    }
    // Hold
    hg.fillStyle = s.canHold ? '#14101e' : '#0d0b14';
    hg.fillRect(0, 0, hx.width, hx.height);
    if (s.hold) {
      const ph = SHAPES[s.hold], offH = ph.size === 4 ? 0 : 7;
      for (const [cx, cy] of ph.m) {
        hg.fillStyle = s.canHold ? ph.c : '#4a4a5a';
        hg.fillRect(offH + cx * 14 + 2, 14 + cy * 14 + 2, 11, 11);
      }
    }
    elScore.textContent = s.score;
    elLines.textContent = s.lines;
    elBest.textContent = Math.max(s.score, Stats.data.records.tetris);
  }

  function loop(t) {
    const dt = Math.min(50, t - lastT || 16);
    lastT = t;
    if (!s.over) {
      acc += dt;
      if (acc > s.dropMs) { acc = 0; step(); }
    }
    render();
    raf = requestAnimationFrame(loop);
  }

  function onKey(e) {
    if (e.key === 'Escape') { finish(); return; }
    if (s.over) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp' || e.key === 'x' || e.key === 'X') { e.preventDefault(); rotate(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (step()) s.score += 1; acc = 0; }
    else if (e.key === ' ') { e.preventDefault(); hardDrop(); }
    else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') { e.preventDefault(); doHold(); }
  }

  function onTouch(e) {
    const b = e.target.closest('button');
    if (!b || s.over) return;
    e.preventDefault();
    const a = b.dataset.t;
    if (a === 'left') move(-1);
    else if (a === 'right') move(1);
    else if (a === 'rot') rotate();
    else if (a === 'down') { if (step()) s.score += 1; acc = 0; }
    else if (a === 'drop') hardDrop();
    else if (a === 'hold') doHold();
  }

  const touchRow = ov.querySelector('.touch-row');

  function open(cb) {
    done = cb;
    s = newState();
    acc = 0; lastT = 0;
    ov.classList.remove('hidden');
    window.addEventListener('keydown', onKey);
    touchRow.addEventListener('pointerdown', onTouch);
    raf = requestAnimationFrame(loop);
  }

  function finish() {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    touchRow.removeEventListener('pointerdown', onTouch);
    ov.classList.add('hidden');
    const xp = Math.round(s.lines * 12 + s.score / 40);
    const text = (s.maxClear >= 4 ? '💥 TETRIS! Vierfach-Abräumer!\n' : '') + (s.finished
      ? `Game Over! ${s.score} Punkte, ${s.lines} Linien.`
      : `Abgebrochen – ${s.score} Punkte, ${s.lines} Linien.`);
    done({ xp, minutes: s.finished ? 45 : 15, text, win: s.lines >= 8, record: { key: 'tetris', value: s.score } });
  }

  document.querySelector('[data-close="tetris"]').onclick = () => finish();
  return { open };
})();
