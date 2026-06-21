// ===== Tandem – Story-Arc: „Rettet das Tandem" gegen die Szene-Bar SAMOK =====
// Roter Faden / kritischer Pfad in 3 Kapiteln. Jedes Kapitel:
//   1) Trigger: das Tandem erreicht eine bestimmte Stufe -> ein Samok-Späher taucht auf
//   2) Vorbereitung: gewinne X Übungs-Duelle gegen Stammgäste  (gibt den Kämpfen Sinn!)
//   3) Boss-Duell gegen den Samok-Rivalen:
//        Sieg  -> großer Renommee-Schub + Plot-Beat (Tandem wächst)
//        Niederlage -> Samok wirbt einen Stammgast für die nächste Nacht ab (Konsequenz)
const Story = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CHAPTERS = [
    {
      n: 1, title: 'Samok wird neugierig',
      triggerLevel: 2, lockGoal: 'Tandem auf Stufe 2 bringen',
      prepTarget: 2,
      scout: 'Ein schmaler Typ in teuren Sneakers lehnt plötzlich an eurer Bar und mustert den Laden. „Na, das ist also das berühmte Tandem? Niedlich. Im Samok ist deutlich mehr los. Mal sehen, ob hier überhaupt jemand kämpfen kann."',
      prepNote: 'Zeig\'s ihm: Gewinn 2 Übungs-Duelle gegen Stammgäste (sprich sie an → ⚔️ herausfordern). Dann tritt Levi gegen dich an.',
      arrive: 'Levi knackt mit den Fingern. „Genug aufgewärmt. Du und ich. Jetzt."',
      boss: { id: 'samok_levi', name: 'Levi · Samok', arche: 'reflex', max: 110, moves: ['konter', 'bullseye', 'schmetterball', 'bananenflanke', 'storytime'], taunt: '„Reflexe sind alles – und die hab ich gepachtet."' },
      winRenown: 12, winCoins: 8,
      win: 'Levi schnauft, sichtlich beeindruckt. „…nicht schlecht. Okay. Das Tandem hat doch was." Er zieht ab – und die Geschichte macht die Runde. Plötzlich ist das Tandem Stadtgespräch!',
      lose: 'Levi grinst überheblich und winkt einem deiner Stammgäste zu: „Komm doch mal im Samok vorbei – hier ist\'s eh tot."',
    },
    {
      n: 2, title: 'Samok macht Druck',
      triggerLevel: 3, lockGoal: 'Tandem auf Stufe 3 bringen',
      prepTarget: 3,
      scout: 'Mara, Samoks lauteste Stimme, baut sich vor dir auf. „Levi war nur das Vorspiel. Ich trink dich unter den Tisch, bevor du Pieps sagst – und nehm dir die halbe Stammkundschaft mit."',
      prepNote: 'Mach dich bereit: gewinn 3 Übungs-Duelle gegen Stammgäste, dann ist Mara dran.',
      arrive: 'Mara knallt ein leeres Glas auf den Tresen. „Auf geht\'s, Held."',
      boss: { id: 'samok_mara', name: 'Mara · Samok', arche: 'party', max: 148, moves: ['prost', 'shot', 'bierdusche', 'mexikaner', 'anstossen'], taunt: '„Party ist mein Heimspiel. Dein Schwips wird dich verraten."' },
      winRenown: 20, winCoins: 12,
      win: 'Mara prostet dir anerkennend zu. „Verdammt. Ihr seid härter als gedacht." Das Tandem füllt sich – sogar Samok-Gäste schielen neugierig rüber.',
      lose: 'Mara lacht dröhnend und nimmt einen deiner Leute mit zur Tür: „Bei uns gibt\'s die besseren Drinks, glaub mir!"',
    },
    {
      n: 3, title: 'Showdown mit Samok',
      triggerLevel: 4, lockGoal: 'Tandem auf Stufe 4 bringen',
      prepTarget: 3,
      scout: 'Die Tür geht auf, der Lärm verstummt. Samir, der Chef von Samok persönlich, betritt das Tandem. „Ihr kostet mich Gäste. Das endet heute. Ein Duell – alles oder nichts. Verlierst du, ist dieser Laden Geschichte."',
      prepNote: 'Das wird hart. Gewinn 3 Übungs-Duelle und lern alles, was deine Freunde dir beibringen – dann stell dich Samir.',
      arrive: 'Samir legt in aller Ruhe sein Jackett ab. „Genug geredet. Zeig mir, was dieser Laden wirklich draufhat."',
      boss: { id: 'samok_samir', name: 'Samir · Samok-Chef', arche: 'koepfchen', max: 185, moves: ['viererreihe', 'galaxybrain', 'vorausdenken', 'faktencheck', 'kombo', 'konterspruch'], taunt: '„Ich habe jeden Trick schon gesehen. Du hast keine Chance."' },
      winRenown: 40, winCoins: 25, finale: true,
      win: 'Samir starrt ungläubig auf die leere Mojo-Leiste. Dann lächelt er, fast respektvoll, und reicht dir die Hand. „…Das Tandem bleibt. Ihr habt es euch verdient." Der ganze Laden tobt – das Tandem ist GERETTET und auf dem Weg zur echten Legende! 🍻🏆',
      lose: 'Samir schüttelt langsam den Kopf. „Schade. Dann nehm ich mir eben, was ich kriegen kann." Einer deiner Stammgäste folgt ihm zögernd nach draußen.',
    },
  ];

  function s() { return Stats.data && Stats.data.story; }
  function chapter() { const st = s(); return st ? CHAPTERS[st.ch] : null; }
  function level() { return Stats.tandemInfo().level; }
  // Welcher Rivale läuft gerade physisch im Tandem herum? (nur während des Boss-Kampfs)
  function activeRival() {
    const st = s(); if (!st || st.state !== 'boss') return null;
    const ch = CHAPTERS[st.ch]; return ch ? ch.boss.id : null;
  }
  // ein Overlay offen? -> dann keine Story-Popups, um nichts zu unterbrechen
  function busy() { return !!document.querySelector('.overlay:not(.hidden)'); }

  // ------------------------------------------------------ HUD-Tracker-Text
  function hudText() {
    const st = s(); if (!st) return '📖 …';
    if (st.state === 'complete') return '🏆 Tandem gerettet!';
    const ch = CHAPTERS[st.ch]; if (!ch) return '🏆 Tandem gerettet!';
    if (st.state === 'locked') return `📖 K${ch.n}: → Stufe ${ch.triggerLevel}`;
    if (st.state === 'prep') return `🥊 K${ch.n}: Übung ${st.prep}/${ch.prepTarget}`;
    if (st.state === 'boss') return `⚔️ K${ch.n}: ${ch.boss.name.split(' ')[0]}!`;
    return '📖 …';
  }

  // ------------------------------------------------------ Ticker (aus dem Game-Loop)
  function tick() {
    const st = s(); if (!st || st.state === 'complete') return;
    if (busy()) return;                 // nie ein Popup über einen offenen Dialog werfen
    const ch = CHAPTERS[st.ch]; if (!ch) { st.state = 'complete'; Stats.save(); return; }

    // 1) Kapitel-Trigger: Stufe erreicht -> Späher taucht auf, Vorbereitung beginnt
    if (st.state === 'locked' && level() >= ch.triggerLevel) {
      st.state = 'prep'; st.prep = 0; st.bossArriveShown = false; Stats.save();
      UI.updateHUD();
      showScout(ch);
      return;
    }
    // 2) Vorbereitung fertig -> Rivale fordert dich heraus
    if (st.state === 'boss' && !st.bossArriveShown) {
      st.bossArriveShown = true; Stats.save();
      UI.updateHUD();
      showArrive(ch);
      return;
    }
  }

  function showScout(ch) {
    Sfx.plop();
    UI.banner('🍸', `Samok · Kapitel ${ch.n}`, 'Die Szene-Bar Samok wird auf euch aufmerksam…');
    UI.dialog({
      title: `🍸 Samok schickt jemanden vorbei`,
      html: `<div class="dlg-text">${esc(ch.scout)}</div>` +
        `<div class="dlg-text" style="color:#8a4a22"><b>🎯 Kapitel ${ch.n}: ${esc(ch.title)}</b><br>${esc(ch.prepNote)}</div>`,
      choices: [{ label: 'Das werden wir ja sehen!' }],
    });
  }

  function showArrive(ch) {
    Sfx.plop();
    UI.banner('⚔️', `${ch.boss.name}`, 'Der Samok-Champion ist im Tandem!');
    UI.dialog({
      title: `⚔️ ${esc(ch.boss.name)} fordert dich`,
      html: `<div class="dlg-text">${esc(ch.arrive)}</div>` +
        `<div class="dlg-text"><b>${esc(ch.boss.name.split(' ')[0])} steht jetzt mitten im Tandem</b> (⚔️). Sprich ihn an, wenn du bereit bist – oder fordere ihn direkt heraus. (Erst noch Items kaufen / Attacken ausrüsten geht auch.)</div>`,
      choices: [
        { label: '⚔️ Jetzt herausfordern!', fn: () => startBoss() },
        { label: 'Gleich – erst vorbereiten' },
      ],
    });
  }

  // ------------------------------------------------------ Übungs-Duell gewonnen
  function onDuelWin(npc) {
    const st = s(); if (!st || st.state !== 'prep') return;
    const ch = CHAPTERS[st.ch]; if (!ch) return;
    st.prep = (st.prep || 0) + 1; Stats.save();
    if (st.prep >= ch.prepTarget) {
      st.state = 'boss'; st.bossArriveShown = false; Stats.save();
      setTimeout(() => UI.toast(`🔥 Bereit! ${ch.boss.name} wartet auf dein Duell (📖).`), 600);
    } else {
      setTimeout(() => UI.toast(`🥊 Samok-Vorbereitung: ${st.prep}/${ch.prepTarget} Übungs-Duelle`), 600);
    }
    UI.updateHUD();
  }

  // ------------------------------------------------------ Boss-Duell starten
  function startBoss() {
    const st = s(); if (!st || st.state !== 'boss') { UI.toast('Gerade kein Boss-Duell verfügbar.'); return; }
    const ch = CHAPTERS[st.ch]; if (!ch) return;
    Combat.startBossDuel(ch.boss, (result, adv) => bossResult(ch, result, adv));
  }

  function bossResult(ch, result, adv) {
    const st = s();
    if (result === 'win') {
      Stats.addRenown(ch.winRenown);
      Stats.addCoins(ch.winCoins);
      st.bossWins = (st.bossWins || 0) + 1;
      // Kapitel abschließen -> nächstes (oder Arc komplett)
      st.ch++; st.prep = 0; st.bossArriveShown = false;
      st.state = st.ch >= CHAPTERS.length ? 'complete' : 'locked';
      Stats.save();
      Sfx.fanfare();
      if (window.Game && Game.confetti) Game.confetti(48);
      UI.banner('🏆', 'Sieg gegen Samok!', ch.finale ? 'Das Tandem ist gerettet!' : 'Das Tandem wächst!');
      let extra = `\n\nBelohnung: +${ch.winRenown} Renommee · +${ch.winCoins} 🪙\n🕘 ${adv} Minuten vergehen.`;
      if (ch.finale) extra += `\n\n✨ Du hast den gesamten Samok-Arc gemeistert. Das Tandem ist offiziell unantastbar – jetzt geht\'s nur noch darum, eine LEGENDE zu werden.`;
      UI.dialog({ title: ch.finale ? '🏆 TANDEM GERETTET!' : `🏆 Kapitel ${ch.n} gemeistert!`, text: ch.win + extra });
    } else {
      // Niederlage (oder Remis): der Abend ist gelaufen – gleiche Konsequenz wie ein Rauswurf
      Sfx.miss();
      UI.dialog({
        title: '💔 Niederlage gegen Samok',
        text: `${ch.lose}\n\nDas hat dich den ganzen Abend gekostet – Samok triumphiert und der Laden ist blamiert. Der Abend ist vorbei.\n\nNächsten Donnerstag neuer Versuch: trainier weiter, lern Attacken und stell dich ${ch.boss.name} erneut.`,
        choices: [{ label: 'Mist…', fn: () => { if (window.Game && Game.endNight) Game.endNight('bossloss'); } }],
      });
    }
    UI.updateHUD();
  }

  // wählt einen Stammgast, den Samok bei einer Niederlage abwirbt (gilt nächste Nacht)
  function lureAway() {
    const st = s();
    const ids = NPCs.ROSTER.map(n => n.id).filter(id => id !== 'erci');
    // bevorzugt jemanden, mit dem du befreundet bist (schmerzt mehr)
    const friends = ids.filter(id => (Stats.data.friends[id] || 0) >= 3);
    st.luredAway = pick(friends.length ? friends : ids);
    Stats.save();
  }

  // beim Nacht-Start: abgeworbenen Stammgast aus der heutigen Gästeliste streichen
  function applyNightStart() {
    const d = Stats.data, st = s();
    if (!st || !st.luredAway) return;
    const id = st.luredAway; st.luredAway = null;
    if (d.attending && d.attending.includes(id)) d.attending = d.attending.filter(x => x !== id);
    const npc = NPCs.byId(id);
    Stats.save();
    setTimeout(() => UI.toast(`💔 ${npc ? npc.name : 'Jemand'} hängt heute bei Samok ab – abgeworben!`), 1900);
  }

  // ------------------------------------------------------ Story-Panel (📖)
  function panel() {
    const st = s(); if (!st) return;
    if (st.state === 'complete') {
      UI.dialog({
        title: '🏆 Das Tandem ist gerettet',
        html: `<div class="dlg-text">Du hast Samok in drei Kapiteln in die Schranken gewiesen. Der Laden ist gesichert und auf dem Weg zur <b>Legende der Stadt</b>.</div>` +
          `<div class="dlg-text">Boss-Siege gegen Samok: <b>${st.bossWins || 0}</b></div>`,
        choices: [{ label: 'Auf das Tandem! 🍻' }],
      });
      return;
    }
    const ch = CHAPTERS[st.ch];
    let body = `<div class="dlg-text"><b>📖 Kapitel ${ch.n}: ${esc(ch.title)}</b></div>`;
    body += `<div class="dlg-text">🏛️ Tandem-Stufe ${level()} · Renommee ${Stats.data.renown}</div>`;
    const choices = [];
    if (st.state === 'locked') {
      body += `<div class="dlg-text">🎯 Ziel: <b>${esc(ch.lockGoal)}</b> – dann wird Samok auf euch aufmerksam. Sammle Renommee durch Freundschaften, Quests, Siege und einen starken Nacht-Score.</div>`;
    } else if (st.state === 'prep') {
      body += `<div class="dlg-text">🥊 <b>Vorbereitung:</b> Übungs-Duelle gewonnen: <b>${st.prep}/${ch.prepTarget}</b><br>${esc(ch.prepNote)}</div>`;
    } else if (st.state === 'boss') {
      body += `<div class="dlg-text">⚔️ <b>${esc(ch.boss.name)}</b> wartet auf dein Boss-Duell!<br><i>${esc(ch.boss.taunt)}</i></div>`;
      body += `<div class="dlg-text" style="color:#a33">⚠️ Niederlage = Samok wirbt einen Stammgast ab. Tipp: erst Items an der Bar kaufen & Attacken ausrüsten.</div>`;
      choices.push({ label: `⚔️ ${ch.boss.name} herausfordern!`, fn: () => startBoss() });
    }
    choices.push({ label: 'Schließen' });
    UI.dialog({ title: '📖 Story – Rettet das Tandem', html: body, choices });
  }

  return { tick, hudText, onDuelWin, startBoss, applyNightStart, panel, activeRival, CHAPTERS };
})();
window.Story = Story;
