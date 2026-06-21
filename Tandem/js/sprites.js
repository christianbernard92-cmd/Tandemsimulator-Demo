// ===== Tandem – Charakter-Sprite (prozedurale Pixel-Art) =====
// dir: 0=runter, 1=links, 2=rechts, 3=hoch | frame: 0=stehen, 1/2=gehen
// look: {skin, hair, hairCol, shirt, pants}  (Indizes in die Farbarrays, hair = Frisur-Index)

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ---- DS-Overworld-Look: Figur wird offscreen gemalt und mit dunkler 1px-Outline „gestickert" ----
const OUTLINE = '#23161e';
const _sprCv = document.createElement('canvas'); _sprCv.width = 32; _sprCv.height = 40;
const _silCv = document.createElement('canvas'); _silCv.width = 32; _silCv.height = 40;
const _sprC = _sprCv.getContext('2d'); _sprC.imageSmoothingEnabled = false;
const _silC = _silCv.getContext('2d'); _silC.imageSmoothingEnabled = false;
const SPR_PAD = 8;

// Öffentliche Zeichenfunktion: reine Figur + umlaufende dunkle Kontur (DS-Stil).
function drawCharacter(g, ox, oy, dir, frame, look) {
  _sprC.clearRect(0, 0, 32, 40);
  paintCharacter(_sprC, SPR_PAD, SPR_PAD, dir, frame, look);
  // Silhouette der Figur in Outline-Farbe einfärben
  _silC.clearRect(0, 0, 32, 40);
  _silC.drawImage(_sprCv, 0, 0);
  _silC.globalCompositeOperation = 'source-in';
  _silC.fillStyle = OUTLINE; _silC.fillRect(0, 0, 32, 40);
  _silC.globalCompositeOperation = 'source-over';
  const gx = Math.round(ox) - SPR_PAD, gy = Math.round(oy) - SPR_PAD;
  g.imageSmoothingEnabled = false;
  // Kontur in 4 Richtungen stempeln, dann die echte Figur darüber
  g.drawImage(_silCv, gx - 1, gy); g.drawImage(_silCv, gx + 1, gy);
  g.drawImage(_silCv, gx, gy - 1); g.drawImage(_silCv, gx, gy + 1);
  g.drawImage(_sprCv, gx, gy);
}

