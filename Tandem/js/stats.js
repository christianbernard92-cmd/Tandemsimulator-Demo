// ===== Tandem – XP, Level, Münzen, Skills, Rekorde, Spielstand =====
const Stats = (() => {
  const SAVE_KEY = 'tandem_save_v2';
  const OLD_KEY = 'tandem_save_v1';

  const categories = [
    { id: 'trinken', name: 'Trinken', icon: '🍺' },
    { id: 'quatschen', name: 'Quatschen', icon: '💬' },
    { id: 'tischtennis', name: 'Tischtennis', icon: '🏓' },
    { id: 'kicker', name: 'Kicker', icon: '⚽' },
    { id: 'tetris', name: 'Tetris', icon: '🕹️' },
    { id: 'darts', name: 'Darts', icon: '🎯' },
  ];

  const skills = [
    // Kampf-Skills (helfen direkt im Duell) – Kosten steigen je Stufe um 1€
    { id: 'kraft', name: 'Schlagkraft', icon: '💪', desc: '+1 Power auf alle Attacken pro Stufe', combat: true },
    { id: 'leben', name: 'Ausdauer', icon: '❤️', desc: '+10 Mojo (Leben) im Duell pro Stufe', combat: true },
    { id: 'panzer', name: 'Deckung', icon: '🧱', desc: '-1 erlittener Schaden pro Stufe', combat: true },
    // Alltags-Skills (kosmetisch / kleine Boni)
    { id: 'tempo', name: 'Flinke Füße', icon: '👟', desc: '+6% Lauftempo pro Stufe' },
    { id: 'trinkfest', name: 'Trinkfest', icon: '🍺', desc: 'Weniger Schwips pro Getränk' },
    { id: 'charisma', name: 'Charisma', icon: '😎', desc: '+10% XP beim Quatschen pro Stufe' },
    { id: 'reflexe', name: 'Reflexe', icon: '⚡', desc: 'Hilft bei Tischtennis, Kicker & Darts' },
    { id: 'koepfchen', name: 'Köpfchen', icon: '🧠', desc: 'Tetris langsamer, +5% Tetris-XP pro Stufe' },
  ];
  const SKILL_MAX = 10;

  // Style-Shop (am L-Sofa kaufbar)
  const HATS = [
    { id: 'cap', name: 'Käppi', icon: '🧢', price: 10 },
    { id: 'beanie', name: 'Beanie', icon: '🧶', price: 18 },
    { id: 'party', name: 'Partyhut', icon: '🥳', price: 30 },
    { id: 'crown', name: 'Krone', icon: '👑', price: 75 },
  ];

  // ---- Plot: Man betritt das Tandem um 21:00, um 03:00 geht man heim ----
  const START_HOUR = 21;
  const NIGHT_LENGTH = 360;   // 21:00 -> 03:00 = 6 Stunden
  const TIME_SCALE = 0.4;     // Zeit vergeht langsamer -> mehr pro Abend möglich

  let data = null;

  function freshData(look, name) {
    const xp = {}; categories.forEach(c => { xp[c.id] = 0; });
    const sk = {}; skills.forEach(s => { sk[s.id] = 0; });
    return {
      name, look, xp, skills: sk,
      coins: 0,
      minutes: 0,        // verstrichene Minuten seit 21:00
      night: 1,
      schwips: 0,
      chestLooted: false,
      secretFound: false,
      // Nacht-Zähler (werden jede Nacht zurückgesetzt)
      drinks: 0, waters: 0, smokes: 0, talks: 0,
      wins: {}, plays: {},
      quests: {}, questsDone: 0,
      lastQuestNpc: null,   // zuletzt abgeschlossene Quest-Person (nicht zweimal hintereinander)
      arcCooldown: {},      // npcId -> life.quests-Wert, ab dem die Person wieder Quests gibt
      duelsToday: [],       // wen man heute schon herausgefordert hat (1×/Tag)
      lostTonight: false,   // nach Niederlage: keine weiteren Duelle heute
      offerSlots: [],       // max 3 NPCs zeigen heute "!" (täglich gewürfelt)
      mangoCaught: false,   // Mango eingefangen, Belohnung noch bei Madita abholen
      drinkBuff: null,      // Getränke-Bonus für das nächste Duell (Buff-Id)
      mojo: null,           // Lebenspunkte fürs Duell – bleiben über den Abend (null = voll)
      chain: {},         // npcId -> aktueller Quest-Index der Questreihe (persistent)
      attending: [],     // wer ist heute Abend da (pro Abend gewürfelt)
      jonnyWarn: 0,      // Sperrstunden-Ansagen schon gemacht (Bitmaske)
      npcSeen: [], greeted: {},
      events: [], boosts: [],
      nightXP: 0, nightCoins: 0, nightWins: 0,
      dogActive: false,
      nightSetup: -1,    // für welchen Abend Bar/Nebenraum gewürfelt wurden
      barStock: { spezi: 4, mate: 4 }, ipaNight: false,
      sideRoom: null,    // { mode, theme, keyFrom, hasKey, entered, looted, keyTile }
      // Persistent über alle Nächte
      friends: {},       // npcId -> Punkte
      storiesSeen: {},   // npcId -> höchste gezeigte Herz-Stufe (3/5)
      gifts: [],         // gekaufte, noch nicht überreichte Geschenke (npcIds)
      giftShop: [],      // heute Abend an der Bar kaufbare Geschenke (npcIds)
      hatsOwned: [],
      // ---- Kampfsystem (Stimmungs-Duelle) ----
      knownMoves: ['prost', 'konterspruch'],   // alle gelernten Attacken
      moveSet: ['prost', 'konterspruch'],       // ausgerüstet (max 4)
      movesLearned: {},                          // moveId -> npcId (wer hat's beigebracht)
      bag: { wasser: 2, spezi: 1 },              // Item-Vorrat fürs Duell
      // ---- Story-Arc gegen die Szene-Bar Samok (persistent über alle Nächte) ----
      story: { ch: 0, state: 'locked', prep: 0, bossArriveShown: false, luredAway: null, bossWins: 0 },
      achieved: [],
      upgrades: [],      // gekaufte Tandem-Ausbauten (ids)
      renown: 0,         // Renommee gesamt -> Tandem-Stufe
      tandemSeen: 1,     // bis zu welcher Tandem-Stufe Meilenstein gezeigt
      monthRenown: 0,    // Renommee in diesem Monat (für Monatsziel)
      monthKey: '1-1',   // jahr-monat zur Erkennung des Monatswechsels
      records: { tetris: 0, kicker: 0, darts: 0, night: 0 },
      history: [],       // vergangene Abende: { night, score, rank, thu, month, year }
      life: { drinks: 0, waters: 0, smokes: 0, talks: 0, quests: 0, coins: 0, wins: 0, plays: 0, nights: 0, duels: 0 },
      introSeen: false,
      pos: null,
    };
  }

  // Eine neue Nacht: Nacht-Zähler zurücksetzen, Charakter & Fortschritt behalten
  function newNight() {
    data.night++;
    data.life.nights++;
    data.minutes = 0;
    data.schwips = 0;
    data.drinks = 0; data.waters = 0; data.smokes = 0; data.talks = 0;
    data.wins = {}; data.plays = {};
    // Hol-Quests (fetch) sind abend-übergreifend: laufende behalten (Quest + „Inventar"/got-Status),
    // damit man Gegenstände an einem Abend abholt und an einem späteren Abend abgibt.
    const keptQuests = {};
    if (window.NPCs && NPCs.activeQuest && NPCs.byId) {
      for (const id in data.quests) {
        const st = data.quests[id];
        if (!st || !st.taken) continue;
        const npc = NPCs.byId(id);
        if (!npc) continue;
        const q = NPCs.activeQuest(npc);
        if (q && q.type === 'fetch') {
          keptQuests[id] = { taken: true, ready: !!st.ready, talked: false, got: !!st.got, base: st.base || {} };
        }
      }
    }
    data.quests = keptQuests; data.questsDone = 0; data.lastQuestNpc = null;
    data.duelsToday = []; data.lostTonight = false; data.offerSlots = []; data.drinkBuff = null; data.mojo = null; data.mangoCaught = false;   // Mojo zu Donnerstag-Beginn wieder voll
    data.attending = []; data.jonnyWarn = 0;   // chain bleibt erhalten
    data.npcSeen = []; data.greeted = {};
    data.events = []; data.boosts = [];
    data.nightXP = 0; data.nightCoins = 0; data.nightWins = 0;
    data.dogActive = false;
    data.nightSetup = -1;
    data.barStock = { spezi: 4, mate: 4 }; data.ipaNight = false;
    data.sideRoom = null;
    data.giftShop = [];   // neues Tagesangebot wird in setupNight gewürfelt (gekaufte bleiben)
    data.pos = null;
    save();
  }

  // ---- Kalender: Tandem hat nur donnerstags offen ----
  function cal() {
    const n = data.night;
    return {
      thu: ((n - 1) % 4) + 1,
      month: (Math.floor((n - 1) / 4) % 12) + 1,
      year: Math.floor((n - 1) / 48) + 1,
    };
  }
  function dayLabel() {
    const c = cal();
    return `${c.thu}. Donnerstag · Monat ${c.month}` + (c.year > 1 ? ` · Jahr ${c.year}` : '');
  }

  // ---- Renommee & Tandem-Stufe ----
  const TANDEM_TITLES = [
    'Verstaubte Bruchbude', 'Geheimtipp', 'Beliebter Treff', 'Szene-Laden',
    'Stadtbekanntes Tandem', 'Kult-Institution', 'Legende der Stadt',
  ];
  const renownToNext = l => 60 + (l - 1) * 45;
  function tandemInfo() {
    let l = 1, rest = data.renown || 0;
    while (rest >= renownToNext(l)) { rest -= renownToNext(l); l++; }
    return { level: l, into: rest, need: renownToNext(l), title: TANDEM_TITLES[Math.min(l - 1, TANDEM_TITLES.length - 1)] };
  }
  function addRenown(n) {
    if (n <= 0) return;
    data.renown += n;
    data.monthRenown += n;
    UI.updateHUD();
    save();
  }
  function monthGoal() {
    const c = cal();
    return 80 + (c.month - 1) * 25 + (c.year - 1) * 60;
  }

  function hasUpgrade(id) { return data.upgrades.includes(id); }

  // XP nötig für Aufstieg von Level l auf l+1
  const xpToNext = l => 100 + (l - 1) * 50;

  function levelOf(xpVal) {
    let l = 1, rest = xpVal || 0;
    while (rest >= xpToNext(l)) { rest -= xpToNext(l); l++; }
    return { level: l, into: rest, need: xpToNext(l) };
  }

  function addXP(catId, amount) {
    if (amount <= 0) return;
    if (catId === 'quatschen') amount = Math.round(amount * (1 + 0.10 * data.skills.charisma));
    if (catId === 'tetris') amount = Math.round(amount * (1 + 0.05 * data.skills.koepfchen));
    // Event-Boosts (Happy Hour, DJ-Set, ...)
    if (window.Events) {
      const m = Events.xpMult(catId);
      if (m !== 1) amount = Math.round(amount * m);
    }
    // Best-Friend-Perks (passive XP-Boni durch maxed Freundschaften)
    if (window.NPCs && NPCs.bffXpMult) {
      const bm = NPCs.bffXpMult(catId);
      if (bm !== 1) amount = Math.round(amount * bm);
    }
    // Tandem-Ausbau-Boni (Jukebox, gemütliche Sofas, Profi-Dartscheibe)
    if (window.Upgrades) {
      const um = Upgrades.xpMult(catId);
      if (um !== 1) amount = Math.round(amount * um);
    }
    const before = levelOf(data.xp[catId]).level;
    data.xp[catId] = (data.xp[catId] || 0) + amount;
    data.nightXP += amount;
    const after = levelOf(data.xp[catId]).level;
    const cat = categories.find(c => c.id === catId);
    UI.toast(`+${amount} XP ${cat.icon} ${cat.name}`);
    if (window.Game && Game.fxText) Game.fxText(`+${amount} ${cat.icon}`, '#ffd24a');
    if (after > before) {
      let earned = 0;
      for (let l = before + 1; l <= after; l++) earned += l;
      data.coins += earned;
      data.nightCoins += earned; data.life.coins += earned;
      const renGain = after - before;   // +1 Renommee pro neuem Level (Soft-Skill-Aufstieg)
      addRenown(renGain);
      Sfx.level();
      if (window.Game && Game.confetti) Game.confetti();
      setTimeout(() => {
        UI.toast(`⭐ Level ${after} in ${cat.name}! +${earned} 🪙 · +${renGain} 🏛️ Renommee`);
        Sfx.coin();
      }, 350);
    }
    UI.updateHUD();
    save();
    if (window.Achieve) Achieve.check();
  }

  function addCoins(n) {
    data.coins += n;
    if (n > 0) {
      data.nightCoins += n;
      data.life.coins += n;
      Sfx.coin();
    }
    UI.updateHUD();
    save();
    if (window.Achieve) Achieve.check();
  }

  function addTime(min) {
    const add = Math.max(1, Math.round(min * TIME_SCALE));
    data.minutes = Math.min(NIGHT_LENGTH, data.minutes + add);
    // Schwips baut sich mit der Zeit ab
    data.schwips = Math.max(0, data.schwips - add * 0.05);
    UI.updateHUD();
    save();
    return add;   // tatsächlich verstrichene Minuten (für Anzeige)
  }

  // Pro Schritt (Kachel) vergeht genau eine Minute (unskaliert, ohne Dauer-Save)
  function tickMinute() {
    if (data.minutes >= NIGHT_LENGTH) return;
    data.minutes += 1;
    data.schwips = Math.max(0, data.schwips - 0.05);
    UI.updateHUD();
  }

  function isOver() { return data && data.minutes >= NIGHT_LENGTH; }

  function clockText() {
    const c = cal();
    const total = (START_HOUR * 60 + data.minutes) % (24 * 60);
    const h = Math.floor(total / 60), m = total % 60;
    return `🗓️ Do${c.thu}·M${c.month} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function skillCost(id) {
    const s = skills.find(x => x.id === id);
    if (s && s.combat) return ((data.skills[id] || 0) + 1) * 5;   // 5,10,15,… (teuer – echte Investition)
    return (data.skills[id] + 1) * 3;
  }
  // Niederlage gegen Nicht-Boss: die Hälfte der HEUTE gewonnenen (und noch vorhandenen)
  // Münzen & XP geht verloren (Renommee bleibt).
  function loseNightGains() {
    const coinLoss = Math.min(data.coins, Math.floor((data.nightCoins || 0) / 2));
    data.coins -= coinLoss;
    data.nightCoins = Math.max(0, (data.nightCoins || 0) - coinLoss);
    let xpLoss = Math.floor((data.nightXP || 0) / 2);
    const xpTotal = xpLoss;
    data.nightXP = Math.max(0, (data.nightXP || 0) - xpLoss);
    let guard = 0;
    while (xpLoss > 0 && guard++ < 500) {
      const withXp = categories.filter(c => (data.xp[c.id] || 0) > 0);
      if (!withXp.length) break;
      const per = Math.max(1, Math.floor(xpLoss / withXp.length));
      for (const c of withXp) {
        const take = Math.min(per, data.xp[c.id], xpLoss);
        data.xp[c.id] -= take; xpLoss -= take;
        if (xpLoss <= 0) break;
      }
    }
    save();
    return { coinLoss, xpLoss: xpTotal };
  }

  // Kampf-Boni aus den Skills (von combat.js genutzt)
  function combatBonus() {
    return {
      power: (data.skills.kraft || 0),         // +1 Power je Stufe
      mojo: (data.skills.leben || 0) * 10,     // +10 Leben je Stufe
      def: (data.skills.panzer || 0),          // -1 Schaden je Stufe
    };
  }

  function buySkill(id) {
    const cost = skillCost(id);
    if (data.skills[id] >= SKILL_MAX || data.coins < cost) return false;
    data.coins -= cost;
    data.skills[id]++;
    Sfx.level();
    UI.updateHUD();
    save();
    if (window.Achieve) Achieve.check();
    return true;
  }

  function buyHat(id) {
    const hat = HATS.find(h => h.id === id);
    if (!hat || data.hatsOwned.includes(id) || data.coins < hat.price) return false;
    data.coins -= hat.price;
    data.hatsOwned.push(id);
    data.look.hat = id;
    Sfx.fanfare();
    UI.updateHUD();
    save();
    if (window.Achieve) Achieve.check();
    return true;
  }

  // Tandem-Ausbau kaufen (Upgrade-Definitionen liegen in upgrades.js)
  function buyUpgrade(id, cost) {
    if (data.upgrades.includes(id) || data.coins < cost) return false;
    data.coins -= cost;
    data.upgrades.push(id);
    Sfx.fanfare();
    UI.updateHUD();
    save();
    if (window.Achieve) Achieve.check();
    return true;
  }

  // fehlende Felder rekursiv auffüllen (für Updates alter Spielstände)
  function mergeDeep(target, src) {
    for (const k in src) {
      const v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        if (!target[k] || typeof target[k] !== 'object') target[k] = {};
        mergeDeep(target[k], v);
      } else if (!(k in target)) {
        target[k] = v;
      }
    }
  }

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { }
  }
  function load() {
    try {
      let raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        // Migration vom alten Spielstand (v1): Charakter & XP übernehmen
        const old = localStorage.getItem(OLD_KEY);
        if (!old) return false;
        const o = JSON.parse(old);
        data = freshData(o.look, o.name || 'Held');
        ['xp', 'skills'].forEach(k => { if (o[k]) Object.assign(data[k], o[k]); });
        if (o.coins) data.coins = o.coins;
        if (o.secretFound) data.secretFound = o.secretFound;
        if (o.chestLooted) data.chestLooted = o.chestLooted;
        localStorage.removeItem(OLD_KEY);
        save();
        return true;
      }
      data = JSON.parse(raw);
      mergeDeep(data, freshData(data.look, data.name));
      return true;
    } catch (e) { return false; }
  }
  function hasSave() {
    try { return !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY)); } catch (e) { return false; }
  }
  function reset() {
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_KEY); } catch (e) { }
    data = null;
  }
  function newGame(look, name) { data = freshData(look, name); save(); }

  return {
    categories, skills, SKILL_MAX, HATS, START_HOUR, NIGHT_LENGTH,
    get data() { return data; },
    levelOf, addXP, addCoins, addTime, tickMinute, isOver, clockText, cal, dayLabel,
    addRenown, tandemInfo, monthGoal, hasUpgrade, buyUpgrade,
    skillCost, buySkill, buyHat, combatBonus, loseNightGains,
    newGame, newNight, save, load, hasSave, reset,
  };
})();
