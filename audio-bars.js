(() => {
  'use strict';

  const AUDIO_SRC = 'assets/music.mp3';
  const MOBILE_BREAKPOINT = 768;
  const DESKTOP_BARS = 58;
  const MOBILE_BARS = 32;
  const FFT_SIZE = 512;
  const FFT_SMOOTHING = 0.65;
  const ATTACK_RATE = 26.0;
  const RELEASE_RATE = 5.2;
  const PEAK_HOLD_SEC = 0.24;
  const FILE_ZERO_FRAME_THRESHOLD = 20;

  // Stepped glitch cadence (~17Hz matching theme.css steps(1, end))
  const GLITCH_STEP_SEC = 0.058;

  // 1D damped spring ripple constants (piano-key cascade)
  const SPRING_STIFFNESS = 140.0;
  const SPRING_DAMPING = 9.5;
  const SPRING_COUPLING = 38.0;

  // Interactive shockwave & spark pool limits
  const MAX_SHOCKWAVES = 4;
  const MAX_SPARKS = 32;
  const THEME_BURST_DUR = 0.45;
  const THEME_BANDS = [
    [0.20, 0.26, 1],
    [0.49, 0.56, -1],
    [0.74, 0.79, 1],
  ];

  const isFileProtocol = location.protocol === 'file:';
  const reduceMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  let canvas = null;
  let ctx = null;
  let audioEl = null;

  let audioCtx = null;
  let analyser = null;
  let mediaSource = null;
  let freqData = null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let isMobile = false;
  let barCount = DESKTOP_BARS;
  let topY = 3;
  let bottomY = 3;
  let stepY = 0;
  let maxBarLen = 112;
  let primaryThickness = 3.2;
  let hairlineThickness = 2.0;
  let dotSize = 2.5;

  // Per-side bar physics & spring ripple buffers
  let leftVals = new Float32Array(barCount);
  let rightVals = new Float32Array(barCount);
  let leftPeaks = new Float32Array(barCount);
  let rightPeaks = new Float32Array(barCount);
  let leftPeakHold = new Float32Array(barCount);
  let rightPeakHold = new Float32Array(barCount);
  let leftPeakVel = new Float32Array(barCount);
  let rightPeakVel = new Float32Array(barCount);
  let leftRipplePos = new Float32Array(barCount);
  let leftRippleVel = new Float32Array(barCount);
  let rightRipplePos = new Float32Array(barCount);
  let rightRippleVel = new Float32Array(barCount);
  let binMap = new Int16Array(barCount);

  // Per-frame glitch slice intensity & shift buffers (0 = none)
  let leftGlitchShift = new Float32Array(barCount);
  let rightGlitchShift = new Float32Array(barCount);
  let leftGlitchAlpha = new Float32Array(barCount);
  let rightGlitchAlpha = new Float32Array(barCount);

  // Audio playback & mute state (auto-on by default)
  let isMuted = false;
  let isPlaying = false;
  let audioLoadFailed = false;
  let unlockListenersAttached = false;
  let zeroFftFrames = 0;
  let fileFallbackBlend = 0;

  let bassValue = 0;
  let prevBassValue = 0;
  let bassAvg = 0.18;
  let lastCssBass = -1;

  // Timing & stepped glitch clock
  let rafId = 0;
  let lastTs = 0;
  let waveTime = 0;
  let glitchAccum = 0;
  let glitchTick = 0;
  let glitchActiveThisFrame = false;

  // Pointer proximity & piano-strum state
  const pointer = {
    active: false,
    x: -9999,
    y: -9999,
    lastX: -9999,
    lastY: -9999,
    lastTs: 0,
    speedNorm: 0,
    movedRecently: 0,
  };

  // Click radial vertical shockwaves
  const shockwaves = [];

  // Scroll velocity shimmer state
  const scrollState = {
    lastY: window.scrollY || 0,
    lastTs: 0,
    vel: 0,
    dir: 1,
    bandNorm: 0.25,
  };

  // Theme-toggle synchronized ink-glitch burst
  let lastObservedTheme = root.dataset.theme || 'dark';
  let lastObservedInk = root.dataset.ink || '';
  let lastBurstTriggerMs = -9999;
  let themeBurstActive = false;
  let themeBurstAge = 0;

  // Bass-hit glitch flicker state
  let bassGlitchCooldown = 0;
  let bassGlitchAge = 0;
  let bassGlitchDur = 0;
  let bassInvertAge = 0;
  let bassInvertDur = 0;
  const bassGlitchBands = [];

  // Pooled monochrome ink-dust sparks
  const sparks = new Array(MAX_SPARKS);
  for (let i = 0; i < MAX_SPARKS; i++) {
    sparks[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      age: 0,
      life: 0.25,
      size: 1.8,
      alpha: 0.6,
      negative: false,
    };
  }
  let sparkCursor = 0;

  let themeColors = readThemeColors();

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // Fast deterministic hash for stepped (steps(1)) glitch jitter
  function stepHash(tick, idx, salt) {
    let n = (tick * 374761393 + idx * 668265263 + salt * 2147483647) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967295;
  }

  function readThemeColors() {
    const isLight = root.dataset.theme === 'light';
    if (isLight) {
      return {
        isLight: true,
        edgeStart: 'rgba(10, 10, 10, 0.90)',
        edgeMid: 'rgba(51, 65, 85, 0.52)',
        edgeFade: 'rgba(51, 65, 85, 0.12)',
        edgeTip: 'rgba(51, 65, 85, 0)',
        shadowColor: 'rgba(10, 10, 10, 0.16)',
        shadowBlur: 4,
        peakFill: 'rgba(10, 10, 10, 0.94)',
        slicePrimary: 'rgba(10, 10, 10, 0.88)',
        sliceEcho: 'rgba(51, 65, 85, 0.24)',
        sliceNegFill: 'rgba(255, 255, 255, 0.96)',
        sliceNegStroke: '#0a0a0a',
        invertBg: '#ffffff',
        invertBorder: '#0a0a0a',
        sparkRgb: '10, 10, 10',
        sparkNegFill: '#ffffff',
      };
    }
    return {
      isLight: false,
      edgeStart: 'rgba(255, 255, 255, 0.96)',
      edgeMid: 'rgba(220, 232, 245, 0.56)',
      edgeFade: 'rgba(220, 232, 245, 0.14)',
      edgeTip: 'rgba(220, 232, 245, 0)',
      shadowColor: 'rgba(255, 255, 255, 0.34)',
      shadowBlur: 7,
      peakFill: 'rgba(255, 255, 255, 0.96)',
      slicePrimary: 'rgba(255, 255, 255, 0.90)',
      sliceEcho: 'rgba(220, 232, 245, 0.26)',
      sliceNegFill: 'rgba(255, 255, 255, 0.96)',
      sliceNegStroke: '#030814',
      invertBg: '#030814',
      invertBorder: '#ffffff',
      sparkRgb: '255, 255, 255',
      sparkNegFill: '#030814',
    };
  }

  function isMotionRestricted() {
    if (reduceMotionMQ.matches) return true;
    if (document.body && document.body.hasAttribute('data-ambient-paused')) return true;
    const home = document.getElementById('home');
    if (home && home.getAttribute('data-motion') === 'paused') return true;
    return false;
  }

  function isEditableTarget(target) {
    if (!target || !(target instanceof Element)) return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    return Boolean(target.closest('[contenteditable="true"], [contenteditable=""]'));
  }

  function setBassOutput(val) {
    const clamped = val > 0.0005 ? Math.min(1, Math.max(0, val)) : 0;
    window.__audioBass = clamped;
    const quantized = Math.round(clamped * 1000) / 1000;
    if (quantized !== lastCssBass) {
      lastCssBass = quantized;
      root.style.setProperty('--audio-bass', quantized === 0 ? '0' : quantized.toFixed(3));
    }
  }

  function updateCanvasDataset() {
    if (!canvas) return;
    canvas.dataset.barCount = String(barCount);
    canvas.dataset.theme = themeColors.isLight ? 'light' : 'dark';
    canvas.dataset.audioState = isMotionRestricted()
      ? (reduceMotionMQ.matches ? 'reduced' : 'paused')
      : (isMuted ? 'muted' : (isPlaying && !audioLoadFailed ? 'playing' : 'idle'));
  }

  function rebuildBarBuffers(nextCount) {
    const prevCount = barCount;
    barCount = nextCount;
    if (prevCount !== nextCount || binMap.length !== nextCount) {
      leftVals = new Float32Array(nextCount);
      rightVals = new Float32Array(nextCount);
      leftPeaks = new Float32Array(nextCount);
      rightPeaks = new Float32Array(nextCount);
      leftPeakHold = new Float32Array(nextCount);
      rightPeakHold = new Float32Array(nextCount);
      leftPeakVel = new Float32Array(nextCount);
      rightPeakVel = new Float32Array(nextCount);
      leftRipplePos = new Float32Array(nextCount);
      leftRippleVel = new Float32Array(nextCount);
      rightRipplePos = new Float32Array(nextCount);
      rightRippleVel = new Float32Array(nextCount);
      leftGlitchShift = new Float32Array(nextCount);
      rightGlitchShift = new Float32Array(nextCount);
      leftGlitchAlpha = new Float32Array(nextCount);
      rightGlitchAlpha = new Float32Array(nextCount);
      binMap = new Int16Array(nextCount);
    }

    // Center-weighted logarithmic frequency mapping:
    // bass anchors vertical center, mids & highs fan symmetrically to top & bottom edges.
    const half = (nextCount - 1) * 0.5;
    const maxBin = 126; // ~10.8 kHz at 44.1 kHz / 512 FFT
    for (let i = 0; i < nextCount; i++) {
      const distNorm = half > 0 ? Math.abs(i - half) / half : 0;
      const bin = Math.round(1 + Math.pow(distNorm, 1.75) * (maxBin - 1));
      binMap[i] = Math.min(maxBin, Math.max(1, bin));
    }

    updateCanvasDataset();
  }

  function handleResize() {
    if (!canvas || !ctx) return;
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    isMobile = width <= MOBILE_BREAKPOINT;
    const targetBars = isMobile ? MOBILE_BARS : DESKTOP_BARS;
    maxBarLen = isMobile ? 44 : 112;
    primaryThickness = isMobile ? 2.2 : 3.2;
    hairlineThickness = isMobile ? 1.6 : 2.0;
    dotSize = isMobile ? 2.0 : 2.5;

    topY = isMobile ? 4 : 3;
    bottomY = Math.max(topY + 1, height - (isMobile ? 4 : 3));

    if (targetBars !== barCount) {
      rebuildBarBuffers(targetBars);
    }
    stepY = barCount > 1 ? (bottomY - topY) / (barCount - 1) : 0;

    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (isMotionRestricted()) {
      renderStaticBaseline();
    }
  }

  function initAudioGraph() {
    if (audioCtx) return true;
    const AudioCtxCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtxCtor || !audioEl) return false;
    try {
      audioCtx = new AudioCtxCtor();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = FFT_SMOOTHING;
      analyser.minDecibels = -85;
      analyser.maxDecibels = -18;
      freqData = new Uint8Array(analyser.frequencyBinCount);

      mediaSource = audioCtx.createMediaElementSource(audioEl);
      mediaSource.connect(analyser);
      analyser.connect(audioCtx.destination);
      return true;
    } catch {
      audioCtx = null;
      analyser = null;
      return false;
    }
  }

  function removeUnlockListeners() {
    if (!unlockListenersAttached) return;
    unlockListenersAttached = false;
    window.removeEventListener('pointerdown', onUserGestureUnlock, true);
    window.removeEventListener('click', onUserGestureUnlock, true);
    window.removeEventListener('keydown', onUserGestureUnlock, true);
    window.removeEventListener('touchstart', onUserGestureUnlock, true);
  }

  function attachUnlockListeners() {
    if (unlockListenersAttached || isMuted || audioLoadFailed) return;
    unlockListenersAttached = true;
    window.addEventListener('pointerdown', onUserGestureUnlock, { passive: true, capture: true });
    window.addEventListener('click', onUserGestureUnlock, { passive: true, capture: true });
    window.addEventListener('keydown', onUserGestureUnlock, { passive: true, capture: true });
    window.addEventListener('touchstart', onUserGestureUnlock, { passive: true, capture: true });
  }

  async function tryStartPlayback(fromUserGesture) {
    if (!audioEl || isMuted || audioLoadFailed) return false;
    try {
      // Only instantiate AudioContext on a real user gesture (or after audioEl.play() succeeds)
      // to avoid browser autoplay console warnings on initial page load.
      // Invoke resume() and play() synchronously inside the gesture stack before awaiting.
      let resumePromise = null;
      if (fromUserGesture) {
        initAudioGraph();
        if (audioCtx && audioCtx.state === 'suspended') {
          try {
            resumePromise = audioCtx.resume();
          } catch {}
        }
      }

      audioEl.muted = false;
      const playPromise = audioEl.play();
      if (resumePromise && typeof resumePromise.then === 'function') {
        try { await resumePromise; } catch {}
      }
      if (playPromise && typeof playPromise.then === 'function') {
        await playPromise;
      }

      if (isMuted) {
        try { audioEl.pause(); } catch {}
        isPlaying = false;
        updateCanvasDataset();
        return false;
      }

      if (!audioCtx) {
        initAudioGraph();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        try {
          await audioCtx.resume();
        } catch {}
      }

      isPlaying = !audioEl.paused;
      zeroFftFrames = 0;
      if (isPlaying && (!audioCtx || audioCtx.state === 'running')) {
        removeUnlockListeners();
      } else {
        attachUnlockListeners();
      }
      updateCanvasDataset();
      return isPlaying;
    } catch (err) {
      const name = err && err.name ? err.name : '';
      if (name === 'NotAllowedError' || name === 'AbortError' || !fromUserGesture) {
        // Browser blocked unmuted autoplay before gesture: wait silently for first interaction.
        isPlaying = false;
        attachUnlockListeners();
      } else {
        audioLoadFailed = true;
        isPlaying = false;
        removeUnlockListeners();
      }
      updateCanvasDataset();
      return false;
    }
  }

  function onUserGestureUnlock(e) {
    if (isMuted || audioLoadFailed) {
      removeUnlockListeners();
      return;
    }
    // Let the dedicated 'M' mute shortcut handle 'm'/'M' without racing.
    if (e && e.type === 'keydown' && (e.key === 'm' || e.key === 'M') && !isEditableTarget(e.target)) {
      return;
    }
    tryStartPlayback(true);
  }

  function toggleMute() {
    if (!audioEl) return;
    isMuted = !isMuted;
    if (isMuted) {
      removeUnlockListeners();
      isPlaying = false;
      zeroFftFrames = 0;
      fileFallbackBlend = 0;
      audioEl.muted = true;
      try {
        audioEl.pause();
      } catch {}
      bassValue = 0;
      prevBassValue = 0;
      setBassOutput(0);
      updateCanvasDataset();
    } else {
      audioEl.muted = false;
      updateCanvasDataset();
      tryStartPlayback(true);
    }
  }

  function spawnSpark(x, y, dirX, negative) {
    const s = sparks[sparkCursor];
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
    const h1 = stepHash(glitchTick + sparkCursor, Math.round(y), 11);
    const h2 = stepHash(glitchTick + sparkCursor, Math.round(x), 23);
    s.active = true;
    s.x = x;
    s.y = y + (h1 - 0.5) * 8;
    s.vx = dirX * (22 + h2 * 56);
    s.vy = (h1 - 0.5) * 44;
    s.age = 0;
    s.life = 0.18 + h2 * 0.14;
    s.size = h1 > 0.55 ? 2.0 : 1.5;
    s.alpha = themeColors.isLight ? (0.45 + h2 * 0.27) : (0.38 + h2 * 0.38);
    s.negative = Boolean(negative);
  }

  function clearTransients() {
    shockwaves.length = 0;
    bassGlitchBands.length = 0;
    themeBurstActive = false;
    themeBurstAge = 0;
    bassGlitchAge = 0;
    bassGlitchDur = 0;
    bassInvertAge = 0;
    bassInvertDur = 0;
    scrollState.vel = 0;
    pointer.speedNorm = 0;
    pointer.movedRecently = 0;
    glitchActiveThisFrame = false;
    leftRipplePos.fill(0);
    leftRippleVel.fill(0);
    rightRipplePos.fill(0);
    rightRippleVel.fill(0);
    leftGlitchShift.fill(0);
    rightGlitchShift.fill(0);
    leftGlitchAlpha.fill(0);
    rightGlitchAlpha.fill(0);
    for (let i = 0; i < MAX_SPARKS; i++) {
      sparks[i].active = false;
    }
  }

  function triggerThemeBurst() {
    const now = performance.now();
    if (now - lastBurstTriggerMs < 180) return;
    lastBurstTriggerMs = now;
    if (isMotionRestricted()) return;
    themeBurstActive = true;
    themeBurstAge = 0;

    // Seed subtle spring impulse across the 3 horizontal bands
    for (let i = 0; i < barCount; i++) {
      const normY = barCount > 1 ? i / (barCount - 1) : 0.5;
      for (let b = 0; b < THEME_BANDS.length; b++) {
        if (normY >= THEME_BANDS[b][0] && normY <= THEME_BANDS[b][1]) {
          leftRippleVel[i] += 2.6;
          rightRippleVel[i] += 2.6;
        }
      }
    }
  }

  // Calm low-height piano breathing wave (0.07..0.22 normalized) when muted or awaiting audio unlock
  function sampleIdleWave(i, side, t) {
    const norm = barCount > 1 ? i / (barCount - 1) : 0.5;
    const edgeWindow = 0.80 + 0.20 * Math.sin(norm * Math.PI);
    const phase = side === 0 ? 0 : 1.4;
    const w1 = Math.sin(norm * 8.4 - t * 1.45 + phase);
    const w2 = Math.sin(norm * 15.2 + t * 2.05 - phase * 0.65) * 0.45;
    const w3 = Math.cos(norm * 4.5 - t * 0.9 + side * 0.85) * 0.32;
    const combined = (w1 + w2 + w3) / 1.77; // approx -1..1
    const keyBias = (i % 4 === 0) ? 0.03 : 0;
    const base = 0.135 + combined * 0.062 + keyBias;
    return clamp(base * edgeWindow, 0.07, 0.22);
  }

  // Procedural audio-active envelope used ONLY under file:// if Chromium returns all-zero FFT bins
  function sampleFileFallback(i, side, t) {
    const half = (barCount - 1) * 0.5;
    const dist = half > 0 ? Math.abs(i - half) / half : 0;
    const audioTime = audioEl && Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : t;
    const beatRate = 128 / 60;
    const beatFrac = (audioTime * beatRate) % 1;
    const kickEnv = Math.exp(-beatFrac * 6.5);
    const bassWeight = Math.exp(-dist * dist * 5.0);
    const midWave = (0.5 + 0.5 * Math.sin(i * 0.45 - audioTime * 5.4 + side * 1.1)) * (1 - dist * 0.45);
    const shimmer = (0.5 + 0.5 * Math.sin(i * 1.15 + audioTime * 9.2 - side * 1.8)) * dist * 0.52;
    const keyBias = (i % 4 === 0) ? 0.03 : 0;
    return clamp(0.11 + keyBias + kickEnv * 0.66 * bassWeight + midWave * 0.32 + shimmer * 0.22, 0.08, 0.95);
  }

  function stepSpringSide(pos, vel, dt) {
    // Substep when dt > 0.02 for unconditional numerical stability
    const subSteps = dt > 0.02 ? 2 : 1;
    const h = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      for (let i = 0; i < barCount; i++) {
        const prev = i > 0 ? pos[i - 1] : pos[i];
        const next = i < barCount - 1 ? pos[i + 1] : pos[i];
        const acc =
          -SPRING_STIFFNESS * pos[i] -
          SPRING_DAMPING * vel[i] +
          SPRING_COUPLING * (prev + next - 2 * pos[i]);
        vel[i] = clamp(vel[i] + acc * h, -6.5, 6.5);
      }
      for (let i = 0; i < barCount; i++) {
        pos[i] = clamp(pos[i] + vel[i] * h, -0.32, 0.55);
      }
    }
  }

  function stepSimulation(dt) {
    // Advance discrete stepped glitch clock
    glitchAccum += dt;
    let ticked = false;
    while (glitchAccum >= GLITCH_STEP_SEC) {
      glitchAccum -= GLITCH_STEP_SEC;
      glitchTick++;
      ticked = true;
    }

    // Decay pointer speed & scroll velocity
    pointer.speedNorm *= Math.exp(-9.0 * dt);
    if (pointer.speedNorm < 0.005) pointer.speedNorm = 0;
    if (pointer.movedRecently > 0) {
      pointer.movedRecently = Math.max(0, pointer.movedRecently - dt);
    }

    scrollState.vel *= Math.exp(-8.5 * dt);
    if (Math.abs(scrollState.vel) < 4) scrollState.vel = 0;
    const scrollNorm = clamp(Math.abs(scrollState.vel) / 1400, 0, 1);
    if (scrollNorm > 0.12) {
      scrollState.bandNorm =
        (scrollState.bandNorm + scrollState.dir * dt * (1.15 + scrollNorm * 1.45) + 1) % 1;
    }

    // Advance theme burst
    if (themeBurstActive) {
      themeBurstAge += dt;
      if (themeBurstAge >= THEME_BURST_DUR) {
        themeBurstActive = false;
        themeBurstAge = 0;
      }
    }

    // Advance click shockwaves
    for (let k = shockwaves.length - 1; k >= 0; k--) {
      shockwaves[k].age += dt;
      if (shockwaves[k].age >= shockwaves[k].dur) {
        shockwaves.splice(k, 1);
      }
    }

    // Advance bass glitch timers
    if (bassGlitchCooldown > 0) bassGlitchCooldown = Math.max(0, bassGlitchCooldown - dt);
    if (bassGlitchDur > 0) {
      bassGlitchAge += dt;
      if (bassGlitchAge >= bassGlitchDur) {
        bassGlitchAge = 0;
        bassGlitchDur = 0;
        bassGlitchBands.length = 0;
      }
    }
    if (bassInvertDur > 0) {
      bassInvertAge += dt;
      if (bassInvertAge >= bassInvertDur) {
        bassInvertAge = 0;
        bassInvertDur = 0;
      }
    }

    // Step 1D damped spring ripples on both edges
    stepSpringSide(leftRipplePos, leftRippleVel, dt);
    stepSpringSide(rightRipplePos, rightRippleVel, dt);

    // Step ink-dust sparks
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = sparks[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.exp(-5.0 * dt);
      s.vy *= Math.exp(-4.0 * dt);
    }

    // Sample FFT (pure real AnalyserNode on http/https; file:// zero-FFT fallback only on file:)
    const activeAudio = !isMuted && isPlaying && !audioLoadFailed && audioEl && !audioEl.paused;
    let useRealFft = false;
    let rawBass = 0;

    if (activeAudio && analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      let maxVal = 0;
      for (let k = 0; k < freqData.length; k++) {
        if (freqData[k] > maxVal) maxVal = freqData[k];
      }

      if (isFileProtocol) {
        if (maxVal === 0) {
          zeroFftFrames++;
        } else {
          zeroFftFrames = 0;
        }
        const targetBlend = zeroFftFrames >= FILE_ZERO_FRAME_THRESHOLD ? 1 : 0;
        fileFallbackBlend += (targetBlend - fileFallbackBlend) * (1 - Math.exp(-6.0 * dt));
      } else {
        zeroFftFrames = 0;
        fileFallbackBlend = 0;
      }

      useRealFft = true;

      let bassSum = 0;
      for (let b = 0; b <= 6; b++) {
        bassSum += freqData[b];
      }
      rawBass = bassSum / (7 * 255);

      if (isFileProtocol && fileFallbackBlend > 0.001) {
        const audioTime = Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : waveTime;
        const beatFrac = (audioTime * (128 / 60)) % 1;
        const synthBass = Math.exp(-beatFrac * 7.5) * 0.85;
        rawBass = rawBass * (1 - fileFallbackBlend) + synthBass * fileFallbackBlend;
      }
    } else {
      zeroFftFrames = 0;
      fileFallbackBlend = 0;
    }

    // Bass transient envelope -> normalized 0..1
    prevBassValue = bassValue;
    if (useRealFft) {
      bassAvg += (rawBass - bassAvg) * (1 - Math.exp(-2.2 * dt));
      const transient = Math.max(0, (rawBass - bassAvg * 0.72) * 1.85);
      const targetBass = Math.min(1, Math.max(rawBass * 0.9, transient));
      const bRate = targetBass > bassValue ? 30.0 : 7.5;
      bassValue += (targetBass - bassValue) * (1 - Math.exp(-bRate * dt));
      setBassOutput(bassValue);

      // Bass-hit glitch flicker on rising edge (> 0.62, 180ms cooldown)
      if (bassGlitchCooldown <= 0 && bassValue > 0.62 && (prevBassValue <= 0.62 || bassValue > 0.72)) {
        bassGlitchCooldown = 0.18;
        bassGlitchAge = 0;
        bassGlitchDur = 0.11;
        bassGlitchBands.length = 0;
        const bandCount = bassValue > 0.75 ? 3 : 2;
        for (let b = 0; b < bandCount; b++) {
          const center = 0.12 + stepHash(glitchTick + b * 7, barCount, 31 + b) * 0.76;
          const dir = stepHash(glitchTick + b, 3, 47) > 0.5 ? 1 : -1;
          bassGlitchBands.push([center - 0.035, center + 0.035, dir]);
        }
        if (bassValue > 0.78) {
          bassInvertAge = 0;
          bassInvertDur = 0.05;
        }
      }
    } else {
      bassValue += (0 - bassValue) * (1 - Math.exp(-10.0 * dt));
      if (bassValue < 0.002) bassValue = 0;
      setBassOutput(bassValue);
    }

    // Precompute pointer proximity & cursor bar
    const sigma = isMobile ? 2.4 : 3.2;
    const inv2SigmaSq = 1 / (2 * sigma * sigma);
    let proxL = 0;
    let proxR = 0;
    let affL = 0;
    let affR = 0;
    let cursorBar = -100;
    if (pointer.active && width > 0 && stepY > 0) {
      proxL = clamp(1 - pointer.x / (width * 0.48), 0, 1);
      proxR = clamp(1 - (width - pointer.x) / (width * 0.48), 0, 1);
      affL = 0.22 + 0.78 * Math.pow(proxL, 1.6);
      affR = 0.22 + 0.78 * Math.pow(proxR, 1.6);
      cursorBar = (pointer.y - topY) / stepY;
    }

    const attackAlpha = 1 - Math.exp(-ATTACK_RATE * dt);
    const releaseAlpha = 1 - Math.exp(-RELEASE_RATE * dt);
    const shiftScale = isMobile ? 0.68 : 1.0;

    leftGlitchShift.fill(0);
    rightGlitchShift.fill(0);
    leftGlitchAlpha.fill(0);
    rightGlitchAlpha.fill(0);
    glitchActiveThisFrame = false;

    const themeEnv = themeBurstActive ? Math.pow(1 - themeBurstAge / THEME_BURST_DUR, 0.85) : 0;

    for (let i = 0; i < barCount; i++) {
      const y = topY + i * stepY;
      const normY = barCount > 1 ? i / (barCount - 1) : 0.5;
      const keyBias = (i % 4 === 0) ? 0.03 : 0;

      let targetL;
      let targetR;

      if (useRealFft) {
        const bin = binMap[i];
        const binPrev = Math.max(0, bin - 1);
        const binNext = Math.min(freqData.length - 1, bin + 1);
        const fftL = (freqData[bin] * 0.72 + freqData[binPrev] * 0.28) / 255;
        const fftR = (freqData[bin] * 0.72 + freqData[binNext] * 0.28) / 255;
        const lift = 1 + (bin / 126) * 0.26;
        targetL = Math.min(0.95, Math.pow(fftL, 0.88) * lift + keyBias);
        targetR = Math.min(0.95, Math.pow(fftR, 0.88) * lift + keyBias);

        if (isFileProtocol && fileFallbackBlend > 0.001) {
          const fbL = sampleFileFallback(i, 0, waveTime);
          const fbR = sampleFileFallback(i, 1, waveTime);
          targetL = targetL * (1 - fileFallbackBlend) + fbL * fileFallbackBlend;
          targetR = targetR * (1 - fileFallbackBlend) + fbR * fileFallbackBlend;
        }

        targetL = Math.max(0.06 + keyBias, targetL);
        targetR = Math.max(0.06 + keyBias, targetR);
      } else {
        targetL = sampleIdleWave(i, 0, waveTime);
        targetR = sampleIdleWave(i, 1, waveTime);
      }

      // 1. Cursor piano-strum & magnetic proximity wave
      if (pointer.active) {
        const dBar = i - cursorBar;
        const gauss = Math.exp(-(dBar * dBar) * inv2SigmaSq);
        const speedFactor = clamp(0.45 + pointer.speedNorm * 0.75, 0.45, 1.2);
        targetL += 0.38 * affL * speedFactor * gauss;
        targetR += 0.38 * affR * speedFactor * gauss;

        const absBar = Math.abs(dBar);
        if (absBar <= 2.3) {
          const fastSwipe = pointer.speedNorm > 0.25;
          if (proxL > 0.32 || fastSwipe) {
            const h = stepHash(glitchTick, i, 101);
            if (h > 0.28) {
              const sign = h > 0.64 ? 1 : -1;
              const mag = (6 + stepHash(glitchTick, i, 102) * 4) * shiftScale;
              leftGlitchShift[i] = sign * mag;
              leftGlitchAlpha[i] = Math.max(leftGlitchAlpha[i], clamp(0.55 + proxL * 0.4, 0.45, 0.95));
              glitchActiveThisFrame = true;
              if (ticked && (pointer.movedRecently > 0 || proxL > 0.55) && stepHash(glitchTick, i, 103) > 0.74) {
                spawnSpark(Math.max(8, leftVals[i] * maxBarLen * 0.8), y, 1, false);
              }
            }
          }
          if (proxR > 0.32 || fastSwipe) {
            const h = stepHash(glitchTick, i, 111);
            if (h > 0.28) {
              const sign = h > 0.64 ? 1 : -1;
              const mag = (6 + stepHash(glitchTick, i, 112) * 4) * shiftScale;
              rightGlitchShift[i] = sign * mag;
              rightGlitchAlpha[i] = Math.max(rightGlitchAlpha[i], clamp(0.55 + proxR * 0.4, 0.45, 0.95));
              glitchActiveThisFrame = true;
              if (ticked && (pointer.movedRecently > 0 || proxR > 0.55) && stepHash(glitchTick, i, 113) > 0.74) {
                spawnSpark(width - Math.max(8, rightVals[i] * maxBarLen * 0.8), y, -1, false);
              }
            }
          }
        }
      }

      // 2. Click shockwaves
      for (let k = 0; k < shockwaves.length; k++) {
        const sw = shockwaves[k];
        const distTraveled = sw.age * sw.speed;
        const dFront = Math.min(
          Math.abs(y - (sw.originY - distTraveled)),
          Math.abs(y - (sw.originY + distTraveled))
        );
        if (dFront < sw.bandWidth) {
          const w = 1 - dFront / sw.bandWidth;
          const decay = Math.pow(1 - sw.age / sw.dur, 1.3);
          const boost = 0.52 * decay * w;
          targetL += boost;
          targetR += boost;
          leftRippleVel[i] += boost * 3.8 * dt * 20;
          rightRippleVel[i] += boost * 3.8 * dt * 20;

          const hL = stepHash(glitchTick + k, i, 201);
          const hR = stepHash(glitchTick + k, i, 202);
          const magL = (10 + hL * 4) * shiftScale * (hL > 0.5 ? 1 : -1);
          const magR = (10 + hR * 4) * shiftScale * (hR > 0.5 ? 1 : -1);
          leftGlitchShift[i] = magL;
          rightGlitchShift[i] = magR;
          leftGlitchAlpha[i] = Math.max(leftGlitchAlpha[i], clamp(0.45 + decay * 0.55, 0, 1));
          rightGlitchAlpha[i] = Math.max(rightGlitchAlpha[i], clamp(0.45 + decay * 0.55, 0, 1));
          glitchActiveThisFrame = true;

          if (ticked && decay > 0.25 && stepHash(glitchTick + k, i, 203) > 0.80) {
            spawnSpark(Math.max(10, leftVals[i] * maxBarLen), y, 1, sw.age < 0.08);
            spawnSpark(width - Math.max(10, rightVals[i] * maxBarLen), y, -1, sw.age < 0.08);
          }
        }
      }

      // 3. Scroll velocity shimmer sweep
      if (scrollNorm > 0.12) {
        let dScroll = Math.abs(normY - scrollState.bandNorm);
        if (dScroll > 0.5) dScroll = 1 - dScroll;
        if (dScroll < 0.075) {
          const w = 1 - dScroll / 0.075;
          const lift = 0.18 * scrollNorm * w;
          targetL += lift;
          targetR += lift;
          const h = stepHash(glitchTick, i, 301);
          if (h > 0.35) {
            const mag = (6 + h * 3) * shiftScale * scrollState.dir;
            leftGlitchShift[i] = leftGlitchShift[i] || mag;
            rightGlitchShift[i] = rightGlitchShift[i] || -mag;
            leftGlitchAlpha[i] = Math.max(leftGlitchAlpha[i], 0.38 + scrollNorm * 0.45);
            rightGlitchAlpha[i] = Math.max(rightGlitchAlpha[i], 0.38 + scrollNorm * 0.45);
            glitchActiveThisFrame = true;
          }
        }
      }

      // 4. Theme-toggle synchronized ink-glitch burst (450ms)
      if (themeBurstActive) {
        targetL += 0.14 * themeEnv;
        targetR += 0.14 * themeEnv;
        for (let b = 0; b < THEME_BANDS.length; b++) {
          if (normY >= THEME_BANDS[b][0] && normY <= THEME_BANDS[b][1]) {
            const dir = THEME_BANDS[b][2];
            targetL += 0.42 * themeEnv;
            targetR += 0.42 * themeEnv;
            const shiftL = (dir > 0 ? 12 : -10) * shiftScale;
            const shiftR = (dir > 0 ? -12 : 10) * shiftScale;
            leftGlitchShift[i] = shiftL;
            rightGlitchShift[i] = shiftR;
            leftGlitchAlpha[i] = Math.max(leftGlitchAlpha[i], 0.65 + themeEnv * 0.35);
            rightGlitchAlpha[i] = Math.max(rightGlitchAlpha[i], 0.65 + themeEnv * 0.35);
            glitchActiveThisFrame = true;

            if (ticked && stepHash(glitchTick, i, 401 + b) > 0.72) {
              spawnSpark(Math.max(12, leftVals[i] * maxBarLen), y, 1, themeBurstAge >= 0.14 && themeBurstAge <= 0.20);
              spawnSpark(width - Math.max(12, rightVals[i] * maxBarLen), y, -1, themeBurstAge >= 0.14 && themeBurstAge <= 0.20);
            }
          }
        }
      }

      // 5. Bass-hit intermittent stepped glitch-strip flickers
      if (bassGlitchDur > 0 && bassGlitchBands.length > 0) {
        const bEnv = 1 - bassGlitchAge / bassGlitchDur;
        for (let b = 0; b < bassGlitchBands.length; b++) {
          const band = bassGlitchBands[b];
          if (normY >= band[0] && normY <= band[1]) {
            const h = stepHash(glitchTick, i, 501 + b);
            const mag = (8 + h * 4) * shiftScale * band[2];
            leftGlitchShift[i] = leftGlitchShift[i] || mag;
            rightGlitchShift[i] = rightGlitchShift[i] || -mag;
            leftGlitchAlpha[i] = Math.max(leftGlitchAlpha[i], 0.55 + bEnv * 0.4);
            rightGlitchAlpha[i] = Math.max(rightGlitchAlpha[i], 0.55 + bEnv * 0.4);
            glitchActiveThisFrame = true;
          }
        }
      }

      // Combine with spring ripple displacement and clamp cleanly
      const finalTargetL = clamp(targetL + leftRipplePos[i], 0.05, 1.0);
      const finalTargetR = clamp(targetR + rightRipplePos[i], 0.05, 1.0);

      // Fast attack, smooth release
      const curL = leftVals[i];
      const nextL = curL + (finalTargetL - curL) * (finalTargetL > curL ? attackAlpha : releaseAlpha);
      leftVals[i] = nextL;

      const curR = rightVals[i];
      const nextR = curR + (finalTargetR - curR) * (finalTargetR > curR ? attackAlpha : releaseAlpha);
      rightVals[i] = nextR;

      // Peak dot physics
      if (nextL >= leftPeaks[i]) {
        leftPeaks[i] = nextL;
        leftPeakHold[i] = PEAK_HOLD_SEC;
        leftPeakVel[i] = 0;
      } else if (leftPeakHold[i] > 0) {
        leftPeakHold[i] -= dt;
      } else {
        leftPeakVel[i] += 0.42 * dt;
        leftPeaks[i] = Math.max(nextL, leftPeaks[i] - (0.22 + leftPeakVel[i]) * dt);
      }

      if (nextR >= rightPeaks[i]) {
        rightPeaks[i] = nextR;
        rightPeakHold[i] = PEAK_HOLD_SEC;
        rightPeakVel[i] = 0;
      } else if (rightPeakHold[i] > 0) {
        rightPeakHold[i] -= dt;
      } else {
        rightPeakVel[i] += 0.42 * dt;
        rightPeaks[i] = Math.max(nextR, rightPeaks[i] - (0.22 + rightPeakVel[i]) * dt);
      }
    }

    if (
      (themeBurstActive && themeBurstAge >= 0.14 && themeBurstAge <= 0.20) ||
      (bassInvertDur > 0 && bassInvertAge < bassInvertDur) ||
      shockwaves.some((sw) => sw.age < 0.06)
    ) {
      glitchActiveThisFrame = true;
    }
  }

  function drawInvertBand(yTop, bandH, reach) {
    const r = Math.min(maxBarLen * 1.06, Math.max(22, reach));
    // Left edge cutout band with 1px razor top/bottom edges
    ctx.fillStyle = themeColors.invertBg;
    ctx.fillRect(0, yTop, r, bandH);
    ctx.fillStyle = themeColors.invertBorder;
    ctx.fillRect(0, yTop, r, 1);
    ctx.fillRect(0, yTop + bandH - 1, r, 1);

    // Right edge cutout band
    ctx.fillStyle = themeColors.invertBg;
    ctx.fillRect(width - r, yTop, r, bandH);
    ctx.fillStyle = themeColors.invertBorder;
    ctx.fillRect(width - r, yTop, r, 1);
    ctx.fillRect(width - r, yTop + bandH - 1, r, 1);
  }

  function drawBars() {
    if (!ctx || width <= 0 || height <= 0) return;

    ctx.clearRect(0, 0, width, height);

    const isActive = !isMuted && isPlaying && !audioLoadFailed;
    const baseAlpha = isActive ? 0.96 : (themeColors.isLight ? 0.84 : 0.86);
    const dotHalf = dotSize * 0.5;

    // Horizontal gradients fading gracefully to transparent well before body copy
    const gradLeft = ctx.createLinearGradient(0, 0, maxBarLen, 0);
    gradLeft.addColorStop(0.0, themeColors.edgeStart);
    gradLeft.addColorStop(0.52, themeColors.edgeMid);
    gradLeft.addColorStop(0.82, themeColors.edgeFade);
    gradLeft.addColorStop(1.0, themeColors.edgeTip);

    const gradRight = ctx.createLinearGradient(width, 0, width - maxBarLen, 0);
    gradRight.addColorStop(0.0, themeColors.edgeStart);
    gradRight.addColorStop(0.52, themeColors.edgeMid);
    gradRight.addColorStop(0.82, themeColors.edgeFade);
    gradRight.addColorStop(1.0, themeColors.edgeTip);

    ctx.save();
    ctx.globalAlpha = baseAlpha;

    // Pass 1: Hairline bars (i % 4 !== 0, sharp no-blur pass)
    ctx.shadowBlur = 0;
    const halfHair = hairlineThickness * 0.5;
    ctx.fillStyle = gradLeft;
    for (let i = 0; i < barCount; i++) {
      if (i % 4 === 0) continue;
      const len = Math.max(3, leftVals[i] * maxBarLen);
      const y = topY + i * stepY - halfHair;
      ctx.fillRect(0, y, len, hairlineThickness);
    }
    ctx.fillStyle = gradRight;
    for (let i = 0; i < barCount; i++) {
      if (i % 4 === 0) continue;
      const len = Math.max(3, rightVals[i] * maxBarLen);
      const y = topY + i * stepY - halfHair;
      ctx.fillRect(width - len, y, len, hairlineThickness);
    }

    // Pass 2: Primary piano key bars (i % 4 === 0, subtle monochrome ghostly bloom)
    ctx.shadowColor = themeColors.shadowColor;
    ctx.shadowBlur = themeColors.shadowBlur;
    const halfPrim = primaryThickness * 0.5;
    ctx.fillStyle = gradLeft;
    for (let i = 0; i < barCount; i++) {
      if (i % 4 !== 0) continue;
      const len = Math.max(4, leftVals[i] * maxBarLen);
      const y = topY + i * stepY - halfPrim;
      ctx.fillRect(0, y, len, primaryThickness);
    }
    ctx.fillStyle = gradRight;
    for (let i = 0; i < barCount; i++) {
      if (i % 4 !== 0) continue;
      const len = Math.max(4, rightVals[i] * maxBarLen);
      const y = topY + i * stepY - halfPrim;
      ctx.fillRect(width - len, y, len, primaryThickness);
    }

    // Pass 3: Crisp square peak dots
    ctx.fillStyle = themeColors.peakFill;
    ctx.shadowColor = themeColors.shadowColor;
    ctx.shadowBlur = themeColors.shadowBlur;
    for (let i = 0; i < barCount; i++) {
      const y = topY + i * stepY;

      const pL = Math.max(4, leftPeaks[i] * maxBarLen);
      const peakAlphaL = Math.min(1, 0.42 + leftPeaks[i] * 0.58);
      ctx.globalAlpha = baseAlpha * peakAlphaL;
      ctx.fillRect(Math.min(width * 0.35, pL + 2), y - dotHalf, dotSize, dotSize);

      const pR = Math.max(4, rightPeaks[i] * maxBarLen);
      const peakAlphaR = Math.min(1, 0.42 + rightPeaks[i] * 0.58);
      ctx.globalAlpha = baseAlpha * peakAlphaR;
      ctx.fillRect(Math.max(width * 0.65, width - pR - 2 - dotSize), y - dotHalf, dotSize, dotSize);
    }

    // Pass 4: Stepped horizontal ink-glitch slices (shadowBlur = 0 for razor-sharp edges)
    ctx.shadowBlur = 0;
    for (let i = 0; i < barCount; i++) {
      const sL = leftGlitchShift[i];
      if (sL !== 0) {
        const a = leftGlitchAlpha[i];
        const y = topY + i * stepY;
        const h = (i % 4 === 0) ? primaryThickness : hairlineThickness;
        const len = Math.max(10, leftVals[i] * maxBarLen);
        const sliceLen = Math.max(8, len * 0.62);
        const xBase = Math.max(0, len * 0.28 + sL);

        // Opposing faint ghost echo
        ctx.globalAlpha = a * 0.42;
        ctx.fillStyle = themeColors.sliceEcho;
        ctx.fillRect(Math.max(0, len * 0.22 - sL * 0.8), y - h * 0.5, sliceLen * 0.85, h);

        // Main sharp stepped slice
        ctx.globalAlpha = a;
        ctx.fillStyle = themeColors.slicePrimary;
        ctx.fillRect(xBase, y - h * 0.5, sliceLen, h);

        // Light theme paired stark white negative-flash slice with 1px dark edge stroke
        if (themeColors.isLight && stepHash(glitchTick, i, 601) > 0.56) {
          const negX = Math.max(1, xBase + 3);
          const negW = Math.max(7, sliceLen * 0.58);
          ctx.fillStyle = themeColors.sliceNegFill;
          ctx.fillRect(negX, y - h * 0.5 - 1, negW, h + 2);
          ctx.strokeStyle = themeColors.sliceNegStroke;
          ctx.lineWidth = 1;
          ctx.strokeRect(negX + 0.5, y - h * 0.5 - 0.5, negW - 1, h + 1);
        }
      }

      const sR = rightGlitchShift[i];
      if (sR !== 0) {
        const a = rightGlitchAlpha[i];
        const y = topY + i * stepY;
        const h = (i % 4 === 0) ? primaryThickness : hairlineThickness;
        const len = Math.max(10, rightVals[i] * maxBarLen);
        const sliceLen = Math.max(8, len * 0.62);
        const xBase = Math.min(width - sliceLen, width - len * 0.90 + sR);

        ctx.globalAlpha = a * 0.42;
        ctx.fillStyle = themeColors.sliceEcho;
        ctx.fillRect(Math.min(width - sliceLen * 0.85, width - len * 0.82 - sR * 0.8), y - h * 0.5, sliceLen * 0.85, h);

        ctx.globalAlpha = a;
        ctx.fillStyle = themeColors.slicePrimary;
        ctx.fillRect(xBase, y - h * 0.5, sliceLen, h);

        if (themeColors.isLight && stepHash(glitchTick, i, 611) > 0.56) {
          const negW = Math.max(7, sliceLen * 0.58);
          const negX = Math.min(width - negW - 1, Math.max(1, xBase - 3));
          ctx.fillStyle = themeColors.sliceNegFill;
          ctx.fillRect(negX, y - h * 0.5 - 1, negW, h + 2);
          ctx.strokeStyle = themeColors.sliceNegStroke;
          ctx.lineWidth = 1;
          ctx.strokeRect(negX + 0.5, y - h * 0.5 - 0.5, negW - 1, h + 1);
        }
      }
    }

    // Pass 5: Rare stark negative-invert flash cutouts (50-60ms windows)
    ctx.globalAlpha = 0.94;
    if (themeBurstActive && themeBurstAge >= 0.14 && themeBurstAge <= 0.20) {
      for (let b = 0; b < THEME_BANDS.length; b++) {
        const y0 = height * THEME_BANDS[b][0];
        const bh = Math.max(10, height * (THEME_BANDS[b][1] - THEME_BANDS[b][0]));
        drawInvertBand(y0, bh, maxBarLen * 0.96);
      }
    }
    for (let k = 0; k < shockwaves.length; k++) {
      const sw = shockwaves[k];
      if (sw.age < 0.06) {
        const bh = isMobile ? 22 : 34;
        drawInvertBand(clamp(sw.originY - bh * 0.5, 0, height - bh), bh, maxBarLen * 0.88);
      }
    }
    if (bassInvertDur > 0 && bassInvertAge < bassInvertDur) {
      const y0 = height * 0.42;
      const bh = Math.max(16, height * 0.14);
      drawInvertBand(y0, bh, maxBarLen * 0.78);
    }

    // Pass 6: Monochrome ink-dust sparks
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = sparks[i];
      if (!s.active) continue;
      const fade = 1 - s.age / s.life;
      ctx.globalAlpha = s.alpha * fade;
      if (s.negative) {
        ctx.fillStyle = themeColors.sparkNegFill;
        ctx.fillRect(s.x, s.y, s.size + 0.5, s.size + 0.5);
      } else {
        ctx.fillStyle = `rgba(${themeColors.sparkRgb}, 1)`;
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
    }

    ctx.restore();
  }

  function renderStaticBaseline() {
    clearTransients();
    for (let i = 0; i < barCount; i++) {
      const norm = barCount > 1 ? i / (barCount - 1) : 0.5;
      const keyBias = (i % 4 === 0) ? 0.03 : 0;
      const v = 0.07 + 0.05 * Math.sin(norm * Math.PI) + keyBias;
      leftVals[i] = v;
      rightVals[i] = v;
      leftPeaks[i] = v + 0.025;
      rightPeaks[i] = v + 0.025;
    }
    bassValue = 0;
    prevBassValue = 0;
    setBassOutput(0);
    drawBars();
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTs = 0;
  }

  function frame(ts) {
    if (document.hidden || isMotionRestricted()) {
      stopLoop();
      bassValue = 0;
      prevBassValue = 0;
      setBassOutput(0);
      if (isMotionRestricted()) {
        renderStaticBaseline();
      }
      updateCanvasDataset();
      return;
    }

    const dt = lastTs ? Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    waveTime += dt;

    stepSimulation(dt);
    drawBars();

    rafId = requestAnimationFrame(frame);
  }

  function syncLoopState() {
    updateCanvasDataset();
    if (document.hidden) {
      stopLoop();
      bassValue = 0;
      prevBassValue = 0;
      setBassOutput(0);
      return;
    }
    if (isMotionRestricted()) {
      stopLoop();
      renderStaticBaseline();
      return;
    }
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function onPointerMove(e) {
    if (isMotionRestricted() || width <= 0 || stepY <= 0) return;
    const now = performance.now();
    const x = e.clientX;
    const y = e.clientY;
    const wasActive = pointer.active;

    if (wasActive && pointer.lastTs > 0) {
      const dtMs = Math.max(4, now - pointer.lastTs);
      const dist = Math.hypot(x - pointer.lastX, y - pointer.lastY);
      const speedPxSec = (dist / dtMs) * 1000;
      const nextSpeed = clamp(speedPxSec / 1400, 0, 1);
      pointer.speedNorm = Math.max(pointer.speedNorm * 0.65, nextSpeed);
    }

    pointer.active = true;
    pointer.x = x;
    pointer.y = y;
    pointer.lastX = x;
    pointer.lastY = y;
    pointer.lastTs = now;
    pointer.movedRecently = 0.22;

    // Inject piano-strum spring velocity into bars near cursor Y
    const proxL = clamp(1 - x / (width * 0.48), 0, 1);
    const proxR = clamp(1 - (width - x) / (width * 0.48), 0, 1);
    const affL = 0.22 + 0.78 * Math.pow(proxL, 1.6);
    const affR = 0.22 + 0.78 * Math.pow(proxR, 1.6);
    const cursorBar = (y - topY) / stepY;
    const sigma = isMobile ? 2.4 : 3.2;
    const inv2SigmaSq = 1 / (2 * sigma * sigma);
    const impulseBase = 1.65 * clamp(0.45 + pointer.speedNorm * 0.75, 0.45, 1.2);

    const startIdx = Math.max(0, Math.floor(cursorBar - sigma * 2.5));
    const endIdx = Math.min(barCount - 1, Math.ceil(cursorBar + sigma * 2.5));
    for (let i = startIdx; i <= endIdx; i++) {
      const d = i - cursorBar;
      const g = Math.exp(-(d * d) * inv2SigmaSq);
      leftRippleVel[i] = clamp(leftRippleVel[i] + impulseBase * affL * g, -6.5, 6.5);
      rightRippleVel[i] = clamp(rightRippleVel[i] + impulseBase * affR * g, -6.5, 6.5);
    }
  }

  function onPointerLeave() {
    pointer.active = false;
    pointer.speedNorm = 0;
  }

  function onPointerDown(e) {
    if (isMotionRestricted() || height <= 0) return;
    const clickY = typeof e.clientY === 'number' ? e.clientY : height * 0.5;
    if (shockwaves.length >= MAX_SHOCKWAVES) {
      shockwaves.shift();
    }
    shockwaves.push({
      originY: clickY,
      age: 0,
      dur: 0.72,
      speed: 1550,
      bandWidth: 72,
    });

    // Immediate piano spring impulse at click Y
    if (stepY > 0) {
      const centerBar = (clickY - topY) / stepY;
      const startIdx = Math.max(0, Math.floor(centerBar - 4));
      const endIdx = Math.min(barCount - 1, Math.ceil(centerBar + 4));
      for (let i = startIdx; i <= endIdx; i++) {
        const w = Math.exp(-0.35 * Math.pow(i - centerBar, 2));
        leftRippleVel[i] = clamp(leftRippleVel[i] + 3.2 * w, -6.5, 6.5);
        rightRippleVel[i] = clamp(rightRippleVel[i] + 3.2 * w, -6.5, 6.5);
      }
    }

    // Emit crisp ink-dust burst on both sides at impact Y
    for (let n = 0; n < 3; n++) {
      spawnSpark(14 + n * 8, clickY, 1, n === 0);
      spawnSpark(width - 14 - n * 8, clickY, -1, n === 0);
    }
  }

  function onScroll() {
    if (isMotionRestricted()) return;
    const now = performance.now();
    const y = window.scrollY || 0;
    const dy = y - scrollState.lastY;
    const dtSec = scrollState.lastTs > 0 ? Math.max(0.008, (now - scrollState.lastTs) / 1000) : 0.016;
    if (dy !== 0) {
      const instVel = clamp(dy / dtSec, -4000, 4000);
      scrollState.vel = scrollState.vel * 0.4 + instVel * 0.6;
      scrollState.dir = dy > 0 ? 1 : -1;
    }
    scrollState.lastY = y;
    scrollState.lastTs = now;
  }

  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key !== 'm' && e.key !== 'M') return;
    if (isEditableTarget(e.target)) return;
    toggleMute();
  }

  function exposeTelemetry() {
    const telemetry = {};
    Object.defineProperties(telemetry, {
      barCount: { enumerable: true, get: () => barCount },
      topY: { enumerable: true, get: () => topY },
      bottomY: { enumerable: true, get: () => bottomY },
      maxBarLen: { enumerable: true, get: () => maxBarLen },
      isMuted: { enumerable: true, get: () => isMuted },
      isPlaying: {
        enumerable: true,
        get: () => Boolean(!isMuted && isPlaying && !audioLoadFailed && audioEl && !audioEl.paused),
      },
      glitchActive: { enumerable: true, get: () => glitchActiveThisFrame },
      pointerActive: { enumerable: true, get: () => pointer.active },
      bass: { enumerable: true, get: () => window.__audioBass || 0 },
      theme: { enumerable: true, get: () => (themeColors.isLight ? 'light' : 'dark') },
    });
    Object.freeze(telemetry);
    try {
      Object.defineProperty(window, '__audioBars', {
        value: telemetry,
        configurable: true,
        enumerable: true,
        writable: false,
      });
    } catch {
      window.__audioBars = telemetry;
    }
  }

  function mount() {
    if (!document.body || document.getElementById('audio-bars-canvas')) return;

    window.__audioBass = 0;
    root.style.setProperty('--audio-bass', '0');
    scrollState.lastY = window.scrollY || 0;

    // 1. Full-viewport non-blocking canvas overlay (z: 25, pointer-events: none)
    canvas = document.createElement('canvas');
    canvas.id = 'audio-bars-canvas';
    canvas.className = 'audio-bars-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d', { alpha: true });

    // 2. Hidden looping audio element (auto-on, seamless unlock on first gesture)
    audioEl = document.createElement('audio');
    audioEl.id = 'audio-bars-player';
    audioEl.src = AUDIO_SRC;
    audioEl.loop = true;
    audioEl.preload = 'auto';
    audioEl.setAttribute('aria-hidden', 'true');
    audioEl.addEventListener('error', () => {
      audioLoadFailed = true;
      isPlaying = false;
      removeUnlockListeners();
      bassValue = 0;
      prevBassValue = 0;
      setBassOutput(0);
      updateCanvasDataset();
    });
    document.body.appendChild(audioEl);

    // 3. Initialize dimensions, piano buffers & read-only telemetry
    rebuildBarBuffers(window.innerWidth <= MOBILE_BREAKPOINT ? MOBILE_BARS : DESKTOP_BARS);
    handleResize();
    exposeTelemetry();

    // 4. Observe data-theme & data-ink for synchronized 450ms ink-glitch burst
    const themeObserver = new MutationObserver(() => {
      const nextTheme = root.dataset.theme || 'dark';
      const nextInk = root.dataset.ink || '';
      const themeChanged = nextTheme !== lastObservedTheme;
      const inkActivated = nextInk !== lastObservedInk && (nextInk === 'active' || nextInk === 'running');
      lastObservedTheme = nextTheme;
      lastObservedInk = nextInk;

      themeColors = readThemeColors();
      updateCanvasDataset();

      if (themeChanged || inkActivated) {
        triggerThemeBurst();
      }
      if (isMotionRestricted()) {
        renderStaticBaseline();
      }
    });
    themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-ink'] });

    // 5. Observe body[data-ambient-paused] and #home[data-motion]
    const motionObserver = new MutationObserver(syncLoopState);
    motionObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ambient-paused'] });
    const home = document.getElementById('home');
    if (home) {
      motionObserver.observe(home, { attributes: true, attributeFilter: ['data-motion'] });
    }

    // 6. Observe prefers-reduced-motion & visibility
    if (typeof reduceMotionMQ.addEventListener === 'function') {
      reduceMotionMQ.addEventListener('change', syncLoopState);
    } else if (typeof reduceMotionMQ.addListener === 'function') {
      reduceMotionMQ.addListener(syncLoopState);
    }
    document.addEventListener('visibilitychange', syncLoopState);

    // 7. Passive window listeners for rich interactivity + keyboard 'M' mute toggle
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    // 8. Start visual loop immediately & attempt seamless autoplay (falling back to gesture unlock)
    syncLoopState();
    if (!isMotionRestricted()) {
      tryStartPlayback(false);
    } else {
      attachUnlockListeners();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
