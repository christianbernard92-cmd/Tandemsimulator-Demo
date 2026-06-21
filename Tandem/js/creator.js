// ===== Tandem – Charakter-Editor =====
const Creator = (() => {
  const $ = id => document.getElementById(id);
  const ov = $('ovCreator');
  const cv = $('ccPreview');
  const g = cv.getContext('2d');

  let look = randomLook();
  let dir = 0;
  let animT = 0, raf = 0;
  let onDone = null;

  function buildSwatches(elId, colors, key) {
    const el = $(elId);
    el.innerHTML = '';
    colors.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'swatch';
      b.style.background = c;
      b.onclick = () => { look[key] = i; Sfx.click(); refresh(); };
      el.appendChild(b);
    });
  }

  function refresh() {
    $('ccHairName').textContent = HAIRSTYLES[look.hair];
    [['swSkin', 'skin'], ['swHair', 'hairCol'], ['swShirt', 'shirt'], ['swPants', 'pants']].forEach(([id, key]) => {
      [...$(id).children].forEach((b, i) => b.classList.toggle('sel', i === look[key]));
    });
  }

  function renderPreview(t) {
    animT = t / 1000;
    const frame = [0, 1, 0, 2][Math.floor(animT * 3.2) % 4];
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, cv.width, cv.height);
    g.save();
    g.scale(4, 4);
    drawCharacter(g, 4, 3, dir, frame, look);
    g.restore();
    raf = requestAnimationFrame(renderPreview);
  }

  function open(cb) {
    onDone = cb;
    buildSwatches('swSkin', SKINS, 'skin');
    buildSwatches('swHair', HAIRCOLS, 'hairCol');
    buildSwatches('swShirt', SHIRTCOLS, 'shirt');
    buildSwatches('swPants', PANTSCOLS, 'pants');
    refresh();
    ov.classList.remove('hidden');
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(renderPreview);
  }

  $('ccDice').onclick = () => { look = randomLook(); Sfx.coin(); refresh(); };
  $('ccTurnL').onclick = () => { dir = [1, 3, 0, 2][dir]; Sfx.click(); };   // runter->links->hoch->rechts->runter
  $('ccTurnR').onclick = () => { dir = [2, 0, 3, 1][dir]; Sfx.click(); };
  $('ccHairL').onclick = () => { look.hair = (look.hair + HAIRSTYLES.length - 1) % HAIRSTYLES.length; Sfx.click(); refresh(); };
  $('ccHairR').onclick = () => { look.hair = (look.hair + 1) % HAIRSTYLES.length; Sfx.click(); refresh(); };

  $('ccOk').onclick = () => {
    const name = $('ccName').value.trim() || 'Held';
    cancelAnimationFrame(raf);
    ov.classList.add('hidden');
    Sfx.level();
    onDone(look, name);
  };

  return { open };
})();
