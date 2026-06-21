// ===== Tandem – Stimmungs-Duelle (Kampfsystem im Pokemon-Stil) =====
// Statt HP gibt's eine Mojo-Leiste (Ausstrahlung). Wer zuerst auf 0 fällt,
// gibt lachend auf. Typen = die Spiel-Kategorien, als Dreieck:
//   🍺 Party  > 🎯 Reflex  > 💬 Charme  > 🍺 Party  (🕹️ Köpfchen = neutral/zäh)
const Combat = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Typ -> passender Skill (gibt +4% Schaden pro Stufe für den Spieler)
  const SKILLMAP = { party: 'trinkfest', reflex: 'reflexe', charme: 'charisma', koepfchen: 'koepfchen' };
  const TYPE_ICON = { party: '🍺', reflex: '🎯', charme: '💬', koepfchen: '🕹️', uni: '⚪' };
  const TYPE_NAME = { party: 'Party', reflex: 'Reflex', charme: 'Charme', koepfchen: 'Köpfchen', uni: 'Universal' };

  // ---------------------------------------------------------------- Attacken
  // power: Grundschaden | acc: Trefferchance | crit: Kritchance | prio: Initiative
  // sw: eigener Schwips-Anstieg | heal: eigene Mojo-Heilung
  // self/enemy: Status-Effekte | top: nur bei 5 Herzen lernbar
  const MOVES = {
    // ---- 🍺 Party (Trinken) ----
    prost: { type: 'party', name: 'Prost!', icon: '🍺', power: 14, acc: 0.95, crit: 0.08, sw: 1, desc: 'Solider Anstoß. Leichter eigener Schwips.' },
    shot: { type: 'party', name: 'Shot-Runde', icon: '🥃', power: 26, acc: 0.9, crit: 0.1, sw: 3, desc: 'Heftiger Schaden – treibt den eigenen Schwips stark hoch.' },
    bierdusche: { type: 'party', name: 'Bierdusche', icon: '🍻', power: 12, acc: 0.95, crit: 0.06, sw: 1, enemy: { acc: 0.7 }, desc: 'Schaden + Gegner trieft und zielt schlechter.' },
    anstossen: { type: 'party', name: 'Anstoßen', icon: '🍷', power: 8, acc: 1, crit: 0.05, heal: 12, desc: 'Kleiner Schaden, heilt eigenes Mojo (Solidarität).' },
    mexikaner: { type: 'party', name: 'Mexikaner kreisen lassen', icon: '🌶️', power: 38, acc: 0.9, crit: 0.12, sw: 3, self: { skip: 1 }, top: true, desc: 'Verheerend. Danach brauchst du eine Verschnaufpause.' },
    // ---- 🎯 Reflex (Tischtennis/Kicker/Darts) ----
    bullseye: { type: 'reflex', name: 'Bullseye', icon: '🎯', power: 15, acc: 0.9, crit: 0.35, desc: 'Hohe Kritchance.' },
    schmetterball: { type: 'reflex', name: 'Schmetterball', icon: '🏓', power: 24, acc: 0.85, crit: 0.12, prio: 1, desc: 'Starker Konter – schlägt fast immer zuerst zu.' },
    bananenflanke: { type: 'reflex', name: 'Bananenflanke', icon: '⚽', power: 13, acc: 0.95, crit: 0.08, enemy: { def: 1.3 }, desc: 'Schaden + senkt gegnerische Deckung.' },
    konter: { type: 'reflex', name: 'Konter', icon: '⚡', power: 9, acc: 1, crit: 0.1, prio: 1, desc: 'Schwach, aber immer zuerst dran.' },
    adlerauge: { type: 'reflex', name: 'Adlerauge', icon: '👁️', power: 0, acc: 1, self: { critUp: 3 }, desc: 'Kein Schaden – starke Kritchance für 3 Züge.' },
    // ---- 💬 Charme (Quatschen) ----
    konterspruch: { type: 'charme', name: 'Konter-Spruch', icon: '💬', power: 14, acc: 0.95, crit: 0.08, desc: 'Schaden – besonders stark gegen Party-Typen.' },
    lachflash: { type: 'charme', name: 'Lachflash', icon: '😂', power: 7, acc: 0.95, crit: 0.05, enemy: { skipChance: 0.45 }, desc: 'Wenig Schaden, Gegner setzt evtl. einen Zug aus.' },
    storytime: { type: 'charme', name: 'Story-Time', icon: '📖', power: 0, acc: 1, heal: 22, desc: 'Kein Schaden, heilt eigenes Mojo deutlich.' },
    verlegenheit: { type: 'charme', name: 'Verlegenheits-Röte', icon: '😳', power: 11, acc: 0.95, crit: 0.06, enemy: { atk: 0.75 }, desc: 'Schaden + senkt gegnerischen Angriff.' },
    schlagfertigkeit: { type: 'charme', name: 'Schlagfertigkeit', icon: '🎤', power: 0, acc: 1, self: { dmgUp: 'charme', dmgTurns: 3 }, desc: 'Kein Schaden – Charme-Attacken hauen 3 Züge härter rein.' },
    energiereading: { type: 'charme', name: 'Energie-Reading', icon: '🔮', power: 0, acc: 1, heal: 10, enemy: { acc: 0.75 }, desc: 'Liest die Aura: heilt leicht & vernebelt das Zielwasser des Gegners.' },
    // ---- 🕹️ Köpfchen (Tetris) ----
    viererreihe: { type: 'koepfchen', name: '4er-Reihe', icon: '🟦', power: 34, acc: 0.9, crit: 0.1, self: { skip: 1 }, desc: 'Riesen-Schaden. Danach kurze Denkpause.' },
    kombo: { type: 'koepfchen', name: 'Kombo-Rechner', icon: '🔢', power: 10, acc: 0.95, crit: 0.08, combo: true, desc: 'Schaden steigt mit jedem Treffer in Folge.' },
    vorausdenken: { type: 'koepfchen', name: 'Vorausdenken', icon: '🛡️', power: 0, acc: 1, self: { shield: true }, desc: 'Blockt den nächsten gegnerischen Angriff komplett.' },
    faktencheck: { type: 'koepfchen', name: 'Faktencheck', icon: '🧐', power: 8, acc: 1, enemy: { cleanse: true }, desc: 'Schaden + löscht alle Buffs des Gegners.' },
    galaxybrain: { type: 'koepfchen', name: 'Galaxy-Brain', icon: '🧠', power: 26, acc: 0.95, crit: 0.1, self: { skip: 1 }, top: true, desc: 'Hoher Schaden gegen jeden Typ. Danach Konzentrationspause.' },
    // ---- ⚪ Universal / Risiko ----
    filmrisskonter: { type: 'uni', name: 'Filmriss-Konter', icon: '🥴', power: 44, acc: 0.85, crit: 0.15, filmOnly: true, top: true, desc: 'Nur bei hohem eigenen Schwips – brachial, aber riskant.' },
  };

  // Start-Attacken (kennt jeder von Anfang an)
  const STARTERS = ['prost', 'konterspruch'];

  // ------------------------------------------- Wer bringt was bei? (Lehrer)
  // hearts = nötige Freundschafts-Herzen. Top-Tier (5 ♥ = bester Freund) ist Endgame.
  const TEACHES = {
    jonny: [{ m: 'mexikaner', h: 5 }],   // „Shot-Runde" gibt's exklusiv über Jonnys Questreihe
    max: [{ m: 'anstossen', h: 2 }, { m: 'bierdusche', h: 3 }],
    kili: [{ m: 'bullseye', h: 2 }, { m: 'adlerauge', h: 4 }],
    michi: [{ m: 'bananenflanke', h: 2 }, { m: 'schmetterball', h: 4 }],
    felix: [{ m: 'konter', h: 2 }, { m: 'vorausdenken', h: 4 }],
    erci: [{ m: 'lachflash', h: 2 }, { m: 'galaxybrain', h: 5 }],
    robert: [{ m: 'schlagfertigkeit', h: 2 }, { m: 'verlegenheit', h: 4 }],
    micha: [{ m: 'storytime', h: 2 }],
    franzi: [{ m: 'storytime', h: 3 }, { m: 'verlegenheit', h: 2 }],
    jalil: [{ m: 'viererreihe', h: 2 }, { m: 'kombo', h: 4 }],
    madita: [{ m: 'energiereading', h: 3 }],
    street: [{ m: 'faktencheck', h: 2 }, { m: 'filmrisskonter', h: 5 }],
    steffson: [{ m: 'anstossen', h: 2 }, { m: 'lachflash', h: 4 }],
    gressi: [{ m: 'vorausdenken', h: 2 }, { m: 'kombo', h: 4 }],
  };

  // ----------------------------------------------- NPC-Kampfprofile
  // arche = Haupttyp (bestimmt Schwäche & leichten eigenen Bonus)
  const PROFILES = {
    jonny: { arche: 'party', bonus: 10, moves: ['prost', 'shot', 'bierdusche', 'anstossen'], taunt: '„Wer mehr verträgt, gewinnt – komm her!"' },
    erci: { arche: 'charme', bonus: 8, moves: ['konterspruch', 'lachflash', 'schlagfertigkeit', 'galaxybrain'], taunt: '„Ich zerrede dich, mein Freund. Theoretisch UND praktisch."' },
    kili: { arche: 'reflex', bonus: 12, moves: ['konter', 'bullseye', 'bananenflanke', 'adlerauge'], taunt: '„Nüchtern und schneller als du. Los geht\'s."' },
    franzi: { arche: 'charme', bonus: 6, moves: ['konterspruch', 'storytime', 'verlegenheit', 'anstossen'], taunt: '„Ich kämpfe im Liegen. Trotzdem gewinn ich."' },
    micha: { arche: 'charme', bonus: 6, moves: ['konterspruch', 'storytime', 'verlegenheit', 'prost'], taunt: '„Ganz sanft jetzt – aber bestimmt."' },
    max: { arche: 'party', bonus: 8, moves: ['prost', 'anstossen', 'bierdusche', 'konter'], taunt: '„Locker bleiben. Und trotzdem treffen."' },
    robert: { arche: 'charme', bonus: 9, moves: ['konterspruch', 'schlagfertigkeit', 'verlegenheit', 'lachflash'], taunt: '„Roast-Battle. Du hast angefangen. Glaub ich."' },
    jalil: { arche: 'koepfchen', bonus: 9, moves: ['viererreihe', 'kombo', 'vorausdenken', 'faktencheck'], taunt: '„Ich hab das durchgerechnet. Du verlierst."' },
    michi: { arche: 'reflex', bonus: 8, moves: ['konter', 'bananenflanke', 'schmetterball', 'bullseye'], taunt: '„Eine Runde noch! Und noch eine!"' },
    madita: { arche: 'charme', bonus: 7, moves: ['konterspruch', 'energiereading', 'storytime', 'vorausdenken'], taunt: '„Deine Aura flackert. Das nutze ich jetzt aus. ✨"' },
    felix: { arche: 'reflex', bonus: 8, moves: ['konter', 'vorausdenken', 'bullseye', 'faktencheck'], taunt: '„Statistisch gesehen verlierst du. Faszinierend."' },
    street: { arche: 'koepfchen', bonus: 11, moves: ['faktencheck', 'konter', 'prost', 'filmrisskonter'], taunt: '„Sauber bleiben. Aber gewinnen will ich trotzdem."' },
    steffson: { arche: 'party', bonus: 7, moves: ['prost', 'anstossen', 'lachflash', 'konterspruch'], taunt: '„Wir kommen zusammen – und wir gehen zusammen!" – Steff und Steffi rufen es gleichzeitig.' },
    gressi: { arche: 'koepfchen', bonus: 8, moves: ['faktencheck', 'vorausdenken', 'adlerauge', 'konter'], taunt: '„Statistisch gesehen beträgt Ihre Gewinnchance unter 30 Prozent. Das teile ich nur transparent mit."' },
  };
  const DEFAULT_PROFILE = { arche: 'charme', bonus: 6, moves: ['konterspruch', 'prost', 'anstossen', 'konter'], taunt: '„Na los, zeig was du kannst!"' };

  // --------------------------------------------------------- Bag-Items (Bar)
  const ITEMS = {
    wasser: { name: 'Wasser', icon: '💧', price: 3, desc: 'Heilt 28 Mojo & senkt eigenen Schwips.', use: (B) => { B.me.mojo = Math.min(B.me.max, B.me.mojo + 28); B.me.sw = Math.max(0, B.me.sw - 3); return 'trinkt einen großen Schluck Wasser. Kopf klar! (+28 Mojo)'; } },
    spezi: { name: 'Spezi', icon: '🥤', price: 4, desc: 'Heilt 18 Mojo, kein Schwips.', use: (B) => { B.me.mojo = Math.min(B.me.max, B.me.mojo + 18); return 'kippt ein Spezi. Erfrischend! (+18 Mojo)'; } },
    mate: { name: 'Club Mate', icon: '🧉', price: 5, desc: 'Heilt 12 Mojo & schärft den Blick (Krit-Boost).', use: (B) => { B.me.mojo = Math.min(B.me.max, B.me.mojo + 12); B.me.st.critUp = Math.max(B.me.st.critUp, 3); return 'leert eine Mate – hellwach und treffsicher! (+12 Mojo, Krit↑)'; } },
    bier: { name: 'Bier', icon: '🍺', price: 5, desc: 'Party-Attacken hauen 3 Züge härter rein. +Schwips.', use: (B) => { B.me.st.dmgUp = 'party'; B.me.st.dmgTurns = 3; B.me.sw += 2; return 'stürzt ein Bier – Party-Power für 3 Züge! (aber +Schwips)'; } },
    kurzer: { name: 'Kurzer', icon: '🥃', price: 6, desc: 'Wirft dem Gegner direkt 22 Schaden entgegen. +Schwips.', use: (B) => { B.enemy.mojo = Math.max(0, B.enemy.mojo - 22); B.me.sw += 3; return 'drückt dem Gegner einen Kurzen auf – 22 Schaden! (+Schwips)'; } },
    erdnuss: { name: 'Erdnüsse', icon: '🥜', price: 4, desc: 'Heilt alle eigenen Status-Effekte (Filmriss etc.).', use: (B) => { cleanse(B.me, true); return 'knabbert Erdnüsse – alle miesen Effekte sind weg!'; } },
    energy: { name: 'Energy-Drink', icon: '⚡', price: 7, desc: 'Heilt 10 Mojo, putzt eigene Debuffs weg & Krit-Boost.', use: (B) => { B.me.mojo = Math.min(B.me.max, B.me.mojo + 10); cleanse(B.me, false); B.me.st.critUp = 3; return 'kippt einen Energy-Drink – aufgeladen und fokussiert!'; } },
    cocktail: { name: 'Cocktail', icon: '🍹', price: 8, desc: 'Zufalls-Buff: Heilung, Schadens-Boost oder Krit.', use: (B) => { const r = rint(3); if (r === 0) { B.me.mojo = Math.min(B.me.max, B.me.mojo + 22); return 'nippt am Cocktail – herrlich! (+22 Mojo)'; } if (r === 1) { B.me.st.dmgUp = true; B.me.st.dmgTurns = 3; return 'der Cocktail beflügelt – ALLE Attacken stärker für 3 Züge!'; } B.me.st.critUp = 3; return 'der Cocktail macht euphorisch – Krit-Boost!'; } },
    mystery: { name: 'Mystery-Shot', icon: '🎲', price: 12, desc: 'Hochriskant: großer Effekt – oder Schuss nach hinten.', use: (B) => { const r = rint(4); if (r === 0) { B.me.mojo = Math.min(B.me.max, B.me.mojo + 40); return 'der Mystery-Shot ist pures Wundermittel! (+40 Mojo)'; } if (r === 1) { B.enemy.mojo = Math.max(0, B.enemy.mojo - 30); return 'der Mystery-Shot explodiert beim Gegner – 30 Schaden!'; } if (r === 2) { B.me.st.dmgUp = true; B.me.st.dmgTurns = 4; B.me.st.critUp = 4; return 'der Mystery-Shot entfesselt dich – Schaden UND Krit hoch!'; } B.me.mojo = Math.max(0, B.me.mojo - 10); B.me.sw += 3; return 'der Mystery-Shot geht nach hinten los... autsch. (−10 Mojo, +Schwips)'; } },
  };

  // ------------------------------------------------------------ Helper
  function heartsOf(npc) { return clamp(Math.floor(((Stats.data.friends[npc.id] || 0)) / 3), 0, 5); }
  function knows(id) { return Stats.data.knownMoves.includes(id); }

  // Erste lernbare Attacke, für die der Spieler (Herzen) qualifiziert ist
  function pendingTeach(npc) {
    const t = TEACHES[npc.id]; if (!t) return null;
    const h = heartsOf(npc);
    for (const e of t) { if (h >= e.h && !knows(e.m)) return e.m; }
    return null;
  }
  // Nächste noch nicht erreichte Attacke (für Hinweise)
  function nextTeach(npc) {
    const t = TEACHES[npc.id]; if (!t) return null;
    for (const e of t) { if (!knows(e.m)) return e; }
    return null;
  }

  function freshStatus() { return { atk: 1, def: 1, acc: 1, critUp: 0, dmgUp: null, dmgTurns: 0, skip: 0, shield: false, combo: 0, film: 0 }; }
  function cleanse(c, includeFilm) {
    c.st.atk = 1; c.st.def = 1; c.st.acc = 1; c.st.critUp = 0; c.st.dmgUp = null; c.st.dmgTurns = 0; c.st.skip = 0;
    if (includeFilm) c.st.film = 0;
  }

  function typeMult(t, defComb) {
    const dt = defComb.arche;
    if (t === 'party' && dt === 'reflex') return 1.5;
    if (t === 'reflex' && dt === 'charme') return 1.5;
    if (t === 'charme' && dt === 'party') return 1.5;
    if (t === 'reflex' && dt === 'party') return 0.66;
    if (t === 'charme' && dt === 'reflex') return 0.66;
    if (t === 'party' && dt === 'charme') return 0.66;
    if (dt === 'koepfchen' && t !== 'koepfchen') return 0.85;
    return 1;
  }

  // ------------------------------------------------------------ Battle-State
  let B = null;

  // Getränke-Buffs (an der Bar getrunken -> wirken einmalig im nächsten Duell)
  const DRINK_BUFFS = {
    kraft: { name: 'Angriffslust', tag: '🔥', desc: 'Erste Züge mehr Schaden', apply: p => { p.st.dmgUp = true; p.st.dmgTurns = 3; } },
    crit: { name: 'Wachheit', tag: '🎯', desc: 'Krit-Boost zu Beginn', apply: p => { p.st.critUp = 3; } },
    tough: { name: 'Standfest', tag: '🛡️', desc: 'Blockt den ersten Treffer', apply: p => { p.st.shield = true; } },
    ipa: { name: 'IPA-Power', tag: '🌟', desc: 'Mehr Schaden UND Krit', apply: p => { p.st.dmgUp = true; p.st.dmgTurns = 3; p.st.critUp = 3; } },
  };

  function playerMaxMojo() {
    const d = Stats.data;
    const sumLv = Stats.categories.reduce((a, c) => a + Stats.levelOf(d.xp[c.id]).level, 0);
    const cb = Stats.combatBonus ? Stats.combatBonus() : { mojo: 0 };
    return 60 + Math.min(70, sumLv * 4) + (cb.mojo || 0);
  }
  function enemyMaxMojo(npc) {
    const p = PROFILES[npc.id] || DEFAULT_PROFILE;
    const h = heartsOf(npc);
    return 55 + h * 5 + Math.min(40, (Stats.data.night || 1) * 2) + (p.bonus || 0);
  }

  // Aktuelles Mojo (bleibt über den Abend bestehen; null = voll bei Donnerstag-Beginn)
  function currentMojo() {
    const max = playerMaxMojo();
    const m = Stats.data.mojo;
    return (m == null) ? max : clamp(m, 0, max);
  }
  // Mojo nachladen (Getränke an der Bar). Gibt die tatsächlich geheilte Menge zurück.
  function heal(amount) {
    const max = playerMaxMojo();
    const cur = currentMojo();
    const next = clamp(cur + amount, 0, max);
    Stats.data.mojo = next; Stats.save();
    return next - cur;
  }
  function makePlayer() {
    const d = Stats.data;
    return { name: d.name, isPlayer: true, arche: 'uni', mojo: currentMojo(), max: playerMaxMojo(), sw: 0, st: freshStatus(), moves: d.moveSet.slice() };
  }
  // Name des wartenden Getränke-Buffs (nur Anzeige, verbraucht ihn nicht)
  function pendingBuffName() {
    const b = Stats.data.drinkBuff;
    return (b && DRINK_BUFFS[b]) ? DRINK_BUFFS[b].name + ' ' + DRINK_BUFFS[b].tag : null;
  }
  // Getränke-Buff beim Duell-Start einlösen (einmalig)
  function consumeDrinkBuff(player) {
    const d = Stats.data;
    if (d.drinkBuff && DRINK_BUFFS[d.drinkBuff]) {
      DRINK_BUFFS[d.drinkBuff].apply(player);
      d.drinkBuff = null; Stats.save();
    }
  }
  function makeEnemy(npc) {
    const p = PROFILES[npc.id] || DEFAULT_PROFILE;
    const max = enemyMaxMojo(npc);
    return { name: npc.name, isPlayer: false, arche: p.arche, mojo: max, max, sw: 0, st: freshStatus(), moves: p.moves.slice(), profile: p };
  }

  // Gegnerstärke 1–5 (relativ zum Spieler-Mojo)
  function strengthOf(npc) {
    const r = enemyMaxMojo(npc) / Math.max(1, playerMaxMojo());
    if (r < 0.7) return 1;
    if (r < 0.9) return 2;
    if (r < 1.1) return 3;
    if (r < 1.35) return 4;
    return 5;
  }

  // Looks für die Kampf-Cutscene zusammenstellen (eigener Charakter + Gegner)
  function sceneLooks(npc) {
    let npcLook = npc.look;
    if (!npcLook && window.NPCs && NPCs.lookOf) npcLook = NPCs.lookOf(npc.id);
    return {
      playerLook: Stats.data.look,
      npcLook: npcLook,
      npcPair: npc.pair || null,
      npcName: npc.name,
    };
  }
  // Cutscene starten (Blink + Pixelwirbel), dann ready() für das Duell-Menü
  function enterScene(npc, ready) {
    if (window.BattleScene) BattleScene.enter(sceneLooks(npc), ready);
    else ready();
  }

  function startDuel(npc) {
    const p = PROFILES[npc.id] || DEFAULT_PROFILE;
    if (Stats.data.lostTonight) {
      UI.dialog({ title: `⚔️ ${esc(npc.name)}`, text: 'Die Blamage ist zu groß, um dich heute noch auf ein weiteres Gefecht einzulassen.' });
      return;
    }
    if ((Stats.data.duelsToday || []).includes(npc.id)) {
      UI.dialog({ title: `⚔️ ${esc(npc.name)}`, text: `${npc.name}: „Heute haben wir uns schon gemessen – komm nächsten Donnerstag wieder!"` });
      return;
    }
    B = { npc, me: makePlayer(), enemy: makeEnemy(npc), log: [], _lastLogLine: null, over: false, round: 0 };
    Sfx.unlock();
    const str = strengthOf(npc);
    const buff = pendingBuffName();
    UI.dialog({
      title: `⚔️ Duell gegen ${esc(npc.name)}`,
      html: `<div class="dlg-text">${esc(npc.name)} grinst dich an.<br>${esc(p.taunt)}</div>` +
        `<div class="dlg-text">Gegnerstärke: <b>${'⭐'.repeat(str)}</b><span style="opacity:.4">${'⭐'.repeat(5 - str)}</span> (${str}/5)</div>` +
        (buff ? `<div class="dlg-text">🍹 Getränke-Bonus aktiv: <b>${esc(buff)}</b></div>` : '') +
        `<div class="dlg-text">Ein <b>Stimmungs-Duell</b>! Wer zuerst kein Mojo mehr hat, gibt auf. 🍺🎯💬🕹️</div>`,
      choices: [
        { label: '⚔️ Los geht\'s!', fn: () => { const dt = Stats.data.duelsToday || (Stats.data.duelsToday = []); if (!dt.includes(npc.id)) dt.push(npc.id); consumeDrinkBuff(B.me); Stats.save(); enterScene(npc, () => renderMenu()); } },
        { label: 'Och nö, lieber nicht' },
      ],
    });
  }

  // Boss-Duell gegen einen Samok-Rivalen. spec = {id,name,arche,max,moves,taunt}.
  // onEnd(result, minuten) übernimmt Belohnung/Konsequenz + eigener Ergebnis-Dialog (Story).
  function startBossDuel(spec, onEnd) {
    B = {
      npc: { id: spec.id, name: spec.name },
      me: makePlayer(),
      enemy: { name: spec.name, isPlayer: false, arche: spec.arche, mojo: spec.max, max: spec.max, sw: 0, st: freshStatus(), moves: spec.moves.slice(), boss: true },
      log: [], _lastLogLine: null, over: false, round: 0, boss: true, onEnd,
    };
    Sfx.unlock();
    const buff = pendingBuffName();
    UI.dialog({
      title: `⚔️ ${esc(spec.name)}`,
      html: `<div class="dlg-text">${esc(spec.taunt)}</div>` +
        (buff ? `<div class="dlg-text">🍹 Getränke-Bonus aktiv: <b>${esc(buff)}</b></div>` : '') +
        `<div class="dlg-text">⚠️ <b>Boss-Duell!</b> Hier gibt's kein Quatschen und kein Abhauen. <b>Verlierst du, ist der Abend vorbei</b> (wie wenn Jonny dich rauswirft). Gewinnst du, wächst die Legende des Tandems gewaltig. 🍺🎯💬🕹️</div>`,
      choices: [
        { label: '⚔️ Für das Tandem!', fn: () => { consumeDrinkBuff(B.me); enterScene(B.npc, () => renderMenu()); } },
        { label: 'Noch nicht…', fn: () => { B = null; } },
      ],
    });
  }

  // ----------------------------------------------------------- Schadensrechnung
  function log(msg) { B.log.push(msg); if (B.log.length > 4) B.log.shift(); }

  // Visueller Attacken-Effekt auf der Kampf-Bühne (Pokémon-Stil)
  function vfx(target, type, crit) {
    if (window.BattleScene && BattleScene.fx) BattleScene.fx({ side: target.isPlayer ? 'player' : 'enemy', type, crit });
  }

  function applyMove(move, src, dst) {
    // Filmriss: evtl. daneben
    if (src.st.film > 0 && Math.random() < 0.3) {
      log(`🥴 ${src.name} ist zu benebelt und vergreift sich!`);
      src.mojo = Math.max(0, src.mojo - 6);
      src.st.combo = 0;
      return;
    }
    // Heilung
    if (move.heal) {
      const before = src.mojo;
      src.mojo = Math.min(src.max, src.mojo + move.heal);
      log(`${move.icon} ${src.name}: ${move.name} (+${src.mojo - before} Mojo)`);
      if (src.mojo > before) vfx(src, 'heal', false);
    }
    // Eigene Buffs
    if (move.self) {
      if (move.self.critUp) src.st.critUp = move.self.critUp;
      if (move.self.dmgUp) { src.st.dmgUp = move.self.dmgUp; src.st.dmgTurns = move.self.dmgTurns || 3; }
      if (move.self.shield) src.st.shield = true;
      if (move.self.skip) src.st.skip = (src.st.skip || 0) + move.self.skip;
      if (!move.heal && !move.power) log(`${move.icon} ${src.name}: ${move.name}!`);
    }
    if (move.sw) src.sw += move.sw;

    // Schaden
    if (move.power > 0) {
      const acc = (move.acc == null ? 0.95 : move.acc) * (src.st.acc || 1);
      if (Math.random() > acc) {
        log(`${move.icon} ${src.name}: ${move.name} – daneben! 😅`);
        src.st.combo = 0;
        return;
      }
      let power = move.power + (move.combo ? src.st.combo * 6 : 0);
      if (src.isPlayer && Stats.combatBonus) power += Stats.combatBonus().power;   // Schlagkraft-Skill
      let mult = typeMult(move.type, dst);
      const stab = mult >= 1.5 ? ' (sehr effektiv!)' : (mult < 1 ? ' (kaum Wirkung)' : '');
      if (src.arche && src.arche === move.type) mult *= 1.15;
      if (src.st.dmgUp && (src.st.dmgUp === true || src.st.dmgUp === move.type)) mult *= 1.3;
      if (src.isPlayer) { const sk = SKILLMAP[move.type]; if (sk) mult *= (1 + 0.04 * (Stats.data.skills[sk] || 0)); }
      mult *= (src.st.atk || 1) * (dst.st.def || 1);
      const crit = (move.crit || 0.06) + (src.st.critUp > 0 ? 0.4 : 0);
      const isCrit = Math.random() < crit;
      if (dst.st.shield) {
        dst.st.shield = false;
        log(`🛡️ ${dst.name} blockt ${move.name} komplett ab!`);
        vfx(dst, 'shield', false);
      } else {
        let dmg = Math.max(1, Math.round(power * mult * (0.9 + Math.random() * 0.2) * (isCrit ? 1.8 : 1)));
        if (dst.isPlayer && Stats.combatBonus) dmg = Math.max(1, dmg - Stats.combatBonus().def);   // Deckungs-Skill
        dst.mojo = Math.max(0, dst.mojo - dmg);
        if (move.combo) src.st.combo++;
        log(`${move.icon} ${src.name}: ${move.name} – ${dmg} Schaden${isCrit ? ' ⚡KRIT!' : ''}${stab}`);
        vfx(dst, move.type, isCrit);
        Sfx.dart();
      }
    }

    // Gegner-Debuffs / Effekte
    if (move.enemy) {
      if (move.enemy.cleanse) { cleanse(dst, false); log(`🧐 ${dst.name}s Buffs sind futsch!`); }
      if (move.enemy.acc) dst.st.acc *= move.enemy.acc;
      if (move.enemy.atk) dst.st.atk *= move.enemy.atk;
      if (move.enemy.def) dst.st.def *= move.enemy.def;
      if (move.enemy.skipChance && Math.random() < move.enemy.skipChance) {
        dst.st.skip = (dst.st.skip || 0) + 1;
        log(`😂 ${dst.name} muss lachen und setzt aus!`);
      }
    }
  }

  function usable(move, c) {
    if (move.filmOnly && c.sw < 6) return false;
    return true;
  }

  function enemyPick() {
    const e = B.enemy;
    let pool = e.moves.map(id => MOVES[id]).filter(m => m && usable(m, e));
    if (!pool.length) pool = [MOVES.prost];
    // Wenig Mojo -> evtl. heilen
    if (e.mojo < e.max * 0.35) {
      const heals = pool.filter(m => m.heal >= 18);
      if (heals.length && Math.random() < 0.6) return pick(heals);
    }
    // sonst gewichtet nach Schaden
    const weighted = [];
    pool.forEach(m => { const w = Math.max(1, Math.round((m.power || 6) / 5)); for (let i = 0; i < w; i++) weighted.push(m); });
    return pick(weighted.length ? weighted : pool);
  }

  // tickt zeitliche Buffs am Rundenende
  function tickStatus(c) {
    if (c.st.critUp > 0) c.st.critUp--;
    if (c.st.dmgTurns > 0) { c.st.dmgTurns--; if (c.st.dmgTurns === 0) c.st.dmgUp = null; }
    if (c.st.film > 0) c.st.film--;
    if (c.sw >= 8 && c.st.film === 0) { c.st.film = 2; log(`🥴 ${c.name} hat einen Filmriss – die nächsten Züge werden wackelig!`); }
  }

  // führt eine komplette Runde animiert aus: die Aktionen laufen NACHEINANDER
  // ab (Initiative entscheidet, wer zuerst dran ist), jede Leiste schrumpft sichtbar
  const STEP = 820;  // Pause pro Aktion (ms) – Leisten-Transition + kurz zum Mitlesen
  async function resolveRound(playerMove) {
    const me = B.me, enemy = B.enemy;
    const enemyMove = enemyPick();
    // Initiative: höhere Priorität (Konter/Schmetterball) zuerst, sonst der Spieler
    const pPrio = playerMove.prio || 0, ePrio = enemyMove.prio || 0;
    const playerFirst = pPrio >= ePrio;
    const acts = playerFirst
      ? [[playerMove, me, enemy], [enemyMove, enemy, me]]
      : [[enemyMove, enemy, me], [playerMove, me, enemy]];

    paintStage('⚔️ Die Runde läuft…');   // Bühne mit Werten VOR der Runde
    for (const [mv, src, dst] of acts) {
      if (B.over) break;
      if (src.mojo <= 0) continue;
      if (src.st.skip > 0) { src.st.skip--; log(`😮‍💨 ${src.name} muss eine Runde pausieren.`); syncBars(); await sleep(STEP); continue; }
      applyMove(mv, src, dst);
      syncBars();                          // -> Leiste schrumpft/wächst animiert
      await sleep(STEP);
      if (enemy.mojo <= 0 || me.mojo <= 0) B.over = true;
    }
    tickStatus(me); tickStatus(enemy);
    syncBars();
    if (me.mojo <= 0 || enemy.mojo <= 0) { await sleep(280); finish(); return; }
    B.round++;
    renderMenu();
  }

  // gemeinsame Gegner-Reaktion (für Item-Einsatz / erzwungene Pause), animiert
  async function enemyResponse() {
    const me = B.me, enemy = B.enemy;
    if (enemy.mojo <= 0) return;
    if (enemy.st.skip > 0) { enemy.st.skip--; log(`😮‍💨 ${enemy.name} pausiert.`); syncBars(); await sleep(STEP); return; }
    applyMove(enemyPick(), enemy, me);
    syncBars();
    await sleep(STEP);
  }

  // ------------------------------------------------------------------- UI
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pct = c => clamp(Math.round(100 * c.mojo / c.max), 0, 100);

  function bar(id, c, color) {
    return `<div style="background:#241d2b;border:2px solid #4a3a52;border-radius:6px;height:13px;overflow:hidden;margin:2px 0">` +
      `<div id="${id}" style="height:100%;width:${pct(c)}%;background:${color};transition:width .4s ease"></div></div>`;
  }
  function statusTags(c) {
    const t = [];
    if (c.st.shield) t.push('🛡️');
    if (c.st.critUp > 0) t.push('🎯+');
    if (c.st.dmgUp) t.push('🔥+');
    if (c.st.film > 0) t.push('🥴');
    if (c.sw >= 6) t.push('🍺!');
    return t.length ? ` <span style="font-size:11px">${t.join(' ')}</span>` : '';
  }
  function scene() {
    const e = B.enemy, m = B.me;
    let html = `<div class="dlg-text" style="margin-bottom:2px"><b>${esc(e.name)}</b><span id="cbETag">${statusTags(e)}</span> <span id="cbENum" style="float:right">${e.mojo}/${e.max}</span></div>`;
    html += bar('cbEBar', e, '#e85a5a');
    html += `<div class="dlg-text" style="margin:6px 0 2px"><b>${esc(m.name)} (du)</b><span id="cbMTag">${statusTags(m)}</span> <span id="cbMNum" style="float:right">${m.mojo}/${m.max}</span></div>`;
    html += bar('cbMBar', m, '#5fc86a');
    html += `<div id="cbLog" class="dlg-text" style="min-height:48px;font-size:12px;opacity:.92">${B.log.map(esc).join('<br>')}</div>`;
    return html;
  }

  // Typewriter-Animation: neuen Log-Text zeichenweise einblenden
  let _typeT = null;
  function _typeAppend(el, text) {
    if (_typeT) { clearInterval(_typeT); _typeT = null; }
    const chars = Array.from(text);
    if (!chars.length) return;
    const span = document.createElement('span');
    el.appendChild(span);
    let i = 0;
    _typeT = setInterval(() => {
      if (!B) { clearInterval(_typeT); return; }
      i = Math.min(i + 2, chars.length);
      span.textContent = chars.slice(0, i).join('');
      if (i >= chars.length) { clearInterval(_typeT); _typeT = null; }
    }, 18);
  }

  // Leisten/Zahlen/Log in-place aktualisieren -> CSS-Transition lässt sie animiert schrumpfen
  function syncBars() {
    if (!B) return;
    const e = B.enemy, m = B.me;
    const set = (id, fn) => { const el = document.getElementById(id); if (el) fn(el); };
    set('cbEBar', el => el.style.width = pct(e) + '%');
    set('cbMBar', el => el.style.width = pct(m) + '%');
    set('cbENum', el => el.textContent = `${e.mojo}/${e.max}`);
    set('cbMNum', el => el.textContent = `${m.mojo}/${m.max}`);
    set('cbETag', el => el.innerHTML = statusTags(e));
    set('cbMTag', el => el.innerHTML = statusTags(m));
    set('cbLog', el => {
      const lastLine = B.log[B.log.length - 1] || '';
      if (B._lastLogLine !== lastLine) {
        B._lastLogLine = lastLine;
        const prev = B.log.slice(0, -1);
        el.innerHTML = prev.length ? prev.map(esc).join('<br>') + '<br>' : '';
        if (lastLine) _typeAppend(el, lastLine);
      }
    });
  }

  // Kampf-„Bühne" ohne Auswahlknöpfe (während eine Runde animiert abläuft)
  function paintStage(note) {
    document.getElementById('ovDialog').classList.remove('hidden');
    const p = document.getElementById('dialogPanel');
    p.style.minHeight = '300px';
    p.innerHTML = `<h3>⚔️ Duell</h3>${scene()}` + (note ? `<div class="dlg-text" style="opacity:.8">${esc(note)}</div>` : '');
    void p.offsetWidth;   // Reflow erzwingen, damit die folgende Breitenänderung animiert
  }

  async function forcedPause() {
    const me = B.me;
    me.st.skip--;
    log(`😮‍💨 ${me.name} muss eine Runde verschnaufen.`);
    paintStage('😮‍💨 Du verschnaufst…');
    syncBars(); await sleep(STEP);
    await enemyResponse();
    tickStatus(me); tickStatus(B.enemy);
    syncBars();
    if (me.mojo <= 0 || B.enemy.mojo <= 0) { await sleep(280); finish(); return; }
    renderMenu();
  }

  function renderMenu() {
    const me = B.me;
    // Eigene erzwungene Pause (Recovery nach Mexikaner/Galaxy-Brain)?
    if (me.st.skip > 0) { forcedPause(); return; }
    const choices = [
      { label: '⚔️ Attacke', fn: () => attackMenu() },
      { label: '🎒 Tasche', fn: () => bagMenu() },
    ];
    // Boss-Duelle kann man weder deeskalieren noch verlassen (alles oder nichts)
    if (!B.boss) {
      choices.push({ label: '💬 Quatschen', sub: 'Deeskalieren – klappt nicht immer', keep: true, fn: () => tryTalk() });
      choices.push({ label: '🏃 Abhauen', fn: () => endDuel('flee') });
    }
    UI.dialog({ title: '⚔️ Duell', html: scene(), choices, minHeight: '300px' });
  }

  // Deeskalieren: gelingt nur mit einer gewissen Chance (höher bei mehr Freundschaft)
  async function tryTalk() {
    const npc = B.npc;
    const chance = 0.4 + 0.1 * (window.NPCs ? heartsOf(npc) : 0);
    if (Math.random() < chance) { endDuel('talk'); return; }
    log(`💬 ${B.enemy.name} lässt sich nicht beschwatzen!`);
    paintStage('💬 Dein Deeskalations-Versuch scheitert…');
    syncBars(); await sleep(STEP);
    await enemyResponse();
    tickStatus(B.me); tickStatus(B.enemy);
    syncBars();
    if (B.me.mojo <= 0 || B.enemy.mojo <= 0) { await sleep(280); finish(); return; }
    renderMenu();
  }

  function attackMenu() {
    const choices = B.me.moves.map(id => {
      const mv = MOVES[id]; if (!mv) return null;
      const ok = usable(mv, B.me);
      return {
        label: `${mv.icon} ${mv.name}`,
        sub: `${TYPE_ICON[mv.type]} ${TYPE_NAME[mv.type]}` + (mv.power ? ` · ${mv.power} Power` : ' · Support') + (mv.filmOnly ? ' · braucht Schwips!' : ''),
        disabled: !ok,
        keep: true,
        fn: () => resolveRound(mv),
      };
    }).filter(Boolean);
    choices.push({ label: '↩ Zurück', fn: () => renderMenu() });
    UI.dialog({ title: '⚔️ Welche Attacke?', html: scene(), choices, minHeight: '300px' });
  }

  function bagMenu() {
    const d = Stats.data;
    const ids = Object.keys(ITEMS).filter(id => (d.bag[id] || 0) > 0);
    const choices = ids.map(id => {
      const it = ITEMS[id];
      return {
        label: `${it.icon} ${it.name} ×${d.bag[id]}`, sub: it.desc,
        keep: true,
        fn: async () => {
          d.bag[id]--; Stats.save();
          paintStage('🎒 Item eingesetzt…');   // Bühne mit Werten VOR dem Item
          const txt = it.use(B);
          log(`${it.icon} ${B.me.name} ${txt}`);
          Sfx.sip();
          syncBars(); await sleep(STEP);        // -> Heilung/Schaden animiert
          // Item-Einsatz kostet den Zug -> Gegner kontert
          if (B.me.mojo > 0) await enemyResponse();
          tickStatus(B.me); tickStatus(B.enemy);
          syncBars();
          if (B.me.mojo <= 0 || B.enemy.mojo <= 0) { await sleep(280); finish(); return; }
          renderMenu();
        }
      };
    });
    if (!choices.length) UI.dialog({ title: '🎒 Tasche', html: scene() + '<div class="dlg-text">Deine Tasche ist leer! Kauf Items an der Bar. 🍺</div>', choices: [{ label: '↩ Zurück', fn: () => renderMenu() }], minHeight: '300px' });
    else { choices.push({ label: '↩ Zurück', fn: () => renderMenu() }); UI.dialog({ title: '🎒 Tasche', html: scene(), choices, minHeight: '300px' }); }
  }

  // ----------------------------------------------------------- Ende des Duells
  function finish() { endDuel(B.enemy.mojo <= 0 ? (B.me.mojo <= 0 ? 'draw' : 'win') : 'lose'); }

  function endDuel(result) {
    if (!B || B.done) return;
    B.done = true;
    const adv = Stats.addTime(result === 'flee' ? 12 : 30);
    // Mojo bleibt über den Abend bestehen (nur Donnerstag-Start füllt voll auf)
    if (B.me) Stats.data.mojo = Math.max(0, Math.round(B.me.mojo));
    // Ergebnis erst NACH dem Ausblenden der Cutscene zeigen → zurück im Tandem, neben dem NPC
    const present = () => {
    // Boss-Duell: Story übernimmt Belohnung, Konsequenz und Ergebnis-Dialog
    if (B.boss) {
      const onEnd = B.onEnd;
      Stats.save();
      if (window.Achieve) Achieve.check();
      B = null;
      if (onEnd) onEnd(result, adv);
      return;
    }
    const npc = B.npc, h = heartsOf(npc);
    let title, text, choices = [{ label: 'Weiter' }];
    if (result === 'win') {
      // Renommee 1–3 je nach Gegnerstärke (1–5 → 1/2/2/3/3)
      const coins = 3 + h, ren = Math.max(1, Math.min(3, Math.ceil(strengthOf(npc) * 3 / 5)));
      Stats.data.life.duels = (Stats.data.life.duels || 0) + 1;
      Stats.addCoins(coins); Stats.addRenown(ren);
      if (window.NPCs) { Stats.data.friends[npc.id] = (Stats.data.friends[npc.id] || 0) + 2; }
      // XP in eine zum Gegner-Typ passende Kategorie
      const arche = (PROFILES[npc.id] || DEFAULT_PROFILE).arche;
      const ARCHE_CAT = { party: 'trinken', charme: 'quatschen', reflex: 'tischtennis', koepfchen: 'tetris' };
      const cat = ARCHE_CAT[arche];
      if (cat) Stats.addXP(cat, 25);
      Sfx.fanfare(); if (window.Game && Game.confetti) Game.confetti(36);
      // Übungs-Duell zählt für die Samok-Vorbereitung (kritischer Pfad)
      if (window.Story && Story.onDuelWin) Story.onDuelWin(npc);
      title = `🏆 Sieg gegen ${npc.name}!`;
      text = `${npc.name} hebt lachend die Hände: „Okay, okay – du hast gewonnen!"\n\nBelohnung: +${coins} 🪙 · +${ren} Renommee · +25 XP · +Freundschaft\n🕘 ${adv} Minuten vergehen.`;
    } else if (result === 'lose') {
      Sfx.miss();
      Stats.data.lostTonight = true;
      const pen = Stats.loseNightGains ? Stats.loseNightGains() : { coinLoss: 0, xpLoss: 0 };
      title = `😅 Niederlage`;
      text = `${npc.name} grinst: „Knapp, aber du gehörst mir!"\n\nAutsch – das kostet dich die Hälfte deiner heutigen Beute: −${pen.coinLoss} 🪙 · −${pen.xpLoss} XP.\nTrink was zum Heilen (Bar), lern neue Attacken und versuch's nächsten Donnerstag wieder.\n🕘 ${adv} Minuten vergehen.`;
    } else if (result === 'talk') {
      Stats.addXP('quatschen', 18);
      if (window.NPCs) Stats.data.friends[npc.id] = (Stats.data.friends[npc.id] || 0) + 1;
      title = `💬 Deeskaliert`;
      text = `Statt zu duellieren quatscht ihr einfach. ${npc.name} lacht: „Auch gut!"\n\n+18 XP 💬 · +Freundschaft\n🕘 ${adv} Minuten vergehen.`;
    } else if (result === 'flee') {
      title = `🏃 Abgehauen`;
      text = `Du machst dich aus dem Staub. ${npc.name} ruft dir hinterher: „Feigling! 😄"\n🕘 ${adv} Minuten vergehen.`;
    } else {
      title = `🤝 Unentschieden`;
      text = `Ihr geht beide gleichzeitig zu Boden. Ehrenvolles Remis!\n🕘 ${adv} Minuten vergehen.`;
    }
    Stats.save();
    if (window.NPCs && NPCs.onEvent) NPCs.onEvent();
    if (window.Achieve) Achieve.check();
    UI.dialog({ title, text, choices });
    B = null;
    };
    // Cutscene ausblenden (Pixelwirbel zurück), dann Ergebnis im Tandem zeigen
    if (window.BattleScene && BattleScene.active()) { UI.closeDialog(); BattleScene.exit(present); }
    else present();
  }

  // ===================================================== Attacken lernen
  function learnFlow(npc, moveId) {
    const mv = MOVES[moveId]; if (!mv) return;
    const d = Stats.data;
    if (knows(moveId)) { UI.toast('Kennst du schon!'); return; }
    d.knownMoves.push(moveId);
    d.movesLearned[moveId] = npc.id;
    Sfx.fanfare();
    if (window.Game && Game.confetti) Game.confetti(24);
    const flavor = `${npc.name} bringt dir „${mv.name}" bei! ${mv.icon}\n${TYPE_ICON[mv.type]} ${TYPE_NAME[mv.type]} – ${mv.desc}`;
    if (d.moveSet.length < 4) {
      d.moveSet.push(moveId);
      Stats.save();
      UI.dialog({ title: `📖 Neue Attacke gelernt!`, text: `${flavor}\n\n✅ Direkt ausgerüstet (Slot ${d.moveSet.length}/4).` });
    } else {
      Stats.save();
      replaceFlow(moveId, flavor);
    }
  }

  function replaceFlow(newId, flavor) {
    const d = Stats.data;
    const choices = d.moveSet.map((id, i) => {
      const mv = MOVES[id];
      return {
        label: `${mv.icon} ${mv.name} vergessen`, sub: `${TYPE_ICON[mv.type]} ${TYPE_NAME[mv.type]}`,
        fn: () => { d.moveSet[i] = newId; Stats.save(); UI.toast(`${MOVES[newId].icon} ${MOVES[newId].name} ausgerüstet!`); }
      };
    });
    choices.push({ label: 'Nicht ausrüsten (nur lernen)', sub: 'Bleibt in deiner Sammlung' });
    UI.dialog({ title: '📖 Attacke ersetzen?', text: `${flavor}\n\nDu kennst schon 4 Attacken. Welche soll weichen?`, choices });
  }

  // ===================================================== Verwaltung (am L-Sofa)
  function manage() {
    const d = Stats.data;
    let html = `<div class="dlg-text">Ausgerüstet (max 4) – tippe zum Ab-/Anlegen:</div>`;
    const choices = [];
    d.knownMoves.forEach(id => {
      const mv = MOVES[id]; if (!mv) return;
      const on = d.moveSet.includes(id);
      choices.push({
        label: `${on ? '✅' : '⬜'} ${mv.icon} ${mv.name}`,
        sub: `${TYPE_ICON[mv.type]} ${TYPE_NAME[mv.type]} – ${mv.desc}`,
        keep: true,
        fn: () => {
          if (on) {
            if (d.moveSet.length <= 1) { UI.toast('Mindestens eine Attacke musst du dabei haben!'); return; }
            d.moveSet = d.moveSet.filter(x => x !== id);
          } else {
            if (d.moveSet.length >= 4) { UI.toast('Slots voll! Erst eine ablegen.'); return; }
            d.moveSet.push(id);
          }
          Sfx.click(); Stats.save(); manage();
        }
      });
    });
    // Tasche-Übersicht
    const bagIds = Object.keys(ITEMS).filter(id => (d.bag[id] || 0) > 0);
    const bagTxt = bagIds.length ? bagIds.map(id => `${ITEMS[id].icon}×${d.bag[id]}`).join(' ') : 'leer (an der Bar kaufen)';
    choices.push({ label: '🎒 Tasche ansehen', sub: bagTxt, keep: true, fn: () => { /* nur Info */ } });
    choices.push({ label: 'Fertig' });
    UI.dialog({ title: '⚔️ Attacken & Tasche', html, choices });
  }

  // ===================================================== Bar: Items kaufen
  function barShop() {
    const d = Stats.data;
    const choices = Object.keys(ITEMS).map(id => {
      const it = ITEMS[id];
      return {
        label: `${it.icon} ${it.name} – ${it.price} 🪙`, sub: `${it.desc} (hast: ${d.bag[id] || 0})`,
        disabled: d.coins < it.price, keep: true,
        fn: () => {
          if (d.coins < it.price) return;
          Stats.addCoins(-it.price);
          d.bag[id] = (d.bag[id] || 0) + 1;
          Sfx.coin(); UI.toast(`${it.icon} ${it.name} gekauft!`);
          barShop();
        }
      };
    });
    choices.push({ label: 'Fertig' });
    UI.dialog({ title: '🎒 Kampf-Vorrat (Bag)', text: `Items für Stimmungs-Duelle. Münzen: ${d.coins} 🪙`, choices });
  }

  return {
    MOVES, TEACHES, ITEMS, TYPE_ICON, TYPE_NAME,
    startDuel, startBossDuel, heartsOf, pendingTeach, nextTeach, learnFlow, manage, barShop, knows,
    strengthOf, DRINK_BUFFS, currentMojo, playerMaxMojo, heal,
  };
})();
window.Combat = Combat;
