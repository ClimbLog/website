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

// Phones: swipe strips (phone screens, travel tools) get position dots.
(() => {
  document.querySelectorAll('.device-row, .tools-grid').forEach((row) => {
    const items = Array.from(row.children);
    if (items.length < 2) return;
    const dots = document.createElement('div');
    dots.className = 'swipe-dots';
    dots.setAttribute('aria-hidden', 'true');
    items.forEach(() => dots.appendChild(document.createElement('span')));
    row.after(dots);
    const marks = Array.from(dots.children);
    const update = () => {
      const mid = row.scrollLeft + row.clientWidth / 2;
      let best = 0; let bestD = Infinity;
      items.forEach((it, i) => {
        const d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      marks.forEach((m, i) => m.classList.toggle('is-on', i === best));
    };
    let raf = 0;
    row.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
})();

// Phones: [data-more] blocks hide their .m-extra copy behind a More button.
(() => {
  document.querySelectorAll('[data-more]').forEach((box) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'more-toggle';
    btn.textContent = 'More';
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const open = box.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Less' : 'More';
    });
    box.appendChild(btn);
  });
})();

// Phones: Altitude shows one plan at a time behind a Free / Altitude switch.
// The CSS only hides a plan on phones, so wider screens keep both side by side.
(() => {
  const plans = document.querySelector('.plans');
  if (!plans) return;
  const sw = document.createElement('div');
  sw.className = 'plan-switch';
  sw.setAttribute('role', 'group');
  sw.setAttribute('aria-label', 'Choose a plan to view');
  const buttons = [['free', 'Free'], ['altitude', 'Altitude']].map(([key, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.plan = key;
    b.textContent = label;
    b.addEventListener('click', () => show(key));
    sw.appendChild(b);
    return b;
  });
  const show = (key) => {
    plans.dataset.show = key;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.plan === key)));
  };
  plans.before(sw);
  show('altitude');
})();

// Phones: the sticky get-the-app bar shows once the hero store buttons have
// scrolled away, and steps aside while the closing CTA's own buttons are on screen.
(() => {
  const bar = document.querySelector('[data-get-bar]');
  const hero = document.querySelector('.home-hero .home-downloads');
  const cta = document.getElementById('get');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;
  let pastHero = false; let atCta = false;
  const sync = () => {
    const on = pastHero && !atCta;
    bar.classList.toggle('is-visible', on);
    document.documentElement.classList.toggle('has-get-bar', on);
    bar.toggleAttribute('inert', !on);
  };
  new IntersectionObserver(([e]) => {
    pastHero = !e.isIntersecting && e.boundingClientRect.top < 0; sync();
  }).observe(hero);
  if (cta) new IntersectionObserver(([e]) => { atCta = e.isIntersecting; sync(); }).observe(cta);
  sync();
})();
