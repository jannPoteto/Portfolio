{
  const nav = document.querySelector('#nav');
  const menu = document.querySelector('.topbar .menu');
  const pill = menu?.closest('.nav-pill');
  if (nav && menu && pill) {
  const mobileNav = matchMedia('(width < 768px)');
  const indicator = nav.querySelector('.nav-indicator');
  const links = [...nav.querySelectorAll('a')];
  const targets = links.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
  let active = targets.length ? null : links.find(link => link.hash === '#projects');
  let scrollingToLink = false;
  let scrollTimer;

  function paint() {
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    indicator.hidden = !active;
    if (!active || !nav.clientWidth) return;
    indicator.style.width = active.offsetWidth + 'px';
    indicator.style.height = active.offsetHeight + 'px';
    indicator.style.transform = `translate(${active.offsetLeft}px,${active.offsetTop}px)`;
  }
  function setOpen(open) {
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    paint();
  }
  function adapt() {
    menu.hidden = !mobileNav.matches;
    setOpen(false);
  }
  menu.addEventListener('click',() => setOpen(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('pointerdown',event => { if (!pill.contains(event.target)) setOpen(false); });
  pill.addEventListener('focusout',event => { if (!pill.contains(event.relatedTarget)) setOpen(false); });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setOpen(false);
      menu.focus();
    }
  });
  function syncSection() {
    if (scrollingToLink || !targets.length) return;
    const threshold = Math.max(130, innerHeight * .28);
    const passed = targets.filter(section => section.getBoundingClientRect().top <= threshold);
    const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const section = atEnd ? targets[targets.length-1] : passed.sort((a,b) => b.getBoundingClientRect().top-a.getBoundingClientRect().top)[0];
    active = links.find(link => link.hash === '#' + section?.id);
    paint();
  }
  nav.addEventListener('click',event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    active = link;
    scrollingToLink = Boolean(document.getElementById(link.hash.slice(1)));
    clearTimeout(scrollTimer);
    if (scrollingToLink) scrollTimer = setTimeout(resumeTracking, 1200);
    if (mobileNav.matches) menu.focus({preventScroll:true});
    setOpen(false);
  });
  function resumeTracking() {
    clearTimeout(scrollTimer);
    scrollingToLink = false;
    syncSection();
  }
  document.addEventListener('scrollend',resumeTracking);
  window.addEventListener('wheel',resumeTracking,{passive:true});
  window.addEventListener('touchstart',resumeTracking,{passive:true});
  if (targets.length) {
    // Observe the band immediately below the floating header.
    const observer = new IntersectionObserver(syncSection,{rootMargin:'-94px 0px 0px 0px', threshold:[0,1]});
    targets.forEach(section=>observer.observe(section));
    // Also catch headings crossing the band in sections taller than the viewport.
    let pending = false;
    document.addEventListener('scroll',() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(()=>{ pending=false; syncSection(); });
    },{passive:true});
  }
  new ResizeObserver(paint).observe(nav);
  document.fonts.ready.then(paint);
  mobileNav.addEventListener('change',adapt);
  adapt();
  syncSection();
  }
}

const hero = document.querySelector('.hero');
const motionToggles = [...new Set(document.querySelectorAll('[data-motion-toggle], #motion-toggle'))];
if (hero || motionToggles.length) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = Boolean(navigator.connection?.saveData);
  let onScreen = true;
  const certificatePreview = document.querySelector('#certificates .certificate-preview');
  function updateMotion() {
    const still = paused || reduced.matches;
    const globalPaused = still || document.hidden;
    document.body.toggleAttribute('data-ambient-paused', globalPaused);
    certificatePreview?.setAttribute('aria-label', still
      ? 'View Databases certificate PDF in a new tab'
      : 'Animate Databases certificate preview');
    if (hero) {
      hero.dataset.motion = globalPaused ? 'paused' : 'running';
    }
    document.documentElement.toggleAttribute('data-hero-motion', !globalPaused && onScreen);
    for (const toggle of motionToggles) {
      toggle.hidden = reduced.matches;
      toggle.textContent = paused ? 'Play motion ▷' : 'Pause motion Ⅱ';
      toggle.setAttribute('aria-pressed', String(paused));
    }
  }
  for (const toggle of motionToggles) {
    toggle.addEventListener('click', () => { paused = !paused; updateMotion(); });
  }
  reduced.addEventListener('change', updateMotion);
  document.addEventListener('visibilitychange', updateMotion);
  if ('IntersectionObserver' in window) {
    const fireflies = document.querySelectorAll('.firefly');
    if (fireflies.length) {
      const insects = new IntersectionObserver(entries => {
        for (const entry of entries) entry.target.classList.toggle('in-view', entry.isIntersecting);
      });
      fireflies.forEach(insect => insects.observe(insect));
    }
    if (hero) {
      new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; updateMotion(); }).observe(hero);
    }
  }
  updateMotion();
  const stars = document.querySelector('.sky-track .stars');
  if (stars) {
    // Legacy starfield fallback for standalone subpages that still render .sky-track.
    const layers = Array.from({length: 3}, () => stars.appendChild(document.createElement('span')));
    for (let i = 1; i <= 96; i++) {
      const star = document.createElement('i');
      star.textContent = i % 7 === 0 ? '+' : '·';
      star.style.left = (i * 37.7 % 100) + '%';
      star.style.top = (i * i * 1.73 % 99) + '%';
      layers[i % layers.length].append(star);
    }
  }
}

