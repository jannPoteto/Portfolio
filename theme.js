(() => {
  const root = document.documentElement;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "theme-switch";
  button.setAttribute("role", "switch");
  button.setAttribute("aria-label", "Dark theme");
  button.innerHTML = '<span class="theme-knob" aria-hidden="true"></span>';
  document.querySelector(".nav-pill").append(button);
  const knob = button.firstElementChild;

  function render() {
    const dark = root.dataset.theme === "dark";
    button.setAttribute("aria-checked", String(dark));
    knob.textContent = dark ? "☾" : "☀";
  }
  render();

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const paused = () => reduced.matches || document.body.hasAttribute("data-ambient-paused");
  let active;
  // Count clicks even before the browser has captured the previous frame.
  let requested = root.dataset.theme;

  function apply(theme) {
    root.dataset.theme = theme;
    render();
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim();
    try { localStorage.setItem("portfolio-theme", theme); } catch { /* Storage is optional. */ }
  }

  function finish() {
    active = null;
    delete root.dataset.themeWave;
    for (const key of ["x", "y", "radius"]) root.style.removeProperty("--theme-" + key);
  }

  function stopWave() {
    if (!active) return;
    active.skipTransition();
    finish();
    if (root.dataset.theme !== requested) apply(requested);
  }

  new MutationObserver(() => {
    if (paused()) stopWave();
  }).observe(document.body, { attributes: true, attributeFilter: ["data-ambient-paused"] });
  // Discard the stationary old snapshot as soon as the visitor scrolls.
  window.addEventListener("scroll", stopWave, { passive: true });

  button.addEventListener("click", () => {
    stopWave();
    const next = requested === "dark" ? "light" : "dark";
    requested = next;
    function glitch() {
      if (!paused()) window.dispatchEvent(new CustomEvent("portfolio-theme-wave", { detail: { theme: next } }));
    }
    if (paused() || !document.startViewTransition) {
      apply(next);
      glitch();
      return;
    }

    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--theme-x", x + "px");
    root.style.setProperty("--theme-y", y + "px");
    root.style.setProperty("--theme-radius", Math.ceil(radius + 72) + "px");
    root.dataset.themeWave = next;

    const transition = document.startViewTransition(() => {
      if (active === transition) apply(next);
    });
    active = transition;
    // Snapshot capture can take longer than the wing burst on slower devices.
    transition.ready.then(() => {
      if (active === transition) glitch();
    }, () => { /* Rapid input or a hidden tab skipped this transition. */ });
    transition.finished.then(() => {
      if (active === transition) finish();
    });
  });
})();
