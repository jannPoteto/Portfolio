(() => {
  'use strict';

  const TICKS = [
    { label: 'HERO', id: 'home' },
    { label: 'ABOUT', id: 'about' },
    { label: 'PROJECTS', id: 'projects' },
    { label: 'LIVE SITE', id: 'contact' },
  ];

  const MOBILE_QUERY = '(max-width: 768px)';
  const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function initScrollLine() {
    if (!document.body || document.querySelector('.scroll-rail')) return;

    const mobileMq = window.matchMedia(MOBILE_QUERY);
    const reducedMq = window.matchMedia(REDUCED_MOTION_QUERY);

    // Build desktop right-edge scroll rail
    const rail = document.createElement('nav');
    rail.className = 'scroll-rail';
    rail.setAttribute('aria-label', 'Page scroll progress');
    rail.dataset.scrollPercent = '0';
    rail.dataset.scrollProgress = '0.0000';
    rail.dataset.activeSection = TICKS[0].id;

    const header = document.createElement('div');
    header.className = 'scroll-rail-header';
    header.setAttribute('aria-hidden', 'true');

    const percentEl = document.createElement('span');
    percentEl.className = 'scroll-rail-percent';
    percentEl.textContent = '0%';
    header.appendChild(percentEl);

    const bodyEl = document.createElement('div');
    bodyEl.className = 'scroll-rail-body';

    const trackEl = document.createElement('div');
    trackEl.className = 'scroll-rail-track';
    trackEl.setAttribute('aria-hidden', 'true');

    const fillEl = document.createElement('div');
    fillEl.className = 'scroll-rail-fill';

    const dotEl = document.createElement('span');
    dotEl.className = 'scroll-rail-dot';

    trackEl.appendChild(fillEl);
    trackEl.appendChild(dotEl);

    const ticksContainer = document.createElement('div');
    ticksContainer.className = 'scroll-rail-ticks';

    const tickItems = TICKS.map((spec, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scroll-tick';
      btn.dataset.target = '#' + spec.id;
      btn.dataset.section = spec.id;

      const labelSpan = document.createElement('span');
      labelSpan.className = 'scroll-tick-label';
      labelSpan.textContent = spec.label;

      const dashSpan = document.createElement('span');
      dashSpan.className = 'scroll-tick-dash';
      dashSpan.setAttribute('aria-hidden', 'true');

      btn.appendChild(labelSpan);
      btn.appendChild(dashSpan);
      ticksContainer.appendChild(btn);

      btn.addEventListener('click', () => {
        const target = document.getElementById(spec.id);
        const behavior = reducedMq.matches ? 'auto' : 'smooth';
        if (spec.id === 'home') {
          window.scrollTo({ top: 0, behavior });
        } else if (target) {
          target.scrollIntoView({ behavior, block: 'start' });
        }
        setActiveSection(spec.id);
      });

      return {
        label: spec.label,
        id: spec.id,
        button: btn,
        docTop: 0,
        ratio: TICKS.length > 1 ? index / (TICKS.length - 1) : 0,
      };
    });

    bodyEl.appendChild(trackEl);
    bodyEl.appendChild(ticksContainer);
    rail.appendChild(header);
    rail.appendChild(bodyEl);

    // Build mobile top horizontal bar
    const mobileBar = document.createElement('div');
    mobileBar.className = 'scroll-mobile-bar';
    mobileBar.setAttribute('aria-hidden', 'true');
    mobileBar.dataset.scrollPercent = '0';

    const mobileFillEl = document.createElement('span');
    mobileFillEl.className = 'scroll-mobile-bar-fill';
    mobileBar.appendChild(mobileFillEl);

    document.body.appendChild(rail);
    document.body.appendChild(mobileBar);

    // Cached layout metrics (never read during scroll frames)
    let viewportHeight = window.innerHeight || 1;
    let scrollHeight = document.documentElement.scrollHeight || viewportHeight;
    let maxScroll = Math.max(0, scrollHeight - viewportHeight);
    let trackHeight = trackEl.clientHeight || 240;

    let currentProgress = 0;
    let currentPercent = 0;
    let activeSectionId = '';
    let lastPercentText = '0%';

    let renderPending = false;
    let measurePending = false;

    function setActiveSection(sectionId) {
      if (!sectionId || sectionId === activeSectionId) return;
      activeSectionId = sectionId;
      rail.dataset.activeSection = sectionId;
      for (const item of tickItems) {
        const isActive = item.id === sectionId;
        item.button.classList.toggle('is-active', isActive);
        if (isActive) {
          item.button.setAttribute('aria-current', 'location');
        } else {
          item.button.removeAttribute('aria-current');
        }
      }
    }

    function positionTicks() {
      const count = tickItems.length;
      if (!count) return;

      const ratios = new Array(count);
      if (maxScroll > 0) {
        for (let i = 0; i < count; i++) {
          ratios[i] = i === 0 ? 0 : clamp(tickItems[i].docTop / maxScroll, 0, 1);
        }
      } else {
        for (let i = 0; i < count; i++) {
          ratios[i] = count > 1 ? i / (count - 1) : 0;
        }
      }

      // Guarantee comfortable non-overlapping vertical spacing on the rail
      const safeTrack = Math.max(trackHeight, 160);
      const minGap = Math.min(0.24, Math.max(0.16, 30 / safeTrack));

      for (let i = 1; i < count; i++) {
        if (ratios[i] < ratios[i - 1] + minGap) {
          ratios[i] = ratios[i - 1] + minGap;
        }
      }
      if (ratios[count - 1] > 1) {
        ratios[count - 1] = 1;
        for (let i = count - 2; i >= 0; i--) {
          if (ratios[i] > ratios[i + 1] - minGap) {
            ratios[i] = ratios[i + 1] - minGap;
          }
        }
      }

      for (let i = 0; i < count; i++) {
        const clamped = clamp(ratios[i], 0, 1);
        tickItems[i].ratio = clamped;
        const yPx = clamped * trackHeight;
        tickItems[i].button.style.transform = `translate3d(0, ${yPx.toFixed(2)}px, 0)`;
      }
    }

    function measure() {
      measurePending = false;
      viewportHeight = window.innerHeight || 1;
      scrollHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body ? document.body.scrollHeight : 0
      );
      maxScroll = Math.max(0, scrollHeight - viewportHeight);

      const measuredTrack = trackEl.clientHeight;
      if (measuredTrack > 0) {
        trackHeight = measuredTrack;
      }

      const scrollY = window.scrollY || window.pageYOffset || 0;
      for (let i = 0; i < tickItems.length; i++) {
        const el = document.getElementById(tickItems[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          tickItems[i].docTop = i === 0 ? 0 : Math.max(0, Math.round(rect.top + scrollY));
        } else {
          tickItems[i].docTop = Math.round((i / Math.max(1, tickItems.length - 1)) * maxScroll);
        }
      }

      positionTicks();
      render();
    }

    function resolveActiveSection(scrollY) {
      if (scrollY <= 4) return tickItems[0].id;
      if (maxScroll > 0 && scrollY >= maxScroll - 6) {
        return tickItems[tickItems.length - 1].id;
      }

      const triggerY = scrollY + Math.max(130, Math.round(viewportHeight * 0.28));
      let matched = tickItems[0].id;
      for (let i = 0; i < tickItems.length; i++) {
        if (tickItems[i].docTop <= triggerY) {
          matched = tickItems[i].id;
        }
      }
      return matched;
    }

    function render() {
      renderPending = false;

      const scrollY = window.scrollY || window.pageYOffset || 0;
      if (maxScroll === 0 && scrollY > 0) {
        measure();
        return;
      }

      const progress = maxScroll > 0 ? clamp(scrollY / maxScroll, 0, 1) : 0;
      const percent = Math.round(progress * 100);

      currentProgress = progress;
      currentPercent = percent;

      // Desktop vertical fill via GPU scaleY & dot via GPU translate3d
      fillEl.style.transform = `scaleY(${progress.toFixed(4)})`;
      const dotY = progress * trackHeight;
      dotEl.style.transform = `translate3d(0, ${dotY.toFixed(2)}px, 0)`;

      // Mobile horizontal top bar via GPU scaleX
      mobileFillEl.style.transform = `scaleX(${progress.toFixed(4)})`;

      const percentText = percent + '%';
      if (percentText !== lastPercentText) {
        lastPercentText = percentText;
        percentEl.textContent = percentText;
        rail.dataset.scrollPercent = String(percent);
        mobileBar.dataset.scrollPercent = String(percent);
      }
      rail.dataset.scrollProgress = progress.toFixed(4);

      setActiveSection(resolveActiveSection(scrollY));
    }

    function scheduleRender() {
      if (renderPending) return;
      renderPending = true;
      window.requestAnimationFrame(render);
    }

    function scheduleMeasure() {
      if (measurePending) return;
      measurePending = true;
      window.requestAnimationFrame(measure);
    }

    // Passive scroll & resize listeners batched via requestAnimationFrame
    window.addEventListener('scroll', scheduleRender, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    window.addEventListener('load', scheduleMeasure, { passive: true });
    window.addEventListener('pageshow', scheduleMeasure, { passive: true });

    if (typeof mobileMq.addEventListener === 'function') {
      mobileMq.addEventListener('change', scheduleMeasure);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleMeasure).catch(() => {});
    }

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(scheduleMeasure);
      ro.observe(document.documentElement);
      if (document.body) ro.observe(document.body);
      if (trackEl) ro.observe(trackEl);
    }

    // Initial measurement and paint
    measure();

    // Read-only verification/debug handle
    window.__scrollLine = Object.freeze({
      getState() {
        return {
          progress: currentProgress,
          percent: currentPercent,
          activeSection: activeSectionId,
          isMobile: mobileMq.matches,
          reducedMotion: reducedMq.matches,
          trackHeight,
          maxScroll,
          ticks: tickItems.map((item) => ({
            label: item.label,
            id: item.id,
            ratio: Number(item.ratio.toFixed(4)),
            docTop: item.docTop,
            active: item.id === activeSectionId,
          })),
        };
      },
      refresh: scheduleMeasure,
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScrollLine, { once: true });
  } else {
    initScrollLine();
  }
})();
