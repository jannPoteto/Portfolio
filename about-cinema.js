(() => {
  const section = document.getElementById("about");
  const codeBg = document.getElementById("about-code-bg");
  const portraitRig = document.getElementById("about-portrait-rig");
  const charJEl = document.getElementById("char-j");
  const butterflyEl = document.getElementById("signature-butterfly");
  const bfBodyRig = document.getElementById("bf-body-rig");
  const trailCanvas = document.getElementById("about-trail-canvas");

  if (!section || !portraitRig || !butterflyEl || !bfBodyRig) return;

  const trailCtx = trailCanvas ? trailCanvas.getContext("2d") : null;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const compactView = matchMedia("(max-width: 960px)");

  // 1. Populate faint scrolling code/binary background columns (preserved)
  function buildCodeColumns() {
    if (!codeBg) return;
    const snippets = [
      "const identity = 'JOHN CABARLES';",
      "01001010 01000011 00101111 01010000 01001000",
      "export async function loadPortfolio(theme) {",
      "  return fetch('/api/projects').then(r => r.json());",
      "SELECT student_id, course_code FROM enrollments;",
      "00111000 01100010 01100100 01100110 00111000",
      "const signal = scanMessage(input, RULES);",
      "if (signal.risk > 0.72) flagWarning(signal);",
      "const stage = document.querySelector('#about');",
      "10110100 01101001 01101110 01101011 00100000",
      "role = 'BS Computer Science // University of Mindanao';",
      "transform: translate3d(var(--x), var(--y), 0);",
      "01100010 01110101 01101001 01101100 01100100",
      "const spring = (k, d, dt) => k * dt - d;",
    ];
    codeBg.textContent = "";
    for (let c = 0; c < 6; c++) {
      const col = document.createElement("div");
      col.className = "about-code-col";
      col.style.setProperty("--col-dur", `${26 + (c % 3) * 7}s`);
      col.style.setProperty("--col-delay", `${-c * 4.2}s`);
      const lines = [];
      for (let i = 0; i < 22; i++) {
        lines.push(snippets[(i + c * 3) % snippets.length]);
      }
      const block = lines.join("\n");
      col.textContent = `${block}\n${block}`;
      codeBg.appendChild(col);
    }
  }
  buildCodeColumns();

  // 2. Collect individual letter spring nodes (JOHN + CABARLES)
  const INK_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%/";
  const letterNodes = [...section.querySelectorAll(".about-char")].map((el) => {
    const springEl = el.querySelector(".char-spring");
    return {
      el,
      springEl,
      origChar: springEl ? springEl.textContent : "",
      baseX: 0,
      baseY: 0,
      topY: 0,
      width: 40,
      height: 120,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      glow: 0,
    };
  });

  // Cached section & anchor geometry (recomputed on resize/load, zero per-frame layout thrash)
  const geom = {
    w: 1440,
    h: 900,
    portLeft: 500,
    portTop: 150,
    portW: 500,
    portH: 600,
    jX: 280,
    jTopY: 420,
  };

  function resizeTrailCanvas() {
    if (!trailCanvas || !trailCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    trailCanvas.width = Math.max(1, Math.round(geom.w * dpr));
    trailCanvas.height = Math.max(1, Math.round(geom.h * dpr));
    trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function measureGeometry() {
    const sRect = section.getBoundingClientRect();
    geom.w = Math.max(1, sRect.width);
    geom.h = Math.max(1, sRect.height);

    const pRect = portraitRig.getBoundingClientRect();
    geom.portLeft = pRect.left - sRect.left;
    geom.portTop = pRect.top - sRect.top;
    geom.portW = Math.max(1, pRect.width);
    geom.portH = Math.max(1, pRect.height);

    for (const item of letterNodes) {
      const r = item.el.getBoundingClientRect();
      item.baseX = r.left - sRect.left + r.width * 0.5;
      item.baseY = r.top - sRect.top + r.height * 0.5;
      item.topY = r.top - sRect.top;
      item.width = r.width;
      item.height = r.height;
    }

    if (charJEl) {
      const jr = charJEl.getBoundingClientRect();
      geom.jX = jr.left - sRect.left + jr.width * 0.55;
      geom.jTopY = jr.top - sRect.top + jr.height * 0.12;
    } else {
      geom.jX = geom.w * 0.16;
      geom.jTopY = geom.h * 0.42;
    }

    resizeTrailCanvas();
  }

  // Helpers
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInCubic(t) {
    return t * t * t;
  }

  function cubicPt(t, p0, p1, p2, p3) {
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;
    return {
      x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
      y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y,
    };
  }

  // Runtime state
  let inView = false;
  let hasEntered = false;
  let butterflyReady = false;
  let rafId = 0;
  let lastFrameMs = 0;

  // Pointer & 5-layer parallax state
  let pointerInside = false;
  let cursorX = -999;
  let cursorY = -999;
  let targetNX = 0;
  let targetNY = 0;
  let smoothNX = 0;
  let smoothNY = 0;

  // Scroll-exit state (0 = resting in #about, 1 = leaving toward #projects-next)
  let exitProgress = 0;
  let smoothExit = 0;

  // Rim light boost state (intro activation + butterfly proximity)
  let introRimStart = -1;
  let smoothRimBoost = 0;

  // Synchronized theme-switch style ink-invert & strip glitch timers (portrait + JOHN CABARLES)
  let inkNextTimer = 0;
  let inkEndTimer = 0;
  let inkFlickerTimers = [];

  function clearInkGlitch() {
    clearTimeout(inkNextTimer);
    clearTimeout(inkEndTimer);
    inkNextTimer = 0;
    inkEndTimer = 0;
    for (const id of inkFlickerTimers) clearTimeout(id);
    inkFlickerTimers = [];
    delete section.dataset.inkGlitch;
    for (const L of letterNodes) {
      L.el.classList.remove("is-ink-flicker");
      if (L.springEl && L.springEl.textContent !== L.origChar) {
        L.springEl.textContent = L.origChar;
      }
    }
  }

  function triggerInkGlitch(customDurMs) {
    if (isPaused() || !inView) return;
    clearTimeout(inkEndTimer);
    for (const id of inkFlickerTimers) clearTimeout(id);
    inkFlickerTimers = [];

    const dur = customDurMs || Math.round(310 + Math.random() * 140);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const shiftPx = dir * Math.round(7 + Math.random() * 7);

    section.style.setProperty("--ink-dur", `${dur}ms`);
    section.style.setProperty("--ink-shift", `${shiftPx}px`);
    // Restart keyframe cleanly
    delete section.dataset.inkGlitch;
    void section.offsetWidth;
    section.dataset.inkGlitch = "true";

    // Briefly flicker 1-2 random letters in crisp white/cyan ink during the burst
    const count = Math.random() < 0.55 ? 2 : 1;
    const picked = [];
    for (let k = 0; k < count; k++) {
      const idx = Math.floor(Math.random() * letterNodes.length);
      const node = letterNodes[idx];
      if (!node || !node.springEl || picked.includes(node)) continue;
      picked.push(node);
      node.el.classList.add("is-ink-flicker");
      node.springEl.textContent = INK_GLYPHS[Math.floor(Math.random() * INK_GLYPHS.length)];
      const stepId = window.setTimeout(() => {
        if (node.springEl) {
          node.springEl.textContent = INK_GLYPHS[Math.floor(Math.random() * INK_GLYPHS.length)];
        }
      }, Math.round(dur * 0.38));
      const restoreId = window.setTimeout(() => {
        node.el.classList.remove("is-ink-flicker");
        if (node.springEl) node.springEl.textContent = node.origChar;
      }, Math.round(dur * 0.74));
      inkFlickerTimers.push(stepId, restoreId);
    }

    inkEndTimer = window.setTimeout(() => {
      delete section.dataset.inkGlitch;
      for (const node of picked) {
        node.el.classList.remove("is-ink-flicker");
        if (node.springEl) node.springEl.textContent = node.origChar;
      }
      scheduleNextInkGlitch();
    }, dur + 20);
  }

  function scheduleNextInkGlitch() {
    clearTimeout(inkNextTimer);
    if (isPaused() || !inView) return;
    const wait = Math.round(2700 + Math.random() * 2100);
    inkNextTimer = window.setTimeout(() => triggerInkGlitch(), wait);
  }

  // 3. Signature Blue Butterfly Choreographed State Machine
  const bf = {
    phase: "waiting",
    phaseElapsed: 0,
    phaseDuration: 2.5,
    cycleCount: 0,
    x: -60,
    y: 120,
    vx: 0,
    vy: 0,
    headingDeg: 18,
    bankDeg: 0,
    scale: 1,
    opacity: 0,
    depth: "front",
    flapPhase: 0,
    shoulderSide: 1, // alternates 1 (right shoulder) / -1 (left shoulder)
    curve: null,
    variance: { jLift: 0, arcLift: 0, durScale: 1 },
  };

  function rollCycleVariance() {
    bf.cycleCount += 1;
    bf.shoulderSide = bf.cycleCount % 2 === 1 ? 1 : -1;
    bf.variance = {
      jLift: (Math.random() - 0.5) * 28,
      arcLift: (Math.random() - 0.5) * 44,
      durScale: 0.92 + Math.random() * 0.18,
    };
  }

  function getAnchors() {
    const { w, h, portLeft, portTop, portW, portH, jX, jTopY } = geom;
    const isMobile = compactView.matches;

    const shoulderX =
      bf.shoulderSide > 0
        ? portLeft + portW * 0.78
        : portLeft + portW * 0.22;
    const shoulderY = portTop + portH * 0.57;

    const behindEntryX = portLeft + portW * 0.84;
    const behindEntryY = portTop + portH * 0.28;
    const behindExitX =
      bf.shoulderSide > 0
        ? portLeft + portW * 0.88
        : portLeft + portW * 0.14;
    const behindExitY = portTop + portH * 0.45;

    return {
      entry: { x: -w * 0.04, y: h * 0.13 + bf.variance.jLift * 0.5 },
      letterJ: {
        x: isMobile ? w * 0.28 : jX,
        y: isMobile ? h * 0.10 : jTopY - 8,
      },
      cabarlesRight: {
        x: isMobile ? w * 0.78 : Math.min(w * 0.86, portLeft + portW + w * 0.20),
        y: isMobile ? h * 0.22 : h * 0.46 + bf.variance.arcLift * 0.4,
      },
      behindEntry: { x: behindEntryX, y: behindEntryY },
      behindExit: { x: behindExitX, y: behindExitY },
      shoulder: { x: shoulderX, y: shoulderY },
      depart: {
        x: bf.shoulderSide > 0 ? w * 0.96 : w * 0.04,
        y: h * 0.12 + bf.variance.jLift * 0.4,
      },
    };
  }

  function startPhase(name) {
    const a = getAnchors();
    const s = bf.variance.durScale;
    bf.phase = name;
    bf.phaseElapsed = 0;

    switch (name) {
      case "enter_to_j": {
        bf.depth = "front";
        bf.phaseDuration = 2.65 * s;
        bf.curve = [
          a.entry,
          { x: geom.w * 0.07, y: geom.h * 0.22 + bf.variance.jLift },
          { x: a.letterJ.x - 95, y: a.letterJ.y - 68 },
          a.letterJ,
        ];
        bf.x = a.entry.x;
        bf.y = a.entry.y;
        break;
      }
      case "rest_on_j": {
        bf.depth = "front";
        bf.phaseDuration = (2.1 + Math.random() * 0.7) * s;
        bf.curve = null;
        break;
      }
      case "fly_across_name": {
        bf.depth = "front";
        bf.phaseDuration = (3.7 + Math.random() * 0.6) * s;
        const midX1 = geom.w * 0.36;
        const midY1 = geom.h * 0.34 + bf.variance.arcLift;
        const midX2 = geom.w * 0.66;
        const midY2 = geom.h * 0.56 - bf.variance.arcLift * 0.6;
        bf.curve = [
          { x: bf.x, y: bf.y },
          { x: midX1, y: midY1 },
          { x: midX2, y: midY2 },
          a.cabarlesRight,
        ];
        break;
      }
      case "pass_behind_portrait": {
        bf.depth = "back";
        bf.phaseDuration = (2.3 + Math.random() * 0.5) * s;
        bf.curve = [
          { x: bf.x, y: bf.y },
          { x: a.behindEntry.x + 55, y: a.behindEntry.y - 45 },
          { x: geom.portLeft + geom.portW * 0.5, y: geom.portTop + geom.portH * 0.36 },
          a.behindExit,
        ];
        break;
      }
      case "approach_shoulder": {
        bf.depth = "front";
        bf.phaseDuration = (1.65 + Math.random() * 0.35) * s;
        const swingX = bf.shoulderSide > 0 ? a.shoulder.x + 78 : a.shoulder.x - 78;
        bf.curve = [
          { x: bf.x, y: bf.y },
          { x: swingX, y: a.shoulder.y - 76 },
          { x: a.shoulder.x + bf.shoulderSide * 24, y: a.shoulder.y - 36 },
          a.shoulder,
        ];
        break;
      }
      case "rest_on_shoulder": {
        bf.depth = "front";
        bf.phaseDuration = (2.15 + Math.random() * 0.55) * s;
        bf.curve = null;
        break;
      }
      case "depart_arc": {
        bf.depth = "front";
        bf.phaseDuration = (2.4 + Math.random() * 0.45) * s;
        bf.curve = [
          { x: bf.x, y: bf.y },
          { x: bf.x + bf.shoulderSide * 90, y: bf.y - 120 },
          { x: a.depart.x - bf.shoulderSide * 80, y: a.depart.y + 90 },
          a.depart,
        ];
        break;
      }
      case "calm_pause": {
        bf.depth = "front";
        bf.phaseDuration = 1.2 + Math.random() * 0.7;
        bf.curve = null;
        break;
      }
      default:
        break;
    }

    butterflyEl.dataset.depth = bf.depth;
  }

  function advancePhase() {
    switch (bf.phase) {
      case "enter_to_j":
        startPhase("rest_on_j");
        break;
      case "rest_on_j":
        startPhase("fly_across_name");
        break;
      case "fly_across_name":
        startPhase("pass_behind_portrait");
        break;
      case "pass_behind_portrait":
        startPhase("approach_shoulder");
        break;
      case "approach_shoulder":
        startPhase("rest_on_shoulder");
        break;
      case "rest_on_shoulder":
        startPhase("depart_arc");
        break;
      case "depart_arc":
        startPhase("calm_pause");
        break;
      case "calm_pause":
      case "waiting":
        rollCycleVariance();
        startPhase("enter_to_j");
        break;
      default:
        rollCycleVariance();
        startPhase("enter_to_j");
        break;
    }
  }

  // 4. Delicate Cyan-Blue Wing-Tip Light Trails (low density, short faded streaks)
  const particles = [];
  let particleCooldown = 0;

  function spawnTrailParticle(x, y, vx, vy, isResting) {
    const maxParticles = compactView.matches ? 12 : 28;
    if (particles.length >= maxParticles) return;

    const spread = isResting ? 10 : 18;
    particles.push({
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread,
      vx: -vx * 0.08 + (Math.random() - 0.5) * 14,
      vy: -vy * 0.08 - (4 + Math.random() * 10),
      age: 0,
      life: 0.48 + Math.random() * 0.42,
      size: 0.9 + Math.random() * 1.45,
      alpha: 0.34 + Math.random() * 0.38,
    });
  }

  // The signature koi is painted on the trail canvas by hero-cinema.js's shared renderer.
  let koiPose = null;
  let koiBurst = null;
  function drawSignatureKoi() {
    if (!koiPose || !trailCtx || !window.__aimateKoiDraw) return;
    window.__aimateKoiDraw(trailCtx, { ...koiPose, glitch: koiBurst });
  }

  function updateAndDrawTrails(dt) {
    if (!trailCtx || !trailCanvas) return;
    trailCtx.clearRect(0, 0, geom.w, geom.h);
    const lightTheme = document.documentElement.dataset.theme === "light";

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;

      const t = p.age / p.life;
      const fade = Math.sin(t * Math.PI) * (1 - t * 0.35);
      const alpha = p.alpha * fade;
      if (alpha < 0.015) continue;

      // Subtle short motion-blur streak behind particle
      const tailX = p.x - p.vx * 0.09;
      const tailY = p.y - p.vy * 0.09;
      const rgb = lightTheme ? "2, 132, 199" : "102, 212, 255";
      const coreRgb = lightTheme ? "19, 79, 112" : "214, 245, 255";

      trailCtx.beginPath();
      trailCtx.moveTo(tailX, tailY);
      trailCtx.lineTo(p.x, p.y);
      trailCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.55).toFixed(3)})`;
      trailCtx.lineWidth = p.size * 1.15;
      trailCtx.lineCap = "round";
      trailCtx.stroke();

      // Delicate glowing core dot
      const grad = trailCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3.1);
      grad.addColorStop(0, `rgba(${coreRgb}, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${rgb}, ${(alpha * 0.5).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      trailCtx.fillStyle = grad;
      trailCtx.beginPath();
      trailCtx.arc(p.x, p.y, p.size * 3.1, 0, Math.PI * 2);
      trailCtx.fill();
    }
    drawSignatureKoi();
  }

  function updateButterfly(dt, nowSec) {
    if (!butterflyReady || bf.phase === "waiting") {
      butterflyEl.classList.remove("is-active");
      koiPose = null;
      return;
    }

    bf.phaseElapsed += dt;
    if (bf.phaseElapsed >= bf.phaseDuration) {
      advancePhase();
    }

    const rawT = clamp(bf.phaseElapsed / Math.max(0.001, bf.phaseDuration), 0, 1);
    const prevX = bf.x;
    const prevY = bf.y;
    const isResting = bf.phase === "rest_on_j" || bf.phase === "rest_on_shoulder";
    const isPaused = bf.phase === "calm_pause";

    if (isPaused) {
      bf.opacity += (0 - bf.opacity) * Math.min(1, dt * 6);
    } else if (isResting) {
      const a = getAnchors();
      const perch = bf.phase === "rest_on_j" ? a.letterJ : a.shoulder;
      // Gently follow live floating motion while perched
      const floatSync = bf.phase === "rest_on_j" ? Math.sin(nowSec * 0.81) * 5.5 : Math.sin(nowSec * 1.3) * 1.8;
      bf.x += (perch.x - bf.x) * Math.min(1, dt * 7);
      bf.y += (perch.y + floatSync - bf.y) * Math.min(1, dt * 7);
      bf.opacity += (1 - bf.opacity) * Math.min(1, dt * 5);
      bf.scale += (0.94 - bf.scale) * Math.min(1, dt * 5);
      // Rest orientation tilted gently
      const targetHeading = bf.phase === "rest_on_j" ? -14 : bf.shoulderSide > 0 ? 16 : -16;
      bf.headingDeg += (targetHeading - bf.headingDeg) * Math.min(1, dt * 4);
      bf.bankDeg += (0 - bf.bankDeg) * Math.min(1, dt * 5);
    } else if (bf.curve) {
      // Believable acceleration / deceleration per flight segment
      let easedT = easeInOutCubic(rawT);
      if (bf.phase === "enter_to_j" || bf.phase === "approach_shoulder") {
        easedT = easeOutCubic(rawT);
      } else if (bf.phase === "depart_arc") {
        easedT = easeInCubic(rawT * 0.92 + 0.08 * rawT);
      }

      const pt = cubicPt(easedT, bf.curve[0], bf.curve[1], bf.curve[2], bf.curve[3]);
      // Subtle organic flutter undulation so path never feels mechanical
      const flutterY = Math.sin(nowSec * 5.4 + bf.cycleCount) * (compactView.matches ? 3 : 6.5) * Math.sin(rawT * Math.PI);
      bf.x = pt.x;
      bf.y = pt.y + flutterY;

      // Soft entrance & exit opacity fade
      let targetAlpha = 1;
      if (bf.phase === "enter_to_j") targetAlpha = clamp(rawT * 3.5, 0, 1);
      if (bf.phase === "depart_arc") targetAlpha = clamp((1 - rawT) * 2.8, 0, 1);
      bf.opacity += (targetAlpha - bf.opacity) * Math.min(1, dt * 8);

      // Subtle depth scaling when passing behind portrait
      const targetScale = bf.depth === "back" ? 0.82 : 1.0;
      bf.scale += (targetScale - bf.scale) * Math.min(1, dt * 5);
    }

    // Scroll-exit redirection: when leaving toward Projects, butterfly glides smoothly downward
    let renderX = bf.x;
    let renderY = bf.y;
    if (smoothExit > 0.04) {
      renderY += smoothExit * (geom.h * 0.42);
      renderX += smoothExit * (bf.shoulderSide * 48);
    }

    // Compute instantaneous velocity for natural heading, banking, and wingbeat cadence
    bf.vx = (renderX - prevX) / Math.max(0.008, dt);
    bf.vy = (renderY - prevY) / Math.max(0.008, dt);
    const speed = Math.hypot(bf.vx, bf.vy);

    if (!isResting && !isPaused && speed > 8) {
      const targetDeg = clamp((Math.atan2(bf.vy, bf.vx) * 180) / Math.PI * 0.28, -32, 32);
      bf.headingDeg += (targetDeg - bf.headingDeg) * Math.min(1, dt * 6);
      const targetBank = clamp(bf.vx * 0.045, -16, 16);
      bf.bankDeg += (targetBank - bf.bankDeg) * Math.min(1, dt * 5);
    }

    // Believable wing flap: slow meditative beats while resting, energetic beats in flight
    const flapFreq = isResting ? 1.05 : 3.4 + clamp(speed / 140, 0, 2.2);
    bf.flapPhase += dt * flapFreq * Math.PI * 2;
    const flapAmp = isResting ? 28 : 54;
    const flapBase = isResting ? 20 : 12;
    const flapDeg = flapBase + (Math.sin(bf.flapPhase) * 0.5 + 0.5) * flapAmp;
    bfBodyRig.style.setProperty("--flap-deg", `${flapDeg.toFixed(1)}deg`);

    // Layer 5 foreground parallax (15px in foreground, 6px behind portrait)
    const pMult = bf.depth === "back" ? 6 : 15;
    const px = smoothNX * pMult;
    const py = smoothNY * (pMult * 0.65);

    const bfW = butterflyEl.offsetWidth || 82;
    const bfH = butterflyEl.offsetHeight || 58;
    const finalX = renderX - bfW * 0.5 + px;
    const finalY = renderY - bfH * 0.5 + py;

    koiPose = bf.opacity > 0.02 ? {
      x: renderX + px,
      y: renderY + py,
      heading: (bf.headingDeg - 90) * Math.PI / 180,
      length: 190 * bf.scale,
      phase: bf.flapPhase * 0.42,
      amp: 1,
      seed: 5.3,
      alpha: bf.depth === "back" ? bf.opacity * 0.8 : bf.opacity,
    } : null;
    butterflyEl.classList.toggle("is-active", bf.opacity > 0.02);
    butterflyEl.style.opacity = bf.opacity.toFixed(3);
    butterflyEl.style.transform = `translate3d(${finalX.toFixed(1)}px, ${finalY.toFixed(1)}px, 0) rotate(${bf.headingDeg.toFixed(1)}deg) skewX(${(bf.bankDeg * 0.35).toFixed(1)}deg) scale(${bf.scale.toFixed(3)})`;

    // Emit delicate cyan-blue wing-tip particles
    if (bf.opacity > 0.25 && !isPaused) {
      particleCooldown -= dt;
      if (particleCooldown <= 0) {
        const interval = isResting ? 0.26 : compactView.matches ? 0.095 : 0.045;
        particleCooldown = interval + Math.random() * 0.025;
        spawnTrailParticle(renderX + px, renderY + py, bf.vx, bf.vy, isResting);
      }
    }
  }

  // 5. Interactive Spring Letters (cursor repulsion + rotation + butterfly illumination)
  function updateLetters(dt) {
    const enablePointer = finePointer.matches && !compactView.matches;
    const bfVisible = butterflyReady && bf.opacity > 0.15 && bf.phase !== "calm_pause";

    for (let i = 0; i < letterNodes.length; i++) {
      const L = letterNodes[i];
      let targetX = 0;
      let targetY = 0;
      let targetRot = 0;
      let targetGlow = 0;

      // Cursor repulsion + gentle blue illumination + subtle rotation (<= 3deg)
      if (enablePointer && pointerInside) {
        const dx = L.baseX - cursorX;
        const dy = L.baseY - cursorY;
        const dist = Math.hypot(dx, dy);
        const radius = 185;
        if (dist > 1 && dist < radius) {
          const factor = Math.pow(1 - dist / radius, 1.7);
          const push = factor * 14;
          targetX = (dx / dist) * push;
          targetY = (dy / dist) * push;
          targetRot = clamp((dx / radius) * 3.0 * factor * 2.2, -3, 3);
          targetGlow = Math.max(targetGlow, factor * 0.88);
        }
      }

      // Signature butterfly illuminates nearby letters as it lands on J or flies across JOHN CABARLES
      if (bfVisible) {
        const bdx = L.baseX - bf.x;
        const bdy = L.baseY - bf.y;
        const bdist = Math.hypot(bdx, bdy);
        const bfRadius = bf.phase === "rest_on_j" && L.el === charJEl ? 210 : 155;
        if (bdist < bfRadius) {
          const bFactor = Math.pow(1 - bdist / bfRadius, 1.45);
          targetGlow = Math.max(targetGlow, bFactor * 0.95);
        }
      }

      // Damped spring integration
      const k = 115;
      const damp = 14.5;
      const ax = (targetX - L.x) * k - L.vx * damp;
      const ay = (targetY - L.y) * k - L.vy * damp;
      const arot = (targetRot - L.rot) * k - L.vrot * damp;

      L.vx += ax * dt;
      L.vy += ay * dt;
      L.vrot += arot * dt;
      L.x += L.vx * dt;
      L.y += L.vy * dt;
      L.rot += L.vrot * dt;
      L.glow += (targetGlow - L.glow) * Math.min(1, dt * 8);

      // Snap tiny epsilon noise cleanly to 0 to keep DOM calm
      if (Math.abs(L.x) < 0.02 && Math.abs(L.vx) < 0.02) L.x = 0;
      if (Math.abs(L.y) < 0.02 && Math.abs(L.vy) < 0.02) L.y = 0;
      if (Math.abs(L.rot) < 0.01 && Math.abs(L.vrot) < 0.01) L.rot = 0;
      if (L.glow < 0.005) L.glow = 0;

      if (L.springEl) {
        L.springEl.style.setProperty("--lx", `${L.x.toFixed(2)}px`);
        L.springEl.style.setProperty("--ly", `${L.y.toFixed(2)}px`);
        L.springEl.style.setProperty("--lrot", `${L.rot.toFixed(2)}deg`);
        L.springEl.style.setProperty("--lglow", L.glow.toFixed(3));
      }
    }
  }

  // 6. Portrait Rim-Light Proximity Boost + Intro Pulse
  function updateRimLight(nowMs, dt) {
    let targetBoost = 0;

    // Brief electric-blue rim activation on scroll entrance (~1.5s)
    if (introRimStart >= 0) {
      const elapsed = (nowMs - introRimStart) / 1500;
      if (elapsed < 1) {
        targetBoost = Math.max(targetBoost, Math.sin(elapsed * Math.PI) * 0.9);
      } else {
        introRimStart = -1;
      }
    }

    // Increase rim light smoothly when butterfly approaches portrait or lands on shoulder
    if (butterflyReady && bf.opacity > 0.15 && bf.phase !== "calm_pause") {
      const portCX = geom.portLeft + geom.portW * 0.5;
      const portCY = geom.portTop + geom.portH * 0.48;
      const ndx = (bf.x - portCX) / Math.max(1, geom.portW * 0.65);
      const ndy = (bf.y - portCY) / Math.max(1, geom.portH * 0.6);
      const dist = Math.hypot(ndx, ndy);
      if (dist < 1.35) {
        const prox = clamp(1 - dist / 1.35, 0, 1);
        targetBoost = Math.max(targetBoost, prox * 0.95);
      }
    }

    smoothRimBoost += (targetBoost - smoothRimBoost) * Math.min(1, dt * 5);
    section.style.setProperty("--rim-boost", smoothRimBoost.toFixed(3));
  }

  // 7. Scroll-Based Exit Drift (JOHN left, CABARLES right, opacity fade)
  // Measure stable parents so transforms never feed back into scroll progress.
  const portrait = section.querySelector(".about-portrait-stage");
  const story = section.querySelector("#story");
  const details = section.querySelector(".about-side-right");
  function updateScrollScene() {
    const rect = section.getBoundingClientRect();
    if (!isPaused() && rect.top < innerHeight && rect.bottom > 0) {
      const progress = (element, start, span) => {
        const top = element.getBoundingClientRect().top;
        const t = clamp((start - top / innerHeight) / span, 0, 1);
        return (t * t * (3 - 2 * t)).toFixed(3);
      };
      const reveal = progress(portrait, 1, .48);
      const copy = progress(story, .98, .34);
      const stats = progress(details, .96, .35);
      portrait.style.setProperty("--reveal", reveal);
      story.style.setProperty("--reveal", copy);
      details.style.setProperty("--reveal", stats);
    }
    // Begins smoothly as the top of #about scrolls above the top of the viewport toward Projects
    if (rect.top < -40) {
      exitProgress = clamp((-rect.top - 40) / Math.max(320, rect.height * 0.65), 0, 1);
    } else {
      exitProgress = 0;
    }
  }

  function isPaused() {
    return (
      reducedMotion.matches ||
      document.body.hasAttribute("data-ambient-paused") ||
      document.hidden
    );
  }

  const aboutFlights = [...section.querySelectorAll(".about-wing"), butterflyEl];
  const visibleFlights = new Set();
  if ("IntersectionObserver" in window) {
    const flightObserver = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visibleFlights.add(target);
        else visibleFlights.delete(target);
      }
      if (inView && !isPaused()) sampleAboutGlitches(true);
    });
    aboutFlights.forEach(flight => flightObserver.observe(flight));
  } else {
    aboutFlights.forEach(flight => visibleFlights.add(flight));
  }

  function sampleAboutGlitches(running) {
    const scheduler = window.aimateWingGlitches;
    if (!scheduler) return;
    const now = performance.now();
    for (const flight of aboutFlights) {
      const visible = running && visibleFlights.has(flight) &&
        (flight !== butterflyEl || (butterflyReady && bf.opacity > 0.15));
      const burst = scheduler.sample(flight, visible, now);
      flight.toggleAttribute("data-wing-glitch", !!burst);
      if (flight === butterflyEl) koiBurst = burst;
    }
  }

  // 8. Master 60fps Loop
  function stepFrame(nowMs) {
    rafId = 0;
    if (!inView || isPaused()) return;

    const dt = lastFrameMs ? Math.min(0.05, (nowMs - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = nowMs;

    // 5-Layer Cursor Parallax Interpolation (exact depths: 2px, 5px, 10px, 3px, 15px)
    const pEnabled = finePointer.matches && !compactView.matches;
    const tNX = pEnabled ? targetNX : 0;
    const tNY = pEnabled ? targetNY : 0;
    smoothNX += (tNX - smoothNX) * 0.075;
    smoothNY += (tNY - smoothNY) * 0.075;

    section.style.setProperty("--p-bg-x", `${(-smoothNX * 2).toFixed(2)}px`);
    section.style.setProperty("--p-bg-y", `${(-smoothNY * 2).toFixed(2)}px`);
    section.style.setProperty("--p-dist-x", `${(-smoothNX * 5).toFixed(2)}px`);
    section.style.setProperty("--p-dist-y", `${(-smoothNY * 4).toFixed(2)}px`);
    section.style.setProperty("--p-type-x", `${(-smoothNX * 10).toFixed(2)}px`);
    section.style.setProperty("--p-type-y", `${(-smoothNY * 6).toFixed(2)}px`);
    section.style.setProperty("--p-port-x", `${(smoothNX * 3).toFixed(2)}px`);
    section.style.setProperty("--p-port-y", `${(smoothNY * 2).toFixed(2)}px`);

    // Smooth scroll-exit typography drift
    smoothExit += (exitProgress - smoothExit) * Math.min(1, dt * 8);
    const driftPx = compactView.matches ? 42 : 76;
    section.style.setProperty("--exit-john-x", `${(-smoothExit * driftPx).toFixed(1)}px`);
    section.style.setProperty("--exit-cabarles-x", `${(smoothExit * driftPx).toFixed(1)}px`);
    section.style.setProperty("--exit-type-opacity", `${(1 - smoothExit * 0.86).toFixed(3)}`);

    updateButterfly(dt, nowMs * 0.001);
    sampleAboutGlitches(true);
    updateLetters(dt);
    updateRimLight(nowMs, dt);
    updateAndDrawTrails(dt);

    rafId = requestAnimationFrame(stepFrame);
  }

  function startLoop() {
    if (rafId || !inView || isPaused()) return;
    lastFrameMs = 0;
    rafId = requestAnimationFrame(stepFrame);
  }

  function stopLoop() {
    sampleAboutGlitches(false);
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // Event Listeners
  section.addEventListener("pointermove", (event) => {
    if (isPaused() || !finePointer.matches || compactView.matches) return;
    const rect = section.getBoundingClientRect();
    cursorX = event.clientX - rect.left;
    cursorY = event.clientY - rect.top;
    targetNX = clamp((cursorX / Math.max(1, rect.width) - 0.5) * 2, -1, 1);
    targetNY = clamp((cursorY / Math.max(1, rect.height) - 0.5) * 2, -1, 1);
    pointerInside = true;
  });

  section.addEventListener("pointerleave", () => {
    pointerInside = false;
    cursorX = -999;
    cursorY = -999;
    targetNX = 0;
    targetNY = 0;
  });

  window.addEventListener("scroll", updateScrollScene, { passive: true });
  window.addEventListener("resize", () => {
    measureGeometry();
    updateScrollScene();
  });

  // Scroll-Based Cinematic Entrance
  function triggerEntrance() {
    if (hasEntered) return;
    hasEntered = true;
    measureGeometry();
    section.classList.add("is-visible");

    if (reducedMotion.matches) {
      section.classList.add("is-settled");
      parkStaticButterfly();
      return;
    }

    // Briefly activate electric-blue rim light during entrance
    introRimStart = performance.now();

    // Mark typography settled & launch signature butterfly + ink glitch cycle after typography lands
    window.setTimeout(() => {
      section.classList.add("is-settled");
      measureGeometry();
      if (!isPaused()) {
        butterflyReady = true;
        rollCycleVariance();
        startPhase("enter_to_j");
        startLoop();
        triggerInkGlitch(380);
      }
    }, 850);
  }

  function parkStaticButterfly() {
    measureGeometry();
    const a = getAnchors();
    bf.x = a.letterJ.x + 14;
    bf.y = a.letterJ.y - 6;
    bf.opacity = 0.92;
    const bfW = butterflyEl.offsetWidth || 82;
    const bfH = butterflyEl.offsetHeight || 58;
    butterflyEl.dataset.depth = "front";
    butterflyEl.classList.add("is-active");
    butterflyEl.style.opacity = "0.92";
    butterflyEl.style.transform = `translate3d(${(bf.x - bfW * 0.5).toFixed(1)}px, ${(bf.y - bfH * 0.5).toFixed(1)}px, 0) rotate(-14deg)`;
    bfBodyRig.style.setProperty("--flap-deg", "22deg");
    koiPose = { x: bf.x, y: bf.y, heading: (-14 - 90) * Math.PI / 180, length: 190, phase: 2.6, amp: 1, seed: 5.3, alpha: 0.92 };
    koiBurst = null;
    if (trailCtx) {
      trailCtx.clearRect(0, 0, geom.w, geom.h);
      drawSignatureKoi();
    }
  }

  function syncMotionState() {
    updateScrollScene();
    if (isPaused()) {
      stopLoop();
      clearInkGlitch();
      if (trailCtx) trailCtx.clearRect(0, 0, geom.w, geom.h);
      if (reducedMotion.matches) {
        section.classList.remove("is-armed");
        section.classList.add("is-visible", "is-settled");
        section.style.setProperty("--exit-john-x", "0px");
        section.style.setProperty("--exit-cabarles-x", "0px");
        section.style.setProperty("--exit-type-opacity", "1");
        section.style.setProperty("--rim-boost", "0");
        parkStaticButterfly();
      }
    } else if (inView) {
      if (hasEntered && !butterflyReady) {
        butterflyReady = true;
        rollCycleVariance();
        startPhase("enter_to_j");
      }
      startLoop();
      scheduleNextInkGlitch();
    }
  }

  if (!reducedMotion.matches) {
    section.classList.add("is-armed");
  } else {
    section.classList.add("is-visible", "is-settled");
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          triggerEntrance();
          updateScrollScene();
          if (!isPaused()) {
            startLoop();
            if (hasEntered) scheduleNextInkGlitch();
          }
        } else {
          stopLoop();
          clearInkGlitch();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(section);
  } else {
    inView = true;
    triggerEntrance();
  }

  // Sync with portfolio-wide Hero Pause motion toggle (body[data-ambient-paused])
  new MutationObserver(syncMotionState).observe(document.body, {
    attributes: true,
    attributeFilter: ["data-ambient-paused"],
  });

  document.addEventListener("visibilitychange", syncMotionState);
  reducedMotion.addEventListener("change", syncMotionState);
  document.fonts?.ready.then(measureGeometry);
  window.addEventListener("load", measureGeometry);
})();