// Malt die reine Figur-Pixel-Art (ohne Outline) in (ox,oy) des gegebenen Kontexts.
function paintCharacter(g, ox, oy, dir, frame, look) {
  const skin = SKINS[look.skin], hairC = HAIRCOLS[look.hairCol];
  const shirt = SHIRTCOLS[look.shirt], pants = PANTSCOLS[look.pants];
  const dark = '#2a1a10';
  const bob = (frame === 0) ? 0 : -1;
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(ox + x, oy + y + bob, w, h); };

  // --- Beine + Schuhe (Lauf-Animation: Beine wechseln sich ab) ---
  const lUp = frame === 1 ? 1 : 0, rUp = frame === 2 ? 1 : 0;
  g.fillStyle = pants;
  g.fillRect(ox + 4, oy + 14 + bob, 8, 2);                  // Hüfte
  g.fillRect(ox + 5, oy + 14 + bob, 2, 6 - lUp);            // linkes Bein
  g.fillRect(ox + 9, oy + 14 + bob, 2, 6 - rUp);            // rechtes Bein
  g.fillStyle = '#3a2414';
  g.fillRect(ox + 5, oy + 20 - lUp + bob, 2, 2);            // Schuhe
  g.fillRect(ox + 9, oy + 20 - rUp + bob, 2, 2);

  // --- Körper / Shirt ---
  r(4, 8, 8, 6, shirt);
  r(4, 8, 8, 1, shade(shirt, 1.25));                        // Schulter-Glanz
  r(11, 9, 1, 5, shade(shirt, 0.78));                       // rechte Schattenkante
  // Arme
  const swing = frame === 1 ? 1 : (frame === 2 ? -1 : 0);
  r(3, 9 + (swing > 0 ? 1 : 0), 1, 4, shirt);
  r(12, 9 + (swing < 0 ? 1 : 0), 1, 4, shirt);
  r(3, 13 + (swing > 0 ? 1 : 0), 1, 1, skin);               // Hände
  r(12, 13 + (swing < 0 ? 1 : 0), 1, 1, skin);

  // --- Kopf (größer = Chibi-Proportion) ---
  r(3, 1, 10, 7, skin);
  r(4, 0, 8, 1, skin);
  r(12, 2, 1, 5, shade(skin, 0.82));                       // rechte Wangen-Schattenkante
  if (dir === 0) {                                          // Gesicht vorne – große Kulleraugen
    r(5, 4, 2, 2, dark); r(9, 4, 2, 2, dark);
    r(5, 4, 1, 1, '#fff'); r(9, 4, 1, 1, '#fff');          // Glanzpunkte
    r(7, 6, 2, 1, shade(skin, 0.8));                        // Mund-Andeutung
  } else if (dir === 1) {
    r(4, 4, 2, 2, dark); r(4, 4, 1, 1, '#fff');
  } else if (dir === 2) {
    r(10, 4, 2, 2, dark); r(11, 4, 1, 1, '#fff');
  }

  // --- Frisur ---
  const h = look.hair, hc = hairC, hcD = shade(hairC, 0.75);
  const back = dir === 3;
  if (h === 0) {            // Kurz
    r(3, 0, 10, 2, hc); r(3, 2, 2, 2, hc); r(11, 2, 2, 2, hc);
    r(4, -1, 8, 1, hc);
    if (back) r(4, 2, 8, 3, hc);
  } else if (h === 1) {     // Lang
    r(3, -1, 10, 3, hc);
    r(2, 1, 2, 9, hc); r(12, 1, 2, 9, hc);
    r(2, 9, 2, 1, hcD); r(12, 9, 2, 1, hcD);
    if (back) r(4, 2, 8, 6, hc);
  } else if (h === 2) {     // Spikes
    r(3, 0, 10, 2, hc);
    for (let i = 0; i < 5; i++) r(3 + i * 2, -1 - (i % 2), 1, 2, hc);
    r(3, 2, 1, 2, hc); r(12, 2, 1, 2, hc);
    if (back) r(4, 2, 8, 3, hc);
  } else if (h === 3) {     // Locken
    r(2, 0, 12, 3, hc);
    for (let i = 0; i < 6; i++) r(2 + i * 2, -1, 1, 1, i % 2 ? hcD : hc);
    r(2, 3, 1, 3, hc); r(13, 3, 1, 3, hc);
    if (back) r(3, 2, 10, 4, hc);
  } else if (h === 4) {     // Glatze – nix
    if (back) r(5, 1, 6, 2, shade(skin, 1.1));
  } else if (h === 5) {     // Zopf
    r(3, 0, 10, 2, hc); r(3, 2, 1, 2, hc); r(12, 2, 1, 2, hc);
    if (dir === 1) r(13, 2, 1, 7, hc);
    else if (dir === 2) r(2, 2, 1, 7, hc);
    else if (dir === 3) { r(4, 2, 8, 3, hc); r(7, 5, 2, 7, hc); r(7, 11, 2, 1, hcD); }
    else r(1, 1, 1, 1, hc);
  } else if (h === 6) {     // Irokese (Mohawk) – Seiten rasiert, Mittelkamm steht
    if (back) {
      r(7, -1, 2, 7, hc);
      r(6, 0, 1, 4, hcD); r(9, 0, 1, 4, hcD);
    } else {
      // Mittelkamm
      r(7, -4, 2, 8, hc);
      // Spikes des Kamms
      r(6, -2, 1, 3, hc); r(9, -2, 1, 3, hc);
      r(7, -5, 1, 2, hc); r(8, -4, 1, 2, hcD);
      // angedeuteter Stoppel-Rand an den Schläfen
      r(5, 1, 1, 1, hcD); r(10, 1, 1, 1, hcD);
    }
  }

  // --- Optionale Gesichtszüge (für NPCs) ---
  const fc = look.hairCol != null ? hcD : '#3a2a1c';
  if (look.facial === 'mustache') {
    if (dir === 0) r(6, 6, 4, 1, fc);
    else if (dir === 1) r(4, 6, 3, 1, fc);
    else if (dir === 2) r(9, 6, 3, 1, fc);
  } else if (look.facial === 'beard') {
    if (dir !== 3) { r(4, 6, 8, 2, fc); r(5, 8, 6, 1, fc); r(6, 6, 4, 1, shade(skin, 0.85)); }
  } else if (look.facial === 'sideburns') {
    if (dir === 0) { r(4, 3, 1, 4, fc); r(11, 3, 1, 4, fc); }
    else if (dir === 1) r(4, 3, 1, 4, fc);
    else if (dir === 2) r(11, 3, 1, 4, fc);
  }
  if (look.glasses && dir !== 3) {
    if (dir === 0) { r(5, 4, 2, 2, '#1c1c22'); r(9, 4, 2, 2, '#1c1c22'); r(7, 5, 2, 1, '#1c1c22'); }
    else if (dir === 1) r(4, 4, 2, 2, '#1c1c22');
    else if (dir === 2) r(10, 4, 2, 2, '#1c1c22');
  }
  const hat = look.hat;
  if (hat === 'cap') {
    r(3, 0, 10, 2, '#b5482a'); r(3, -1, 8, 1, '#b5482a');
    if (dir === 0) r(9, 2, 5, 1, shade('#b5482a', 0.7));
    else if (dir === 2) r(11, 1, 3, 2, shade('#b5482a', 0.7));
    else if (dir === 1) r(2, 1, 3, 2, shade('#b5482a', 0.7));
  } else if (hat === 'beanie') {
    r(3, -1, 10, 4, '#3f6fae');
    r(3, 2, 10, 1, '#2b4d7a');
    r(7, -3, 2, 2, '#e6c84f');
  } else if (hat === 'party') {
    r(4, -1, 8, 2, '#c44ab0');
    r(5, -3, 6, 2, '#4ab0a8');
    r(6, -5, 4, 2, '#c44ab0');
    r(7, -7, 2, 2, '#e6c84f');
  } else if (hat === 'crown') {
    r(4, -3, 8, 3, '#e8c84f');
    r(4, -5, 2, 2, '#e8c84f'); r(7, -5, 2, 2, '#e8c84f'); r(10, -5, 2, 2, '#e8c84f');
    r(7, -2, 2, 1, '#c0392b');
    r(4, 0, 8, 1, '#b8982c');
  }
}

// Kleiner Hund (für Madita) – (ox,oy) linke obere Ecke, ~12x10
function drawDog(g, ox, oy, t) {
  const c = '#7a5230', cD = '#5a3c22';
  const wag = Math.sin((t || 0) * 6) > 0 ? 0 : 1;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(ox + x, oy + y, w, h); };
  R(2, 3, 8, 4, c);              // Körper
  R(1, 1, 4, 4, c);              // Kopf
  R(0, 1, 1, 2, cD);             // Ohr
  R(1, 2, 1, 1, '#1c1c22');      // Auge
  R(0, 3, 1, 1, '#1c1c22');      // Nase
  R(2, 7, 1, 2, cD); R(4, 7, 1, 2, cD); R(7, 7, 1, 2, cD); R(9, 7, 1, 2, cD); // Beine
  R(10, 2 + wag, 2, 1, cD);      // Schwanz (wedelt)
}

function randomLook() {
  return {
    skin: rint(SKINS.length),
    hair: rint(HAIRSTYLES.length),
    hairCol: rint(HAIRCOLS.length),
    shirt: rint(SHIRTCOLS.length),
    pants: rint(PANTSCOLS.length),
  };
}
