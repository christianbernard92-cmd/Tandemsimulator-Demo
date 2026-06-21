// ===== Tandem – HUD, Dialoge, Toasts, Panels =====
const UI = (() => {
  const $ = id => document.getElementById(id);

  let dialogOpen = false;
  let _twTimer = null;   // laufender Typewriter-Timer

  // Typewriter: baut Text Zeichen für Zeichen auf (Emoji-sicher via Spread)
  function typewrite(el, text, onDone) {
    if (_twTimer) clearInterval(_twTimer);
    // Endgröße vorab messen: Text setzen, Höhe fixieren, dann leeren
    el.textContent = text;
    const fullH = el.offsetHeight;
    el.style.minHeight = fullH + 'px';
    el.textContent = '';
    const chars = [...text];
    let i = 0;
    function skip() { if (_twTimer) { clearInterval(_twTimer); _twTimer = null; } el.textContent = text; if (onDone) onDone(); }
    el.addEventListener('click', skip, { once: true });
    _twTimer = setInterval(() => {
      if (i >= chars.length) { clearInterval(_twTimer); _twTimer = null; if (onDone) onDone(); return; }
      el.textContent += chars[i++];
    }, 22);
  }

  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('toasts').appendChild(el);
    // ältere Toasts begrenzen, damit die Liste nicht ewig wird
    const box = $('toasts');
    while (box.children.length > 6) box.removeChild(box.firstChild);
    setTimeout(() => el.remove(), 4200);
  }

  // ---- Event-Banner (Zufalls-Events) ----
  let bannerTimer = null;
  function banner(icon, name, text) {
    const b = $('eventBanner');
    $('ebIcon').textContent = icon;
    $('ebName').textContent = name;
    $('ebText').textContent = text;
    b.classList.remove('hidden');
    b.classList.remove('eb-anim'); void b.offsetWidth;   // Animation neu starten
    b.classList.add('eb-anim');
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => b.classList.add('hidden'), 6000);
  }

  function updateHUD() {
    const d = Stats.data;
    if (!d) return;
    $('hudClock').textContent = Stats.clockText();
    $('hudCoins').textContent = `🪙 ${d.coins}`;
    // Zentrale Renommee- & Tandem-Stufen-Anzeige
    const ti = Stats.tandemInfo();
    const rv = $('hrRenVal'); if (rv) rv.textContent = `${ti.into}/${ti.need}`;
    const rb = $('hrRenBar'); if (rb) rb.style.width = `${Math.round(100 * ti.into / ti.need)}%`;
    const tl = $('hrTanLvl'); if (tl) tl.textContent = ti.level;
    const tt = $('hrTanTitle'); if (tt) tt.textContent = ti.title;
    const ch = $('hudChapter');
    if (ch && window.Story) ch.textContent = Story.hudText();
    const mj = $('hudMojo');
    if (mj && window.Combat && Combat.currentMojo) mj.textContent = `❤️ ${Combat.currentMojo()}/${Combat.playerMaxMojo()}`;
    const sw = $('hudSchwips');
    if (d.schwips > 0.2) {
      sw.classList.remove('hidden');
      sw.querySelector('i').style.width = `${clamp(d.schwips * 10, 4, 100)}%`;
    } else sw.classList.add('hidden');
    // aktive Boosts anzeigen
    const bo = $('hudBoost');
    if (window.Events) {
      const act = Events.activeBoosts();
      if (act.length) {
        bo.classList.remove('hidden');
        bo.textContent = '🔥 ' + act.map(b => {
          const cat = b.cat === 'all' ? 'Alles' : (Stats.categories.find(c => c.id === b.cat) || {}).icon || b.cat;
          return `${cat}×${b.mult}`;
        }).join(' ');
      } else bo.classList.add('hidden');
    }
    questTracker();
  }

  // Dauerhafte Liste laufender (angenommener) Quests am rechten Bildschirmrand
  function questTracker() {
    const box = $('questTracker');
    if (!box) return;
    const d = Stats.data;
    // Im Kampf ausblenden, damit die Bühne frei bleibt
    if (!d || !window.NPCs || document.body.classList.contains('battle-mode')) {
      box.classList.add('hidden'); return;
    }
    const rows = [];
    NPCs.ROSTER.forEach(n => {
      const st = d.quests[n.id];
      if (!st || !st.taken) return;
      if (st.ready) {
        rows.push(`<div class="qt-row qt-done"><b>✓ ${escapeHtml(n.name)}</b><span>Belohnung abholen!</span></div>`);
        return;
      }
      const q = NPCs.activeQuest(n);
      if (q) rows.push(`<div class="qt-row"><b>${escapeHtml(n.name)}</b><span>${escapeHtml(q.task)}</span></div>`);
    });
    if (!rows.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    box.innerHTML = `<div class="qt-head">📜 Aktive Quests</div>` + rows.join('');
    box.classList.remove('hidden');
  }

  function hint(text) {
    const h = $('hint'), b = $('actionBtn');
    if (text) {
      h.textContent = text + '  [E]';
      h.classList.remove('hidden');
      b.classList.remove('hidden');
    } else {
      h.classList.add('hidden');
      b.classList.add('hidden');
    }
  }

  // Generischer Dialog. opts: {title, text, html, choices:[{label, sub, disabled, fn, keep}]}
  function dialog(opts) {
    if (_twTimer) { clearInterval(_twTimer); _twTimer = null; }
    const ov = $('ovDialog'), p = $('dialogPanel');
    p.innerHTML = '';
    p.style.minHeight = opts.minHeight || '';
    if (opts.title) {
      const h = document.createElement('h3');
      h.textContent = opts.title;
      p.appendChild(h);
    }
    let textEl = null;
    if (opts.text) {
      const t = document.createElement('div');
      t.className = 'dlg-text';
      p.appendChild(t);
      textEl = t;   // Typewriter erst NACH dem Einblenden starten (Höhe sonst 0 → Fenster wächst)
    }
    if (opts.html) {
      const t = document.createElement('div');
      t.innerHTML = opts.html;
      p.appendChild(t);
    }
    (opts.choices || [{ label: 'OK' }]).forEach(ch => {
      const b = document.createElement('button');
      b.className = 'dlg-choice';
      b.innerHTML = ch.sub ? `${ch.label}<span class="sub">${ch.sub}</span>` : ch.label;
      if (ch.disabled) b.disabled = true;
      b.onclick = () => {
        Sfx.click();
        if (!ch.keep) closeDialog();
        if (ch.fn) ch.fn();
      };
      p.appendChild(b);
    });
    ov.classList.remove('hidden');
    dialogOpen = true;
    // Panel ist jetzt sichtbar & vollständig → Endhöhe korrekt messbar, dann Text aufbauen
    if (textEl) typewrite(textEl, opts.text);
  }

  function closeDialog() {
    $('ovDialog').classList.add('hidden');
    dialogOpen = false;
  }
  function isDialogOpen() { return dialogOpen; }

  // ---- Stats-Panel ----
  function statsPanel() {
    const d = Stats.data;
    const ti = Stats.tandemInfo();
    const goal = Stats.monthGoal();
    let html = `<div class="dlg-text">Hey <b>${escapeHtml(d.name)}</b>!<br>${Stats.dayLabel()} · ${d.achieved.length}/${Achieve.count()} Erfolge</div>`;
    html += `<div class="dlg-text">🏛️ Tandem-Stufe <b>${ti.level}</b> – „${ti.title}"<br>` +
      `<span class="statbar" style="display:inline-block;width:60%;vertical-align:middle"><i style="width:${Math.round(100 * ti.into / ti.need)}%"></i></span> ${ti.into}/${ti.need}<br>` +
      `Renommee gesamt: <b>${d.renown}</b> · Monatsziel: <b>${d.monthRenown}/${goal}</b></div>`;
    Stats.categories.forEach(c => {
      const info = Stats.levelOf(d.xp[c.id]);
      const pct = Math.round(100 * info.into / info.need);
      html += `<div class="statrow"><span class="nm">${c.icon} ${c.name}</span>` +
        `<span class="lvl">Lv ${info.level}</span>` +
        `<span class="statbar"><i style="width:${pct}%"></i></span></div>`;
    });
    html += `<div class="q-head">Skills</div>`;
    Stats.skills.forEach(s => {
      html += `<div class="statrow"><span class="nm">${s.icon} ${s.name}</span>` +
        `<span class="lvl">${d.skills[s.id]}/${Stats.SKILL_MAX}</span>` +
        `<span class="statbar"><i style="width:${d.skills[s.id] / Stats.SKILL_MAX * 100}%"></i></span></div>`;
    });
    html += `<div class="q-head">Rekorde</div>` +
      `<div class="statrow"><span class="nm">🕹️ Tetris</span><span class="lvl-w">${d.records.tetris}</span></div>` +
      `<div class="statrow"><span class="nm">🎯 Darts</span><span class="lvl-w">${d.records.darts}</span></div>` +
      `<div class="statrow"><span class="nm">⚽ Kicker-Tore</span><span class="lvl-w">${d.records.kicker}/5</span></div>` +
      `<div class="statrow"><span class="nm">🌟 Bester Nacht-Score</span><span class="lvl-w">${d.records.night}</span></div>`;
    dialog({
      title: '📊 Stats',
      html,
      choices: [
        { label: '🏅 Erfolge ansehen', fn: () => achievePanel() },
        { label: '📜 Abend-Historie', sub: `${(d.history || []).length} Abende`, fn: () => historyPanel() },
        { label: 'Weiter geht\'s!' },
        {
          label: '🗑️ Neu anfangen', sub: 'Löscht den Spielstand', fn: () => {
            dialog({
              title: 'Sicher?', text: 'Dein ganzer Fortschritt geht verloren!',
              choices: [
                { label: 'Ja, alles löschen', fn: () => { Stats.reset(); location.reload(); } },
                { label: 'Lieber nicht' },
              ]
            });
          }
        },
      ]
    });
  }

  // ---- Abend-Historie ----
  function historyPanel() {
    const d = Stats.data;
    const hist = (d.history || []);
    const counts = { leg: 0, gold: 0, silber: 0, bronze: 0 };
    hist.forEach(e => {
      if (/LEGEND/i.test(e.rank)) counts.leg++;
      else if (/Gold/i.test(e.rank)) counts.gold++;
      else if (/Silber/i.test(e.rank)) counts.silber++;
      else counts.bronze++;
    });
    let html = `<div class="dlg-text">Du hast <b>${hist.length}</b> Abende erlebt:<br>` +
      `🌟 Legendär <b>${counts.leg}</b> · 🥇 Gold <b>${counts.gold}</b> · 🥈 Silber <b>${counts.silber}</b> · 🥉 Bronze <b>${counts.bronze}</b></div>`;
    if (!hist.length) html += `<div class="dlg-text">Noch keine abgeschlossenen Abende – spiel bis 3 Uhr (oder geh ab 2 heim)!</div>`;
    else {
      html += `<div class="q-head">Verlauf (neueste zuerst)</div>`;
      hist.slice().reverse().slice(0, 40).forEach(e => {
        const where = `Do${e.thu}·M${e.month}` + (e.year > 1 ? `·J${e.year}` : '');
        html += `<div class="statrow"><span class="nm">${escapeHtml(e.rank)}</span>` +
          `<span class="sub" style="opacity:.7;font-size:11px">${where}</span>` +
          `<span class="lvl-w">${e.score}</span></div>`;
      });
    }
    dialog({ title: '📜 Abend-Historie', html, choices: [{ label: 'Zurück', fn: () => statsPanel() }] });
  }

  // ---- Erfolge ----
  function achievePanel() {
    const list = Achieve.all();
    const got = list.filter(a => a.unlocked).length;
    let html = `<div class="dlg-text">${got}/${list.length} freigeschaltet</div><div class="ach-grid">`;
    list.forEach(a => {
      html += `<div class="ach ${a.unlocked ? 'ach-on' : 'ach-off'}" title="${escapeHtml(a.desc)}">` +
        `<span class="ach-icon">${a.unlocked ? a.icon : '🔒'}</span>` +
        `<span class="ach-name">${escapeHtml(a.name)}</span>` +
        `<span class="ach-desc">${escapeHtml(a.desc)} · +${a.reward}🪙</span></div>`;
    });
    html += '</div>';
    dialog({ title: '🏅 Erfolge', html, choices: [{ label: 'Zurück', fn: () => statsPanel() }] });
  }

  // ---- Skill-Shop (L-Sofa) – gruppiert in Primär (Kampf) / Sekundär / Style ----
  function skillShop() {
    const d = Stats.data;
    const skillChoice = s => {
      const lvl = d.skills[s.id];
      const maxed = lvl >= Stats.SKILL_MAX;
      const cost = Stats.skillCost(s.id);
      return {
        label: `${s.icon} ${s.name} (${lvl}/${Stats.SKILL_MAX})` + (maxed ? ' – MAX' : ` – ${cost} 🪙`),
        sub: s.desc,
        disabled: maxed || d.coins < cost,
        keep: true,
        fn: () => { if (Stats.buySkill(s.id)) { toast(`✨ ${s.name} verbessert!`); skillShop(); } }
      };
    };
    const choices = [];
    choices.push({ label: '— ⚔️ Primäre Attribute (Kampf) —', disabled: true, keep: true });
    Stats.skills.filter(s => s.combat).forEach(s => choices.push(skillChoice(s)));
    choices.push({ label: '— 🎲 Sekundäre Attribute (Alltag) —', disabled: true, keep: true });
    Stats.skills.filter(s => !s.combat).forEach(s => choices.push(skillChoice(s)));
    choices.push({ label: '— 👒 Style —', disabled: true, keep: true });
    choices.push({ label: '👒 Style-Shop', sub: 'Hüte für echte Legenden', fn: () => styleShop() });
    if (window.Combat) choices.push({ label: '⚔️ Attacken & Tasche', sub: 'Duell-Moveset verwalten', keep: true, fn: () => Combat.manage() });
    choices.push({ label: 'Genug geskillt' });
    dialog({
      title: '✨ Skill-Sofa',
      text: `Du lümmelst dich aufs L-Sofa. Münzen: ${d.coins} 🪙`,
      choices
    });
  }

  // ---- Style-Shop (Hüte) ----
  function styleShop() {
    const d = Stats.data;
    const choices = Stats.HATS.map(h => {
      const owned = d.hatsOwned.includes(h.id);
      const wearing = d.look.hat === h.id;
      if (owned) {
        return {
          label: `${h.icon} ${h.name} – ${wearing ? 'aufgesetzt ✓' : 'im Schrank'}`,
          sub: wearing ? 'Antippen zum Absetzen' : 'Antippen zum Aufsetzen',
          keep: true,
          fn: () => {
            d.look.hat = wearing ? null : h.id;
            Stats.save(); Sfx.click();
            styleShop();
          }
        };
      }
      return {
        label: `${h.icon} ${h.name} – ${h.price} 🪙`,
        sub: 'Kaufen & sofort tragen',
        disabled: d.coins < h.price,
        keep: true,
        fn: () => {
          if (Stats.buyHat(h.id)) {
            toast(`${h.icon} ${h.name} gekauft!`);
            if (window.Game && Game.confetti) Game.confetti();
            styleShop();
          }
        }
      };
    });
    choices.push({ label: 'Zurück', fn: () => skillShop() });
    dialog({ title: '👒 Style-Shop', text: `Zeig allen, wer hier die Legende ist. Münzen: ${d.coins} 🪙`, choices });
  }

  // ---- Quest-Log (📜) mit Freundschafts-Herzen ----
  function hearts(points) {
    const h = clamp(Math.floor((points || 0) / 3), 0, 5);
    return '♥'.repeat(h) + '<span class="h-off">' + '♥'.repeat(5 - h) + '</span>';
  }

  function questLog(roster) {
    const d = Stats.data;
    let ready = '', active = '', open = '';
    roster.forEach(n => {
      if (!NPCs.present(n)) return;
      const st = d.quests[n.id];
      const q = NPCs.activeQuest(n);
      const hh = `<span class="hearts">${hearts(d.friends[n.id])}</span>`;
      if (st && st.ready) {
        ready += `<div class="q-row q-done">✓ <b>${escapeHtml(n.name)}</b> ${hh} – Belohnung abholen!</div>`;
      } else if (st && st.taken && q) {
        active += `<div class="q-row q-active">📜 <b>${escapeHtml(n.name)}</b> ${hh} – ${escapeHtml(q.task)}</div>`;
      } else if (q && NPCs.canOfferNew(n)) {
        open += `<div class="q-row q-open">❗ <b>${escapeHtml(n.name)}</b> ${hh} – ${escapeHtml(q.task)}</div>`;
      }
    });
    let html = `<div class="dlg-text">Abgeholte Belohnungen heute: <b>${d.questsDone}</b></div>`;
    if (ready) html += `<div class="q-head">Belohnung abholbereit</div>${ready}`;
    if (active) html += `<div class="q-head">Angenommen</div>${active}`;
    if (open) html += `<div class="q-head">Verfügbar (anwesend)</div>${open}`;
    if (!ready && !active && !open) html += `<div class="dlg-text">Noch niemand da. Die Leute trudeln im Laufe des Abends ein!</div>`;
    dialog({ title: '📜 Quests & Leute', html, choices: [{ label: '👥 Freundschaften', fn: () => peoplePanel() }, { label: 'Schließen' }] });
  }

  // ---- Beziehungs-Panel: Herzen, Perks, Stories ----
  function peoplePanel() {
    const d = Stats.data;
    const list = NPCs.ROSTER
      .filter(n => (d.friends[n.id] || 0) > 0 || d.minutes >= n.arrive)
      .sort((a, b) => (d.friends[b.id] || 0) - (d.friends[a.id] || 0));
    let html = '';
    if (!list.length) html = `<div class="dlg-text">Noch niemanden kennengelernt. Sprich die Leute an!</div>`;
    list.forEach(n => {
      const pts = d.friends[n.id] || 0;
      const lore = NPCs.LORE[n.id] || {};
      const seen = d.storiesSeen[n.id] || 0;
      const storyCount = (seen >= 5 ? 2 : (seen >= 3 ? 1 : 0));
      const bff = pts >= 15;
      html += `<div class="q-row ${bff ? 'q-active' : ''}"><b>${escapeHtml(n.name)}</b> <span class="hearts">${hearts(pts)}</span>` +
        `<span class="sub" style="float:right">📖 ${storyCount}/2</span>`;
      if (bff && lore.perk) html += `<div class="ach-desc">✨ ${escapeHtml(lore.perk)}</div>`;
      html += `</div>`;
    });
    dialog({ title: '👥 Freundschaften', html, choices: [{ label: 'Zurück', fn: () => questLog(NPCs.ROSTER) }] });
  }

  // ---- Ende des Abends (03:00) mit Abend-Score ----
  function endingScreen(sum, onNext, onHome, onReset) {
    const d = Stats.data;
    let lv = '';
    Stats.categories.forEach(c => {
      lv += `<div class="statrow"><span class="nm">${c.icon} ${c.name}</span><span class="lvl">Lv ${Stats.levelOf(d.xp[c.id]).level}</span></div>`;
    });
    // Game Over: Monatsziel verfehlt → Räumungsbescheid, Laden geschlossen, Neuanfang
    if (sum.monthFailed) {
      const m = sum.monthResult;
      const html =
        `<div class="night-score">🏚️ GAME OVER<div class="ns-num">${sum.score} Punkte</div></div>` +
        `<div class="dlg-text" style="color:#a33"><b>📜 Räumungsbescheid.</b> Das Monatsziel ist verfehlt – nur <b>${m.earned}/${m.goal} Renommee</b>.<br><br>` +
        `Der Streetworker steht in der Tür und schüttelt den Kopf: „Tut mir leid. Die Stadt hat entschieden. Ich vollziehe den Räumungsbescheid."<br><br>` +
        `Er schließt das letzte Wasserturm-Tandem für immer. 🔒 Die Lichter gehen aus.</div>` +
        `<div class="dlg-text">Aber jede Legende fängt mal klein an. Trau dich nochmal – von vorn.</div>`;
      dialog({
        title: '🔒 Das Tandem ist geschlossen',
        html,
        choices: [
          { label: '🔄 Neu anfangen', sub: 'Neuer Spielstand – der Laden bekommt eine zweite Chance', fn: onReset },
        ],
      });
      return;
    }
    let renownBox = `<div class="dlg-text">🏛️ <b>+${sum.renown} Renommee</b> fürs Tandem` +
      ` → Stufe <b>${sum.tandem.level}</b> „${sum.tandem.title}"`;
    if (sum.leveledUp) renownBox += `<br>⬆️ <b>Das Tandem ist aufgestiegen!</b> Neue Ausbauten am Bauplan-Brett.`;
    renownBox += `</div>`;
    let monthBox = '';
    if (sum.monthResult) {
      monthBox = `<div class="dlg-text" style="color:#2e7a3a"><b>✅ Monatsziel erreicht!</b> (${sum.monthResult.earned}/${sum.monthResult.goal} Renommee) Die Stadt ist zufrieden: +10 🪙</div>`;
    }
    const intro = sum.bossLost
      ? `<div class="dlg-text" style="color:#a33">💔 <b>Niederlage gegen Samok!</b> Der Laden ist blamiert und der Abend gelaufen.<br><b>−${sum.penalty} Punkte Abzug!</b> Nächsten Donnerstag besser vorbereitet wiederkommen.</div>`
      : sum.kicked
        ? `<div class="dlg-text" style="color:#a33">😠 <b>03:00 Uhr – und du bist immer noch da!</b> Jonny ist stinksauer, weil er nicht zusperren kann und schmeißt dich raus.<br><b>−${sum.penalty} Punkte Abzug!</b> (Tipp: ab 2 Uhr übers Treppenhaus heim.)</div>`
        : `<div class="dlg-text">🌅 Du machst Feierabend und gehst nach Hause. Schöner Abend im Tandem!</div>`;
    const html =
      `<div class="night-score">${sum.rank}<div class="ns-num">${sum.score} Punkte</div>${sum.isRecord ? '<div class="ns-rec">🎉 NEUER REKORD!</div>' : ''}</div>` +
      intro +
      renownBox + monthBox +
      `<div class="dlg-text">XP heute: <b>${d.nightXP}</b> · Quests: <b>${d.questsDone}</b> · Münzen: <b>+${d.nightCoins}</b> 🪙<br>` +
      `Siege: <b>${d.nightWins}</b> · Getrunken: <b>${d.drinks}</b> · Geraucht: <b>${d.smokes}</b></div>` +
      `<div class="q-head">Dein Können</div>${lv}`;
    dialog({
      title: '🏠 Feierabend', html,
      choices: [
        { label: '🗓️ Nächster Donnerstag', sub: 'Neue Quests, Events & Nebenraum – Fortschritt bleibt!', fn: onNext },
        { label: '🏠 Hauptmenü', fn: onHome },
      ]
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  return {
    toast, banner, updateHUD, hint, dialog, closeDialog, isDialogOpen,
    statsPanel, achievePanel, skillShop, styleShop, questLog, peoplePanel, endingScreen, hearts,
  };
})();
