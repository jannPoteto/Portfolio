(() => {
  // Keep the unsplit strings available to screen readers and no-script visitors.
  for (const line of document.querySelectorAll('.hero-name, .hero-role')) {
    if (line.querySelector('.hero-letter')) continue;
    const label = line.textContent.trim();
    const accessible = document.createElement('span');
    accessible.className = 'hero-readable';
    accessible.textContent = label;
    line.replaceChildren(accessible);
    let index = 0;
    for (const word of label.split(' ')) {
      if (index) line.append(' ');
      const group = document.createElement('span');
      group.className = 'hero-word';
      group.setAttribute('aria-hidden', 'true');
      for (const character of word) {
        const letter = document.createElement('span');
        letter.textContent = character;
        letter.className = 'hero-letter';
        letter.style.setProperty('--letter', index++);
        group.append(letter);
      }
      line.append(group);
    }
  }

  // Skip legacy per-section .flight-lane SVG strips when the unified site-wide
  // cinema swarm canvas engine is active (preserves fallback on standalone subpages).
  if (
    document.documentElement.hasAttribute('data-cinema-swarm') ||
    document.getElementById('cinema-bg-canvas')
  ) {
    // Both the canvas swarm and About's DOM wings use their existing frame loops.
    // Space their starts apart without tying any butterfly's clock to the lead.
    const schedules = new WeakMap();
    const newcomers = new Set();
    const heroSchool = new Set();
    let heroStart = 0;
    let nextSlot = 0;
    let themeUntil = 0;
    window.addEventListener('portfolio-theme-wave', () => {
      themeUntil = performance.now() + 300;
      nextSlot = themeUntil;
    });

    window.aimateWingGlitches = {
      sample(key, visible, now) {
        if (!visible) {
          heroSchool.delete(key);
          newcomers.delete(key);
          schedules.delete(key);
          return null;
        }
        if (key.heroKoi) {
          // One shared clock keeps the five 460 ms accents 600 ms apart,
          // including after skipped frames and changes to the visible school.
          if (!heroSchool.size) heroStart = now;
          heroSchool.add(key);
          newcomers.delete(key);
          schedules.delete(key);
          const elapsed = now - heroStart - key.id * 600;
          if (elapsed < 0 || now < themeUntil) return null;
          const start = now - elapsed % 3000;
          if (start < themeUntil || now >= start + 460) return null;
          return { start, end: start + 460, theme: null, hero: true };
        }
        heroSchool.delete(key);
        let slot = schedules.get(key);
        if (!slot) {
          slot = { due: now, effect: null };
          newcomers.add(key);
          schedules.set(key, slot);
        }
        if (now < themeUntil) {
          if (slot.effect && now < slot.effect.end) slot.due = themeUntil;
          slot.effect = null;
          return null;
        }
        if (slot.effect && now < slot.effect.end) return slot.effect;
        if (now < slot.due || now < nextSlot) return null;
        // A repeat can wait while newly visible wings take their first turn.
        if (newcomers.size && !newcomers.has(key)) return null;
        newcomers.delete(key);
        const end = now + 150 + Math.random() * 85;
        slot.effect = { start: now, end, theme: null };
        slot.due = end + 3000 + Math.random() * 3000;
        // One glitch per 3-6s across the whole swarm, so the effect reads as a pulse.
        nextSlot = end + 3000 + Math.random() * 3000;
        return slot.effect;
      },
    };
    window.aimateKoiGlitches = window.aimateWingGlitches;
    return;
  }

  const sections = [...document.querySelectorAll('[data-butterfly]')];
  if (!sections.length) return;
  const mobile = matchMedia('(max-width: 680px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wing = 'M2 1 C7 -18 25 -39 49 -40 C54 -21 34 -5 4 3 C18 0 32 8 33 20 C24 26 9 18 2 4 Z';
  const veins = 'M3 2 Q23 -21 49 -40 M3 2 Q16 -24 33 -34 M3 2 Q30 -8 45 -25 M3 3 Q24 9 33 20 M3 3 Q14 15 24 20 M12 -18 Q18 -13 24 -12 M22 -28 Q29 -21 36 -20 M14 5 Q14 11 12 13 M22 8 Q23 13 23 16';
  const outline = new Path2D(wing);
  const sampler = document.createElement('canvas').getContext('2d');

  // Generate the wing texture once and share it between the section’s two butterflies. Each wing mirrors its mate.
  function Butterfly(variant, wingId) {
    let seed = 2093;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const compact = mobile.matches;
    const count = { particle: 142, dust: 94, binary: 78, constellation: 55, wireframe: 0 }[variant];
    const points = [];
    while (points.length < Math.round(count * (compact ? .56 : 1))) {
      const x = random() * 55, y = random() * 68 - 42;
      if (sampler.isPointInPath(outline, x, y)) points.push({ x, y });
    }
    let drawing = '';
    if (variant === 'wireframe') {
      drawing = '<g fill="none" stroke="currentColor" stroke-width=".72"><path d="'+wing+'"/><path d="'+veins+'"/></g>';
    } else {
      for (const [i, point] of points.entries()) {
        let { x, y } = point;
        if (variant === 'constellation') {
          const neighbors = points.slice(0,i).map(p => ({ p, distance: Math.hypot(x-p.x,y-p.y) }))
            .filter(n => n.distance < 17).sort((a,b) => a.distance-b.distance).slice(0,2);
          for (const { p } of neighbors) drawing += `<path d="M${x} ${y}L${p.x} ${p.y}" stroke="currentColor" opacity=".62" stroke-width=".65"/>`;
        }
        if (variant === 'dust') { x += random()*8-4; y += random()*8-4; }
        const opacity = (.45 + random()*.55).toFixed(2);
        drawing += variant === 'binary'
          ? `<text x="${x}" y="${y}" font-family="monospace" font-size="4" opacity="${opacity}">${i%2}</text>`
          : `<circle ${variant === 'dust' && i%3 === 0 ? 'class="dust-speck"' : ''} cx="${x}" cy="${y}" r="${.48+random()*(variant==='constellation'?1.1:.65)}" opacity="${opacity}"/>`;
      }
    }
    const lane = document.createElement('div');
    lane.className = 'flight-lane';
    lane.setAttribute('aria-hidden', 'true');
    const body = `<g class="wings"><use href="#${wingId}"/><use href="#${wingId}" transform="scale(-1 1)"/></g>
      <ellipse cy="5" rx="1.5" ry="10"/>
      <path d="M0 -4Q-2 -12 -9 -15 M0 -4Q2 -12 9 -15" stroke="currentColor" stroke-width=".8" fill="none"/>`;
    lane.innerHTML = [0, 1].map(i => `<svg viewBox="-58 -45 116 76" fill="currentColor" focusable="false">
      ${i === 0 ? `<defs><g id="${wingId}">${drawing}</g></defs>` : ''}${body}</svg>`).join('');
    return lane;
  }

  const visible = new Set();
  const pairs = new Map();
  let frame = 0, last = 0, cursor;
  const paused = () => reduced.matches || document.body.hasAttribute('data-ambient-paused');

  function draw(lane, elapsed) {
    const pair = pairs.get(lane);
    pair.time += elapsed;
    const bounds = lane.getBoundingClientRect();
    pair.birds.forEach(({svg, wings}, i) => {
      const t = pair.time * pair.speed * (i ? .87 : 1) + (i ? 2.1 : -.7);
      const width = svg.clientWidth, height = svg.clientHeight;
      // Separate paths let both outlines stay legible even on a narrow phone.
      const half = bounds.width / 2;
      const travel = Math.max(0, half - width);
      const y = (bounds.height - height) * (.5 + .42 * Math.sin(2*t));
      const home = i * half;
      let x = home + travel * (.5 + .49 * Math.sin(t));
      if (cursor && !paused()) {
        const dx = bounds.left + x + width/2 - cursor.x;
        const dy = bounds.top + y + height/2 - cursor.y;
        const distance = Math.hypot(dx,dy);
        if (distance < 100) x += Math.sign(dx) * (100-distance) * .4;
      }
      x = Math.min(home + travel, Math.max(home,x));
      svg.style.transform = `translate(${x}px,${y}px) rotate(${Math.sin(t)*5}deg)`;
      const flap = paused() ? 1 : .72 + .28*Math.cos(pair.time*2*Math.PI/pair.flap + i*1.8);
      wings.setAttribute('transform', `scale(${flap} 1)`);
    });
    pair.dust.forEach((dot,i) => dot.setAttribute('transform',
      `translate(${Math.sin(pair.time+i)*1.6} ${Math.cos(pair.time+i)*1.2})`));
  }

  function tick(now) {
    frame = 0;
    if (document.hidden || !visible.size || paused()) { last = 0; return; }
    const elapsed = last ? Math.min(.05,(now-last)/1000) : 0;
    last = now;
    visible.forEach(lane => draw(lane,elapsed));
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = frame = 0;
    if (document.hidden || !visible.size) return;
    visible.forEach(lane => draw(lane,0));
    if (!paused()) frame = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  });
  function install() {
    observer.disconnect();
    visible.clear();
    pairs.forEach((_,lane) => lane.remove());
    pairs.clear();
    for (const section of sections) {
      const lane = Butterfly(section.dataset.butterfly, 'wing-' + section.id);
      section.append(lane);
      const css = getComputedStyle(lane);
      pairs.set(lane, {
        time: 0, speed: parseFloat(css.getPropertyValue('--butterfly-speed')),
        flap: Math.max(.1,parseFloat(css.getPropertyValue('--butterfly-flap'))),
        birds: [...lane.querySelectorAll('svg')].map(svg => ({svg,wings: svg.querySelector('.wings')})),
        dust: [...lane.querySelectorAll('.dust-speck')]
      });
      draw(lane,0);
      observer.observe(lane);
    }
  }
  install();
  mobile.addEventListener('change',install);
  addEventListener('resize',sync);
  addEventListener('pointermove',e => {cursor = e.pointerType==='mouse' ? {x:e.clientX,y:e.clientY} : null;}, {passive:true});
  document.addEventListener('pointerleave',() => {cursor=null;});
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-ambient-paused']});
})();