// Copy-to-clipboard microinteraction for contact email button(s).
{
  const copyStatus = document.getElementById('copy-email-status');
  for (const button of document.querySelectorAll('[data-copy-email]')) {
    const defaultMarkup = button.innerHTML;
    let resetTimer;
    button.addEventListener('click', async () => {
      const email = button.dataset.copyEmail;
      if (!email) return;
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch {}
      }
      if (!copied) {
        const probe = document.createElement('textarea');
        probe.value = email;
        probe.setAttribute('readonly', '');
        probe.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:-9999px';
        document.body.append(probe);
        probe.focus({ preventScroll: true });
        probe.select();
        try { copied = document.execCommand('copy'); } catch {}
        probe.remove();
      }
      if (copied) {
        button.classList.add('is-copied');
        button.innerHTML = 'Copied <span aria-hidden="true">✓</span>';
        if (copyStatus) copyStatus.textContent = `Copied ${email} to clipboard.`;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          button.classList.remove('is-copied');
          button.innerHTML = defaultMarkup;
        }, 2200);
      }
    });
  }
}

// Start each entrance at the viewport edge. Sections stay visible without JS.
if ('IntersectionObserver' in window) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entrances.unobserve(entry.target);
      if (!reducedMotion.matches && !document.body.hasAttribute("data-ambient-paused")) {
        entry.target.classList.add('arriving');
        const section = entry.target;
        function finish(event) {
          if (event.target !== section || event.animationName !== 'arrive') return;
          section.classList.remove('arriving');
          section.removeEventListener('animationend', finish);
          section.removeEventListener('animationcancel', finish);
        }
        section.addEventListener('animationend', finish);
        section.addEventListener('animationcancel', finish);
      }
    }
  });
  document.querySelectorAll('main > .section:not(#about, .cinema-section)').forEach(section => entrances.observe(section));
}

// Native buttons handle click, tap, Enter and Space without intercepting card links.
for (const trigger of document.querySelectorAll('.dispense-trigger')) {
  const card = trigger.closest('.dispense-card');
  trigger.addEventListener('click', async () => {
    if (card.classList.contains('dispensing')) return;
    if (document.body.hasAttribute('data-ambient-paused')) {
      const pdf = card.querySelector('a[href$=".pdf"]');
      pdf?.click();
      return;
    }
    card.classList.add('dispensing');
    const cycle = card.getAnimations().find(animation =>
      ['dispense-cycle', 'dispense-fade'].includes(animation.animationName));
    try {
      await cycle?.finished;
    } catch {
      // A motion preference change can cancel the active cycle.
    } finally {
      card.classList.remove('dispensing');
    }
  });
}

const gallery = document.querySelector('#project-gallery');
if (gallery) {
  const lightbox = document.createElement('dialog');
  lightbox.className = 'project-lightbox';
  lightbox.setAttribute('aria-label', 'Full-size project screenshot');
  lightbox.innerHTML = '<button type="button" aria-label="Close screenshot" autofocus>Close ×</button><img alt="">';
  gallery.after(lightbox);
  lightbox.querySelector('button').onclick = () => lightbox.close();
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) lightbox.close();
  });
  gallery.addEventListener('click', event => {
    const preview = event.target.closest('.preview');
    if (!preview || lightbox.open) return;
    preview.focus({preventScroll:true});
    const image = preview.querySelector('img');
    const enlarged = lightbox.querySelector('img');
    enlarged.src = image.src;
    enlarged.alt = image.alt;
    lightbox.showModal();
  });
}

// The real label keeps its width and accessible name while a decorative copy resolves.
if (gallery && 'IntersectionObserver' in window) {
  const revealLabels = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      revealLabels.unobserve(target);
      if (document.body.hasAttribute('data-ambient-paused')) continue;

      const label = target.textContent;
      const overlay = document.createElement('span');
      overlay.setAttribute('aria-hidden', 'true');
      overlay.className = 'label-decode';
      target.append(overlay);
      const start = performance.now();
      function decode(time) {
        const elapsed = time - start;
        if (elapsed >= 390 || document.body.hasAttribute('data-ambient-paused')) {
          overlay.remove();
          return;
        }
        const resolved = Math.floor(elapsed / 390 * label.length);
        overlay.textContent = label.slice(0, resolved) + label.slice(resolved).replace(/[a-z]/gi,
          (_, index) => (index + Math.floor(elapsed / 64)) % 2 ? '1' : '0');
        requestAnimationFrame(decode);
      }
      decode(start);
    }
  }, {threshold: .8});
  gallery.querySelectorAll('.project-copy .kicker').forEach(label => revealLabels.observe(label));
}
