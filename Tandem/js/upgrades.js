// ===== Tandem – Ausbau / Upgrades (Münz-Senke + permanenter Fortschritt) =====
const Upgrades = (() => {
  // tier = benötigte Tandem-Stufe; cost = Münzen
  const DEFS = [
    { id: 'lights', icon: '🎄', name: 'Lichterketten', tier: 1, cost: 8, renown: 2, desc: 'Warme Lichterketten unter der Decke. Reine Gemütlichkeit.' },
    { id: 'plants', icon: '🪴', name: 'Mehr Grünzeug', tier: 1, cost: 10, renown: 2, desc: 'Ein paar Topfpflanzen mehr. Bringt Leben rein.' },
    { id: 'comfy', icon: '🛋️', name: 'Gemütliche Sofas', tier: 2, cost: 16, renown: 4, desc: '+25% XP beim Quatschen in der Sofa-Ecke.' },
    { id: 'barstock', icon: '🧉', name: 'Großer Kühlschrank', tier: 2, cost: 14, renown: 3, desc: 'Doppelter Spezi- & Club-Mate-Vorrat pro Abend.' },
    { id: 'dartpro', icon: '🎯', name: 'Profi-Dartscheibe', tier: 2, cost: 15, renown: 3, desc: '+30% XP beim Darts.' },
    { id: 'wc', icon: '🚽', name: 'Renovierte Toilette', tier: 2, cost: 12, renown: 3, desc: 'Klar Schiff: baut den Schwips schneller ab.' },
    { id: 'jukebox', icon: '🎶', name: 'Jukebox', tier: 3, cost: 20, renown: 5, desc: 'Musik läuft immer + Stimmung: +5% XP auf alles.' },
    { id: 'ipatap', icon: '🍺', name: 'IPA-Zapfhahn', tier: 3, cost: 22, renown: 5, desc: 'Frisches IPA an JEDEM Abend (Jonny liebt dich dafür).' },
    { id: 'neon', icon: '✨', name: 'Neon-Schild "TANDEM"', tier: 4, cost: 28, renown: 8, desc: 'Leuchtet weithin. +10% Renommee pro Abend.' },
    { id: 'masterkey', icon: '🔑', name: 'Nebenraum-Generalschlüssel', tier: 4, cost: 35, renown: 8, desc: 'Der Nebenraum ist nie mehr komplett verschlossen.' },
  ];

  function def(id) { return DEFS.find(u => u.id === id); }

  // XP-Multiplikator aus Upgrades (zentral, greift in Stats.addXP)
  function xpMult(cat) {
    const d = Stats.data; let m = 1;
    if (!d) return 1;
    if (d.upgrades.includes('jukebox')) m *= 1.05;
    if (cat === 'quatschen' && d.upgrades.includes('comfy')) m *= 1.25;
    if (cat === 'darts' && d.upgrades.includes('dartpro')) m *= 1.3;
    return m;
  }

  function shop() {
    const d = Stats.data;
    const ti = Stats.tandemInfo();
    const choices = DEFS.map(u => {
      const owned = d.upgrades.includes(u.id);
      const locked = ti.level < u.tier;
      let label = `${u.icon} ${u.name}`;
      if (owned) label += ' – ✓ gebaut';
      else if (locked) label += ` – 🔒 ab Tandem-Stufe ${u.tier}`;
      else label += ` – ${u.cost} 🪙`;
      return {
        label, sub: u.desc,
        disabled: owned || locked || d.coins < u.cost,
        keep: true,
        fn: () => {
          if (Stats.buyUpgrade(u.id, u.cost)) {
            Stats.addRenown(u.renown || 0);
            UI.toast(`${u.icon} ${u.name} ausgebaut! +${u.renown || 0} Renommee`);
            if (window.Game && Game.confetti) Game.confetti();
            if (window.Game && Game.applyUpgrade) Game.applyUpgrade(u.id);
            shop();
          }
        }
      };
    });
    choices.push({ label: 'Fertig' });
    const pct = Math.round(100 * ti.into / ti.need);
    UI.dialog({
      title: '📋 Tandem-Ausbau',
      html: `<div class="dlg-text">Tandem-Stufe <b>${ti.level}</b> – „${ti.title}"<br>` +
        `<span class="statbar" style="display:inline-block;width:70%;vertical-align:middle"><i style="width:${pct}%"></i></span> ${ti.into}/${ti.need} Renommee</div>` +
        `<div class="dlg-text">Deine Münzen: <b>${d.coins}</b> 🪙 · Renommee gesamt: <b>${d.renown}</b></div>`,
      choices
    });
  }

  return { DEFS, def, xpMult, shop };
})();
window.Upgrades = Upgrades;
