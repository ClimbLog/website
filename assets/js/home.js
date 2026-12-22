// Count the demo stats up once when the globe section scrolls into view.
// Final values are already in the HTML, so the page reads fully without JS
// and with reduced motion.
(() => {
  const panel = document.querySelector('[data-stat-panel]');
  if (!panel || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const counters = Array.from(panel.querySelectorAll('[data-count]'));
  counters.forEach((c) => { c.textContent = '0'; });
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    observer.disconnect();
    panel.classList.add('is-counting');
    const start = performance.now();
    const duration = 1100;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      counters.forEach((c) => { c.textContent = String(Math.round(Number(c.dataset.count) * eased)); });
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.35 });
  observer.observe(panel);
})();
