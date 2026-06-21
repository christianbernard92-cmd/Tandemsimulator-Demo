// ===== Tandem – Erfolge (mit Münz-Belohnung) =====
const Achieve = (() => {
  const lvl = (d, c) => Stats.levelOf(d.xp[c]).level;

  const DEFS = [
    { id: 'first', icon: '🍺', name: 'Erster Schluck', desc: 'Trink dein erstes Getränk', reward: 1, cond: d => d.life.drinks >= 1 },
    { id: 'bier10', icon: '🍻', name: 'Bierdiplom', desc: '50 Drinks insgesamt', reward: 5, cond: d => d.life.drinks >= 50 },
    { id: 'hydra', icon: '💧', name: 'Hydration Hero', desc: '5 Wasser in einer Nacht', reward: 2, cond: d => d.waters >= 5 },
    { id: 'kette', icon: '🚬', name: 'Frischluft-Fan', desc: '5× in einer Nacht rauchen', reward: 2, cond: d => d.smokes >= 5 },
    { id: 'quassel', icon: '💬', name: 'Quasselstrippe', desc: 'Quatschen Level 6', reward: 4, cond: d => lvl(d, 'quatschen') >= 6 },
    { id: 'sport', icon: '🏓', name: 'Sportskanone', desc: 'Tischtennis Level 6', reward: 4, cond: d => lvl(d, 'tischtennis') >= 6 },
    { id: 'zocker', icon: '🕹️', name: 'Arcade-Junkie', desc: 'Tetris Level 6', reward: 4, cond: d => lvl(d, 'tetris') >= 6 },
    { id: 'allround', icon: '🌟', name: 'Allrounder', desc: 'Alle Kategorien auf Level 5', reward: 10, cond: d => Stats.categories.every(c => lvl(d, c.id) >= 5) },
    { id: 'quest5', icon: '📜', name: 'Questheld', desc: '7 Quests in einer Nacht', reward: 5, cond: d => d.questsDone >= 7 },
    { id: 'quest15', icon: '🗂️', name: 'Lebensaufgabe', desc: '40 Quests insgesamt', reward: 8, cond: d => d.life.quests >= 40 },
    { id: 'secret', icon: '🤫', name: 'Entdecker', desc: 'Finde den geheimen Raum', reward: 2, cond: d => d.secretFound },
    { id: 'reich', icon: '💰', name: 'Münzmagnat', desc: 'Besitze 120 Münzen auf einmal', reward: 6, cond: d => d.coins >= 120 },
    { id: 'skill5', icon: '✨', name: 'Skillmeister', desc: 'Einen Skill auf Maximum', reward: 8, cond: d => Stats.skills.some(s => d.skills[s.id] >= Stats.SKILL_MAX) },
    { id: 'mode', icon: '🧢', name: 'Stilikone', desc: 'Besitze alle Hüte', reward: 4, cond: d => d.hatsOwned.length >= Stats.HATS.length },
    { id: 'bff', icon: '❤️', name: 'Beste Freunde', desc: '5 Herzen bei einer Person', reward: 5, cond: d => Object.values(d.friends).some(v => v >= 15) },
    { id: 'eule', icon: '🦉', name: 'Nachteule', desc: 'Überstehe 8 Nächte', reward: 4, cond: d => d.life.nights >= 8 },
    { id: 'tetrek', icon: '🏅', name: 'Highscore-Jäger', desc: '3000 Punkte in Tetris', reward: 5, cond: d => d.records.tetris >= 3000 },
    // Kampf-Erfolge (durch das neue Duell-System)
    { id: 'duelist', icon: '🥊', name: 'Duellant', desc: 'Gewinne 15 Stimmungs-Duelle', reward: 6, cond: d => (d.life.duels || 0) >= 15 },
    { id: 'samok1', icon: '🍸', name: 'Samok-Schreck', desc: 'Besiege einen Samok-Champion', reward: 8, cond: d => ((d.story && d.story.bossWins) || 0) >= 1 },
    { id: 'saved', icon: '🛡️', name: 'Retter des Tandems', desc: 'Schlag Samok in allen Kapiteln', reward: 15, cond: d => ((d.story && d.story.bossWins) || 0) >= 3 },
    { id: 'legend', icon: '👑', name: 'Legende vom Turm', desc: 'Schaff einen LEGENDÄREN Abend (Score 2500+)', reward: 12, cond: d => d.records.night >= 2500 },
  ];

  let busy = false;
  function check() {
    const d = Stats.data;
    if (!d || busy) return;
    busy = true;
    try {
      for (const a of DEFS) {
        if (!d.achieved.includes(a.id) && a.cond(d)) {
          d.achieved.push(a.id);
          d.coins += a.reward;
          d.nightCoins += a.reward; d.life.coins += a.reward;
          Sfx.fanfare();
          UI.toast(`🏅 Erfolg: ${a.name}! +${a.reward} 🪙`);
          if (window.Game && Game.confetti) Game.confetti();
          UI.updateHUD();
          Stats.save();
        }
      }
    } finally { busy = false; }
  }

  function all() {
    const d = Stats.data;
    return DEFS.map(a => ({ ...a, unlocked: d ? d.achieved.includes(a.id) : false }));
  }

  return { check, all, count: () => DEFS.length };
})();
window.Achieve = Achieve;
