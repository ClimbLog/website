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

// Phones: the sticky get-the-app bar behaves like the browser's own toolbar.
// It appears past the hero, tucks away while you scroll down to read, comes
// back when you scroll up, and steps aside over the closing CTA's own buttons.
(() => {
  const bar = document.querySelector('[data-get-bar]');
  const hero = document.querySelector('.home-hero .home-downloads');
  const cta = document.getElementById('get');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;
  let pastHero = false; let atCta = false; let goingUp = false; let lastY = window.scrollY;
  const sync = () => {
    const on = pastHero && !atCta && goingUp;
    bar.classList.toggle('is-visible', on);
    document.documentElement.classList.toggle('has-get-bar', on);
    bar.toggleAttribute('inert', !on);
  };
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) < 8) return;
    const up = y < lastY;
    lastY = y;
    if (up !== goingUp) { goingUp = up; sync(); }
  }, { passive: true });
  new IntersectionObserver(([e]) => {
    pastHero = !e.isIntersecting && e.boundingClientRect.top < 0; sync();
  }).observe(hero);
  if (cta) new IntersectionObserver(([e]) => { atCta = e.isIntersecting; sync(); }).observe(cta);
  sync();
})();

// Phones: fit each section to one screen. The phone screenshots are peeks
// (cropped from the top), so first shorten a section's peeks just enough to
// fit, down to a floor; only if it still overflows, scale the section down a
// little. Screen height comes from 100lvh (browser bars tucked away, as they
// are while you scroll down to read), and the fit only reruns when the width
// changes, so nothing jumps as those bars slide in and out.
(() => {
  const mq = window.matchMedia('(max-width: 560px)');
  if (!('zoom' in document.documentElement.style)) return;
  const sections = Array.from(document.querySelectorAll('.home > section'))
    .filter((s) => !s.classList.contains('home-faq') && !s.classList.contains('home-cta'));
  const nav = document.querySelector('.site-nav');
  const bar = document.querySelector('[data-get-bar]');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:0;left:-9999px;width:1px;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);

  const reset = (sec) => {
    Array.from(sec.children).forEach((k) => { k.style.zoom = ''; });
    sec.querySelectorAll('.device').forEach((d) => { d.style.height = ''; d.style.width = ''; d.style.aspectRatio = ''; });
    sec.querySelectorAll('.passport-card, .shot-card').forEach((d) => { d.style.width = ''; });
  };

  const fit = () => {
    sections.forEach(reset);
    if (!mq.matches) return;
    const screen = probe.offsetHeight || window.innerHeight;
    const navH = nav ? nav.offsetHeight : 60;
    sections.forEach((sec) => {
      const avail = screen - navH - 6;
      let over = sec.offsetHeight - avail;
      if (over <= 0) return;
      // 1) shorten the phone peeks in this section
      const devices = Array.from(sec.querySelectorAll('.device')).filter((d) => d.offsetParent !== null);
      const cards = Array.from(sec.querySelectorAll('.passport-card, .shot-card')).filter((d) => d.offsetParent !== null);
      if (devices.length && sec.classList.contains('home-hero')) {
        // side-by-side hero phones keep their crop and get narrower instead
        const r0 = devices[0].getBoundingClientRect();
        const w = Math.max(130, Math.round(r0.width - over * (r0.width / r0.height)));
        devices.forEach((d) => { d.style.width = w + 'px'; });
        over = sec.offsetHeight - avail;
      } else if (devices.length) {
        const h0 = Math.max(...devices.map((d) => d.getBoundingClientRect().height));
        const whole = devices.length === 1 && devices[0].classList.contains('passport-a');
        const floor = whole ? 300 : 210;
        const h = Math.max(floor, Math.round(h0 - over));
        devices.forEach((d) => {
          d.style.aspectRatio = 'auto';
          d.style.height = h + 'px';
          if (whole) d.style.width = Math.round(h / 2.1125) + 'px';
        });
        over = sec.offsetHeight - avail;
      }
      // 1b) screenshot cards (Passport, Flights) scale as a whole, never cropped
      if (over > 0 && cards.length) {
        const card = cards[0];
        const w0 = card.getBoundingClientRect().width;
        const ratio = card.naturalWidth ? card.naturalHeight / card.naturalWidth : 1;
        const w = Math.max(240, Math.round(w0 - over / ratio));
        card.style.width = w + 'px';
        over = sec.offsetHeight - avail;
      }
      // 2) still over: scale the section's content a little
      if (over > 0) {
        const kids = Array.from(sec.children);
        const floor = devices.length || cards.length ? 0.86 : 0.8; // no peeks to shorten: allow a bit more
        const z = Math.max(floor, avail / sec.offsetHeight).toFixed(3);
        kids.forEach((k) => { k.style.zoom = z; });
      }
    });
  };

  let lastW = window.innerWidth;
  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
  window.addEventListener('resize', () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; schedule(); } });
  mq.addEventListener?.('change', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  window.addEventListener('load', schedule);
  document.querySelectorAll('.home .device').forEach((img) => { if (!img.complete) img.addEventListener('load', schedule, { once: true }); });
  schedule();
})();
