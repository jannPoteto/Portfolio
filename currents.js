// The existing animation loop drives the water. All sampling stays in Canvas2D
// so opening the portfolio from disk works without reading cross-origin pixels.
(() => {
  const base = document.querySelector('.cinema-atmosphere .atmos-base');
  if (!base) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'water-currents';
  const water = canvas.getContext('2d', { alpha: false });
  const texture = document.createElement('canvas');
  const paint = texture.getContext('2d', { alpha: false });
  const sheet = document.createElement('canvas');
  const flow = sheet.getContext('2d', { alpha: false });
  const patch = document.createElement('canvas');
  patch.width = patch.height = 160;
  const wake = patch.getContext('2d');
  if (!water || !flow || !wake || !paint) return;

  const edge = wake.createRadialGradient(80, 80, 8, 80, 80, 80);
  edge.addColorStop(0, '#fff');
  edge.addColorStop(.5, 'rgba(255,255,255,.65)');
  edge.addColorStop(1, 'transparent');
  const image = new Image();
  image.src = 'assets/hero-starry-night.webp';
  const strength = { home: 1, about: .68, projects: .46, skills: .45, certificates: .4, contact: .75, footer: .7 };
  const trails = new Map();
  let cursorWake = null;
  let lastTime = -1;
  let intensity = 1;
  let lastScroll = 0;

  // Bend the local brushwork across a soft disc. Sampling the undisturbed
  // sheet avoids accumulating blur or dragging old wakes across the viewport.
  function swirl(x, y, radius, angle) {
    if (radius < 8 || x < -radius || y < -radius ||
        x > canvas.width + radius || y > canvas.height + radius) return;
    wake.clearRect(0, 0, 160, 160);
    wake.save();
    wake.translate(80, 80);
    wake.rotate(angle);
    const size = radius * 2;
    wake.drawImage(sheet, x - radius, y - radius, size, size, -80, -80, 160, 160);
    wake.restore();
    wake.globalCompositeOperation = 'destination-in';
    wake.fillStyle = edge;
    wake.fillRect(0, 0, 160, 160);
    wake.globalCompositeOperation = 'source-over';
    water.drawImage(patch, x - radius, y - radius, size, size);
  }

  function render({ time, width, height, section, scroll, pointer, fish, paused, light }) {
    if (paused || !image.naturalWidth || !image.complete || width < 1 || height < 1) return;
    const mobile = width <= 768;
    const scale = Math.min(1, (mobile ? 540 : 800) / Math.max(width, height));
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    const resized = canvas.width !== w || canvas.height !== h;
    const elapsed = time - lastTime;
    if (!resized && elapsed < 1 / 25 && Math.abs(scroll - lastScroll) < 5) return;
    if (resized) {
      trails.clear();
      cursorWake = null;
      // Desaturate and resample once per size, before drawing the moving strips.
      texture.width = texture.height = Math.ceil(Math.max(w, h) * 1.14);
      if ('filter' in paint) paint.filter = 'grayscale(1)';
      else canvas.style.filter = 'grayscale(1)';
      paint.drawImage(image, 0, 0, texture.width, texture.height);
      canvas.width = sheet.width = w;
      canvas.height = sheet.height = h;
    }
    if (!canvas.isConnected) {
      base.after(canvas);
      base.classList.add('has-currents');
    }
    lastTime = time;
    lastScroll = scroll;
    intensity += ((strength[section] ?? .5) - intensity) * (1 - Math.exp(-elapsed * 2));
    canvas.style.opacity = String((light ? .13 : .24) * intensity);

    // Two slow travelling waves move the brushwork in opposite directions.
    // Overscan includes the full displacement and the subtle scroll parallax.
    const side = texture.width;
    const left = (w - side) / 2;
    const top = (h - side) * .36 - Math.min(1, scroll / (height * 5)) * h * .035;
    const amplitude = Math.min(w, h) * (mobile ? .012 : .022) * intensity;
    for (let y = 0; y < h; y += 2) {
      const row = y / h;
      const dx = amplitude * (Math.sin(row * 6 + time * .75) + .43 * Math.sin(row * 14 - time * 1.14));
      flow.drawImage(texture, 0, y - top, side, 2, left + dx, y, side, 2);
    }
    water.drawImage(sheet, 0, 0);
    for (const b of fish) {
      if (b.activeAlpha < .12) continue;
      const direction = b.heading - (b.heroKoi ? b.bend * .23 : 0);
      const x = b.x - Math.cos(direction) * b.span * .39;
      const y = b.y - Math.sin(direction) * b.span * .39;
      const phase = b.heroKoi ? b.swimPhase : time * 3 + b.id;
      const radius = Math.max(42, b.span * .4);
      const angle = Math.sin(phase) * .34 * b.activeAlpha * intensity;
      // A short sequence of receding eddies follows the tail through the water.
      const trail = trails.get(b.id) || [];
      if (!trail.length || time - trail[0].time > .32) {
        trail.unshift({ time, x, y: y + scroll, radius, angle });
        trail.length = Math.min(trail.length, 4);
        trails.set(b.id, trail);
      }
      for (const mark of trail) {
        const age = (time - mark.time) / 1.5;
        if (age < .18 || age >= 1) continue;
        swirl(mark.x * scale, (mark.y - scroll) * scale, mark.radius * scale,
          mark.angle * (1 - age) ** 2);
      }
      swirl(x * scale, y * scale, radius * scale, angle);
    }
    if (pointer) {
      if (!cursorWake) cursorWake = { x: pointer.x, y: pointer.y };
      const follow = 1 - Math.exp(-elapsed * 7);
      cursorWake.x += (pointer.x - cursorWake.x) * follow;
      cursorWake.y += (pointer.y - cursorWake.y) * follow;
      cursorWake.time = time;
    }
    if (cursorWake) {
      const fade = Math.max(0, 1 - (time - cursorWake.time) / 1.5);
      swirl(cursorWake.x * scale, cursorWake.y * scale, (mobile ? 80 : 135) * scale,
        (.3 + .1 * Math.sin(time * 3)) * intensity * fade);
      if (!fade) cursorWake = null;
    }
  }
  window.aimateCurrents = { render };
})();
