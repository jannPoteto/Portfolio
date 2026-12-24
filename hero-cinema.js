// Unified Site-Wide Continuous Atmosphere, World-Anchored Warping Grid,
// Coordinated 3D Morpho-Blue Butterfly Swarm & Hero Motion Orchestration.
(() => {
  const root = document.documentElement;
  const home = document.getElementById('home');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const mobileQuery = matchMedia('(max-width: 680px)');

  // Signal unified swarm mode so legacy butterflies.js skips .flight-lane strips
  root.setAttribute('data-cinema-swarm', 'active');
  for (const strayLane of document.querySelectorAll('.flight-lane')) {
    strayLane.remove();
  }

  // ---------------------------------------------------------------------------
  // 1. Preserve #about ink-flicker glyph advances & Hero entrance choreography
  // ---------------------------------------------------------------------------
  for (const glyph of document.querySelectorAll('#about .char-float')) {
    if (!glyph.dataset.original) glyph.dataset.original = glyph.textContent;
  }

  const STATIC_ROLE_SEPARATOR = /^[·•|\/—–-]$/;

  function ensureSplitLetters(el) {
    if (!el || el.querySelector('.hero-letter')) return;
    const readable = el.querySelector('.hero-readable');
    const label = (readable ? readable.textContent : el.textContent).replace(/\s+/g, ' ').trim();
    if (!label) return;
    const accessible = document.createElement('span');
    accessible.className = 'hero-readable';
    accessible.textContent = label;
    el.replaceChildren(accessible);
    let index = 0;
    for (const word of label.split(' ')) {
      if (index) el.append(' ');
      const group = document.createElement('span');
      group.className = 'hero-word';
      group.setAttribute('aria-hidden', 'true');
      if (STATIC_ROLE_SEPARATOR.test(word)) {
        group.dataset.separator = 'true';
      }
      for (const ch of word) {
        const letter = document.createElement('span');
        letter.textContent = ch;
        letter.className = 'hero-letter';
        letter.style.setProperty('--letter', index++);
        group.append(letter);
      }
      el.append(group);
    }
  }

  if (home) {
    const heroNameEl = home.querySelector('.hero-name');
    const heroRoleEl = home.querySelector('.hero-role');
    ensureSplitLetters(heroNameEl);
    ensureSplitLetters(heroRoleEl);

    // Sync sheen highlight & crisp stagger pacing on .hero-name (handles "&" cleanly)
    const nameLetters = [...home.querySelectorAll('.hero-name .hero-letter')];
    const nameCap = 17;
    nameLetters.forEach((letter, idx) => {
      const ch = letter.textContent;
      if (ch) letter.dataset.highlight = ch;
      const paced = nameLetters.length > nameCap + 1 ? ((idx * nameCap) / (nameLetters.length - 1)).toFixed(2) : String(idx);
      letter.style.setProperty('--letter', paced);
    });

    // Always sync outlined monumental word highlight to its live data-word (e.g. "CABARLES")
    for (const word of home.querySelectorAll('.hero-monument-word.word-outlined')) {
      word.dataset.highlight = (word.dataset.word || word.textContent).trim();
    }

    if (root.hasAttribute('data-hero-motion') && !reducedMotion.matches) {
      // Skip static separators ("·") during binary 0/1 decode and compress stagger
      // so longer role lines ("Applied AI · Web Engineering · Security") settle in ~500ms.
      const roleLetters = [...home.querySelectorAll('.hero-role .hero-letter')];
      const decodableLetters = [];
      for (const letter of roleLetters) {
        const ch = letter.textContent.trim();
        if (!ch || STATIC_ROLE_SEPARATOR.test(ch)) {
          letter.dataset.separator = 'true';
          if (letter.parentElement?.classList.contains('hero-word') && letter.parentElement.children.length === 1) {
            letter.parentElement.dataset.separator = 'true';
          }
          continue;
        }
        decodableLetters.push(letter);
      }

      const decodeSpanCap = 20; // 210ms start + 20*6ms = 330ms + 380ms dur = 710ms (~500ms decode span)
      const decodeMaxIdx = Math.max(1, decodableLetters.length - 1);
      decodableLetters.forEach((letter, idx) => {
        const paced = decodableLetters.length > decodeSpanCap + 1
          ? ((idx * decodeSpanCap) / decodeMaxIdx).toFixed(2)
          : String(idx);
        letter.style.setProperty('--letter', paced);
        if (!letter.querySelector('span') && letter.firstChild) {
          const strip = document.createElement('span');
          strip.append(letter.firstChild);
          letter.append(strip);
        }
      });

      home.classList.add('hero-entering');
      let enterTimer = 0;
      const finishEntrance = () => {
        home.classList.remove('hero-entering');
        enterObserver.disconnect();
        clearTimeout(enterTimer);
      };
      const enterObserver = new MutationObserver(() => {
        if (!root.hasAttribute('data-hero-motion') || document.body.hasAttribute('data-ambient-paused')) {
          finishEntrance();
        }
      });
      enterObserver.observe(root, { attributes: true, attributeFilter: ['data-hero-motion'] });
      enterObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ambient-paused'] });
      enterTimer = window.setTimeout(finishEntrance, 1100);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Canvas Acquisition & Math Utilities
  // ---------------------------------------------------------------------------
  const bgCanvas = document.getElementById('cinema-bg-canvas') || document.getElementById('hero-sim-canvas');
  const fgCanvas = document.getElementById('cinema-fg-canvas') || document.getElementById('hero-sim-front-canvas');
  if (!bgCanvas || !fgCanvas) return;

  const bgCtx = bgCanvas.getContext('2d');
  const fgCtx = fgCanvas.getContext('2d');
  if (!bgCtx || !fgCtx) return;

  const isFixedCanvas = bgCanvas.id === 'cinema-bg-canvas';
  const TWO_PI = Math.PI * 2;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };
  const wrapAngle = (a) => {
    let r = (a + Math.PI) % TWO_PI;
    if (r < 0) r += TWO_PI;
    return r - Math.PI;
  };

  // ---------------------------------------------------------------------------
  // 3. Continuous Scroll-Driven Lighting & Swarm Chapters
  // ---------------------------------------------------------------------------
  const CHAPTERS = [
    {
      id: 'home',
      selector: '#home',
      glowX: 75,
      glowY: 40,
      glow2X: 24,
      glow2Y: 26,
      glowAlpha: 0.96,
      hazeAlpha: 0.56,
      vignetteAlpha: 0.50,
      r: 56,
      g: 189,
      b: 248,
      gridAlpha: 0.06,
      desktopCount: 2,
      mobileCount: 2,
      speedScale: 1.0,
      scaleMult: 1.0,
      corridor: 'hero',
    },
    {
      id: 'about',
      selector: '#about',
      glowX: 50,
      glowY: 46,
      glow2X: 76,
      glow2Y: 28,
      glowAlpha: 0.86,
      hazeAlpha: 0.48,
      vignetteAlpha: 0.56,
      r: 56,
      g: 189,
      b: 248,
      gridAlpha: 0.55,
      desktopCount: 2,
      mobileCount: 1,
      speedScale: 0.82,
      scaleMult: 0.86,
      corridor: 'about-periphery',
    },
    {
      id: 'projects',
      selector: '#projects',
      glowX: 72,
      glowY: 32,
      glow2X: 18,
      glow2Y: 64,
      glowAlpha: 0.60,
      hazeAlpha: 0.40,
      vignetteAlpha: 0.64,
      r: 86,
      g: 180,
      b: 245,
      gridAlpha: 0.42,
      desktopCount: 3,
      mobileCount: 2,
      speedScale: 0.80,
      scaleMult: 0.86,
      corridor: 'corridors',
    },
    {
      id: 'skills',
      selector: '#skills',
      glowX: 30,
      glowY: 38,
      glow2X: 78,
      glow2Y: 66,
      glowAlpha: 0.52,
      hazeAlpha: 0.36,
      vignetteAlpha: 0.68,
      r: 72,
      g: 158,
      b: 224,
      gridAlpha: 0.22,
      desktopCount: 2,
      mobileCount: 1,
      speedScale: 0.70,
      scaleMult: 0.80,
      corridor: 'margins',
    },
    {
      id: 'certificates',
      selector: '#certificates',
      glowX: 64,
      glowY: 44,
      glow2X: 26,
      glow2Y: 32,
      glowAlpha: 0.58,
      hazeAlpha: 0.38,
      vignetteAlpha: 0.64,
      r: 110,
      g: 195,
      b: 248,
      gridAlpha: 0.22,
      desktopCount: 2,
      mobileCount: 1,
      speedScale: 0.68,
      scaleMult: 0.78,
      corridor: 'margins',
    },
    {
      id: 'contact',
      selector: '#contact',
      glowX: 84,
      glowY: 32,
      glow2X: 28,
      glow2Y: 70,
      glowAlpha: 0.88,
      hazeAlpha: 0.54,
      vignetteAlpha: 0.58,
      r: 56,
      g: 189,
      b: 248,
      gridAlpha: 0.48,
      desktopCount: 2,
      mobileCount: 1,
      speedScale: 0.64,
      scaleMult: 0.76,
      corridor: 'horizon',
    },
    {
      id: 'footer',
      selector: 'footer',
      glowX: 92,
      glowY: 12,
      glow2X: 50,
      glow2Y: 78,
      glowAlpha: 0.46,
      hazeAlpha: 0.32,
      vignetteAlpha: 0.78,
      r: 56,
      g: 189,
      b: 248,
      gridAlpha: 0.25,
      desktopCount: 2,
      mobileCount: 1,
      speedScale: 0.56,
      scaleMult: 0.70,
      corridor: 'footer-fade',
    },
  ];

  let sectionBounds = [];
  let safeZones = [];
  // Leave a flight path in the open space between the two halves of the dock.
  const zoneSelector = [
    '[data-swarm-safezone]:not(.hero-dock)', '[data-hero-safezone]:not(.hero-dock)',
    '.hero-dock-left > *', '.hero-dock-right', '.hero-monument-word', '.hero-foot a',
  ].join(', ');

  const atmosTarget = {
    progress: 0,
    glowX: CHAPTERS[0].glowX,
    glowY: CHAPTERS[0].glowY,
    glow2X: CHAPTERS[0].glow2X,
    glow2Y: CHAPTERS[0].glow2Y,
    glowAlpha: CHAPTERS[0].glowAlpha,
    hazeAlpha: CHAPTERS[0].hazeAlpha,
    vignetteAlpha: CHAPTERS[0].vignetteAlpha,
    r: CHAPTERS[0].r,
    g: CHAPTERS[0].g,
    b: CHAPTERS[0].b,
    gridAlpha: CHAPTERS[0].gridAlpha,
  };
  const atmosCurrent = { ...atmosTarget };

  const state = {
    w: window.innerWidth || 1440,
    h: window.innerHeight || 900,
    dpr: 1,
    sized: false,
    isLight: root.dataset.theme === 'light',
    homeOnScreen: true,
    activeSection: 'home',
    activeChapter: CHAPTERS[0],
    scrollY: window.scrollY || 0,
    prevScrollY: window.scrollY || 0,
    scrollVelocity: 0,
    scrollProgress: 0,
    heroScrollTarget: 0,
    heroScrollSmooth: 0,
    docHeight: 0,
    gridWarped: false,
    time: 0,
    cohesionPhase: 0,
  };

  const pointer = {
    inside: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    targetX: 0,
    targetY: 0,
  };

  function writeAtmosphereVars() {
    root.style.setProperty('--atmos-progress', atmosCurrent.progress.toFixed(4));
    root.style.setProperty('--atmos-glow-x', `${atmosCurrent.glowX.toFixed(2)}%`);
    root.style.setProperty('--atmos-glow-y', `${atmosCurrent.glowY.toFixed(2)}%`);
    root.style.setProperty('--atmos-glow-2-x', `${atmosCurrent.glow2X.toFixed(2)}%`);
    root.style.setProperty('--atmos-glow-2-y', `${atmosCurrent.glow2Y.toFixed(2)}%`);
    root.style.setProperty('--atmos-glow-alpha', atmosCurrent.glowAlpha.toFixed(3));
    root.style.setProperty('--atmos-haze-alpha', atmosCurrent.hazeAlpha.toFixed(3));
    root.style.setProperty('--atmos-vignette-alpha', atmosCurrent.vignetteAlpha.toFixed(3));
    root.style.setProperty('--atmos-accent-r', String(Math.round(atmosCurrent.r)));
    root.style.setProperty('--atmos-accent-g', String(Math.round(atmosCurrent.g)));
    root.style.setProperty('--atmos-accent-b', String(Math.round(atmosCurrent.b)));
    if (home) {
      home.style.setProperty('--hero-scroll', state.heroScrollSmooth.toFixed(4));
    }
  }

  function sampleScrollChapters(snap) {
    const sy = window.scrollY || window.pageYOffset || 0;
    state.scrollY = sy;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - state.h);
    state.scrollProgress = clamp(sy / maxScroll, 0, 1);
    atmosTarget.progress = state.scrollProgress;

    if (home) {
      if (reducedMotion.matches) {
        state.heroScrollTarget = 0;
        state.heroScrollSmooth = 0;
      } else {
        const homeEntry = sectionBounds[0];
        const homeH = homeEntry && homeEntry.id === 'home' ? Math.max(1, homeEntry.height) : state.h;
        state.heroScrollTarget = clamp(sy / homeH, 0, 1);
      }
    }

    if (!sectionBounds.length) return;

    const focusY = sy + state.h * 0.42;
    const nearBottom = maxScroll > 20 && sy >= maxScroll - 36;

    // Determine active chapter
    let active = sectionBounds[0];
    if (nearBottom) {
      active = sectionBounds[sectionBounds.length - 1];
    } else {
      for (let i = 0; i < sectionBounds.length; i++) {
        const sb = sectionBounds[i];
        if (focusY >= sb.top && focusY < sb.bottom) {
          active = sb;
          break;
        }
        if (focusY >= sb.top) active = sb;
      }
    }
    state.activeSection = active.id;
    state.activeChapter = active.chapter;

    // Continuous smoothstep interpolation between neighboring chapter anchor centers
    let idxA = 0;
    let idxB = 0;
    let t = 0;

    if (nearBottom && sectionBounds.length >= 2) {
      idxA = sectionBounds.length - 2;
      idxB = sectionBounds.length - 1;
      t = 1;
    } else if (focusY <= sectionBounds[0].anchor) {
      idxA = idxB = 0;
      t = 0;
    } else if (focusY >= sectionBounds[sectionBounds.length - 1].anchor) {
      idxA = idxB = sectionBounds.length - 1;
      t = 0;
    } else {
      for (let i = 0; i < sectionBounds.length - 1; i++) {
        const a = sectionBounds[i];
        const b = sectionBounds[i + 1];
        if (focusY >= a.anchor && focusY <= b.anchor) {
          idxA = i;
          idxB = i + 1;
          const span = Math.max(1, b.anchor - a.anchor);
          t = smoothstep((focusY - a.anchor) / span);
          break;
        }
      }
    }

    const cA = sectionBounds[idxA].chapter;
    const cB = sectionBounds[idxB].chapter;
    atmosTarget.glowX = lerp(cA.glowX, cB.glowX, t);
    atmosTarget.glowY = lerp(cA.glowY, cB.glowY, t);
    atmosTarget.glow2X = lerp(cA.glow2X, cB.glow2X, t);
    atmosTarget.glow2Y = lerp(cA.glow2Y, cB.glow2Y, t);
    atmosTarget.glowAlpha = lerp(cA.glowAlpha, cB.glowAlpha, t);
    atmosTarget.hazeAlpha = lerp(cA.hazeAlpha, cB.hazeAlpha, t);
    atmosTarget.vignetteAlpha = lerp(cA.vignetteAlpha, cB.vignetteAlpha, t);
    atmosTarget.r = lerp(cA.r, cB.r, t);
    atmosTarget.g = lerp(cA.g, cB.g, t);
    atmosTarget.b = lerp(cA.b, cB.b, t);
    atmosTarget.gridAlpha = lerp(cA.gridAlpha, cB.gridAlpha, t);

    if (snap) {
      Object.assign(atmosCurrent, atmosTarget);
      state.heroScrollSmooth = state.heroScrollTarget;
      writeAtmosphereVars();
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Theme-Reactive Palettes & Offscreen Binary Morpho Wing Sprites
  // ---------------------------------------------------------------------------
  const WING_OUTLINE_PATH = new Path2D(
    'M2 -2 C28 -46 119 -135 202 -149 Q222 -154 215 -125 Q213 -74 191 -45 Q170 -10 123 11 Q178 -1 161 38 Q151 64 124 81 Q102 93 72 136 Q68 141 69 128 L72 110 Q45 123 31 95 Q9 62 2 14 Z'
  );
  const WING_FACETS = [
    { path: new Path2D('M8 -3 Q81 -106 195 -142 Q152 -116 106 -76 Q55 -28 8 -3 Z'), tier: 4 },
    { path: new Path2D('M17 -4 Q113 -83 197 -128 Q160 -89 112 -54 Q72 -22 17 -4 Z'), tier: 3 },
    { path: new Path2D('M19 0 Q136 -77 196 -101 Q172 -64 112 -37 Q58 -9 19 0 Z'), tier: 4 },
    { path: new Path2D('M19 4 Q135 -46 185 -65 Q155 -22 85 -8 Z'), tier: 3 },
    { path: new Path2D('M11 10 Q70 -3 137 -12 Q110 10 54 19 Z'), tier: 4 },
    { path: new Path2D('M10 16 Q74 16 141 2 Q117 29 55 39 Z'), tier: 3 },
    { path: new Path2D('M12 20 Q52 46 134 22 Q101 57 59 65 Q33 55 12 20 Z'), tier: 4 },
    { path: new Path2D('M13 30 Q49 79 111 57 Q87 82 60 93 Q31 83 13 30 Z'), tier: 3 },
    { path: new Path2D('M18 49 Q35 92 64 99 Q43 110 31 86 Z'), tier: 2 },
  ];
  const WING_VEINS = new Path2D(
    'M4 -1 Q92 -82 202 -140 M6 0 Q108 -60 198 -102 M8 3 Q104 -26 180 -56 M6 10 Q86 2 146 2 M8 18 Q76 34 134 30 M10 26 Q62 66 104 64 M14 38 Q48 82 68 112'
  );
  const WING_SPOTS = [
    [204, -127, 4.2, 8.2],
    [202, -109, 4.0, 7.0],
    [197, -93, 3.8, 6.2],
    [189, -77, 3.8, 5.2],
    [178, -59, 3.6, 4.2],
    [149, 21, 3.8, 6.0],
    [141, 38, 3.6, 5.0],
    [128, 55, 3.6, 4.2],
    [114, 69, 3.4, 4.0],
    [97, 81, 3.0, 3.8],
    [79, 96, 3.0, 3.8],
  ];
  const WING_SHIMMER_CELLS = [
    { x: 96, y: -76, ch: '1', freq: 2.3, phase: 0.4, size: 11 },
    { x: 152, y: -104, ch: '0', freq: 3.1, phase: 1.7, size: 10 },
    { x: 64, y: -32, ch: '1', freq: 2.7, phase: 2.9, size: 11 },
    { x: 128, y: -34, ch: '0', freq: 3.4, phase: 0.9, size: 10 },
    { x: 94, y: 24, ch: '1', freq: 2.6, phase: 3.8, size: 10 },
    { x: 66, y: 66, ch: '0', freq: 2.9, phase: 5.1, size: 10 },
    { x: 174, y: -74, ch: '■', freq: 3.8, phase: 2.1, size: 6 },
    { x: 116, y: 50, ch: '■', freq: 3.2, phase: 4.4, size: 6 },
  ];

  const SPRITE_W = 244;
  const SPRITE_H = 324;
  const SPRITE_OX = 12;
  const SPRITE_OY = 168;
  const WING_SVG_SPAN = 436;

  function getPalette(light) {
    if (light) {
      return {
        gridBaseRgb: '19, 79, 112',
        gridBaseAlpha: 0.095,
        gridActiveRgb: '2, 132, 199',
        gridNodeRgb: '14, 116, 168',
        hazeRgb: '19, 95, 133',
        auraInner: 'rgba(14, 165, 233, 0.20)',
        auraMid: 'rgba(2, 132, 199, 0.07)',
        wingGrad: ['#09255c', '#134ca6', '#0284c7', '#38bdf8'],
        wingFarGrad: ['#2c5178', '#42739e', '#5fa0c7', '#89c4e3'],
        facetTiers: {
          2: 'rgba(19, 76, 166, 0.48)',
          3: 'rgba(2, 132, 199, 0.46)',
          4: 'rgba(125, 211, 252, 0.54)',
        },
        wingStroke: 'rgba(9, 46, 98, 0.66)',
        veinStroke: 'rgba(224, 247, 255, 0.50)',
        glyphInk: 'rgba(232, 249, 255, 0.72)',
        glyphDarkInk: 'rgba(8, 42, 88, 0.36)',
        spotFill: 'rgba(224, 247, 255, 0.90)',
        shimmerInk: '#e6f8ff',
        bodyFill: '#0a2d5e',
        bodyCore: '#38bdf8',
        antennaStroke: 'rgba(14, 86, 144, 0.80)',
        wakeRgb: '2, 132, 199',
        wakeCoreRgb: '19, 79, 112',
      };
    }
    return {
      gridBaseRgb: '116, 186, 255',
      gridBaseAlpha: 0.082,
      gridActiveRgb: '104, 214, 255',
      gridNodeRgb: '176, 236, 255',
      hazeRgb: '126, 206, 255',
      auraInner: 'rgba(56, 189, 248, 0.28)',
      auraMid: 'rgba(30, 132, 240, 0.09)',
      wingGrad: ['#13357e', '#2467c6', '#3caaf7', '#9ce8ff'],
      wingFarGrad: ['#102d63', '#1c4d94', '#2e7ac0', '#6ab8e8'],
      facetTiers: {
        2: 'rgba(35, 92, 180, 0.48)',
        3: 'rgba(61, 159, 238, 0.52)',
        4: 'rgba(140, 221, 255, 0.56)',
      },
      wingStroke: 'rgba(155, 230, 255, 0.58)',
      veinStroke: 'rgba(205, 243, 255, 0.42)',
      glyphInk: 'rgba(226, 248, 255, 0.74)',
      glyphDarkInk: 'rgba(14, 48, 118, 0.42)',
      spotFill: 'rgba(218, 247, 255, 0.92)',
      shimmerInk: '#eefaff',
      bodyFill: '#8ad9ff',
      bodyCore: '#e8faff',
      antennaStroke: 'rgba(146, 222, 255, 0.78)',
      wakeRgb: '102, 212, 255',
      wakeCoreRgb: '214, 245, 255',
    };
  }

  let palette = getPalette(state.isLight);
  let wingSpriteNear = null;
  let wingSpriteFar = null;

  function buildWingSprite(pal, isFar) {
    const c = document.createElement('canvas');
    const resolution = isFar ? 1 : 2;
    c.width = SPRITE_W * resolution;
    c.height = SPRITE_H * resolution;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    const gradColors = isFar ? pal.wingFarGrad : pal.wingGrad;

    ctx.save();
    ctx.scale(resolution, resolution);
    ctx.translate(SPRITE_OX, SPRITE_OY);

    const grad = ctx.createLinearGradient(0, 70, 215, -148);
    grad.addColorStop(0, gradColors[0]);
    grad.addColorStop(0.38, gradColors[1]);
    grad.addColorStop(0.76, gradColors[2]);
    grad.addColorStop(1, gradColors[3]);
    ctx.fillStyle = grad;
    ctx.fill(WING_OUTLINE_PATH);

    ctx.save();
    ctx.clip(WING_OUTLINE_PATH);

    if (!isFar) {
      for (const facet of WING_FACETS) {
        ctx.fillStyle = pal.facetTiers[facet.tier];
        ctx.fill(facet.path);
      }

      // Translucent scales fade into a dark, spotted wing margin.
      const iridescence = ctx.createRadialGradient(80, -54, 8, 60, -28, 157);
      iridescence.addColorStop(0, 'rgba(105, 253, 255, .56)');
      iridescence.addColorStop(.48, 'rgba(0, 160, 245, .07)');
      iridescence.addColorStop(.87, 'rgba(5, 30, 83, .32)');
      iridescence.addColorStop(1, 'rgba(7, 27, 62, .7)');
      ctx.fillStyle = iridescence;
      ctx.fillRect(0, -160, 230, 315);
      ctx.lineWidth = 24;
      ctx.strokeStyle = 'rgba(2, 15, 42, .74)';
      ctx.stroke(WING_OUTLINE_PATH);

      // Subtle binary/pixel micro-cell pattern echoing assets/butterfly.svg
      ctx.font = '700 8.5px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const symbols = ['0', '1', '·', '0', '1', '+', '1', '0'];
      let idx = 0;
      for (let y = -146; y <= 132; y += 11.5) {
        for (let x = 10; x <= 212; x += 11.5) {
          const hash = ((x * 37 + y * 91 + idx * 17) >>> 0) % 100;
          idx++;
          if (hash < 26) continue;
          if (hash > 85) {
            ctx.fillStyle = pal.glyphInk;
            ctx.fillRect(x - 1.4, y - 1.4, 2.8, 2.8);
          } else {
            ctx.fillStyle = hash % 3 === 0 ? pal.glyphDarkInk : pal.glyphInk;
            ctx.fillText(symbols[hash % symbols.length], x, y);
          }
        }
      }
    }

    ctx.strokeStyle = pal.veinStroke;
    ctx.lineWidth = isFar ? 1.0 : 1.35;
    ctx.lineCap = 'round';
    ctx.stroke(WING_VEINS);

    ctx.fillStyle = pal.spotFill;
    for (const [sx, sy, rx, ry] of WING_SPOTS) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, 0, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();

    ctx.strokeStyle = pal.wingStroke;
    ctx.lineWidth = isFar ? 1.2 : 1.8;
    ctx.stroke(WING_OUTLINE_PATH);

    ctx.restore();
    return c;
  }

  function rebuildSprites() {
    wingSpriteNear = buildWingSprite(palette, false);
    wingSpriteFar = buildWingSprite(palette, true);
  }
  rebuildSprites();

  // ---------------------------------------------------------------------------
  // 5. World-Anchored 38px Spring-Damped Warping Grid + Distant Haze Motes
  // ---------------------------------------------------------------------------
  const GRID_CELL = 38;
  const grid = {
    cols: 0,
    rows: 0,
    ox: -GRID_CELL,
    oy: -GRID_CELL,
    lastScrollRow: 0,
    dx: new Float32Array(0),
    dy: new Float32Array(0),
    vx: new Float32Array(0),
    vy: new Float32Array(0),
    energy: new Float32Array(0),
  };

  let hazeMotes = [];

  function rebuildGridAndHaze() {
    const cols = Math.ceil(state.w / GRID_CELL) + 4;
    const rows = Math.ceil(state.h / GRID_CELL) + 4;
    const count = cols * rows;
    grid.cols = cols;
    grid.rows = rows;
    grid.ox = -GRID_CELL;
    grid.oy = -GRID_CELL;
    grid.lastScrollRow = isFixedCanvas ? Math.floor(state.scrollY / GRID_CELL) : 0;
    grid.dx = new Float32Array(count);
    grid.dy = new Float32Array(count);
    grid.vx = new Float32Array(count);
    grid.vy = new Float32Array(count);
    grid.energy = new Float32Array(count);

    const moteCount = mobileQuery.matches ? 6 : 14;
    hazeMotes = Array.from({ length: moteCount }, (_, i) => ({
      x: ((i * 197.3) % 100) * 0.01 * state.w,
      y: ((i * 73.1 + 19) % 100) * 0.01 * state.h,
      vx: (i % 2 === 0 ? 1 : -1) * (4 + (i % 5) * 1.8),
      vy: -(2.5 + (i % 4) * 1.4),
      r: 1.0 + (i % 3) * 0.7,
      phase: i * 1.4,
    }));
  }

  function shiftGridForScroll() {
    if (!isFixedCanvas || !grid.cols || !grid.rows) return 0;
    const scrollRow = Math.floor(state.scrollY / GRID_CELL);
    const scrollModY = state.scrollY - scrollRow * GRID_CELL;
    const delta = scrollRow - grid.lastScrollRow;

    if (delta !== 0) {
      grid.lastScrollRow = scrollRow;
      const cols = grid.cols;
      const rows = grid.rows;
      const count = cols * rows;
      const buffers = [grid.dx, grid.dy, grid.vx, grid.vy, grid.energy];

      if (Math.abs(delta) >= rows) {
        for (const buf of buffers) buf.fill(0);
      } else if (delta > 0) {
        const shift = delta * cols;
        for (const buf of buffers) {
          buf.copyWithin(0, shift);
          buf.fill(0, count - shift);
        }
      } else {
        const shift = -delta * cols;
        for (const buf of buffers) {
          buf.copyWithin(shift, 0, count - shift);
          buf.fill(0, 0, shift);
        }
      }
    }
    return scrollModY;
  }

  function applyGridDisturbance(px, py, mvx, mvy, radius, pushStrength, dragStrength, energyGain, dt, scrollModY) {
    const cols = grid.cols;
    const rows = grid.rows;
    if (!cols || !rows) return;

    const cMin = Math.max(0, Math.floor((px - radius - grid.ox) / GRID_CELL));
    const cMax = Math.min(cols - 1, Math.ceil((px + radius - grid.ox) / GRID_CELL));
    const rMin = Math.max(0, Math.floor((py - radius - grid.oy + scrollModY) / GRID_CELL));
    const rMax = Math.min(rows - 1, Math.ceil((py + radius - grid.oy + scrollModY) / GRID_CELL));
    const invR = 1 / radius;

    for (let r = rMin; r <= rMax; r++) {
      const baseY = grid.oy + r * GRID_CELL - scrollModY;
      const rowOffset = r * cols;
      for (let c = cMin; c <= cMax; c++) {
        const baseX = grid.ox + c * GRID_CELL;
        const rx = baseX - px;
        const ry = baseY - py;
        const distSq = rx * rx + ry * ry;
        if (distSq >= radius * radius) continue;

        const dist = Math.sqrt(distSq) || 0.001;
        const t = 1 - dist * invR;
        const fall = t * t;
        const i = rowOffset + c;

        const nx = rx / dist;
        const ny = ry / dist;
        const radialWave = Math.sin(t * Math.PI) * pushStrength;
        grid.vx[i] += (nx * radialWave + mvx * dragStrength * fall) * dt;
        grid.vy[i] += (ny * radialWave + mvy * dragStrength * fall) * dt;

        const nextE = grid.energy[i] + fall * energyGain * dt;
        grid.energy[i] = nextE > 1 ? 1 : nextE;
      }
    }
  }

  function stepGrid(dt, scrollModY) {
    const count = grid.cols * grid.rows;
    if (!count) return;

    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      if (b.activeAlpha < 0.08) continue;
      const depthFactor = b.depthTier === 'far' ? 0.45 : b.depthTier === 'mid' ? 0.78 : 1.0;
      const wingPulse = b.glideTimer > 0 ? 0.58 : 0.72 + 0.28 * b.downstrokePower;
      const radius = b.span * 1.48;
      const push = (145 + b.speed * 0.65) * wingPulse * depthFactor * b.activeAlpha;
      const drag = 2.5 * depthFactor * b.activeAlpha;
      applyGridDisturbance(b.x, b.y, b.vx, b.vy, radius, push, drag, 4.3 * depthFactor * b.activeAlpha, dt, scrollModY);
    }

    if (pointer.inside && finePointer.matches && !mobileQuery.matches) {
      const cSpeed = Math.hypot(pointer.vx, pointer.vy);
      const push = 88 + Math.min(cSpeed * 0.22, 155);
      applyGridDisturbance(pointer.x, pointer.y, pointer.vx * 0.35, pointer.vy * 0.35, 155, push, 1.8, 3.4, dt, scrollModY);
    }

    const k = 26;
    const damp = 5.8;
    const maxDisp = 16.5;
    const decayE = Math.exp(-2.8 * dt);
    let maxDispSq = 0;

    for (let i = 0; i < count; i++) {
      let x = grid.dx[i];
      let y = grid.dy[i];
      let vx = grid.vx[i];
      let vy = grid.vy[i];

      if (x !== 0 || y !== 0 || vx !== 0 || vy !== 0) {
        vx += (-k * x - damp * vx) * dt;
        vy += (-k * y - damp * vy) * dt;
        x += vx * dt;
        y += vy * dt;

        const magSq = x * x + y * y;
        if (magSq > maxDisp * maxDisp) {
          const inv = maxDisp / Math.sqrt(magSq);
          x *= inv;
          y *= inv;
        } else if (magSq < 0.0004 && vx * vx + vy * vy < 0.0025) {
          x = 0;
          y = 0;
          vx = 0;
          vy = 0;
        }
        grid.dx[i] = x;
        grid.dy[i] = y;
        grid.vx[i] = vx;
        grid.vy[i] = vy;
        if (magSq > maxDispSq) maxDispSq = magSq;
      }

      if (grid.energy[i] > 0.004) {
        grid.energy[i] *= decayE;
      } else {
        grid.energy[i] = 0;
      }
    }

    state.gridWarped = maxDispSq > 0.14;
  }

  function seedStaticGridImpression(scrollModY) {
    grid.dx.fill(0);
    grid.dy.fill(0);
    grid.vx.fill(0);
    grid.vy.fill(0);
    grid.energy.fill(0);

    let warped = false;
    for (const b of butterflies) {
      if (b.activeAlpha < 0.1) continue;
      const radius = b.span * 1.45;
      const cols = grid.cols;
      const rows = grid.rows;
      const cMin = Math.max(0, Math.floor((b.x - radius - grid.ox) / GRID_CELL));
      const cMax = Math.min(cols - 1, Math.ceil((b.x + radius - grid.ox) / GRID_CELL));
      const rMin = Math.max(0, Math.floor((b.y - radius - grid.oy + scrollModY) / GRID_CELL));
      const rMax = Math.min(rows - 1, Math.ceil((b.y + radius - grid.oy + scrollModY) / GRID_CELL));
      for (let r = rMin; r <= rMax; r++) {
        const by = grid.oy + r * GRID_CELL - scrollModY;
        for (let c = cMin; c <= cMax; c++) {
          const bx = grid.ox + c * GRID_CELL;
          const rx = bx - b.x;
          const ry = by - b.y;
          const d = Math.hypot(rx, ry);
          if (d >= radius || d < 0.01) continue;
          const t = 1 - d / radius;
          const disp = Math.sin(t * Math.PI) * 7.2 * b.activeAlpha;
          const idx = r * cols + c;
          grid.dx[idx] += (rx / d) * disp;
          grid.dy[idx] += (ry / d) * disp;
          grid.energy[idx] = Math.min(1, grid.energy[idx] + t * t * 0.52 * b.activeAlpha);
          if (Math.abs(disp) > 0.4) warped = true;
        }
      }
    }
    state.gridWarped = warped;
  }

  function drawGrid(ctx, scrollModY) {
    const cols = grid.cols;
    const rows = grid.rows;
    const alphaScale = atmosCurrent.gridAlpha;
    if (!cols || !rows || alphaScale < 0.02) return;

    // Pass 1: Unified calm base lattice scaled smoothly by chapter gridAlpha
    ctx.beginPath();
    for (let r = 0; r < rows; r++) {
      const baseY = grid.oy + r * GRID_CELL - scrollModY;
      const rowOff = r * cols;
      ctx.moveTo(grid.ox + grid.dx[rowOff], baseY + grid.dy[rowOff]);
      for (let c = 1; c < cols; c++) {
        const i = rowOff + c;
        ctx.lineTo(grid.ox + c * GRID_CELL + grid.dx[i], baseY + grid.dy[i]);
      }
    }
    for (let c = 0; c < cols; c++) {
      const baseX = grid.ox + c * GRID_CELL;
      ctx.moveTo(baseX + grid.dx[c], grid.oy - scrollModY + grid.dy[c]);
      for (let r = 1; r < rows; r++) {
        const i = r * cols + c;
        ctx.lineTo(baseX + grid.dx[i], grid.oy + r * GRID_CELL - scrollModY + grid.dy[i]);
      }
    }
    ctx.strokeStyle = `rgba(${palette.gridBaseRgb}, ${(palette.gridBaseAlpha * alphaScale).toFixed(4)})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Pass 2: Luminous accented segments & intersection glints where warped
    const activeRgb = palette.gridActiveRgb;
    const nodeRgb = palette.gridNodeRgb;
    const boostScale = (0.45 + 0.55 * alphaScale) * lerp(.18, 1, state.heroScrollSmooth);
    ctx.lineWidth = 1.15;

    for (let r = 0; r < rows; r++) {
      const baseY = grid.oy + r * GRID_CELL - scrollModY;
      const rowOff = r * cols;
      for (let c = 0; c < cols; c++) {
        const i = rowOff + c;
        const e0 = grid.energy[i];
        const x0 = grid.ox + c * GRID_CELL + grid.dx[i];
        const y0 = baseY + grid.dy[i];

        if (c + 1 < cols) {
          const eH = Math.max(e0, grid.energy[i + 1]);
          if (eH > 0.045) {
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(grid.ox + (c + 1) * GRID_CELL + grid.dx[i + 1], baseY + grid.dy[i + 1]);
            ctx.strokeStyle = `rgba(${activeRgb}, ${(eH * 0.34 * boostScale).toFixed(3)})`;
            ctx.stroke();
          }
        }
        if (r + 1 < rows) {
          const j = i + cols;
          const eV = Math.max(e0, grid.energy[j]);
          if (eV > 0.045) {
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(grid.ox + c * GRID_CELL + grid.dx[j], baseY + GRID_CELL + grid.dy[j]);
            ctx.strokeStyle = `rgba(${activeRgb}, ${(eV * 0.34 * boostScale).toFixed(3)})`;
            ctx.stroke();
          }
        }
        if (e0 > 0.16) {
          const a = Math.min(0.65, (e0 - 0.12) * 0.72 * boostScale);
          ctx.fillStyle = `rgba(${nodeRgb}, ${a.toFixed(3)})`;
          ctx.fillRect(x0 - 1.1, y0 - 1.1, 2.2, 2.2);
        }
      }
    }
  }

  function stepAndDrawHaze(ctx, dt) {
    const hazeAlpha = atmosCurrent.hazeAlpha * (state.isLight ? 0.18 : 0.28);
    if (hazeAlpha < 0.02) return;
    const rgb = palette.hazeRgb;
    const scrollDelta = dt > 0 ? (state.scrollY - state.prevScrollY) * 0.14 : 0;

    for (let i = 0; i < hazeMotes.length; i++) {
      const m = hazeMotes[i];
      if (dt > 0) {
        m.x += m.vx * dt;
        m.y += m.vy * dt - scrollDelta;
        if (m.x < -12) m.x = state.w + 12;
        if (m.x > state.w + 12) m.x = -12;
        if (m.y < -12) m.y = state.h + 12;
        if (m.y > state.h + 12) m.y = -12;
      }
      const pulse = 0.55 + 0.45 * Math.sin(state.time * 0.9 + m.phase);
      const a = hazeAlpha * pulse;
      ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, TWO_PI);
      ctx.fill();
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Coordinated Multi-Section Realistic Butterfly Swarm (6 Desktop / 2 Mobile)
  // ---------------------------------------------------------------------------
  let butterflies = [];
  const wakeParticles = [];

  function getVisibleSafeZones() {
    const out = [];
    const sy = isFixedCanvas ? state.scrollY : 0;
    for (let i = 0; i < safeZones.length; i++) {
      const z = safeZones[i];
      const top = z.top - sy;
      const bottom = z.bottom - sy;
      if (bottom < -120 || top > state.h + 120) continue;
      out.push({ left: z.left, top, right: z.right, bottom });
    }
    return out;
  }

  function isPointInSafeZones(x, y, visZones, pad) {
    for (let i = 0; i < visZones.length; i++) {
      const z = visZones[i];
      if (x >= z.left - pad && x <= z.right + pad && y >= z.top - pad && y <= z.bottom + pad) {
        return true;
      }
    }
    return false;
  }

  function pickChapterWaypoint(b, visZones) {
    const w = state.w;
    const h = state.h;
    const isMobile = mobileQuery.matches;
    const mode = state.activeChapter.corridor;
    const sideChoice = (b.id + Math.floor(Math.random() * 2)) % 2 === 0 ? 0 : 1;

    for (let attempt = 0; attempt < 10; attempt++) {
      let tx;
      let ty;

      if (mode === 'hero') {
        const dockY = visZones.length ? Math.min(h * 0.68, visZones[0].top - 42) : h * 0.64;
        const maxY = Math.max(150, dockY);
        tx = (isMobile ? 42 : 90) + Math.random() * Math.max(40, w - (isMobile ? 84 : 180));
        ty = (isMobile ? 84 : 96) + Math.random() * Math.max(40, maxY - 96);
      } else if (mode === 'about-periphery') {
        // Keep #about's center stage open for its signature portrait butterfly
        const outer = sideChoice === 0 ? Math.random() * 0.16 + 0.04 : 0.80 + Math.random() * 0.16;
        tx = w * outer;
        ty = 94 + Math.random() * Math.max(80, h * 0.72);
      } else if (mode === 'corridors') {
        // Projects: open top header band or left/right outer margin corridors
        if (Math.random() < 0.34) {
          tx = w * (0.14 + Math.random() * 0.72);
          ty = 86 + Math.random() * Math.max(40, h * 0.14);
        } else {
          const outer = sideChoice === 0 ? 0.04 + Math.random() * 0.10 : 0.86 + Math.random() * 0.10;
          tx = w * outer;
          ty = 96 + Math.random() * Math.max(120, h - 190);
        }
      } else if (mode === 'margins') {
        // Skills & Certificates: calm upper & outer margins
        const outer = sideChoice === 0 ? 0.04 + Math.random() * 0.11 : 0.85 + Math.random() * 0.11;
        tx = w * outer;
        ty = 96 + Math.random() * Math.max(120, h * 0.68);
      } else {
        // Contact & Footer horizon: wide gentle outer drift
        const outer = sideChoice === 0 ? 0.06 + Math.random() * 0.18 : 0.76 + Math.random() * 0.18;
        tx = w * outer;
        ty = 92 + Math.random() * Math.max(80, h * 0.56);
      }

      if (!isPointInSafeZones(tx, ty, visZones, isMobile ? 22 : 36)) {
        return { x: tx, y: ty };
      }
    }

    // Safe fallback along top or outer margin
    const fallbackX = sideChoice === 0 ? Math.max(36, w * 0.08) : Math.min(w - 36, w * 0.92);
    return { x: fallbackX, y: Math.min(h * 0.36, 220) };
  }

  // Non-sinusoidal organic wingbeat easing: strong crisp downstroke, softer recovery upstroke
  function evalWingFold(phase) {
    let u = (phase % TWO_PI) / TWO_PI;
    if (u < 0) u += 1;
    if (u < 0.42) {
      const p = u / 0.42;
      return 0.5 + 0.5 * Math.cos(Math.pow(p, 0.78) * Math.PI); // 1 (up) -> 0 (spread)
    }
    const p = (u - 0.42) / 0.58;
    return 0.5 - 0.5 * Math.cos(Math.pow(p, 1.15) * Math.PI); // 0 (spread) -> 1 (up)
  }

  function createButterflies() {
    const isMobile = mobileQuery.matches;
    const w = state.w;
    const h = state.h;
    const visZones = getVisibleSafeZones();
    const heroFloor = visZones.length && state.activeSection === 'home' ? Math.min(h * 0.66, visZones[0].top - 48) : h * 0.62;
    const stageH = Math.max(190, heroFloor - 78);

    // Depth encoding: 0.0 = far, 0.5 = mid, 1.0 = front
    const specs = isMobile
      ? [
          {
            id: 0,
            role: 'lead',
            baseSpan: clamp(w * 0.31, 114, 132),
            x: w * 0.68,
            y: 80 + stageH * 0.32,
            heading: -2.42,
            cruiseSpeed: 56,
            minSpeed: 32,
            maxSpeed: 108,
            baseFlapHz: 2.35,
            depthValue: 1.0,
            targetDepth: 1.0,
            depthCooldown: 10.5,
          },
          {
            id: 1,
            role: 'companion',
            baseSpan: clamp(w * 0.195, 72, 82),
            x: w * 0.24,
            y: 80 + stageH * 0.64,
            heading: -0.45,
            cruiseSpeed: 66,
            minSpeed: 38,
            maxSpeed: 120,
            baseFlapHz: 2.8,
            depthValue: 0.48,
            targetDepth: 0.5,
            depthCooldown: 8.8,
          },
        ]
      : [
          {
            id: 0,
            role: 'lead',
            baseSpan: clamp(w * 0.102, 138, 154),
            x: w * 0.68,
            y: 86 + stageH * 0.30,
            heading: -2.62,
            cruiseSpeed: 74,
            minSpeed: 42,
            maxSpeed: 142,
            baseFlapHz: 2.25,
            depthValue: 1.0,
            targetDepth: 1.0,
            depthCooldown: 11.5,
          },
          {
            id: 1,
            role: 'companion',
            baseSpan: clamp(w * 0.066, 86, 98),
            x: w * 0.23,
            y: 86 + stageH * 0.54,
            heading: -0.38,
            cruiseSpeed: 84,
            minSpeed: 46,
            maxSpeed: 152,
            baseFlapHz: 2.75,
            depthValue: 0.5,
            targetDepth: 0.5,
            depthCooldown: 9.2,
          },
          {
            id: 2,
            role: 'companion',
            baseSpan: clamp(w * 0.058, 76, 86),
            x: w * 0.82,
            y: 86 + stageH * 0.64,
            heading: -2.25,
            cruiseSpeed: 70,
            minSpeed: 40,
            maxSpeed: 134,
            baseFlapHz: 2.95,
            depthValue: 1.0,
            targetDepth: 1.0,
            depthCooldown: 13.0,
          },
          {
            id: 3,
            role: 'agile',
            baseSpan: clamp(w * 0.052, 68, 78),
            x: w * 0.46,
            y: 86 + stageH * 0.22,
            heading: 0.32,
            cruiseSpeed: 88,
            minSpeed: 48,
            maxSpeed: 156,
            baseFlapHz: 3.15,
            depthValue: 0.5,
            targetDepth: 1.0,
            depthCooldown: 7.8,
          },
          {
            id: 4,
            role: 'distant',
            baseSpan: clamp(w * 0.046, 58, 68),
            x: w * 0.14,
            y: 86 + stageH * 0.26,
            heading: 0.18,
            cruiseSpeed: 62,
            minSpeed: 34,
            maxSpeed: 112,
            baseFlapHz: 2.6,
            depthValue: 0.0,
            targetDepth: 0.0,
            depthCooldown: 12.2,
          },
          {
            id: 5,
            role: 'distant',
            baseSpan: clamp(w * 0.042, 54, 64),
            x: w * 0.88,
            y: 86 + stageH * 0.38,
            heading: -2.85,
            cruiseSpeed: 58,
            minSpeed: 32,
            maxSpeed: 106,
            baseFlapHz: 2.7,
            depthValue: 0.0,
            targetDepth: 0.0,
            depthCooldown: 14.4,
          },
        ];

    // Phones still need the three additional Hero swimmers. Chapter counts
    // keep them dormant once the Hero leaves the viewport.
    if (isMobile) {
      for (let id = 2; id < 5; id++) specs.push({ ...specs[1], id });
    }
    const targetActive = isMobile ? state.activeChapter.mobileCount : state.activeChapter.desktopCount;

    for (const b of butterflies) window.aimateWingGlitches.sample(b, false, performance.now());
    butterflies = specs.map((s, idx) => {
      const b = {
        ...s,
        span: s.baseSpan * state.activeChapter.scaleMult,
        vx: Math.cos(s.heading) * s.cruiseSpeed,
        vy: Math.sin(s.heading) * s.cruiseSpeed,
        speed: s.cruiseSpeed,
        wanderAngle: s.heading + (idx % 2 === 0 ? 0.55 : -0.55),
        wanderDrift: (idx % 2 === 0 ? 1 : -1) * 0.42,
        waypoint: { x: s.x, y: s.y },
        waypointTimer: 2.4 + idx * 1.1,
        bank: 0,
        pitch: 0,
        turnRate: 0,
        excitement: 0,
        flapPhase: idx * 1.85 + 0.45,
        flapSpeed: s.baseFlapHz,
        downstrokePower: 0,
        wingAsymOffset: (idx % 2 === 0 ? 1 : -1) * (0.06 + (idx % 3) * 0.02),
        dihedralFold: 0.34 + (idx % 3) * 0.045, // ~19-25 deg natural glide dihedral
        glideTimer: 0,
        glideBlend: 0,
        glideCooldown: 2.8 + idx * 1.5,
        wakeCooldown: 0.06 + idx * 0.025,
        wingTipFlip: idx % 2 === 0 ? 1 : -1,
        activeAlpha: idx < targetActive ? 1 : 0,
        depthTier: s.depthValue < 0.32 ? 'far' : s.depthValue < 0.72 ? 'mid' : 'front',
        renderPlane: s.depthValue >= 0.72 ? 'fg' : 'bg',
        seed: idx * 13.7 + 1.9,
      };
      b.waypoint = pickChapterWaypoint(b, visZones);
      return b;
    });
  }

  function spawnWakeParticle(x, y, vx, vy, isHero, depthTier) {
    const maxParticles = mobileQuery.matches ? 18 : 48;
    if (wakeParticles.length >= maxParticles) return;

    const isBinary = Math.random() < 0.36;
    const glyph = Math.random() < 0.44 ? '0' : Math.random() < 0.82 ? '1' : '·';
    const depthMult = depthTier === 'far' ? 0.55 : depthTier === 'mid' ? 0.82 : 1.0;

    wakeParticles.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: -vx * 0.12 + (Math.random() - 0.5) * 18,
      vy: -vy * 0.12 - (3 + Math.random() * 11),
      age: 0,
      life: (isBinary ? 0.72 : 0.56) + Math.random() * 0.46,
      size: ((isHero ? 1.15 : 0.9) + Math.random() * 1.2) * depthMult,
      alpha: ((isHero ? 0.44 : 0.34) + Math.random() * 0.3) * depthMult,
      isBinary,
      glyph,
      isSquare: !isBinary && Math.random() < 0.28,
    });
  }

  // The fish follow opposite arcs. Each nose points along its own tangent,
  // and the body bends into the turn while the tail beats independently.
  const koiStage = home?.querySelector('.hero-stage-type');
  let orbitX = 0;
  let orbitY = 0;
  let diameter = 0;
  let swimTime = 0;
  let ripple = null;
  let tap = null;

  // Each fish passes the pointer once per orbit. Ease inward, then rejoin
  // the original arc without disturbing the spacing between the two fish.
  function steerKoi(dt) {
    const target = tap && swimTime < tap.until ? tap : pointer.inside && finePointer.matches ? pointer : null;
    for (let i = 0; i < Math.min(5, butterflies.length); i++) {
      const b = butterflies[i];
      const distance = target && b.heroKoi ? Math.hypot(target.x - b.x, target.y - b.y) : Infinity;
      const proximity = smoothstep(1 - distance / Math.max(65, b.span * .54));
      const previous = b.dodge || 0;
      b.dodge = lerp(previous, proximity, 1 - Math.exp(-dt * 5));
      b.yaw = lerp(b.yaw || 0, (proximity - previous) * .48, 1 - Math.exp(-dt * 8));
      if (proximity > .27 && !b.passing) {
        ripple = { x: target.x, y: target.y + state.scrollY, start: swimTime };
        b.passing = true;
      }
      if (proximity < .05) b.passing = false;
    }
  }

  function drawRipple(ctx) {
    if (!ripple) return;
    const age = swimTime - ripple.start;
    if (age >= 1.2) {
      ripple = null;
      return;
    }
    ctx.save();
    ctx.strokeStyle = state.isLight ? '#175680' : '#b4ecff';
    for (const delay of [0, .18]) {
      const t = (age - delay) / 1.02;
      if (t <= 0 || t >= 1) continue;
      const radius = diameter * (.015 + .18 * (1 - (1 - t) ** 2));
      ctx.globalAlpha = .48 * (1 - t) ** 2;
      ctx.beginPath();
      ctx.ellipse(ripple.x, ripple.y - state.scrollY, radius, radius * .79, -.15, 0, TWO_PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  function measureOrbit(sy) {
    if (!koiStage) return;
    const rect = koiStage.getBoundingClientRect();
    const stacked = state.w <= 768;
    const room = stacked ? parseFloat(getComputedStyle(koiStage).paddingBottom) : rect.height;
    orbitX = state.w * (stacked ? .5 : .78);
    orbitY = rect.bottom + sy - room / 2;
    diameter = stacked ? Math.min(state.w * .88, room - 12) : Math.min(state.w * .4, room * .98);
  }

  function readingClearance(b, zones) {
    let distance = Infinity;
    for (const zone of zones) {
      const dx = b.x - clamp(b.x, zone.left, zone.right);
      const dy = b.y - clamp(b.y, zone.top, zone.bottom);
      distance = Math.min(distance, Math.hypot(dx, dy));
    }
    return smoothstep(distance / (b.span * .43));
  }

  function swimPair(b, zones) {
    const blueKoi = b.id === 0;
    const turn = swimTime * .42;
    const angle = turn + (blueKoi ? Math.PI : 0) + .12 * Math.sin(turn * 2 + b.id);
    const radius = diameter * (.355 + .014 * Math.sin(turn * 3 + b.id) - .075 * (b.dodge || 0));
    const fade = smoothstep((orbitY + diameter * .42 - state.scrollY) / (diameter * .44));
    b.heroKoi = true;
    // Carry the orbit across the page. Include that drift in the swimming tangent.
    const stacked = state.w <= 768;
    const drift = swimTime * .13;
    const reach = stacked ? 0 : state.w * .25;
    const dive = stacked ? state.h * .23 : state.h * .085;
    b.x = orbitX - reach * (1 - Math.cos(drift)) + radius * Math.cos(angle);
    b.y = orbitY - state.scrollY + dive * Math.sin(drift * 2) + radius * .95 * Math.sin(angle);
    const angularSpeed = .42 * (1 + .24 * Math.cos(turn * 2 + b.id));
    const vx = -reach * .13 * Math.sin(drift) - radius * angularSpeed * Math.sin(angle);
    const vy = dive * .26 * Math.cos(drift * 2) + radius * .95 * angularSpeed * Math.cos(angle);
    b.heading = Math.atan2(vy, vx) + (b.yaw || 0);
    b.span = diameter * (blueKoi ? .70 : .67);
    b.bend = b.span / radius;
    b.swimPhase = swimTime * (blueKoi ? 4.45 : 4.1) + b.seed;
    b.depthValue = 1;
    b.depthTier = 'front';
    const clearance = readingClearance(b, zones);
    b.renderPlane = clearance < .98 ? 'bg' : 'fg';
    b.activeAlpha = fade * lerp(.24, 1, clearance);
  }

  // Longer, separate paths for the three fish behind the typography.
  // Each tuple gives the center, radii, period, phase and relative length.
  const wideRoutes = [
    [.49, .29, .394, .15, 31, 1.12, .39],
    [.29, .49, .233, .33, 28, 3.48, .33],
    [.5, .685, .402, .19, 33, 4.58, .42],
  ];
  const stackedRoutes = [
    [.47, .29, .35, .18, 22, 3.36, .31],
    [.62, .5, .274, .37, 28, 5.22, .28],
    [.47, .675, .36, .21, 25, 2.96, .35],
  ];

  function swimCompanion(b, visZones) {
    const { w, h, scrollY } = state;
    const routes = w <= 768 ? stackedRoutes : wideRoutes;
    const [cx, cy, rx, ry, period, start, size] = routes[b.id - 2];
    const angle = start + TWO_PI * swimTime / period;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const radiusX = rx * w;
    const radiusY = ry * h;
    const avoid = 1 - .21 * (b.dodge || 0);
    b.heroKoi = true;
    b.span = diameter * size;
    b.x = cx * w + radiusX * cos * avoid;
    b.y = cy * h + radiusY * sin * avoid - scrollY;
    b.heading = Math.atan2(radiusY * cos, -radiusX * sin) + (b.yaw || 0);
    const speed = Math.hypot(radiusX * sin, radiusY * cos);
    b.bend = Math.min(2.1, b.span * radiusX * radiusY / speed ** 3);
    b.swimPhase = swimTime * (3.3 + b.id * .24) + b.seed;
    b.depthValue = .5;
    b.depthTier = 'mid';
    b.renderPlane = 'bg';
    const fade = smoothstep((orbitY + diameter * .44 - scrollY) / (diameter * .32));
    b.activeAlpha = fade * lerp(.22, .85, readingClearance(b, visZones));
  }

  function guideFlight(b, visZones) {
    const { w, h, scrollY, time } = state;
    const lead = b.id === 0;
    if (diameter > 0 && scrollY < orbitY + diameter * .44) {
      if (b.id < 2) swimPair(b, visZones);
      else if (b.id < 5) swimCompanion(b, visZones);
      else b.activeAlpha = 0;
      return;
    }
    if (b.heroKoi) {
      b.heroKoi = false;
      b.dodge = b.yaw = 0;
      b.passing = false;
      b.span = b.baseSpan * state.activeChapter.scaleMult;
      b.activeAlpha = 0;
      b.renderPlane = 'bg';
    }
    if (lead && state.scrollProgress > .01) {
      const phase = time * .86 + b.seed;
      const distance = state.docHeight - h - scrollY;
      if (distance >= h * .76) return;
      const t = 1 - smoothstep(distance / (h * .76));
      b.x = w * (.84 + .235 * t - .08 * Math.sin(Math.PI * t));
      b.y = h * (.68 - .61 * t) + 6 * Math.sin(phase);
      b.heading = -1.95 + t * 1.15;
      b.bank = Math.sin(t * Math.PI) * .4;
      b.glideBlend = .56;
      b.activeAlpha = .8 * Math.sin(t * Math.PI);
      b.span = b.baseSpan * (1.2 - .7 * t);
    } else return;

    b.depthTier = b.depthValue > .72 ? 'front' : 'mid';
    // Soften each approach to reading areas instead of switching opacity at a boundary.
    let clearance = Infinity;
    for (const zone of visZones) {
      const dx = b.x - clamp(b.x, zone.left, zone.right);
      const dy = b.y - clamp(b.y, zone.top, zone.bottom);
      clearance = Math.min(clearance, Math.hypot(dx, dy));
    }
    b.renderPlane = 'bg';
    b.activeAlpha *= lerp(.08, 1, smoothstep(clearance / (b.span * .58)));
  }

  function stepButterflies(dt) {
    const isMobile = mobileQuery.matches;
    const w = state.w;
    const h = state.h;
    const chapter = state.activeChapter;
    const mode = chapter.corridor;
    const targetCount = isMobile ? chapter.mobileCount : chapter.desktopCount;
    const visZones = getVisibleSafeZones();

    if (diameter > 0 && state.scrollY < orbitY + diameter * .44) {
      steerKoi(dt);
      for (const b of butterflies) guideFlight(b, visZones);
      return;
    }

    const marginTop = isMobile ? 74 : 88;
    const marginBottom = isMobile ? 72 : 84;
    const marginSide = isMobile ? 34 : 56;

    // Gentle swarm cohesion/dispersal breath cycle (regrouping & separating naturally)
    state.cohesionPhase += dt * 0.42;
    const cohesionStrength = Math.max(0, Math.sin(state.cohesionPhase)) * 22;

    // Compute active swarm centroid for subtle natural regrouping
    let sumX = 0;
    let sumY = 0;
    let activeN = 0;
    for (let i = 0; i < butterflies.length; i++) {
      if (butterflies[i].activeAlpha > 0.35) {
        sumX += butterflies[i].x;
        sumY += butterflies[i].y;
        activeN++;
      }
    }
    const centroidX = activeN ? sumX / activeN : w * 0.5;
    const centroidY = activeN ? sumY / activeN : h * 0.35;

    // Coordinated Hero -> About downward migration wave
    const heroToAboutWave =
      state.heroScrollSmooth > 0.08 && state.heroScrollSmooth < 0.92
        ? Math.sin(((state.heroScrollSmooth - 0.08) / 0.84) * Math.PI)
        : 0;
    const scrollBiasY = clamp(state.scrollVelocity * 0.055, -75, 95);

    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      const shouldBeActive = i < targetCount;
      const footerFade = mode === 'footer-fade' ? 0.46 : mode === 'horizon' ? 0.78 : 1.0;
      const targetAlpha = shouldBeActive ? footerFade : 0;
      b.activeAlpha = lerp(b.activeAlpha, targetAlpha, Math.min(1, dt * (shouldBeActive ? 1.7 : 2.1)));
      if (b.activeAlpha < 0.005) {
        b.activeAlpha = 0;
        continue;
      }

      // Smooth scale adaptation per section chapter
      const targetSpan = b.baseSpan * chapter.scaleMult;
      b.span = lerp(b.span, targetSpan, Math.min(1, dt * 1.8));

      let fx = 0;
      let fy = 0;

      // 1. Organic autonomous wander + chapter-aware curiosity waypoint
      b.wanderDrift += (Math.random() - 0.5) * 2.3 * dt;
      b.wanderDrift = clamp(b.wanderDrift, -1.05, 1.05);
      b.wanderAngle += b.wanderDrift * dt;

      const wanderDirX = Math.cos(b.heading) * 1.15 + Math.cos(b.wanderAngle) * 0.85;
      const wanderDirY = Math.sin(b.heading) * 1.15 + Math.sin(b.wanderAngle) * 0.85;
      const wLen = Math.hypot(wanderDirX, wanderDirY) || 1;
      fx += (wanderDirX / wLen) * 56;
      fy += (wanderDirY / wLen) * 56;

      b.waypointTimer -= dt;
      const toWpX = b.waypoint.x - b.x;
      const toWpY = b.waypoint.y - b.y;
      const wpDist = Math.hypot(toWpX, toWpY);
      if (b.waypointTimer <= 0 || wpDist < 92) {
        b.waypoint = pickChapterWaypoint(b, visZones);
        b.waypointTimer = 3.6 + Math.random() * 3.4;
      } else if (wpDist > 1) {
        const seekPull = clamp(wpDist / 250, 0.28, 1) * 52;
        fx += (toWpX / wpDist) * seekPull;
        fy += (toWpY / wpDist) * seekPull;
      }

      // Subtle periodic swarm cohesion during open chapters (Hero / Projects)
      if (cohesionStrength > 2 && activeN > 1 && (mode === 'hero' || mode === 'corridors')) {
        const cdx = centroidX - b.x;
        const cdy = centroidY - b.y;
        const cdist = Math.hypot(cdx, cdy);
        if (cdist > 190) {
          fx += (cdx / cdist) * cohesionStrength;
          fy += (cdy / cdist) * cohesionStrength;
        }
      }

      // About periphery corridor: gently keep clear of #about's center portrait centerpiece
      if (mode === 'about-periphery' && !isMobile) {
        const centerDistX = b.x - w * 0.5;
        const halfCore = w * 0.28;
        if (Math.abs(centerDistX) < halfCore) {
          const pushDir = centerDistX >= 0 ? 1 : -1;
          const t = 1 - Math.abs(centerDistX) / halfCore;
          fx += pushDir * t * t * 185;
        }
      }

      // Horizon & footer outward calm drift
      if (mode === 'horizon' || mode === 'footer-fade') {
        const outDir = b.x >= w * 0.5 ? 1 : -1;
        fx += outDir * 18;
        fy -= 8;
      }

      // 2. Soft boundary turnbacks inside viewport margins
      const edgeZone = isMobile ? 74 : 126;
      if (b.x < marginSide + edgeZone) {
        const t = clamp(1 - (b.x - marginSide) / edgeZone, 0, 1.6);
        fx += t * t * 235;
      } else if (b.x > w - marginSide - edgeZone) {
        const t = clamp(1 - (w - marginSide - b.x) / edgeZone, 0, 1.6);
        fx -= t * t * 235;
      }
      if (b.y < marginTop + edgeZone * 0.8) {
        const t = clamp(1 - (b.y - marginTop) / (edgeZone * 0.8), 0, 1.6);
        fy += t * t * 245;
      } else if (b.y > h - marginBottom - edgeZone * 0.8) {
        const t = clamp(1 - (h - marginBottom - b.y) / (edgeZone * 0.8), 0, 1.6);
        fy -= t * t * 255;
      }

      // 3. Strict [data-swarm-safezone] avoidance
      const padX = isMobile ? 18 : 34;
      const padY = isMobile ? 22 : 34;
      const avoidDist = isMobile ? 54 : 78;
      let nearSafe = false;

      for (let zIdx = 0; zIdx < visZones.length; zIdx++) {
        const z = visZones[zIdx];
        const left = z.left - padX;
        const right = z.right + padX;
        const top = z.top - padY;
        const bottom = z.bottom + padY;

        const closestX = clamp(b.x, left, right);
        const closestY = clamp(b.y, top, bottom);
        const dx = b.x - closestX;
        const dy = b.y - closestY;
        const dist = Math.hypot(dx, dy);

        if (dist < b.span * 0.42 + 26) nearSafe = true;

        if (dist === 0) {
          // Steer smoothly toward nearest open corridor edge
          const dLeft = Math.abs(b.x - left);
          const dRight = Math.abs(right - b.x);
          const dTop = Math.abs(b.y - top);
          const dBottom = Math.abs(bottom - b.y);
          const minD = Math.min(dLeft, dRight, dTop, dBottom);
          if (minD === dTop) fy -= 290;
          else if (minD === dBottom) fy += 240;
          else if (minD === dLeft) fx -= 270;
          else fx += 270;
        } else if (dist < avoidDist) {
          const t = 1 - dist / avoidDist;
          const push = t * t * 240;
          fx += (dx / dist) * push;
          fy += (dy / dist) * push;
        }
      }

      // 4. Pairwise separation (prevent clumping while allowing fluid crossing)
      for (let j = 0; j < butterflies.length; j++) {
        if (i === j) continue;
        const other = butterflies[j];
        if (other.activeAlpha < 0.25) continue;
        const dx = b.x - other.x;
        const dy = b.y - other.y;
        const dist = Math.hypot(dx, dy);
        const minDist = (b.span + other.span) * 0.96;
        if (dist > 0.1 && dist < minDist) {
          const t = 1 - dist / minDist;
          const sep = t * t * 205;
          fx += (dx / dist) * sep;
          fy += (dy / dist) * sep;
        }
      }

      // 5. Desktop Cursor Breeze Interaction
      if (pointer.inside && finePointer.matches && !isMobile) {
        const dx = b.x - pointer.x;
        const dy = b.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        const breezeR = 230;
        if (dist > 1 && dist < breezeR) {
          const t = 1 - dist / breezeR;
          const fall = t * t;
          const nx = dx / dist;
          const ny = dy / dist;
          const swirlSign = i % 2 === 0 ? 1 : -1;
          const tx = -ny * swirlSign;
          const ty = nx * swirlSign;
          const cSpeed = Math.hypot(pointer.vx, pointer.vy);
          const dodge = dist < 110 ? ((110 - dist) / 110) * 235 : 0;

          fx += nx * (fall * 110 + dodge) + tx * (fall * 130) + pointer.vx * fall * 0.52;
          fy += ny * (fall * 110 + dodge) + ty * (fall * 130) + pointer.vy * fall * 0.52;

          const boost = fall * (0.45 + Math.min(cSpeed / 480, 0.9));
          b.excitement = Math.min(1.3, b.excitement + boost * dt * 4.2);
        }
      }

      // 6. Coordinated Hero -> About migration wave + subtle scroll air current
      if (heroToAboutWave > 0.04) {
        fy += heroToAboutWave * 95;
        b.excitement = Math.min(1.1, b.excitement + heroToAboutWave * dt * 0.8);
      }
      if (Math.abs(scrollBiasY) > 4) {
        fy += scrollBiasY * 0.45;
      }

      // Organic buoyant pulse synced to power downstroke (calm during glide)
      let cycleU = (b.flapPhase % TWO_PI) / TWO_PI;
      if (cycleU < 0) cycleU += 1;
      b.downstrokePower = cycleU < 0.42 ? Math.sin((cycleU / 0.42) * Math.PI) : 0;
      fy -= b.downstrokePower * (1 - b.glideBlend) * 22;

      // Integrate velocity & regulate speed per section mood
      b.vx += fx * dt;
      b.vy += fy * dt;

      const rawSpeed = Math.hypot(b.vx, b.vy) || 1;
      const chapSpeed = b.cruiseSpeed * chapter.speedScale;
      const desiredSpeed = chapSpeed + b.excitement * 42;
      const maxSpd = b.maxSpeed * (0.72 + 0.28 * chapter.speedScale);
      const minSpd = b.minSpeed * (0.75 + 0.25 * chapter.speedScale);
      const targetSpeed = clamp(lerp(rawSpeed, desiredSpeed, Math.min(1, dt * 2.2)), minSpd, maxSpd);
      b.vx = (b.vx / rawSpeed) * targetSpeed;
      b.vy = (b.vy / rawSpeed) * targetSpeed;
      b.speed = targetSpeed;

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      b.x = clamp(b.x, 16, Math.max(17, w - 16));
      b.y = clamp(b.y, 44, Math.max(45, h - 32));

      // Smooth heading alignment, realistic turn banking & subtle pitch
      const velAngle = Math.atan2(b.vy, b.vx);
      const diff = wrapAngle(velAngle - b.heading);
      const turnStep = clamp(diff * Math.min(1, dt * 5.0), -2.5 * dt, 2.5 * dt);
      b.heading = wrapAngle(b.heading + turnStep);
      const instTurnRate = turnStep / Math.max(0.006, dt);
      b.turnRate = lerp(b.turnRate, instTurnRate, Math.min(1, dt * 6));
      b.bank = lerp(b.bank, clamp(b.turnRate * 0.46, -0.62, 0.62), Math.min(1, dt * 5.5));
      b.pitch = lerp(b.pitch, clamp(b.vy / Math.max(40, b.maxSpeed), -0.35, 0.35), Math.min(1, dt * 4));

      b.excitement = Math.max(0, b.excitement - dt * 0.65);

      // Smooth 3-tier depth transitions (far <-> mid <-> front) tailored to chapter
      b.depthCooldown -= dt;
      if (b.depthCooldown <= 0) {
        if (mode === 'hero') {
          b.targetDepth = b.role === 'lead' ? (b.targetDepth > 0.7 ? 0.5 : 1.0) : b.role === 'distant' ? (Math.random() < 0.7 ? 0.0 : 0.5) : [0.0, 0.5, 1.0][Math.floor(Math.random() * 3)];
        } else if (mode === 'corridors') {
          b.targetDepth = b.id === 0 ? (Math.random() < 0.45 ? 1.0 : 0.5) : Math.random() < 0.5 ? 0.5 : 0.0;
        } else if (mode === 'horizon' || mode === 'footer-fade') {
          b.targetDepth = Math.random() < 0.75 ? 0.0 : 0.5;
        } else {
          b.targetDepth = Math.random() < 0.55 ? 0.0 : 0.5;
        }
        b.depthCooldown = 8.5 + Math.random() * 7.5;
      }

      // Keep distant-only chapters softly receding
      const chapterDepthCap = mode === 'hero' || mode === 'corridors' ? 1.0 : 0.55;
      const clampedTargetDepth = Math.min(b.targetDepth, chapterDepthCap);
      b.depthValue = lerp(b.depthValue, clampedTargetDepth, Math.min(1, dt * 1.15));
      b.depthTier = b.depthValue < 0.32 ? 'far' : b.depthValue < 0.72 ? 'mid' : 'front';

      // Auto-demote to background plane whenever near any [data-swarm-safezone] or quiet reading chapter
      const allowFg =
        b.depthTier === 'front' &&
        !nearSafe &&
        (mode === 'hero' || mode === 'corridors');
      b.renderPlane = allowFg ? 'fg' : 'bg';

      // Varied wingbeats + organic brief graceful glide holds
      const effort = clamp(
        ((b.speed - minSpd) / Math.max(1, maxSpd - minSpd)) * 0.55 +
          Math.abs(b.turnRate) * 0.52 +
          b.excitement * 0.78,
        0,
        1.65
      );

      b.glideCooldown -= dt;
      if (b.glideTimer > 0) {
        b.glideTimer -= dt;
        if (effort > 0.72) b.glideTimer = 0; // cancel glide immediately on sharp turn or breeze
      } else if (b.glideCooldown <= 0 && effort < 0.44) {
        b.glideTimer = 0.55 + Math.random() * 0.72;
        b.glideCooldown = 3.2 + Math.random() * 4.2;
      }

      const targetGlide = b.glideTimer > 0 ? 1 : 0;
      b.glideBlend = lerp(b.glideBlend, targetGlide, Math.min(1, dt * 6.5));

      const targetHz = b.id === 0 && state.heroScrollTarget < 1
        ? 1.9 + heroToAboutWave * .6
        : (b.baseFlapHz + effort * 2.5) * (0.85 + 0.15 * chapter.speedScale);
      b.flapSpeed = lerp(b.flapSpeed, targetHz, Math.min(1, dt * 5));
      // Advance wing phase slower during glide hold so resume triggers a crisp downstroke
      const phaseRate = lerp(1.0, 0.14, b.glideBlend);
      b.flapPhase += dt * b.flapSpeed * TWO_PI * phaseRate;

      guideFlight(b, visZones);

      // Emit delicate fading luminous wake specks & micro-binary glyphs from beating wingtips
      b.wakeCooldown -= dt;
      if (b.wakeCooldown <= 0 && b.activeAlpha > 0.28) {
        const glideSlow = b.glideTimer > 0 ? 1.85 : 1.0;
        const interval = ((isMobile ? 0.15 : 0.082) * glideSlow) / (1 + b.excitement * 0.7);
        b.wakeCooldown = interval + Math.random() * 0.035;
        b.wingTipFlip *= -1;

        const fold = lerp(evalWingFold(b.flapPhase), b.dihedralFold, b.glideBlend);
        const wingScaleX = clamp(Math.cos(0.14 + fold * 1.15), 0.18, 1.0);
        const depthScale = 0.64 + 0.36 * b.depthValue;
        const unitScale = (b.span / WING_SVG_SPAN) * depthScale;
        const rot = b.heading + Math.PI * 0.5;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const lx = b.wingTipFlip * 194 * wingScaleX;
        const ly = -126;
        const wx = b.x + (lx * cosR - ly * sinR) * unitScale;
        const wy = b.y + (lx * sinR + ly * cosR) * unitScale;

        spawnWakeParticle(wx, wy, b.vx, b.vy, b.role === 'lead', b.depthTier);
      }
    }
  }

  function stepAndDrawWake(ctx, dt) {
    const rgb = palette.wakeRgb;
    const coreRgb = palette.wakeCoreRgb;
    const usePointer = pointer.inside && finePointer.matches && !mobileQuery.matches;
    const scrollShift = dt > 0 && isFixedCanvas ? state.scrollY - state.prevScrollY : 0;

    for (let i = wakeParticles.length - 1; i >= 0; i--) {
      const p = wakeParticles[i];
      p.age += dt;
      if (p.age >= p.life) {
        wakeParticles.splice(i, 1);
        continue;
      }

      if (dt > 0) {
        if (usePointer) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < 140 * 140 && dSq > 1) {
            const factor = 1 - Math.sqrt(dSq) / 140;
            p.vx += pointer.vx * factor * 0.24 * dt;
            p.vy += pointer.vy * factor * 0.24 * dt;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt - scrollShift;
        const drag = Math.pow(0.95, dt * 60);
        p.vx *= drag;
        p.vy *= drag;
      }

      const t = p.age / p.life;
      const fade = Math.sin(t * Math.PI) * (1 - t * 0.3);
      const alpha = p.alpha * fade;
      if (alpha < 0.015) continue;

      if (p.isBinary) {
        ctx.font = '600 9.5px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.90).toFixed(3)})`;
        ctx.fillText(p.glyph, p.x, p.y);
      } else if (p.isSquare) {
        const sz = p.size * 2.0;
        ctx.fillStyle = `rgba(${coreRgb}, ${(alpha * 0.84).toFixed(3)})`;
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      } else {
        const tailX = p.x - p.vx * 0.085;
        const tailY = p.y - p.vy * 0.085;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.54).toFixed(3)})`;
        ctx.lineWidth = p.size * 1.1;
        ctx.lineCap = 'round';
        ctx.stroke();

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3.0);
        grad.addColorStop(0, `rgba(${coreRgb}, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.48, `rgba(${rgb}, ${(alpha * 0.48).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 3.0, 0, TWO_PI);
        ctx.fill();
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 7. Articulated 3D Butterfly Canvas Renderer (3 Depth Tiers)
  // ---------------------------------------------------------------------------
  // Theme capture keeps a single target. Ambient timing follows each butterfly.
  let themeBurst = null;

  function visibleWing(b) {
    return b.activeAlpha > .05 && b.x >= 0 && b.x <= state.w && b.y >= 0 && b.y <= state.h;
  }

  function waveTarget() {
    return butterflies.find(b => b.renderPlane === 'fg' && visibleWing(b))
      || butterflies.find(visibleWing);
  }

  // Separate the target before capture so the old background has no frozen duplicate.
  let waveWing = null;
  new MutationObserver(() => {
    waveWing = root.hasAttribute('data-theme-wave') && !isPaused() ? waveTarget() : null;
    if (waveWing) renderFrame(0, false, shiftGridForScroll());
  }).observe(root, { attributes: true, attributeFilter: ['data-theme-wave'] });

  window.addEventListener('portfolio-theme-wave', ({ detail }) => {
    if (isPaused()) return;
    const target = waveWing && visibleWing(waveWing) ? waveWing : waveTarget();
    if (!target) return;
    const start = performance.now();
    themeBurst = { id: target.id, theme: detail.theme, start, end: start + 300 };
    renderFrame(0, false, shiftGridForScroll());
  });

  function updateWingEffects(now) {
    const paused = isPaused();
    if (paused || (themeBurst && now >= themeBurst.end)) themeBurst = null;
    for (const b of butterflies) {
      const visible = !paused && visibleWing(b);
      const ambient = window.aimateWingGlitches.sample(b, visible, now);
      b.glitch = themeBurst?.id === b.id && visible ? themeBurst : ambient;
    }
  }

  // ---------------------------------------------------------------------------
  // Stippled blue koi renderer. Dot-matrix body, fin rays and a veil tail are
  // generated from one traveling swim wave, so there are no sprites to rebuild.
  // ---------------------------------------------------------------------------
  const KOI_RAMP = {
    dark: ['#13357e', '#2467c6', '#38bdf8', '#9ce8ff'],
    light: ['#09255c', '#134ca6', '#0284c7', '#38bdf8'],
  };
  const KOI_N = 44;
  const koiX = new Float32Array(KOI_N);
  const koiY = new Float32Array(KOI_N);
  const koiNX = new Float32Array(KOI_N);
  const koiNY = new Float32Array(KOI_N);

  function koiHash(a, b) {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function koiHalfWidth(u) {
    if (u < .26) return Math.pow(Math.sin(u / .26 * Math.PI / 2), .62);
    return 1 - .9 * Math.pow((u - .26) / .74, .85);
  }

  function koiSpine(L, phase, amp) {
    const y0 = -L * .42;
    for (let i = 0; i < KOI_N; i++) {
      const u = i / (KOI_N - 1);
      const env = .04 + .96 * Math.pow(u, 1.85);
      koiY[i] = y0 + u * L;
      koiX[i] = amp * L * .085 * env * Math.sin(phase - u * 3.4);
    }
    for (let i = 0; i < KOI_N; i++) {
      const a = Math.max(0, i - 1), c = Math.min(KOI_N - 1, i + 1);
      const tx = koiX[c] - koiX[a], ty = koiY[c] - koiY[a];
      const len = Math.hypot(tx, ty) || 1;
      koiNX[i] = ty / len;
      koiNY[i] = -tx / len;
    }
  }

  // Dots along a curved fin ray. Strong and weak buckets give the tip fade.
  function koiRay(strong, weak, bx, by, dx, dy, len, bend, step) {
    const px = -dy, py = dx;
    const count = Math.max(3, Math.round(len / step));
    const s = Math.max(1.1, step * .36);
    for (let k = 1; k <= count; k++) {
      const p = k / count;
      const off = bend * p * p;
      const x = bx + dx * len * p + px * off;
      const y = by + dy * len * p + py * off;
      (p < .5 ? strong : weak).rect(x - s / 2, y - s / 2, s, s);
    }
  }

  // mode = { mono: [colorA, colorB] | null, shifts: number[6], ox: number, alpha: number }
  function koiBody(ctx, o, mode) {
    const L = o.length;
    const pal = o.light ? KOI_RAMP.light : KOI_RAMP.dark;
    const mono = mode.mono;
    const shifts = mode.shifts;
    const size = clamp(L * .0125, 1.5, 3);
    const step = size * 1.75;
    const ox = mode.ox || 0;
    koiSpine(L, o.phase, o.amp);

    const body = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const bandPaths = [new Path2D(), new Path2D()];
    for (let i = 0; i < KOI_N; i++) {
      const u = i / (KOI_N - 1);
      const hw = .125 * L * koiHalfWidth(u);
      const n = Math.max(2, Math.round(2 * hw / step));
      const band = Math.min(5, Math.floor(u * 6));
      const dx = ox + (shifts ? shifts[band] : 0);
      for (let j = 0; j < n; j++) {
        const v = ((j + .5 + (i & 1) * .5) / (n + .5)) * 2 - 1;
        const lit = Math.cos(v * Math.PI / 2);
        const grain = koiHash(i, j + o.seed * 7);
        if (grain > .93 && lit < .45) continue;
        const patch = Math.sin(u * 10 + o.seed) * Math.sin(v * 3.4 + o.seed * 1.7) > .32 ? 1 : 0;
        const t = lit * .62 + patch * .3 + grain * .12 - u * .04;
        const s = size * (.65 + .45 * lit);
        const x = koiX[i] + koiNX[i] * v * hw + dx;
        const y = koiY[i] + koiNY[i] * v * hw;
        const target = mono ? bandPaths[band & 1] : body[t < .28 ? 0 : t < .52 ? 1 : t < .78 ? 2 : 3];
        target.rect(x - s / 2, y - s / 2, s, s);
      }
    }

    // Fins and veil tail share two alpha buckets each.
    const fin = [new Path2D(), new Path2D()];
    const veil = [new Path2D(), new Path2D()];
    const ph = o.phase;
    const rays = (idx, count, angle, spread, len, side, bucket, shift) => {
      const u = idx / (KOI_N - 1);
      const hw = .125 * L * koiHalfWidth(u) * .92;
      const bx = koiX[idx] + koiNX[idx] * side * hw + shift;
      const by = koiY[idx] + koiNY[idx] * side * hw;
      for (let k = 0; k < count; k++) {
        const f = count > 1 ? k / (count - 1) : .5;
        const a = angle + (f - .5) * spread;
        const l = len * (.72 + .28 * Math.sin(f * Math.PI));
        koiRay(bucket[0], bucket[1], bx, by, side * Math.cos(a), Math.sin(a), l,
          side * L * .02 * Math.sin(ph - 1 + side), step * 1.35);
      }
    };
    const pecIdx = Math.round(.24 * (KOI_N - 1));
    const pelIdx = Math.round(.52 * (KOI_N - 1));
    for (const side of [-1, 1]) {
      rays(pecIdx, 8, .62 + .22 * Math.sin(ph * 1.1 + side), .95, L * .17, side, fin, ox + (shifts ? shifts[1] : 0));
      rays(pelIdx, 5, .95 + .18 * Math.sin(ph + side * 1.4), .7, L * .11, side, fin, ox + (shifts ? shifts[3] : 0));
    }

    // Bifurcated tail: two lobes fanned off the last spine tangent, whipping late.
    const e = KOI_N - 1;
    const tx = koiX[e] - koiX[e - 2], ty = koiY[e] - koiY[e - 2];
    const tl = Math.hypot(tx, ty) || 1;
    const tdx = tx / tl, tdy = ty / tl;
    const tailShift = ox + (shifts ? shifts[5] : 0);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        const f = k / 8;
        const th = side * (.1 + .62 * f);
        const c = Math.cos(th), sn = Math.sin(th);
        const dx = tdx * c - tdy * sn, dy = tdx * sn + tdy * c;
        const len = L * (.34 + .16 * Math.sin(f * Math.PI * .9));
        koiRay(veil[0], veil[1], koiX[e] + tailShift, koiY[e], dx, dy, len,
          side * L * .09 * Math.sin(ph - 1.35 - f * 1.8), step * 1.25);
      }
    }

    ctx.save();
    ctx.translate(0, 0);
    if (!mono && mode.aura !== false) {
      const R = L * .62;
      const g = ctx.createRadialGradient(0, 0, R * .08, 0, 0, R);
      g.addColorStop(0, o.light ? 'rgba(2,132,199,.16)' : 'rgba(56,189,248,.24)');
      g.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TWO_PI);
      ctx.fill();
    }
    const baseAlpha = ctx.globalAlpha * (mode.alpha ?? 1);
    const finColor = mono ? mono[0] : pal[o.light ? 2 : 3];
    const veilColor = mono ? mono[0] : pal[2];
    ctx.globalAlpha = baseAlpha * .74; ctx.fillStyle = finColor; ctx.fill(fin[0]);
    ctx.globalAlpha = baseAlpha * .36; ctx.fill(fin[1]);
    ctx.globalAlpha = baseAlpha * .6; ctx.fillStyle = veilColor; ctx.fill(veil[0]);
    ctx.globalAlpha = baseAlpha * .26; ctx.fill(veil[1]);
    ctx.globalAlpha = baseAlpha;
    if (mono) {
      ctx.fillStyle = mono[0]; ctx.fill(bandPaths[0]);
      ctx.fillStyle = mono[1]; ctx.fill(bandPaths[1]);
    } else {
      for (let k = 0; k < 4; k++) {
        ctx.globalAlpha = baseAlpha * (k === 0 ? .8 : 1);
        ctx.fillStyle = pal[k];
        ctx.fill(body[k]);
      }
      ctx.globalAlpha = baseAlpha * .75;
      ctx.strokeStyle = pal[3];
      ctx.lineWidth = Math.max(.8, size * .45);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const side of [-1, 1]) {
        const hx = koiX[1] + koiNX[1] * side * L * .03, hy = koiY[1];
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo(hx + side * L * .05, hy - L * .05, hx + side * L * .03 + Math.sin(ph) * L * .01, hy - L * .1);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // o = { x, y, heading, length, phase, amp, seed, alpha, light, glitch }
  function drawKoi(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.heading + Math.PI * .5);
    ctx.globalAlpha = o.alpha;
    const g = o.glitch;
    if (!g) {
      koiBody(ctx, o, { mono: null });
    } else {
      // Same white/black polarity as the theme toggle: a stepped tear and a negative flash.
      const phase = clamp((performance.now() - g.start) / Math.max(1, g.end - g.start), 0, 1);
      const white = '#ffffff', black = '#000000';
      let a = g.theme ? (g.theme === 'light' ? white : black) : (o.light ? '#0a0a0a' : white);
      let b = a === white ? black : white;
      if (phase >= .4 && phase < .72) [a, b] = [b, a];
      const unit = o.length * (g.theme ? .17 : .09) * (phase < .4 ? 1 : phase < .72 ? -.78 : .42);
      const shifts = [0, 1, 0, -.8, 0, .7].map(m => m * unit);
      ctx.globalAlpha = Math.max(o.alpha, g.theme ? .92 : .66);
      koiBody(ctx, o, { mono: [b, b], shifts: [0, 0, 0, 0, 0, 0], ox: -unit * .65, alpha: .5, aura: false });
      koiBody(ctx, o, { mono: [a, b], shifts, alpha: 1, aura: false });
    }
    ctx.restore();
  }

  // About's portrait koi shares the pearl fish's scales and translucent fins.
  window.__aimateKoiDraw = (ctx, pose) => drawDetailedKoi(ctx, {
    ...pose, light: state.isLight, blueKoi: false, bend: .55 * Math.sin(pose.phase * .5),
  });

  // Only the glitching fish needs a transparent surface. Draw its animated
  // pose once, then move thin strips across the body in its local coordinates.
  const koiStamp = document.createElement('canvas').getContext('2d');

  function drawDetailedKoi(ctx, o) {
    if (!o.glitch?.hero) {
      drawKoiArtwork(ctx, o);
      return;
    }

    const { start, end } = o.glitch;
    const age = clamp((performance.now() - start) / (end - start), 0, 1);
    const jitter = age < .23 ? 1 : age < .41 ? -.65 : age < .69 ? .86 : age < .86 ? -.94 : .38;
    const shift = Math.max(7, o.length * .058) * jitter;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.ceil(o.length * 1.4 * ratio / 2) * 2;
    const canvas = koiStamp.canvas;
    if (canvas.height < size || canvas.width < size) {
      canvas.width = canvas.height = Math.ceil(size / 128) * 128;
    }
    koiStamp.clearRect(0, 0, size, size);
    drawKoiArtwork(koiStamp, {
      ...o, x: size / 2, y: size / 2, heading: 0, length: o.length * ratio, glitch: null,
    });

    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.heading);
    ctx.scale(1 / ratio, 1 / ratio);
    ctx.translate(-size / 2, -size / 2);
    let left = 0;
    function strip(edge, offset) {
      const right = Math.round(size * edge);
      const width = right - left;
      ctx.drawImage(canvas, left, 0, width, size, left, offset * shift * ratio, width, size);
      left = right;
    }
    strip(.29, 0);
    strip(.33, .82);
    strip(.455, 0);
    strip(.49, -1);
    strip(.58, 0);
    strip(.63, .96);
    strip(.72, 0);
    strip(.743, -.72);
    strip(1, 0);

    // Tint only the fish silhouette. No background pixels enter the stamp.
    koiStamp.globalCompositeOperation = 'source-in';
    koiStamp.fillStyle = o.light ? '#0063bd' : '#89eaff';
    koiStamp.fillRect(0, 0, size, size);
    koiStamp.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = .36;
    ctx.drawImage(canvas, 0, 0, size, size, 0, -shift * ratio * .58, size, size);
    ctx.restore();
  }

  function drawKoiArtwork(ctx, o) {
    const { phase, blueKoi, light, glitch } = o;
    const [shadow, flank, highlight, pearl] = glitch?.theme
      ? ['#121212', '#666', '#ddd', '#fff']
      : blueKoi
        ? [light ? '#063560' : '#07447e', '#077bce', '#43c6ff', '#e8faff']
        : [light ? '#194d79' : '#256596', '#94ceed', '#e2f6ff', '#ffffff'];
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.heading);
    ctx.scale(o.length / 1000, o.length / 1000);
    ctx.globalAlpha = o.alpha;
    ctx.lineCap = 'round';

    // Integrate tangents so that the distance between scales survives a turn.
    const spine = [];
    const bend = clamp(o.bend, -2.45, 2.45);
    let x = 0, y = 0;
    for (let i = 0; i <= 100; i++) {
      const u = i / 100;
      const angle = (.43 - u) * bend + (.055 + .94 * u * u) * Math.sin(phase - 6.2 * u);
      const c = Math.cos(angle), s = Math.sin(angle);
      spine.push({ x, y, c, s });
      x -= c * 10;
      y -= s * 10;
    }
    ctx.translate(-spine[46].x, -spine[46].y);
    function point(t, offset = 0) {
      const p = spine[Math.round(t / 10)];
      const along = Math.round(t / 10) * 10 - t;
      return [p.x + along * p.c - offset * p.s, p.y + along * p.s + offset * p.c];
    }
    function width(t) {
      if (t < 190) return 102 * Math.sqrt(1 - (1 - t / 190) ** 2);
      return 13 + 89 * (.5 + .5 * Math.cos(Math.PI * (t - 190) / 500));
    }
    function stroke(color, thickness, opacity) {
      ctx.globalAlpha = o.alpha * opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.stroke();
    }
    function fill(color, opacity) {
      ctx.globalAlpha = o.alpha * opacity;
      ctx.fillStyle = color;
      ctx.fill();
    }
    function bead(pos, radius, color, opacity) {
      ctx.beginPath();
      ctx.arc(...pos, radius, 0, TWO_PI);
      fill(color, opacity);
    }

    const small = o.length < 250;
    // Paired pectorals, pelvic fans and two independently flexing tail lobes.
    function fan(side, root, reach, spread, count) {
      if (small) count = Math.ceil(count * .6);
      const tail = root === 670;
      const flutter = Math.sin(phase - root / 145 + side * .45);
      const base = tail ? 0 : width(root) * .83;
      const start = point(root, side * base);
      const rays = [];
      for (let i = 0; i <= count; i++) {
        const v = i / count;
        const edge = spread * (1 + flutter * .11) * side;
        const tip = root + reach * (.57 + .4 * Math.sin(v * 2.15) + .025 * Math.sin(i * 2));
        const end = point(tip, side * base + edge * (v - .16));
        const a = point(root + reach * .21, side * base + edge * v * .29);
        const b = point(root + reach * .55, side * base + edge * (v * 1.12 + .12 * flutter));
        rays.push([a, b, end]);
      }
      ctx.beginPath();
      ctx.moveTo(...start);
      for (const ray of rays) ctx.lineTo(...ray[2]);
      const [a,b] = rays[count];
      ctx.bezierCurveTo(...b, ...a, ...start);
      fill(light ? shadow : flank, light ? .21 : .16);
      for (let i = 0; i <= count; i++) {
        const [a,b,end] = rays[i];
        ctx.beginPath();
        ctx.moveTo(...start);
        ctx.bezierCurveTo(...a, ...b, ...end);
        const rayColor = i % 3 ? (light ? shadow : highlight) : pearl;
        stroke(rayColor, i === count ? 3.8 : 1.9, .25 + .4 * koiHash(i, root));
        if (i % 2) {
          ctx.beginPath();
          for (let n = 1; n < 21; n += small ? 2 : 1) {
            const t = (n + koiHash(n, i) * .5) / 21;
            const h = 1 - t;
            const px = start[0] * h**3 + 3 * a[0] * h*h*t + 3 * b[0] * h*t*t + end[0] * t**3;
            const py = start[1] * h**3 + 3 * a[1] * h*h*t + 3 * b[1] * h*t*t + end[1] * t**3;
            const size = (1.25 - t) * 4.5;
            ctx.rect(px, py, size, size);
          }
          fill(pearl, .89);
        }
      }
    }
    for (const side of [-1, 1]) {
      fan(side, 670, 330, 123, 24);
      fan(side, 385, 151, 73, 10);
      fan(side, 152, 193, 119, 16);
    }

    ctx.beginPath();
    for (let t = 0; t <= 690; t += 10) ctx.lineTo(...point(t, width(t)));
    for (let t = 690; t >= 0; t -= 10) ctx.lineTo(...point(t, -width(t)));
    ctx.closePath();
    const body = ctx.createLinearGradient(...point(0), ...point(690));
    body.addColorStop(0, highlight);
    body.addColorStop(.26, flank);
    body.addColorStop(.58, highlight);
    body.addColorStop(1, shadow);
    fill(body, .76);
    stroke(light ? shadow : pearl, 3, .8);
    ctx.save();
    ctx.clip();
    // Irregular saddle markings follow the moving spine.
    for (const t of [75, 222, 263, 409, 450, 573]) {
      const side = Math.sin(t * .045 + (blueKoi ? 1 : 3));
      bead(point(t, width(t) * side * .82), width(t) * .67, t % 2 ? pearl : shadow, .44);
    }
    ctx.beginPath();
    for (let t = 20; t <= 670; t += 10) ctx.lineTo(...point(t, -width(t) * .25));
    stroke(pearl, 36, .24);
    // A narrow highlight travels down the dorsal ridge as the spine flexes.
    const glint = 345 + Math.sin(phase * .5) * 175;
    ctx.beginPath();
    for (let t = glint - 85; t <= glint + 85; t += 10) {
      ctx.lineTo(...point(t, -width(t) * .22));
    }
    stroke(pearl, 6, .67);
    // Staggered, overlapping scallops with a fine scattering of reflective flecks.
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i < 25; i++) {
        const t = 143 + i * 21;
        for (let j = -4; j <= 4; j++) {
          const offset = (j + (i % 2) * .5) * width(t) * .235;
          const half = width(t) * .115;
          if (pass === 0) {
            ctx.moveTo(...point(t, offset - half));
            ctx.quadraticCurveTo(...point(t + 23, offset), ...point(t, offset + half));
          } else {
            const r = koiHash(i, j);
            const [px,py] = point(t + 8 * r, offset + half * r);
            ctx.rect(px, py, 1 + r * 5, 1 + r * 4);
          }
        }
      }
      if (pass === 0) stroke(shadow, 2.6, .54);
      else fill(pearl, .95);
    }
    ctx.restore();

    // The fine grain stays attached to the flesh as it rolls through a turn.
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      for (let i = 0; i < 62; i += small ? 3 : 1) {
        const t = 5 + i * 11;
        for (let j = -8; j <= 8; j++) {
          const noise = koiHash(i + layer * 90, j + 4);
          if (noise < .42) continue;
          const [px, py] = point(t + 6 * noise, width(t) * (j * .127 + noise * .04));
          const r = 1 + 2.3 * noise;
          ctx.rect(px - r, py - r, r * 1.8, r * 1.8);
        }
      }
      fill(layer ? pearl : shadow, layer ? .84 : .65);
    }

    for (const side of [-1,1]) {
      ctx.beginPath();
      ctx.moveTo(...point(105, side * 28));
      ctx.quadraticCurveTo(...point(174, side * 57), ...point(127, side * 87));
      stroke(shadow, 4, .7);
      const eye = point(76, side * 66);
      bead(eye, 13, pearl, 1);
      bead(eye, 9, '#0a172c', 1);
      bead(point(73, side * 63), 3.6, '#fff', 1);
      ctx.beginPath();
      ctx.moveTo(...point(12, side * 32));
      ctx.quadraticCurveTo(...point(0, side * 80), ...point(52, side * 101));
      stroke(highlight, 3, .9);
    }
    if (glitch) {
      const shift = (performance.now() - glitch.start) < 72 ? 19 : -13;
      for (const t of [194, 312, 465]) {
        ctx.beginPath();
        ctx.moveTo(...point(t, -width(t) + shift));
        ctx.lineTo(...point(t, width(t) + shift));
        stroke(glitch.theme ? pearl : '#8effff', 6, .66);
      }
    }
    ctx.restore();
  }


  function drawButterfly(ctx, b) {
    if (b.activeAlpha < 0.015) return;
    if (b.heroKoi) {
      drawDetailedKoi(ctx, {
        x: b.x, y: b.y, heading: b.heading, length: b.span,
        phase: b.swimPhase, bend: b.bend, blueKoi: b.id % 2 === 0, id: b.id,
        light: state.isLight, alpha: b.activeAlpha, glitch: b.glitch,
      });
      return;
    }
    const depthScale = 0.64 + 0.36 * b.depthValue;
    const depthAlpha = (0.5 + 0.5 * b.depthValue) * b.activeAlpha;
    drawKoi(ctx, {
      x: b.x,
      y: b.y,
      heading: b.heading,
      length: clamp(b.span * 1.05, 80, 260) * depthScale,
      phase: b.flapPhase * .42 + b.seed,
      amp: clamp(.7 + b.speed / 220, .7, 1.25),
      seed: b.seed,
      alpha: depthAlpha,
      light: state.isLight,
      glitch: b.glitch,
    });
  }

  function renderFrame(dt, advanceDynamics, scrollModY) {
    // Measurement can run several times before paint. Start ambient bursts
    // only on animation frames so a slow initial layout cannot consume one.
    if (advanceDynamics || themeBurst || isPaused()) updateWingEffects(performance.now());
    const foregroundId = themeBurst?.id ?? waveWing?.id;
    bgCtx.clearRect(0, 0, state.w, state.h);
    fgCtx.clearRect(0, 0, state.w, state.h);
    window.aimateCurrents?.render({
      time: swimTime, width: state.w, height: state.h,
      section: state.activeSection, scroll: state.scrollY,
      pointer: tap && swimTime < tap.until ? tap : pointer.inside ? pointer : null,
      fish: butterflies, paused: isPaused(), light: state.isLight,
    });
    drawRipple(fgCtx);

    // 1. Background plane (#cinema-bg-canvas, z:1): warping grid -> distant haze -> wake -> far/mid butterflies
    drawGrid(bgCtx, scrollModY);
    stepAndDrawHaze(bgCtx, advanceDynamics ? dt : 0);
    if (advanceDynamics) {
      stepAndDrawWake(bgCtx, dt);
    } else if (wakeParticles.length) {
      stepAndDrawWake(bgCtx, 0);
    }

    // Draw far tier first, then mid/demoted-front on bg canvas
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < butterflies.length; i++) {
        const b = butterflies[i];
        if (b.renderPlane !== 'bg' || b.id === foregroundId) continue;
        if (pass === 0 && b.depthTier === 'far') drawButterfly(bgCtx, b);
        else if (pass === 1 && b.depthTier !== 'far') drawButterfly(bgCtx, b);
      }
    }

    // 2. Foreground plane (#cinema-fg-canvas, z:3): restrained front butterflies clear of all safezones
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      if (b.renderPlane === 'fg' || b.id === foregroundId) drawButterfly(fgCtx, b);
    }
  }

  // ---------------------------------------------------------------------------
  // 8. Geometry Measurement, Pause Control & Master rAF Loop
  // ---------------------------------------------------------------------------
  function measureSectionsAndSafeZones() {
    const sy = window.scrollY || window.pageYOffset || 0;
    const nextBounds = [];

    for (let i = 0; i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i];
      const el = document.querySelector(ch.selector);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const top = r.top + sy;
      const height = Math.max(1, r.height);
      nextBounds.push({
        id: ch.id,
        top,
        bottom: top + height,
        height,
        anchor: top + height * (ch.id === 'home' ? 0.35 : ch.id === 'footer' ? 0.5 : 0.42),
        chapter: ch,
      });
    }
    sectionBounds = nextBounds;
    measureOrbit(sy);

    // Collect the reading and interaction areas once per layout change.
    const nextZones = [];
    for (const el of document.querySelectorAll(zoneSelector)) {
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) continue;
      nextZones.push({
        left: r.left,
        top: r.top + sy,
        right: r.right,
        bottom: r.bottom + sy,
      });
    }
    safeZones = nextZones;
    state.docHeight = document.documentElement.scrollHeight;
  }

  function measure() {
    const hostRect = isFixedCanvas ? null : (home ? home.getBoundingClientRect() : null);
    const nextW = Math.max(1, Math.round(isFixedCanvas ? window.innerWidth : hostRect ? hostRect.width : window.innerWidth));
    const nextH = Math.max(1, Math.round(isFixedCanvas ? window.innerHeight : hostRect ? hostRect.height : window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const dimsChanged = nextW !== state.w || nextH !== state.h || dpr !== state.dpr || !state.sized;
    state.w = nextW;
    state.h = nextH;
    state.dpr = dpr;

    measureSectionsAndSafeZones();
    sampleScrollChapters(!state.sized || isPaused());

    const desiredPool = mobileQuery.matches ? 5 : 6;

    if (dimsChanged) {
      for (const [canvas, ctx] of [
        [bgCanvas, bgCtx],
        [fgCanvas, fgCtx],
      ]) {
        canvas.width = Math.max(1, Math.round(nextW * dpr));
        canvas.height = Math.max(1, Math.round(nextH * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      rebuildGridAndHaze();

      if (!state.sized || butterflies.length !== desiredPool) {
        if (nextW > 20 && nextH > 20) {
          state.sized = true;
          createButterflies();
          if (isPaused()) seedStaticGridImpression(shiftGridForScroll());
        }
      } else {
        for (const b of butterflies) {
          b.x = clamp(b.x, 24, Math.max(25, nextW - 24));
          b.y = clamp(b.y, 52, Math.max(53, nextH - 40));
        }
      }
    }

    const visZones = getVisibleSafeZones();
    for (const butterfly of butterflies) guideFlight(butterfly, visZones);
    const scrollModY = shiftGridForScroll();
    renderFrame(0, false, scrollModY);
  }

  let rafId = 0;
  let lastNow = 0;

  function isPaused() {
    return (
      reducedMotion.matches ||
      document.hidden ||
      document.body.hasAttribute('data-ambient-paused') ||
      Boolean(home && state.homeOnScreen && home.dataset.motion === 'paused')
    );
  }

  function tick(now) {
    rafId = 0;
    if (isPaused()) return;

    if (lastNow) swimTime += Math.min(.12, (now - lastNow) / 1000);
    const dt = lastNow ? Math.min(0.04, (now - lastNow) / 1000) : 1 / 60;
    lastNow = now;
    state.time += dt;

    // Refresh document bounds if page height changed dynamically (e.g. font/image load)
    if (Math.abs(document.documentElement.scrollHeight - state.docHeight) > 8) {
      measureSectionsAndSafeZones();
    }

    // Track scroll velocity & smooth continuous lighting chapters
    const prevSY = state.scrollY;
    sampleScrollChapters(false);
    const instScrollVel = (state.scrollY - prevSY) / Math.max(0.008, dt);
    state.scrollVelocity = lerp(state.scrollVelocity, instScrollVel, Math.min(1, dt * 8));

    const atmosRate = Math.min(1, dt * 6.5);
    atmosCurrent.progress = lerp(atmosCurrent.progress, atmosTarget.progress, atmosRate);
    atmosCurrent.glowX = lerp(atmosCurrent.glowX, atmosTarget.glowX, atmosRate);
    atmosCurrent.glowY = lerp(atmosCurrent.glowY, atmosTarget.glowY, atmosRate);
    atmosCurrent.glow2X = lerp(atmosCurrent.glow2X, atmosTarget.glow2X, atmosRate);
    atmosCurrent.glow2Y = lerp(atmosCurrent.glow2Y, atmosTarget.glow2Y, atmosRate);
    atmosCurrent.glowAlpha = lerp(atmosCurrent.glowAlpha, atmosTarget.glowAlpha, atmosRate);
    atmosCurrent.hazeAlpha = lerp(atmosCurrent.hazeAlpha, atmosTarget.hazeAlpha, atmosRate);
    atmosCurrent.vignetteAlpha = lerp(atmosCurrent.vignetteAlpha, atmosTarget.vignetteAlpha, atmosRate);
    atmosCurrent.r = lerp(atmosCurrent.r, atmosTarget.r, atmosRate);
    atmosCurrent.g = lerp(atmosCurrent.g, atmosTarget.g, atmosRate);
    atmosCurrent.b = lerp(atmosCurrent.b, atmosTarget.b, atmosRate);
    atmosCurrent.gridAlpha = lerp(atmosCurrent.gridAlpha, atmosTarget.gridAlpha, atmosRate);

    state.heroScrollSmooth = lerp(state.heroScrollSmooth, state.heroScrollTarget, Math.min(1, dt * 10));
    if (Math.abs(state.heroScrollSmooth - state.heroScrollTarget) < 0.0005) {
      state.heroScrollSmooth = state.heroScrollTarget;
    }
    writeAtmosphereVars();

    // Smooth desktop pointer velocity
    if (pointer.inside && finePointer.matches && !mobileQuery.matches) {
      const prevX = pointer.x;
      const prevY = pointer.y;
      pointer.x = lerp(pointer.x, pointer.targetX, Math.min(1, dt * 16));
      pointer.y = lerp(pointer.y, pointer.targetY, Math.min(1, dt * 16));
      pointer.vx = lerp(pointer.vx, (pointer.x - prevX) / Math.max(0.008, dt), Math.min(1, dt * 10));
      pointer.vy = lerp(pointer.vy, (pointer.y - prevY) / Math.max(0.008, dt), Math.min(1, dt * 10));
    } else {
      pointer.vx *= Math.exp(-6 * dt);
      pointer.vy *= Math.exp(-6 * dt);
    }

    const scrollModY = shiftGridForScroll();
    stepButterflies(dt);
    stepGrid(dt, scrollModY);
    renderFrame(dt, true, scrollModY);

    state.prevScrollY = state.scrollY;
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId || isPaused()) return;
    lastNow = 0;
    state.prevScrollY = window.scrollY || 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastNow = 0;
  }

  function syncMotion() {
    if (isPaused()) {
      stopLoop();
      ripple = tap = null;
      if (!reducedMotion.matches) renderFrame(0, false, shiftGridForScroll());
      // A paused illustration belongs to its current section as the page scrolls.
      root.style.setProperty('--still-frame-y', window.scrollY + 'px');
      root.style.setProperty('--paused-scroll-y', window.scrollY + 'px');
      if (reducedMotion.matches) {
        sampleScrollChapters(true);
        wakeParticles.length = 0;
        const targetCount = mobileQuery.matches ? state.activeChapter.mobileCount : state.activeChapter.desktopCount;
        const visZones = getVisibleSafeZones();
        for (let i = 0; i < butterflies.length; i++) {
          const b = butterflies[i];
          b.activeAlpha = i < targetCount ? 0.92 : 0;
          b.flapPhase = TWO_PI * .42;
          b.glideBlend = 1;
          b.bank = 0;
          if (isPointInSafeZones(b.x, b.y, visZones, 24)) {
            const safePt = pickChapterWaypoint(b, visZones);
            b.x = safePt.x;
            b.y = safePt.y;
          }
          guideFlight(b, visZones);
          if (b.heroKoi) continue;
          if (b.id >= 3 && isPointInSafeZones(b.x, b.y, visZones, b.span * .5)) b.activeAlpha = 0;
          b.renderPlane = b.depthTier === 'front' && !isPointInSafeZones(b.x, b.y, visZones, 28) && state.activeSection === 'home' ? 'fg' : 'bg';
        }
        const scrollModY = shiftGridForScroll();
        seedStaticGridImpression(scrollModY);
        renderFrame(0, false, scrollModY);
      }
    } else {
      startLoop();
    }
  }

  function syncTheme() {
    const nextLight = root.dataset.theme === 'light';
    if (nextLight === state.isLight) return;
    state.isLight = nextLight;
    palette = getPalette(nextLight);
    rebuildSprites();
    renderFrame(0, false, shiftGridForScroll());
  }

  // ---------------------------------------------------------------------------
  // 9. Event Listeners & Observers
  // ---------------------------------------------------------------------------
  window.addEventListener(
    'pointermove',
    (event) => {
      if (!finePointer.matches || event.pointerType !== 'mouse' || mobileQuery.matches) return;
      const lx = isFixedCanvas ? event.clientX : home ? event.clientX - home.getBoundingClientRect().left : event.clientX;
      const ly = isFixedCanvas ? event.clientY : home ? event.clientY - home.getBoundingClientRect().top : event.clientY;
      if (!pointer.inside) {
        pointer.x = lx;
        pointer.y = ly;
      }
      pointer.targetX = lx;
      pointer.targetY = ly;
      pointer.inside = true;
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });

  home?.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch' || isPaused() || event.target.closest('a, button')) return;
    tap = { x: event.clientX, y: event.clientY, until: swimTime + .7 };
  }, { passive: true });

  window.addEventListener(
    'scroll',
    () => {
      if (isPaused()) {
        root.style.setProperty('--paused-scroll-y', window.scrollY + 'px');
        // Keep chapter lighting synced in reduced-motion mode while leaving paused canvas frozen
        if (reducedMotion.matches) sampleScrollChapters(true);
        return;
      }
      sampleScrollChapters(false);
    },
    { passive: true }
  );

  let measureQueued = 0;
  function scheduleMeasure() {
    if (measureQueued) return;
    measureQueued = requestAnimationFrame(() => {
      measureQueued = 0;
      measure();
    });
  }

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(document.documentElement);
    if (home) ro.observe(home);
    for (const el of document.querySelectorAll(zoneSelector)) {
      ro.observe(el);
    }
  }
  window.addEventListener('resize', scheduleMeasure, { passive: true });
  window.addEventListener('load', measure);
  document.fonts?.ready.then(measure);

  if (home && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      state.homeOnScreen = entry.isIntersecting;
      syncMotion();
    }).observe(home);
  }

  if (home) {
    new MutationObserver(syncMotion).observe(home, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });
  }
  new MutationObserver(syncMotion).observe(document.body, {
    attributes: true,
    attributeFilter: ['data-ambient-paused'],
  });
  new MutationObserver(() => {
    syncTheme();
    syncMotion();
  }).observe(root, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-hero-motion'],
  });

  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  mobileQuery.addEventListener('change', measure);

  // ---------------------------------------------------------------------------
  // 10. Read-Only Telemetry Contract
  // ---------------------------------------------------------------------------
  const cinemaApi = {
    getState() {
      const active = [];
      for (let i = 0; i < butterflies.length; i++) {
        const b = butterflies[i];
        if (b.activeAlpha <= 0.05) continue;
        active.push({
          id: b.id,
          role: b.role,
          x: Number(b.x.toFixed(1)),
          y: Number(b.y.toFixed(1)),
          vx: Number(b.vx.toFixed(1)),
          vy: Number(b.vy.toFixed(1)),
          span: Number(b.span.toFixed(1)),
          heading: Number(b.heading.toFixed(3)),
          depth: b.depthTier,
          plane: b.renderPlane,
          gliding: b.glideTimer > 0,
          glitch: b.glitch ? (b.glitch.theme ? 'theme' : 'ambient') : null,
          alpha: Number(b.activeAlpha.toFixed(3)),
        });
      }
      return {
        running: Boolean(rafId),
        paused: isPaused(),
        reducedMotion: reducedMotion.matches,
        theme: state.isLight ? 'light' : 'dark',
        activeSection: state.activeSection,
        scrollProgress: Number(state.scrollProgress.toFixed(4)),
        scroll: Number(state.heroScrollSmooth.toFixed(4)),
        gridAlpha: Number(atmosCurrent.gridAlpha.toFixed(3)),
        gridWarped: state.gridWarped,
        activeButterflies: active.length,
        safeZoneCount: safeZones.length,
        butterflies: active,
      };
    },
  };

  window.__aimateCinema = cinemaApi;
  window.__heroSim = cinemaApi;

  // Boot
  measure();
  syncMotion();
})();
