// ===== Tandem – Raum, Möbel, Kollision, Rendering =====
const World = (() => {
  const T = { VOID: 0, FLOOR: 1, WALL: 2, STAIR: 3, BATH: 4, SECRETF: 5, DOOR: 6, SECRETDOOR: 7 };
  const grid = new Uint8Array(WORLD_W * WORLD_H);
  const solid = new Uint8Array(WORLD_W * WORLD_H);
  const interMap = new Array(WORLD_W * WORLD_H).fill(null);
  const idx = (x, y) => y * WORLD_W + x;

  // Hexagon-Grundriss (Raumplan)
  const POLY = [[14, 1], [33, 1], [45, 16], [33, 31], [14, 31], [2, 16]];

  function insidePoly(px, py) {
    let c = false;
    for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
      const xi = POLY[i][0], yi = POLY[i][1], xj = POLY[j][0], yj = POLY[j][1];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }

  const sprites = [];      // {base, draw} – y-sortiert mit dem Spieler gezeichnet
  const inters = [];       // Interaktionspunkte
  const secretTiles = [];  // (ungenutzt – Nebenraum hat jetzt eine Tür)
  const sideDoorTiles = [[16, 20], [16, 21]];  // Tür zum Nebenraum (unten an der Wand)
  const SIDE_BOUNDS = { x: 0, y: 0, w: 16 * TILE, h: 24 * TILE };  // dunkler Bereich

  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // ---- Möbel-Outline im selben „Sticker"-Stil wie die Figuren ----
  // Zeichnet fn offscreen, stempelt die Silhouette als dunkle 1px-Kontur, dann das Möbel darüber.
  const _objCv = document.createElement('canvas'); _objCv.width = 176; _objCv.height = 208;
  const _objSil = document.createElement('canvas'); _objSil.width = 176; _objSil.height = 208;
  const _objC = _objCv.getContext('2d'); _objC.imageSmoothingEnabled = false;
  const _objSilC = _objSil.getContext('2d'); _objSilC.imageSmoothingEnabled = false;
  const OL_MX = 16, OL_MY = 40;   // Rand links/oben – deckt negative Zeichen-Offsets der Möbel ab
  function outlined(fn, tx, ty) {
    const bx = tx * TILE - OL_MX, by = ty * TILE - OL_MY;
    return g => {
      _objC.clearRect(0, 0, 176, 208);
      _objC.save(); _objC.translate(-bx, -by); fn(_objC); _objC.restore();
      _objSilC.clearRect(0, 0, 176, 208);
      _objSilC.drawImage(_objCv, 0, 0);
      _objSilC.globalCompositeOperation = 'source-in';
      _objSilC.fillStyle = (typeof OUTLINE !== 'undefined') ? OUTLINE : '#23161e';
      _objSilC.fillRect(0, 0, 176, 208);
      _objSilC.globalCompositeOperation = 'source-over';
      g.imageSmoothingEnabled = false;
      g.drawImage(_objSil, bx - 1, by); g.drawImage(_objSil, bx + 1, by);
      g.drawImage(_objSil, bx, by - 1); g.drawImage(_objSil, bx, by + 1);
      g.drawImage(_objCv, bx, by);
    };
  }

  function addInter(def) {
    inters.push(def);
    def.tiles.forEach(t => { interMap[idx(t[0], t[1])] = def; });
    return def;
  }
  function blockTiles(tiles) { tiles.forEach(t => { solid[idx(t[0], t[1])] = 1; }); }
  function rectTiles(x0, y0, w, h) {
    const out = [];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) out.push([x, y]);
    return out;
  }

  // ---------- Möbel-Zeichner ----------
  function sofaH(g, tx, ty, facing, col) {
    const x = tx * TILE, y = ty * TILE, w = 48;
    const d = shade(col, 0.68), l = shade(col, 1.22);
    if (facing === 's') {
      R(g, x, y - 6, w, 10, d);
      R(g, x, y + 4, w, 9, col);
      R(g, x + 4, y + 4, w - 8, 2, l);
      R(g, x, y + 13, w, 3, shade(col, 0.5));
    } else {
      R(g, x, y - 4, w, 12, col);
      R(g, x + 4, y - 4, w - 8, 2, l);
      R(g, x, y + 8, w, 8, d);
    }
    R(g, x, y - 5, 5, 19, d); R(g, x + w - 5, y - 5, 5, 19, d);
    R(g, x, y - 5, 5, 2, col); R(g, x + w - 5, y - 5, 5, 2, col);
  }

  function sofaV(g, tx, ty, hTiles, facing, col) {
    const x = tx * TILE, y = ty * TILE, h = hTiles * TILE;
    const d = shade(col, 0.68), l = shade(col, 1.22);
    R(g, x, y - 4, 16, h + 6, col);
    if (facing === 'e') { R(g, x, y - 4, 6, h + 6, d); R(g, x + 7, y - 3, 8, 2, l); }
    else { R(g, x + 10, y - 4, 6, h + 6, d); R(g, x + 1, y - 3, 8, 2, l); }
    R(g, x, y - 6, 16, 5, d);
    R(g, x, y + h - 2, 16, 5, d);
  }

  function tileTable(g, tx, ty, tw, th) {
    const x = tx * TILE, y = ty * TILE, W = tw * TILE, H = th * TILE;
    R(g, x, y - 3, W, H - 1, '#6e4626');
    const cols = ['#4ab0a8', '#e8843d', '#f2e8d8'];
    for (let j = 0; j < (H - 9) / 5; j++) for (let i = 0; i < (W - 6) / 5; i++) {
      R(g, x + 3 + i * 5, y + j * 5, 4, 4, cols[(i + j) % 3]);
    }
    R(g, x, y + H - 8, W, 4, '#4e3120');
    R(g, x + 1, y + H - 4, 3, 4, '#3a2414'); R(g, x + W - 4, y + H - 4, 3, 4, '#3a2414');
  }

  function drawPingpong(g) {
    const x = 21 * TILE, y = 4 * TILE;
    R(g, x + 6, y + 38, 5, 8, '#4a3424'); R(g, x + 69, y + 38, 5, 8, '#4a3424');
    R(g, x + 2, y + 2, 76, 40, '#1e6b3a');
    R(g, x + 4, y + 4, 72, 36, '#2e8b4f');
    R(g, x + 4, y + 4, 72, 2, '#e8f4ec'); R(g, x + 4, y + 38, 72, 2, '#e8f4ec');
    R(g, x + 4, y + 4, 2, 36, '#e8f4ec'); R(g, x + 74, y + 4, 2, 36, '#e8f4ec');
    R(g, x + 38, y, 4, 46, '#cfcfe0');
    R(g, x + 38, y, 4, 2, '#8c8c96'); R(g, x + 38, y + 44, 4, 2, '#8c8c96');
    R(g, x + 14, y + 12, 6, 6, '#c0392b'); R(g, x + 19, y + 16, 2, 5, '#8a5a2e');
    R(g, x + 58, y + 26, 6, 6, '#2b3a8c'); R(g, x + 57, y + 24, 2, 5, '#8a5a2e');
    R(g, x + 33, y + 13, 3, 3, '#ffffff');
  }

  function drawBar(g) {
    const x = 30 * TILE, y = 3 * TILE;
    R(g, x, y, 32, 104, '#9c6a36');
    R(g, x + 2, y + 2, 15, 100, '#c9954f');
    for (let i = 0; i < 6; i++) R(g, x + 2, y + 12 + i * 16, 15, 1, '#b3824a');
    R(g, x, y + 104, 32, 8, '#6e4626');
    R(g, x + 19, y + 3, 11, 98, '#7a5230');
    const bcols = ['#3f9e4d', '#b5482a', '#e6c84f', '#4a72c4', '#c44ab0', '#4ab0a8'];
    for (let j = 0; j < 6; j++) {
      const bx = x + 21 + (j % 2) * 5, by = y + 8 + j * 15;
      R(g, bx, by, 3, 8, bcols[j]);
      R(g, bx + 1, by - 3, 1, 3, shade(bcols[j], 0.7));
    }
    R(g, x + 4, y + 46, 4, 9, '#d8d8e0'); R(g, x + 3, y + 43, 6, 4, '#8c8c96');
    R(g, x + 9, y + 64, 5, 6, '#e8a33d'); R(g, x + 9, y + 62, 5, 2, '#ffffff');
    R(g, x + 9, y + 24, 5, 6, '#e8a33d'); R(g, x + 9, y + 22, 5, 2, '#ffffff');
  }

  function drawTV(g) {
    const x = 34 * TILE, y = 9 * TILE;
    R(g, x + 2, y + 6, 60, 9, '#5a3a24');
    R(g, x + 2, y + 13, 60, 3, '#3e2818');
    R(g, x + 5, y - 12, 54, 18, '#1c1c22');
    R(g, x + 8, y - 9, 48, 12, '#2f6fae');
    R(g, x + 10, y - 7, 14, 3, '#7ec0ee'); R(g, x + 30, y - 4, 18, 2, '#9ad4f5');
    R(g, x + 12, y - 2, 8, 2, '#1c5a8e');
    R(g, x + 30, y + 6, 4, 2, '#101014');
  }

  function drawKicker(g) {
    const x = 23 * TILE, y = 16 * TILE;
    R(g, x + 4, y + 22, 4, 10, '#33262a'); R(g, x + 40, y + 22, 4, 10, '#33262a');
    R(g, x, y - 4, 48, 28, '#8a3018');
    R(g, x + 4, y, 40, 20, '#2e8b4f');
    R(g, x + 23, y, 2, 20, '#e8f4ec');
    R(g, x + 21, y + 8, 6, 4, '#e8f4ec'); R(g, x + 22, y + 9, 4, 2, '#2e8b4f');
    for (const sx of [9, 17, 29, 37]) {
      R(g, x + sx, y - 7, 2, 30, '#b8b8c0');
      R(g, x + sx - 1, y - 9, 4, 3, '#2a2a30');
      const mc = sx < 24 ? '#c0392b' : '#2b3a8c';
      R(g, x + sx - 1, y + 4, 4, 5, mc); R(g, x + sx - 1, y + 13, 4, 5, mc);
    }
    R(g, x + 26, y + 10, 3, 3, '#ffffff');
    R(g, x, y + 20, 48, 6, '#6e2410');
  }

  function drawArcade(g) {
    const x = 19 * TILE, y = 16 * TILE;
    R(g, x, y - 26, 2, 54, '#241838'); R(g, x + 30, y - 26, 2, 54, '#241838');
    R(g, x + 2, y - 26, 28, 54, '#3a2850');
    R(g, x + 2, y - 26, 28, 7, '#c0392b');
    const mcols = ['#4ad0e8', '#ffd24a', '#8fbf4d', '#e87a4a'];
    for (let i = 0; i < 4; i++) R(g, x + 6 + i * 6, y - 24, 4, 3, mcols[i]);
    R(g, x + 5, y - 17, 22, 15, '#0d0d18');
    R(g, x + 7, y - 6, 4, 2, '#4ad0e8'); R(g, x + 11, y - 6, 2, 2, '#4ad0e8');
    R(g, x + 15, y - 4, 6, 2, '#ffd24a'); R(g, x + 21, y - 6, 2, 4, '#8fbf4d');
    R(g, x + 13, y - 12, 4, 4, '#e84a8a');
    R(g, x + 4, y - 1, 24, 7, '#5a4878');
    R(g, x + 9, y + 1, 2, 4, '#1c1c22'); R(g, x + 8, y - 2, 4, 4, '#e83a3a');
    R(g, x + 18, y + 2, 4, 3, '#ffd24a'); R(g, x + 23, y + 2, 4, 3, '#4a90e8');
    R(g, x + 2, y + 22, 28, 6, '#241838');
  }

  function drawToilet(g) {
    const x = 32 * TILE, y = 27 * TILE;
    R(g, x + 3, y, 10, 8, '#e8eef2'); R(g, x + 4, y + 1, 8, 2, '#c8d4da');
    R(g, x + 13, y + 2, 2, 3, '#9aa8b0');
    R(g, x + 5, y + 8, 6, 3, '#d8e2e8');
    R(g, x + 2, y + 11, 12, 13, '#f2f6f8');
    R(g, x + 4, y + 13, 8, 8, '#aac4d0');
    R(g, x + 6, y + 15, 4, 4, '#7e9eae');
  }

  function drawSink(g) {
    const x = 30 * TILE, y = 25 * TILE;
    R(g, x + 2, y + 4, 12, 9, '#e8eef2');
    R(g, x + 4, y + 6, 8, 5, '#aac4d0');
    R(g, x + 7, y, 2, 5, '#9aa8b0'); R(g, x + 6, y, 4, 2, '#9aa8b0');
  }

  function sideRoomData() {
    return (typeof Stats !== 'undefined' && Stats.data) ? Stats.data.sideRoom : null;
  }

  function drawChest(g) {
    const x = 8 * TILE, y = 14 * TILE;
    const looted = (() => { const sr = sideRoomData(); return sr && sr.looted; })();
    R(g, x + 1, y + 3, 14, 11, '#8a5a2e');
    R(g, x + 1, y + 3, 14, 4, '#a8743c');
    R(g, x + 1, y + 7, 14, 1, '#5b3322');
    R(g, x + 3, y + 3, 2, 11, '#5b3322'); R(g, x + 11, y + 3, 2, 11, '#5b3322');
    if (looted) {
      // geöffneter, leerer Deckel hochgeklappt
      R(g, x + 1, y, 14, 3, '#7a4e28'); R(g, x + 1, y, 14, 1, '#9a6634');
      R(g, x + 3, y + 8, 8, 4, '#3a2414');   // leerer dunkler Innenraum
    } else {
      R(g, x + 6, y + 6, 4, 5, '#e8c84f'); R(g, x + 7, y + 8, 2, 2, '#a8862c');
    }
  }

  // ---- Nebenraum-Inhalt: variiert pro Abend (Truhe / Kühlschrank / Pokalvitrine) ----
  function drawFridge(g) {
    const x = 8 * TILE, y = 14 * TILE;
    const looted = (() => { const sr = sideRoomData(); return sr && sr.looted; })();
    R(g, x + 2, y, 12, 15, '#dce2e8');          // weißer Korpus
    R(g, x + 2, y, 12, 2, '#eef3f6');            // Glanz oben
    R(g, x + 12, y, 2, 15, '#bcc4cc');           // Schattenkante rechts
    R(g, x + 2, y + 6, 12, 1, '#9aa4ac');        // Fuge zwischen den Türen
    R(g, x + 4, y + 2, 1, 3, '#7a848c');         // Griff oben
    R(g, x + 4, y + 8, 1, 4, '#7a848c');         // Griff unten
    if (looted) {
      R(g, x + 5, y + 1, 9, 13, '#2b333a');      // offene Tür → dunkler Innenraum
      R(g, x + 7, y + 3, 5, 2, '#bfe8ff');       // beleuchtete Regale
      R(g, x + 7, y + 8, 5, 2, '#bfe8ff');
    }
  }

  function drawTrophy(g) {
    const x = 8 * TILE, y = 14 * TILE;
    const sr = sideRoomData();
    const tier = (sr && sr.tier) || 'bronze';
    const cup = tier === 'leg' ? '#ffe066' : tier === 'gold' ? '#e8c84f' : tier === 'silber' ? '#cfd6dd' : '#c8843c';
    const looted = sr && sr.looted;
    R(g, x + 1, y, 14, 15, '#6e4626');           // Holz-Vitrine
    R(g, x + 2, y + 1, 12, 13, '#b9d6e2');       // Glasfront
    R(g, x + 3, y + 1, 2, 13, '#d8edf5');        // Glas-Glanz
    R(g, x + 8, y + 1, 1, 13, '#8fb3c4');        // Mittelsteg
    if (looted) {
      R(g, x + 5, y + 10, 6, 1, '#5a3c22');      // leeres Podest
    } else {
      R(g, x + 6, y + 3, 4, 3, cup);             // Kelch
      R(g, x + 5, y + 3, 1, 2, cup); R(g, x + 10, y + 3, 1, 2, cup);  // Henkel
      R(g, x + 7, y + 6, 2, 3, cup);             // Stiel
      R(g, x + 6, y + 9, 4, 1, shade(cup, 0.7)); // Fuß
      R(g, x + 7, y + 4, 1, 1, '#ffffff');       // Glanzpunkt
    }
  }

  // Wählt das Möbel im Nebenraum anhand des heutigen Inhalts
  function drawSideContent(g) {
    const sr = sideRoomData();
    const c = sr ? sr.content : 'chest';
    if (c === 'fridge') drawFridge(g);
    else if (c === 'trophy') drawTrophy(g);
    else drawChest(g);
  }

  // Dynamischer Interaktions-Hinweis (passt zum heutigen Möbel/Zustand)
  function sideContentPrompt() {
    const sr = sideRoomData();
    if (!sr) return '📦 Truhe öffnen';
    if (sr.looted) return '🔍 Nochmal nachsehen';
    if (sr.content === 'fridge') return '🧊 Kühlschrank öffnen';
    if (sr.content === 'trophy') return '🏆 Vitrine öffnen';
    return '📦 Truhe öffnen';
  }

  function drawPlant(g, tx, ty) {
    const x = tx * TILE, y = ty * TILE;
    R(g, x + 5, y + 9, 6, 7, '#b5552a'); R(g, x + 5, y + 9, 6, 2, '#d9743c');
    R(g, x + 3, y + 1, 10, 7, '#3f9e4d');
    R(g, x + 5, y - 3, 6, 5, '#4db05c');
    R(g, x + 1, y + 4, 4, 4, '#2e7a3a'); R(g, x + 11, y + 4, 4, 4, '#2e7a3a');
  }

  function drawStool(g, tx, ty) {
    const x = tx * TILE, y = ty * TILE;
    R(g, x + 5, y + 11, 2, 4, '#6e4626'); R(g, x + 9, y + 11, 2, 4, '#6e4626');
    R(g, x + 3, y + 3, 10, 9, '#a06a32');
    R(g, x + 4, y + 4, 8, 5, '#c9954f');
  }

  function drawDartboard(g) { // hängt an der Nordwand
    const cx = 27 * TILE + 8, cy = 1 * TILE + 9;
    const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); };
    ring(7.5, '#1c1c22');
    ring(6.5, '#e8e4d8');
    ring(5, '#b5482a');
    ring(3.5, '#e8e4d8');
    ring(2, '#2e8b4f');
    ring(1, '#e8c84f');
    g.fillStyle = '#1c1c22';
    g.fillRect(cx - 7, cy - 1, 2, 1); g.fillRect(cx + 5, cy - 1, 2, 1);
    g.fillRect(cx - 1, cy - 7, 1, 2); g.fillRect(cx - 1, cy + 5, 1, 2);
  }

  function drawExitDoor(g) { // Tür am Fuß des Treppenhauses -> nach draußen
    const x = 19 * TILE, y = 30 * TILE;
    R(g, x - 1, y - 6, 34, 22, '#3a2414');
    R(g, x + 2, y - 4, 28, 18, '#241712');     // dunkler Türrahmen
    R(g, x + 5, y - 2, 22, 16, '#161b22');     // Nacht draußen
    // ein paar Sterne / Laternenlicht
    R(g, x + 9, y + 1, 1, 1, '#9ab0d0'); R(g, x + 20, y - 1, 1, 1, '#9ab0d0');
    R(g, x + 24, y + 4, 1, 1, '#e8c060');
    R(g, x + 13, y + 3, 6, 9, '#2a3340');       // angedeutete Türöffnung
    // grünes EXIT-Schild
    R(g, x + 11, y - 5, 10, 4, '#2e7a3a');
    R(g, x + 12, y - 4, 1, 2, '#c8f0d0'); R(g, x + 14, y - 4, 1, 2, '#c8f0d0');
    R(g, x + 16, y - 4, 1, 2, '#c8f0d0'); R(g, x + 18, y - 4, 1, 2, '#c8f0d0');
  }

  function drawSideDoor(g) { // Tür zum Nebenraum (unten an der x=16-Wand)
    const x = 16 * TILE, y = 20 * TILE;
    const sr = (typeof Stats !== 'undefined' && Stats.data) ? Stats.data.sideRoom : null;
    const open = sr && sr.entered;
    R(g, x - 1, y - 7, 6, 39, '#3a2414');           // Rahmen
    R(g, x, y - 6, 16, 38, open ? '#181420' : '#5a3a24');
    if (open) {
      R(g, x + 2, y - 4, 12, 34, '#221d2c');        // dunkler Durchgang
      R(g, x + 2, y - 4, 2, 34, '#332b40');
    } else {
      R(g, x + 2, y - 4, 12, 34, '#6e4626');        // Holztür
      R(g, x + 2, y - 4, 12, 2, '#8a5a2e');
      R(g, x + 3, y + 7, 10, 1, '#4a2e1c'); R(g, x + 3, y + 19, 10, 1, '#4a2e1c');
      R(g, x + 10, y + 11, 2, 4, '#e8c84f');        // Schloss
      if (sr && sr.mode === 'closed') {              // heute zugenagelt
        R(g, x, y + 2, 16, 3, '#7a5230'); R(g, x, y + 16, 16, 3, '#7a5230');
      }
    }
  }

  function drawFuseBox(g) { // Sicherungskasten im Klo (an der Wand, blockiert den Durchgang nicht)
    const x = 34 * TILE, y = 27 * TILE;
    R(g, x + 2, y + 1, 11, 13, '#9aa0a6');
    R(g, x + 3, y + 2, 9, 11, '#6e747a');
    R(g, x + 4, y + 3, 7, 1, '#cfd4d8');
    // kleine Schalter
    R(g, x + 4, y + 5, 2, 2, '#e8c84f'); R(g, x + 7, y + 5, 2, 2, '#e8c84f');
    R(g, x + 4, y + 8, 2, 2, '#c0392b'); R(g, x + 7, y + 8, 2, 2, '#8fbf4d');
    R(g, x + 10, y + 6, 1, 4, '#3a3f44');
  }

  function drawPinboard(g) { // Bauplan-/Anschlagbrett (Tandem-Ausbau)
    const x = 22 * TILE, y = 1 * TILE;
    R(g, x, y + 2, 16, 13, '#7a5230');
    R(g, x + 1, y + 3, 14, 11, '#caa46a');
    R(g, x + 2, y + 4, 5, 4, '#f2e8d0'); R(g, x + 9, y + 4, 4, 5, '#dfe8f0');
    R(g, x + 3, y + 10, 7, 3, '#e8d2a0');
    R(g, x + 4, y + 5, 1, 1, '#c0392b'); R(g, x + 11, y + 5, 1, 1, '#2e8b4f');
    R(g, x + 6, y + 1, 1, 2, '#5b3322');
  }

  function drawCombatSign(g) { // Aushang „Kampfsystem" an der Nordwand (links neben der Ausbau-Tafel)
    const x = 20 * TILE, y = 1 * TILE;
    R(g, x, y + 2, 16, 13, '#3a2418');            // dunkler Rahmen
    R(g, x + 1, y + 3, 14, 11, '#ece0c2');        // helles Papier
    R(g, x + 2, y + 4, 7, 2, '#b5482a');          // rote Überschrift
    R(g, x + 2, y + 7, 11, 1, '#7a6648');         // Textzeilen
    R(g, x + 2, y + 9, 9, 1, '#7a6648');
    R(g, x + 2, y + 11, 10, 1, '#7a6648');
    R(g, x + 10, y + 9, 4, 5, '#c0392b');         // ⚔-Emblem
    R(g, x + 11, y + 10, 2, 3, '#e8c84f');
  }

  function drawLights(g) { // Lichterketten (Upgrade) – zentral über dem Spielfeld
    if (!(typeof Stats !== 'undefined' && Stats.data && Stats.data.upgrades.includes('lights'))) return;
    const cols = ['#ffd24a', '#e8843d', '#4ab0a8', '#c44a6e', '#8fbf4d'];
    const x0 = 16 * TILE, x1 = 33 * TILE, y0 = 2 * TILE + 2;
    const n = 22;
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const tt = i / n, x = x0 + (x1 - x0) * tt, y = y0 + Math.sin(tt * Math.PI) * 16;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    for (let i = 0; i <= n; i++) {
      const tt = i / n, x = x0 + (x1 - x0) * tt;
      const y = y0 + Math.sin(tt * Math.PI) * 16 + Math.sin(performance.now() / 500 + i) * 0.6;
      g.fillStyle = cols[i % cols.length];
      g.fillRect(x - 1, y + 1, 3, 3);
      g.fillStyle = 'rgba(255,240,180,.5)'; g.fillRect(x, y + 1, 1, 1);
    }
  }

  function drawNeon(g) { // Neon-Schild "TANDEM" (Upgrade)
    if (!(typeof Stats !== 'undefined' && Stats.data && Stats.data.upgrades.includes('neon'))) return;
    const x = 20 * TILE, y = 2 * TILE;
    const on = (Math.sin(performance.now() / 500) > -0.7);
    R(g, x - 2, y - 2, 60, 14, '#1a1420');
    g.fillStyle = on ? '#ff5ea8' : '#5a2a44';
    g.font = 'bold 11px monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText('TANDEM', x + 3, y);
    if (on) { g.fillStyle = 'rgba(255,94,168,.25)'; g.fillRect(x - 2, y - 2, 60, 14); }
    g.textBaseline = 'alphabetic';
  }

  function drawWallTile(g, x, y) {
    const px = x * TILE, py = y * TILE;
    const below = (y + 1 < WORLD_H) ? grid[idx(x, y + 1)] : T.VOID;
    const faceVisible = below !== T.WALL && below !== T.VOID;
    if (faceVisible) {
      R(g, px, py, 16, 16, '#8a6650');
      R(g, px, py, 16, 3, '#a67f63');
      R(g, px, py + 15, 16, 1, '#6b4a38');                  // weiche Sockelkante
      g.fillStyle = '#6e4d3a';
      for (let r = 0; r < 3; r++) {
        g.fillRect(px, py + 5 + r * 4, 16, 1);
        const off = (r % 2) ? 4 : 10;
        g.fillRect(px + off, py + 2 + r * 4, 1, 3);
      }
    } else {
      R(g, px, py, 16, 16, '#44321f');
      R(g, px + 1, py + 1, 14, 14, '#55402d');
      R(g, px + 1, py + 1, 14, 2, '#674c36');
    }
  }

  // ---------- Boden vor-rendern ----------
  const floorCv = document.createElement('canvas');
  floorCv.width = WORLD_W * TILE; floorCv.height = WORLD_H * TILE;

  function renderFloor() {
    const g = floorCv.getContext('2d');
    R(g, 0, 0, floorCv.width, floorCv.height, '#140c07');
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      const t = grid[idx(x, y)], px = x * TILE, py = y * TILE;
      if (t === T.FLOOR || t === T.SECRETDOOR) {
        R(g, px, py, 16, 16, hash2(x, y) < 0.5 ? '#d3b588' : '#cbac7d');
        R(g, px, py + 15, 16, 1, '#b89668');
        R(g, px + (y % 2 ? 4 : 11), py, 1, 16, '#b89668');
        if (hash2(x * 3, y * 7) > 0.93) R(g, px + 6, py + 7, 2, 2, '#ab895d');
      } else if (t === T.SECRETF) {
        R(g, px, py, 16, 16, hash2(x, y) < 0.5 ? '#8b7d9c' : '#82748f');
        R(g, px, py + 15, 16, 1, '#6e6280'); R(g, px + 15, py, 1, 16, '#6e6280');
      } else if (t === T.STAIR) {
        R(g, px, py, 16, 16, '#9a948a');
        R(g, px, py, 16, 5, '#b6b0a6');
        R(g, px, py + 14, 16, 2, '#736d63');
      } else if (t === T.BATH) {
        R(g, px, py, 16, 16, (x + y) % 2 ? '#cdd6da' : '#b4c2c8');
        R(g, px, py + 15, 16, 1, '#9aa8b0'); R(g, px + 15, py, 1, 16, '#9aa8b0');
      } else if (t === T.DOOR) {
        R(g, px, py, 16, 16, '#d9a45b');
        R(g, px + 1, py + 1, 14, 14, '#c08850');
        R(g, px + 2, py + 4, 12, 1, '#a06a3a'); R(g, px + 2, py + 10, 12, 1, '#a06a3a');
      }
    }
    // Teppich unter der Sofa-Ecke
    const rx = 33 * TILE - 6, ry = 11 * TILE - 4, rw = 7 * TILE + 12, rh = 6 * TILE + 8;
    R(g, rx, ry, rw, rh, '#a8323a');
    R(g, rx, ry, rw, 3, '#d9b04a'); R(g, rx, ry + rh - 3, rw, 3, '#d9b04a');
    R(g, rx, ry, 3, rh, '#d9b04a'); R(g, rx + rw - 3, ry, 3, rh, '#d9b04a');
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++)
      R(g, rx + 12 + i * 18, ry + 12 + j * 18, 3, 3, '#7e1f26');
    // Wand-Schatten auf den Boden
    for (let y = 1; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      const t = grid[idx(x, y)];
      if (t !== T.VOID && t !== T.WALL && grid[idx(x, y - 1)] === T.WALL) {
        g.fillStyle = 'rgba(0,0,0,.18)';
        g.fillRect(x * TILE, y * TILE, 16, 5);
      }
    }
  }

  // ---------- Aufbau ----------
  function build() {
    // Grundfläche
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      if (insidePoly(x + 0.5, y + 0.5)) grid[idx(x, y)] = T.FLOOR;
    }
    // Außenwand-Ring
    const ring = [];
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      if (grid[idx(x, y)] !== T.FLOOR) continue;
      let edge = false;
      for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= WORLD_W || ny >= WORLD_H || grid[idx(nx, ny)] === T.VOID) { edge = true; break; }
      }
      if (edge) ring.push([x, y]);
    }
    ring.forEach(t => { grid[idx(t[0], t[1])] = T.WALL; });

    // Innenwand zum Nebenraum (x=16): durchgehende Wand
    for (let y = 2; y <= 23; y++) {
      if (grid[idx(16, y)] !== T.FLOOR) continue;
      grid[idx(16, y)] = T.WALL;
    }
    // Türöffnung weiter unten – bleibt Boden, wird aber als (verschlossene) Tür blockiert
    sideDoorTiles.forEach(([dx, dy]) => { grid[idx(dx, dy)] = T.FLOOR; });
    // Innenwand: unterer Trakt (y=24) mit Türen zu Treppenhaus & Toilette
    for (let x = 0; x < WORLD_W; x++) {
      if (grid[idx(x, 24)] !== T.FLOOR) continue;
      grid[idx(x, 24)] = (x === 19 || x === 20 || x === 34 || x === 35) ? T.DOOR : T.WALL;
    }
    // Trennwand Treppenhaus / Toilette
    for (let y = 25; y <= 30; y++) {
      if (grid[idx(28, y)] === T.FLOOR) grid[idx(28, y)] = T.WALL;
    }
    // Bereichstypen
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      if (grid[idx(x, y)] !== T.FLOOR) continue;
      if (x < 16 && y < 24) grid[idx(x, y)] = T.SECRETF;
      else if (y >= 25 && x < 28) grid[idx(x, y)] = T.STAIR;
      else if (y >= 25 && x > 28) grid[idx(x, y)] = T.BATH;
    }
    // Kollision: Wände & Leere
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === T.VOID || grid[i] === T.WALL) solid[i] = 1;
    }
    // Nebenraum-Tür ist anfangs verschlossen (solide)
    sideDoorTiles.forEach(([x, y]) => { solid[idx(x, y)] = 1; });

    // Wand-Sprites (y-sortiert, damit der Spieler dahinter verschwinden kann)
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      if (grid[idx(x, y)] === T.WALL) {
        const wx = x, wy = y;
        sprites.push({ base: (wy + 1) * TILE, draw: g => drawWallTile(g, wx, wy) });
      }
    }

    // ---- Möbel & Interaktionen ----
    let tiles;

    tiles = rectTiles(21, 4, 5, 3);
    blockTiles(tiles);
    addInter({ id: 'pong', name: 'Tischtennisplatte', prompt: '🏓 Tischtennis spielen', tiles });
    sprites.push({ base: 7 * TILE, draw: outlined(drawPingpong, 21, 4) });

    tiles = rectTiles(30, 3, 2, 7);
    blockTiles(tiles);
    addInter({ id: 'drink', name: 'Bar', prompt: '🍺 An der Bar trinken', tiles });
    sprites.push({ base: 10 * TILE, draw: outlined(drawBar, 30, 3) });
    [[29, 4], [29, 6], [29, 8]].forEach(([sx, sy]) => {
      blockTiles([[sx, sy]]);
      sprites.push({ base: (sy + 1) * TILE, draw: g => drawStool(g, sx, sy) });
    });

    tiles = rectTiles(34, 9, 4, 1);
    blockTiles(tiles);
    addInter({ id: 'tv', name: 'Fernseher', prompt: '📺 Fernsehen', tiles });
    sprites.push({ base: 10 * TILE, draw: outlined(drawTV, 34, 9) });

    // Sofa-Ecke (4 Sofas + Fliesentisch)
    const talkTiles = [
      ...rectTiles(35, 11, 3, 1), ...rectTiles(35, 16, 3, 1),
      ...rectTiles(33, 13, 1, 2), ...rectTiles(39, 13, 1, 2),
      ...rectTiles(35, 13, 3, 2),
    ];
    blockTiles(talkTiles);
    addInter({ id: 'talk', name: 'Sofa-Ecke', prompt: '💬 Quatschen', tiles: talkTiles });
    sprites.push({ base: 12 * TILE, draw: outlined(g => sofaH(g, 35, 11, 's', '#b5482a'), 35, 11) });
    sprites.push({ base: 17 * TILE, draw: outlined(g => sofaH(g, 35, 16, 'n', '#b5482a'), 35, 16) });
    sprites.push({ base: 15 * TILE, draw: outlined(g => sofaV(g, 33, 13, 2, 'e', '#b5482a'), 33, 13) });
    sprites.push({ base: 15 * TILE, draw: outlined(g => sofaV(g, 39, 13, 2, 'w', '#b5482a'), 39, 13) });
    sprites.push({ base: 15 * TILE, draw: outlined(g => tileTable(g, 35, 13, 3, 2), 35, 13) });

    // L-Sofa (Skillen)
    const skillTiles = [...rectTiles(19, 10, 1, 4), ...rectTiles(20, 10, 3, 1), ...rectTiles(21, 12, 2, 1)];
    blockTiles(skillTiles);
    addInter({ id: 'skill', name: 'Skill-Sofa', prompt: '✨ Charakter skillen', tiles: skillTiles });
    sprites.push({ base: 14 * TILE, draw: outlined(g => sofaV(g, 19, 10, 4, 'e', '#3f6fae'), 19, 10) });
    sprites.push({ base: 11 * TILE, draw: outlined(g => sofaH(g, 20, 10, 's', '#3f6fae'), 20, 10) });
    sprites.push({ base: 13 * TILE, draw: outlined(g => tileTable(g, 21, 12, 2, 1), 21, 12) });

    tiles = rectTiles(23, 16, 3, 2);
    blockTiles(tiles);
    addInter({ id: 'kicker', name: 'Kicker', prompt: '⚽ Kicker spielen', tiles });
    sprites.push({ base: 18 * TILE, draw: outlined(drawKicker, 23, 16) });

    tiles = rectTiles(19, 16, 2, 2);
    blockTiles(tiles);
    addInter({ id: 'tetris', name: 'Arcade-Automat', prompt: '🕹️ Tetris spielen', tiles });
    sprites.push({ base: 18 * TILE, draw: outlined(drawArcade, 19, 16) });

    tiles = rectTiles(32, 27, 1, 2);
    blockTiles(tiles);
    addInter({ id: 'wc', name: 'Toilette', prompt: '🚽 Toilette benutzen', tiles });
    sprites.push({ base: 29 * TILE, draw: drawToilet });
    blockTiles([[30, 25]]);
    addInter({ id: 'sinkwater', name: 'Waschbecken', prompt: '💧 Wasser trinken', tiles: [[30, 25]] });
    sprites.push({ base: 26 * TILE, draw: drawSink });

    // Sicherungskasten im Klo (für Stromausfall-Event) – an der Wand, gibt den Durchgang frei
    addInter({ id: 'fuse', name: 'Sicherungskasten', prompt: '🔌 Sicherung', tiles: [[34, 27]] });
    sprites.push({ base: 28 * TILE + 2, draw: drawFuseBox });

    tiles = [[8, 14]];
    blockTiles(tiles);
    addInter({ id: 'sidecontent', name: 'Nebenraum-Schatz', prompt: sideContentPrompt, tiles });
    sprites.push({ base: 15 * TILE, draw: outlined(drawSideContent, 8, 14) });

    [[17, 3], [40, 18], [32, 2]].forEach(([px2, py2]) => {
      if (grid[idx(px2, py2)] === T.FLOOR) {
        blockTiles([[px2, py2]]);
        sprites.push({ base: (py2 + 1) * TILE, draw: g => drawPlant(g, px2, py2) });
      }
    });

    // Dartscheibe an der Nordwand
    addInter({ id: 'darts', name: 'Dartscheibe', prompt: '🎯 Darts spielen', tiles: [[27, 1]] });
    sprites.push({ base: 2 * TILE + 1, draw: drawDartboard });

    // Bauplan-Brett: Tandem ausbauen
    addInter({ id: 'upgrades', name: 'Bauplan', prompt: '📋 Tandem ausbauen', tiles: [[22, 1]] });
    sprites.push({ base: 2 * TILE, draw: drawPinboard });

    // Kampfsystem-Aushang (links neben der Ausbau-Tafel)
    addInter({ id: 'combatinfo', name: 'Kampf-Aushang', prompt: '⚔️ Kampfsystem lesen', tiles: [[20, 1]] });
    sprites.push({ base: 2 * TILE + 1, draw: drawCombatSign });

    // Deko-Upgrades (zeichnen sich nur, wenn gekauft)
    sprites.push({ base: 1, draw: drawLights });
    sprites.push({ base: 2, draw: drawNeon });
    [[18, 8], [38, 7]].forEach(([px2, py2]) => {
      sprites.push({ base: (py2 + 1) * TILE, draw: g => { if (typeof Stats !== 'undefined' && Stats.data && Stats.data.upgrades.includes('plants')) drawPlant(g, px2, py2); } });
    });

    // Ausgang am Fuß des Treppenhauses (führt nach draußen zum Rauchen)
    addInter({ id: 'exit', name: 'Ausgang', prompt: '🚬 Raus vor die Tür', tiles: [[19, 30], [20, 30]] });
    sprites.push({ base: 31 * TILE, draw: drawExitDoor });

    // Tür zum Nebenraum
    addInter({ id: 'sideroom', name: 'Nebenraum', prompt: '🚪 Nebenraum', tiles: sideDoorTiles });
    sprites.push({ base: 21 * TILE + 10, draw: drawSideDoor });

    // Interaktions-Nachbarfelder vorberechnen
    inters.forEach(it => {
      const adj = new Set();
      it.tiles.forEach(([tx, ty]) => {
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = tx + dx, ny = ty + dy;
          if (nx >= 0 && ny >= 0 && nx < WORLD_W && ny < WORLD_H && !solid[idx(nx, ny)]) adj.add(idx(nx, ny));
        });
      });
      it.adj = adj;
    });

    renderFloor();
  }

  // ---------- API ----------
  function isSolid(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return true;
    return solid[idx(tx, ty)] === 1;
  }
  function tileType(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return T.VOID;
    return grid[idx(tx, ty)];
  }
  function interAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return null;
    return interMap[idx(tx, ty)];
  }
  function adjacentInter(tx, ty) {
    const i = idx(tx, ty);
    for (const it of inters) if (it.adj.has(i)) return it;
    return null;
  }

  // Nebenraum-Tür auf-/zuschließen (Begehbarkeit der Türkacheln)
  function openSideDoor() { sideDoorTiles.forEach(([x, y]) => { solid[idx(x, y)] = 0; }); }
  function closeSideDoor() { sideDoorTiles.forEach(([x, y]) => { solid[idx(x, y)] = 1; }); }

  build();

  return {
    id: 'inside',
    W: WORLD_W, H: WORLD_H,
    T, isSolid, tileType, interAt, adjacentInter, inters, sprites, secretTiles,
    floorCanvas: floorCv,
    openSideDoor, closeSideDoor, sideDoorTiles, SIDE_BOUNDS,
    spawn: { x: 20 * TILE + 8, y: 26 * TILE + 8 },
    // Wo man landet, wenn man von draußen wieder reinkommt (vor der Tür)
    spawnFromOutside: { x: 19 * TILE + 8, y: 29 * TILE + 8 },
    idx,
  };
})();
