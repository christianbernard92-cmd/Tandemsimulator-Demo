// ===== Tandem – Zufalls-Events pro Nacht =====
// Jede Nacht passieren 3 zufällige Events zu zufälligen Zeiten.
const Events = (() => {
  const DEFS = {
    happy: { icon: '🍻', name: 'Happy Hour!', text: 'Doppelte Trink-XP für die nächsten 90 Minuten!', boost: { cat: 'trinken', mult: 2, dur: 90 } },
    pizza: { icon: '🍕', name: 'Pizza ist da!', text: 'Alle versammeln sich – doppelte Quatsch-XP für 60 Minuten!', boost: { cat: 'quatschen', mult: 2, dur: 60 } },
    dj: { icon: '🤘', name: 'Metal-Playlist läuft!', text: 'Jemand hat die Metal-Playlist angeschmissen – +50% XP auf ALLES für 60 Minuten!', boost: { cat: 'all', mult: 1.5, dur: 60 } },
    turnier: { icon: '🏆', name: 'Kicker-Turnier!', text: 'Doppelte Kicker-XP! Ein Sieg bringt jetzt +5 🪙 extra!', boost: { cat: 'kicker', mult: 2, dur: 90, tag: 'turnier' } },
    strom: { icon: '⚡', name: 'Stromausfall!', text: 'Alles dunkel! Schraub die Sicherung im Klo wieder rein, damit das Licht angeht.', special: 'strom' },
    mango: { icon: '🐶', name: 'Mango ist los!', text: 'Maditas Hund flitzt durchs Tandem! Fang ihn: +3 🪙', special: 'mango' },
  };

  // ---------- Planung ----------
  function schedule() {
    const d = Stats.data;
    const pool = Object.keys(DEFS).slice();
    const chosen = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      chosen.push(pool.splice(rint(pool.length), 1)[0]);
    }
    const slots = [45 + rint(40), 135 + rint(45), 225 + rint(45)];
    d.events = chosen.map((id, i) => ({ id, time: slots[i], fired: false }));
    Stats.save();
  }

  function tick() {
    const d = Stats.data;
    if (!d || !d.events) return;
    for (const ev of d.events) {
      if (ev.fired || d.minutes < ev.time) continue;
      // "Mango ist los" nur, wenn Madita auch da ist (es ist ihr Hund)
      if (ev.id === 'mango' && !(window.NPCs && NPCs.present(NPCs.byId('madita')))) continue;
      fire(ev);
    }
  }

  function fire(ev) {
    const d = Stats.data, def = DEFS[ev.id];
    ev.fired = true;
    if (def.boost) {
      d.boosts.push({ cat: def.boost.cat, mult: def.boost.mult, until: d.minutes + def.boost.dur, tag: def.boost.tag || null });
    }
    if (def.special === 'strom') {
      if (window.Game && Game.powerOutage) Game.powerOutage();
    }
    if (def.special === 'mango') {
      d.dogActive = true;
      spawnDog();
    }
    Sfx.fanfare();
    UI.banner(def.icon, def.name, def.text);
    Stats.save();
  }

  // ---------- XP-Multiplikatoren ----------
  function xpMult(cat) {
    const d = Stats.data;
    if (!d || !d.boosts) return 1;
    let m = 1;
    for (const b of d.boosts) {
      if (d.minutes < b.until && (b.cat === cat || b.cat === 'all')) m *= b.mult;
    }
    return m;
  }
  function hasActive(tag) {
    const d = Stats.data;
    return !!(d && d.boosts && d.boosts.some(b => b.tag === tag && d.minutes < b.until));
  }
  function activeBoosts() {
    const d = Stats.data;
    if (!d || !d.boosts) return [];
    return d.boosts.filter(b => d.minutes < b.until);
  }

  // ---------- Mango der Hund ----------
  let dog = null;

  function randomDogSpot() {
    // freie Kachel im Hauptraum suchen
    for (let i = 0; i < 40; i++) {
      const tx = 18 + rint(22), ty = 3 + rint(19);
      if (!World.isSolid(tx, ty)) return [tx * TILE + 8, ty * TILE + 8];
    }
    return [22 * TILE + 8, 13 * TILE + 8];
  }

  function spawnDog() {
    const [x, y] = randomDogSpot();
    dog = { x, y, tx: x, ty: y, pause: 0 };
  }
  function restore() {
    if (Stats.data && Stats.data.dogActive && !dog) spawnDog();
    if (Stats.data && !Stats.data.dogActive) dog = null;
  }

  function dogTick(dt, player, mapId) {
    if (!dog || mapId !== 'inside') return;
    // flitzt von Punkt zu Punkt
    const dx = dog.tx - dog.x, dy = dog.ty - dog.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 3) {
      dog.pause -= dt;
      if (dog.pause <= 0) {
        const [nx, ny] = randomDogSpot();
        dog.tx = nx; dog.ty = ny;
        dog.pause = 0.4 + Math.random() * 1.2;
      }
    } else {
      const sp = 65;
      dog.x += dx / dist * sp * dt;
      dog.y += dy / dist * sp * dt;
    }
    // Einfangen – Belohnung erst bei Madita abholen
    if (Math.hypot(player.x - dog.x, player.y - dog.y) < 15) {
      dog = null;
      Stats.data.dogActive = false;
      Stats.data.mangoCaught = true;
      Sfx.fanfare();
      if (window.Game && Game.confetti) Game.confetti();
      UI.toast('🐶 Mango erwischt! Bring ihn zu Madita zurück!');
      Stats.save();
    }
  }

  function dogSprite() {
    if (!dog) return null;
    const dg = dog;
    return {
      base: dg.y,
      draw: g => {
        drawDog(g, dg.x - 6, dg.y - 8, performance.now() / 300);
        // Aufmerksamkeits-Marker
        g.fillStyle = '#e8b53a';
        g.font = 'bold 8px monospace'; g.textAlign = 'center';
        g.fillText('!', dg.x, dg.y - 14 + Math.sin(performance.now() / 200) * 1.5);
      }
    };
  }

  return { schedule, tick, xpMult, hasActive, activeBoosts, dogTick, dogSprite, restore };
})();
window.Events = Events;
