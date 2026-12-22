// Animate the demo totals once when their panel enters the viewport.
// The final values are in HTML so they remain readable without JavaScript.
(() => {
  const panel = document.querySelector('[data-stat-panel]');
  if (!panel || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const counters = Array.from(panel.querySelectorAll('[data-count]'));
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    panel.querySelector('.home-ranking')?.classList.add('is-counting');
    const started = performance.now();
    const duration = 850;
    const animate = now => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      counters.forEach(counter => {
        counter.textContent = String(Math.round(Number(counter.dataset.count) * eased));
      });
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, { threshold: 0.3 });
  observer.observe(panel);
})();
