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

// Slide mode: the CSS gives each section one screen under the nav on roomy
// displays. If a section's content is still taller than that (short windows,
// big text), scale it down just enough to fit, so snapping always lands on a
// whole section. Sections that are not full slides (FAQ, CTA) are skipped.
(() => {
  const mq = window.matchMedia('(min-width: 1024px) and (min-height: 680px)');
  if (!('zoom' in document.documentElement.style)) return;
  const sections = Array.from(document.querySelectorAll('.home > section'))
    .filter((s) => !s.classList.contains('home-faq') && !s.classList.contains('home-cta'));
  const nav = document.querySelector('.site-nav');

  const fit = () => {
    sections.forEach((sec) => {
      const kids = Array.from(sec.children);
      kids.forEach((k) => { k.style.zoom = ''; });
      if (!mq.matches || !kids.length) return;
      const cs = getComputedStyle(sec);
      const avail = window.innerHeight - (nav ? nav.offsetHeight : 60)
        - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 2;
      const h = kids[kids.length - 1].getBoundingClientRect().bottom - kids[0].getBoundingClientRect().top;
      if (h > avail) {
        const z = Math.max(0.7, avail / h).toFixed(3);
        kids.forEach((k) => { k.style.zoom = z; });
      }
    });
  };

  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
  window.addEventListener('resize', schedule);
  mq.addEventListener?.('change', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  window.addEventListener('load', schedule);
  schedule();
})();
