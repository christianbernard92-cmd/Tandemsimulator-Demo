// ===== Tandem – Außenbereich vor dem Wasserturm-Eingang (Raucherecke, Nacht) =====
const Outside = (() => {
  const W = 30, H = 20;
  const T = { VOID: 0, ASPHALT: 1, GRASS: 2, WALL: 3, STEP: 4 };
  const grid = new Uint8Array(W * H);
  const solid = new Uint8Array(W * H);
  const interMap = new Array(W * H).fill(null);
  const idx = (x, y) => y * W + x;

  const sprites = [];
  const inters = [];
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  function addInter(def) {
    inters.push(def);
    def.tiles.forEach(t => { interMap[idx(t[0], t[1])] = def; });
    return def;
  }

  // ---------- Sprites (animiert über performance.now) ----------
  function drawCanopy(g) {
    // Vordach mittig über der Tür (Türmitte liegt bei ~x=225)
    const cx = 225, y = 1 * TILE;
    R(g, cx - 30, y + 18, 60, 4, '#3a4650');
    // Pultdach in Spitze (symmetrisch um cx)
    for (let i = 0; i < 14; i++) {
      R(g, cx - 2 - i * 2, y + 4 + i, 4, 1, '#6e7e88');
      R(g, cx - 2 + i * 2, y + 4 + i, 4, 1, '#5a6a74');
    }
    R(g, cx - 4, y + 2, 8, 3, '#7e8e98');
    // Stützpfeiler links und rechts der Tür
    R(g, cx - 30, y + 22, 3, 14, '#c8ccd0'); R(g, cx + 27, y + 22, 3, 14, '#c8ccd0');
  }

  function drawDoorGlow(g) {
    // warmes Licht, das aus der Glastür dringt
    const x = 13 * TILE, y = 3 * TILE;
    const a = 0.45 + Math.sin(performance.now() / 900) * 0.05;
    g.fillStyle = `rgba(255,210,120,${a * 0.5})`;
    g.fillRect(x - 6, y + 6, 52, 40);
    R(g, x + 2, y + 6, 14, 26, '#cfe4ee');
    R(g, x + 18, y + 6, 14, 26, '#cfe4ee');
    R(g, x + 2, y + 6, 14, 26, 'rgba(255,220,150,.5)');
    R(g, x + 18, y + 6, 14, 26, 'rgba(255,220,150,.5)');
    R(g, x, y + 4, 34, 2, '#8a949a');
    R(g, x + 16, y + 6, 2, 26, '#8a949a');
  }

  function drawLamp(g) {
    const x = 7 * TILE, y = 4 * TILE;
    R(g, x + 3, y + 4, 2, 24, '#2a2e32');
    R(g, x + 1, y, 6, 5, '#1c2024');
    const a = 0.5 + Math.sin(performance.now() / 700) * 0.06;
    g.fillStyle = `rgba(255,225,150,${a})`;
    g.fillRect(x - 4, y - 3, 14, 13);
    R(g, x + 2, y + 1, 4, 3, '#ffe9a0');
  }

  function drawBin(g) {
    // Aschenbecher-/Mülltonne (Raucherplatz)
    const x = 23 * TILE, y = 5 * TILE;
    R(g, x + 2, y + 2, 12, 13, '#3a4248');
    R(g, x + 2, y + 2, 12, 2, '#4e5860');
    R(g, x + 3, y, 10, 3, '#23282c');
    R(g, x + 4, y + 6, 8, 1, '#23282c');
    // glimmende Kippen
    R(g, x + 5, y - 1, 1, 1, '#e8702a'); R(g, x + 9, y - 1, 1, 1, '#e8a030');
  }

  function drawBike(g) {
    const x = 25 * TILE, y = 10 * TILE;
    R(g, x, y + 6, 1, 1, '#cfcfcf');
    g.strokeStyle = '#d8d8d8'; g.lineWidth = 1;
    g.beginPath(); g.arc(x + 3, y + 8, 4, 0, 7); g.stroke();
    g.beginPath(); g.arc(x + 14, y + 8, 4, 0, 7); g.stroke();
    R(g, x + 3, y + 1, 9, 1, '#d8d8d8');
    R(g, x + 8, y + 1, 1, 7, '#d8d8d8');
    R(g, x + 2, y, 3, 1, '#d8d8d8');
  }

  function drawSmoke(g, sx, sy) {
    const t = performance.now() / 1000;
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.6 + i * 0.25) % 1;
      const yy = sy - p * 22;
      const xx = sx + Math.sin((t + i) * 2) * 3;
      const a = (1 - p) * 0.35;
      g.fillStyle = `rgba(220,220,225,${a})`;
      g.fillRect(xx, yy, 2 + (p * 3 | 0), 2 + (p * 3 | 0));
    }
  }

  function drawTree(g, x, y, h) {
    R(g, x + 3, y, 2, h, '#241a12');
    // kahle Äste (Nacht)
    g.strokeStyle = '#241a12'; g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x + 4, y + 4); g.lineTo(x - 2, y - 4);
    g.moveTo(x + 4, y + 8); g.lineTo(x + 11, y);
    g.moveTo(x + 4, y + 2); g.lineTo(x + 9, y - 5);
    g.stroke();
  }

  // ---------- Boden / Hintergrund vor-rendern ----------
  const floorCv = document.createElement('canvas');
  floorCv.width = W * TILE; floorCv.height = H * TILE;

  function renderFloor() {
    const g = floorCv.getContext('2d');
    // Nachthimmel
    const grd = g.createLinearGradient(0, 0, 0, floorCv.height);
    grd.addColorStop(0, '#10141f'); grd.addColorStop(1, '#1b2230');
    g.fillStyle = grd; g.fillRect(0, 0, floorCv.width, floorCv.height);
    // Sterne
    for (let i = 0; i < 60; i++) {
      const sx = (hash2(i, 7) * floorCv.width) | 0, sy = (hash2(i, 13) * 70) | 0;
      g.fillStyle = hash2(i, 3) > 0.5 ? '#cdd6ef' : '#8090b0';
      g.fillRect(sx, sy, 1, 1);
    }

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = grid[idx(x, y)], px = x * TILE, py = y * TILE;
      if (t === T.ASPHALT) {
        R(g, px, py, 16, 16, (x + y) % 2 ? '#34373d' : '#303339');
        if (hash2(x * 5, y * 3) > 0.9) R(g, px + 6, py + 8, 3, 2, '#3c3f45');
      } else if (t === T.GRASS) {
        R(g, px, py, 16, 16, (x + y) % 2 ? '#2a3a22' : '#26341f');
        if (hash2(x, y * 2) > 0.7) R(g, px + 5, py + 4, 1, 3, '#3a5a2a');
      } else if (t === T.STEP) {
        R(g, px, py, 16, 16, '#9a948a');
        R(g, px, py, 16, 4, '#b6b0a6'); R(g, px, py + 13, 16, 3, '#74706a');
      }
    }

    // Wasserturm-Wandfläche (gewelltes grünes Blech)
    for (let y = 0; y <= 4; y++) for (let x = 4; x <= 25; x++) {
      if (grid[idx(x, y)] !== T.WALL) continue;
      const px = x * TILE, py = y * TILE;
      R(g, px, py, 16, 16, '#7c8772');
      for (let i = 0; i < 16; i += 3) {
        R(g, px + i, py, 1, 16, '#6b7563');
        R(g, px + i + 1, py, 1, 16, '#8a957f');
      }
      // horizontale Plattenfuge
      if (y % 2 === 0) R(g, px, py + 15, 16, 1, '#5a6452');
    }
    // Sockel-Schatten unter der Wand
    R(g, 4 * TILE, 5 * TILE, 22 * TILE, 3, 'rgba(0,0,0,.3)');
  }

  // ---------- Aufbau ----------
  function rect(x0, y0, x1, y1, type) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[idx(x, y)] = type;
  }

  function build() {
    rect(0, 0, W - 1, H - 1, T.VOID);
    rect(3, 5, 26, 16, T.ASPHALT);          // Vorplatz
    rect(1, 5, 2, 18, T.GRASS); rect(27, 5, 28, 18, T.GRASS); // Grünstreifen
    rect(3, 17, 26, 18, T.GRASS);
    rect(4, 0, 25, 4, T.WALL);              // Turmfront
    rect(12, 5, 17, 5, T.STEP);             // Treppe vor dem Eingang

    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === T.VOID || grid[i] === T.WALL) solid[i] = 1;
    }

    // Hintergrund-Deko (im floorCanvas-Hintergrund, hinter dem Spieler)
    sprites.push({ base: -100, draw: g => drawTree(g, 1 * TILE, 6 * TILE, 120) });
    sprites.push({ base: -100, draw: g => drawTree(g, 27 * TILE, 5 * TILE, 130) });
    // Gebäude-Deko
    sprites.push({ base: 5 * TILE, draw: drawCanopy });
    sprites.push({ base: 5 * TILE + 2, draw: drawDoorGlow });
    sprites.push({ base: 5 * TILE + 4, draw: drawLamp });
    sprites.push({ base: 6 * TILE, draw: g => { drawBin(g); drawSmoke(g, 23 * TILE + 8, 5 * TILE - 1); } });
    sprites.push({ base: 11 * TILE, draw: drawBike });

    // Interaktionen
    addInter({ id: 'enter', name: 'Tür', prompt: '🚪 Zurück rein ins Tandem', tiles: [[14, 4], [15, 4]] });
    addInter({ id: 'smoke', name: 'Raucherplatz', prompt: '🚬 Eine rauchen', tiles: [[23, 5], [24, 5]] });
    // Fahrrad: nach Hause fahren (Abend früher beenden)
    solid[idx(25, 10)] = 1;
    addInter({ id: 'bike', name: 'Fahrrad', prompt: '🚲 Nach Hause fahren', tiles: [[25, 10]] });

    inters.forEach(it => {
      const adj = new Set();
      it.tiles.forEach(([tx, ty]) => {
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = tx + dx, ny = ty + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && !solid[idx(nx, ny)]) adj.add(idx(nx, ny));
        });
      });
      it.adj = adj;
    });

    renderFloor();
  }

  function isSolid(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true;
    return solid[idx(tx, ty)] === 1;
  }
  function tileType(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return T.VOID;
    return grid[idx(tx, ty)];
  }
  function interAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return null;
    return interMap[idx(tx, ty)];
  }
  function adjacentInter(tx, ty) {
    const i = idx(tx, ty);
    for (const it of inters) if (it.adj.has(i)) return it;
    return null;
  }

  build();

  return {
    id: 'outside',
    W, H, T, isSolid, tileType, interAt, adjacentInter, inters, sprites,
    secretTiles: [],
    floorCanvas: floorCv,
    spawn: { x: 14 * TILE + 8, y: 6 * TILE + 8 },   // vor der Tür
    idx,
  };
})();
