// Motion below the hero: blocks appear on scroll, chart bars grow, case figures count down.
// Independent of hero.js, so the sections still show if the 3D intro fails.

// Phones: the hero fills the first screen, so on a tall screen there is spare height
// between the copy and the cube band. Half of it goes above the cubes, half between the
// cubes and the button: --cube-lift raises the band (the still in site.css, the live
// scene through window.heroCubeLift in hero.js). Other screens: no lift.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.getElementById('hero-canvas');
  const sub = document.querySelector('.hero-sub');
  if (!hero || !canvas || !sub) return;
  const phone = window.matchMedia('(max-width: 760px)');
  window.heroCubeLift = () => {
    let lift = 0;
    if (phone.matches) {
      const top = canvas.getBoundingClientRect().top;
      const copyEnd = sub.getBoundingClientRect().bottom - top + 28;
      const band = 0.594 * canvas.clientWidth;
      lift = Math.max(0, Math.round((canvas.clientHeight - copyEnd - band) / 2));
    }
    hero.style.setProperty('--cube-lift', lift + 'px');
    return lift;
  };
  window.heroCubeLift();
  new ResizeObserver(() => window.heroCubeLift()).observe(canvas);
})();

// The fixed top bar gets its backing strip once the page is scrolled.
(() => {
  const bar = document.querySelector('.bar');
  if (!bar) return;
  const update = () => bar.classList.toggle('is-stuck', window.scrollY > 24);
  update();
  window.addEventListener('scroll', update, { passive: true });
})();

// Phone menu: the toggle opens the section list as a sheet under the bar; picking a
// section, Escape or the toggle closes it. Wider screens never show the toggle.
(() => {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('menu');
  if (!toggle || !menu) return;
  const set = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { set(false); toggle.focus(); }
  });
  window.matchMedia('(max-width: 1023px)').addEventListener('change', () => set(false));
})();

// Every "write to us" button ([data-contact]) opens one shared choice of Telegram or mail,
// on every screen. The Telegram link is the button's own (or data-tg), with its prefilled
// text; the same text becomes the mail subject. The choice is fixed to the viewport next to
// the button, so no card or section clips it, and it closes on scroll. Without scripts the
// buttons stay plain links. Below 1024px the bar button also waits until the hero button
// leaves the screen, so the first screen carries one call to action.
(() => {
  const triggers = [...document.querySelectorAll('[data-contact]')];
  if (!triggers.length) return;
  const MAIL = 'compbudgetlab@yandex.ru';
  const pop = document.createElement('div');
  pop.className = 'contact-pop';
  pop.id = 'contact-pop';
  pop.hidden = true;
  document.body.append(pop);
  let owner = null;

  const close = (focusBack) => {
    if (!owner) return;
    pop.hidden = true;
    owner.setAttribute('aria-expanded', 'false');
    if (focusBack) owner.focus();
    owner = null;
  };
  const open = (btn) => {
    const tg = btn.getAttribute('data-tg') || btn.href;
    let text = '';
    try { text = new URL(tg).searchParams.get('text') || ''; } catch (e) { /* plain link */ }
    const mail = 'mailto:' + MAIL + (text ? '?subject=' + encodeURIComponent(text) : '');
    // Icons as in the earlier Lovable build (lucide "send" and "mail", ISC licence).
    const ic = (d) => '<span class="cp-ic" aria-hidden="true"><svg viewBox="0 0 24 24">' + d + '</svg></span>';
    const tgIc = ic('<path d="M14.5 21.7a.5.5 0 0 0 .9 0l6.6-19a.5.5 0 0 0-.7-.6l-19 6.5a.5.5 0 0 0 0 .9l7.9 3.2a2 2 0 0 1 1.1 1.1z"/><path d="M21.9 2.1 10.9 13.1"/>');
    const mailIc = ic('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-9 5.7a2 2 0 0 1-2 0L2 7"/>');
    pop.innerHTML = '<a target="_blank" rel="noopener">' + tgIc + '<span class="cp-tx">Написать в&nbsp;Telegram<small>@DimitrovaOlga</small></span></a>' +
      '<a>' + mailIc + '<span class="cp-tx">Написать на&nbsp;почту<small>' + MAIL + '</small></span></a>';
    pop.children[0].href = tg;
    pop.children[1].href = mail;
    pop.hidden = false;
    owner = btn;
    btn.setAttribute('aria-expanded', 'true');
    // Under the button if it fits, otherwise above; as wide as the button, at least 248px.
    const r = btn.getBoundingClientRect();
    const edge = 12;
    const w = Math.min(Math.max(248, r.width), window.innerWidth - 2 * edge);
    let left = r.left;
    if (left + w > window.innerWidth - edge) left = r.right - w;
    left = Math.max(edge, left);
    pop.style.width = w + 'px';
    pop.style.left = left + 'px';
    const h = pop.offsetHeight;
    const below = r.bottom + 10 + h <= window.innerHeight - edge;
    pop.style.top = (below ? r.bottom + 10 : Math.max(edge, r.top - 10 - h)) + 'px';
  };

  triggers.forEach((btn) => {
    btn.setAttribute('role', 'button');
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-controls', 'contact-pop');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const was = owner;
      close(false);
      if (was !== btn) open(btn);
    });
  });
  pop.addEventListener('click', (e) => { if (e.target.closest('a')) close(false); });
  document.addEventListener('click', (e) => {
    if (owner && !e.target.closest('.contact-pop, [data-contact]')) close(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && owner) close(true); });
  window.addEventListener('scroll', () => close(false), { passive: true });
  window.addEventListener('resize', () => close(false));

  const bar = document.querySelector('.bar .btn-small');
  const cta = document.querySelector('.hero-cta');
  if (!bar || !cta || !('IntersectionObserver' in window)) return;
  const narrow = window.matchMedia('(max-width: 1023px)');
  // Assume the hero button is in view at the top, so the bar button does not flash in
  // before the observer's first report.
  let ctaOnScreen = window.scrollY < 100;
  const sync = () => {
    const away = narrow.matches && ctaOnScreen;
    bar.classList.toggle('is-away', away);
    if (away && owner === bar) close(false);
  };
  new IntersectionObserver(([entry]) => { ctaOnScreen = entry.isIntersecting; sync(); }).observe(cta);
  narrow.addEventListener('change', sync);
  sync();
})();

(() => {
  const items = document.querySelectorAll('.reveal, .bars, .drop-head');
  const show = (el) => el.setAttribute('data-visible', 'true');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) {
    items.forEach(show);
    return;
  }

  // Russian plural form for n: forms are "one,few,many" (день, дня, дней).
  const plural = (n, forms) => {
    const [one, few, many] = forms.split(',');
    const d = n % 10, h = n % 100;
    if (d === 1 && h !== 11) return one;
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
    return many;
  };

  // "20 → 13": the "before" figure stays, the "after" one rolls down from it like an
  // odometer. Each digit is a vertical strip 0–9 moved by a fractional amount, so the
  // motion is continuous instead of whole-number jumps. A higher digit turns only while
  // the digits below it pass 9↔0, as on a mechanical counter; a leading digit that
  // reaches 0 folds its width away. The HTML holds the final value, so no-script and
  // reduced-motion readers see the result; screen readers get the final text only.
  const countDown = (el, delaySec) => {
    const target = el.querySelector('[data-from]');
    const gsap = window.gsap;
    if (!target || !gsap) return;
    const from = +target.dataset.from;
    const to = +target.textContent;
    const unit = el.querySelector('[data-forms]');
    const places = String(Math.max(from, to)).length;

    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = target.textContent;
    const odo = document.createElement('span');
    odo.className = 'odo';
    odo.setAttribute('aria-hidden', 'true');
    const cols = [];
    for (let k = places - 1; k >= 0; k--) {
      const col = document.createElement('span');
      col.className = 'odo-col';
      const strip = document.createElement('span');
      strip.className = 'odo-strip';
      strip.textContent = '01234567890';
      col.appendChild(strip);
      odo.appendChild(col);
      cols.push({ col, strip, base: 10 ** k, lead: k > 0 && k === places - 1 });
    }
    target.replaceChildren(label, odo);

    const set = (v) => {
      for (const { col, strip, base, lead } of cols) {
        const below = v % base;
        const turning = below > base - 1 ? below - (base - 1) : 0;
        const pos = base === 1 ? v : Math.floor(v / base) + turning;
        strip.style.transform = `translate3d(0, ${-(pos % 10) * 1.4}em, 0)`;
        if (lead) col.style.width = `${Math.min(pos, 1)}ch`;
      }
      if (unit) unit.textContent = plural(Math.round(v), unit.dataset.forms);
    };
    const state = { v: from };
    set(from);
    gsap.to(state, {
      v: to,
      duration: 1.9,
      delay: delaySec,
      ease: 'power3.out',
      onUpdate: () => set(state.v),
    });
  };

  const io = new IntersectionObserver((entries) => {
    let i = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      const delay = Math.min(i++, 4) * 80;
      el.style.setProperty('--delay', `${delay}ms`);
      show(el);
      io.unobserve(el);
      const num = el.querySelector('.stat-num');
      if (num) countDown(num, (delay + 150) / 1000);
    }
  }, { rootMargin: '0px 0px -8% 0px' });

  items.forEach((el) => io.observe(el));
})();

// Tools gallery on phones and portrait tablets (CSS turns the list into a sideways
// scroll-snap row). Dots under it show which card is in view and jump to a card.
// The cards appear together when the row comes into view: a card waiting off to the
// side would otherwise stay hidden, because the reveal observer never sees it on screen.
(() => {
  const list = document.querySelector('.tools');
  if (!list) return;
  const cards = [...list.children];
  const gallery = window.matchMedia('(max-width: 760px), (max-width: 1023px) and (orientation: portrait)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const dots = document.createElement('div');
  dots.className = 'tools-dots';
  const buttons = cards.map((card, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Инструмент ${i + 1} из ${cards.length}: ${card.querySelector('h3')?.textContent.trim() ?? ''}`);
    b.addEventListener('click', () => {
      list.scrollTo({ left: card.offsetLeft - cards[0].offsetLeft, behavior: still ? 'auto' : 'smooth' });
    });
    dots.appendChild(b);
    return b;
  });
  list.after(dots);

  let current = -1;
  const mark = () => {
    const max = list.scrollWidth - list.clientWidth;
    let i = 0;
    if (max > 0 && list.scrollLeft >= max - 2) i = cards.length - 1;
    else {
      const x = list.scrollLeft + cards[0].offsetLeft;
      let best = Infinity;
      cards.forEach((c, k) => { const d = Math.abs(c.offsetLeft - x); if (d < best) { best = d; i = k; } });
    }
    if (i === current) return;
    current = i;
    buttons.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  };
  let queued = false;
  list.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; mark(); });
  }, { passive: true });
  gallery.addEventListener('change', mark);
  mark();

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (!gallery.matches || !entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      cards.forEach((c, k) => {
        c.style.setProperty('--delay', `${Math.min(k, 2) * 80}ms`);
        c.setAttribute('data-visible', 'true');
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(list);
  }
})();

// "How the work goes" on phones: the steps arrive in their order. Each cube lands, its
// number, title and text follow, then the thread draws down to the next step. Wider
// screens have the Three.js cube fall (steps.js) and are left alone. Without GSAP,
// IntersectionObserver or with reduced motion, the steps simply stay in place.
// GSAP is loaded after this file, so the setup waits for the document to finish parsing.
const stepsArrive = () => {
  const list = document.getElementById('steps');
  const gsap = window.gsap;
  const phone = window.matchMedia('(max-width: 760px)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!list || !gsap || !phone.matches || still || !('IntersectionObserver' in window)) return;

  const steps = [...list.querySelectorAll('.step')];
  const tl = gsap.timeline({
    paused: true,
    defaults: { ease: 'power3.out' },
    onComplete: () => steps.forEach((s) => gsap.set(s.children, { clearProps: 'transform,opacity,visibility' })),
  });
  steps.forEach((step, i) => {
    const at = `s${i}`;
    tl.addLabel(at, i * 0.42);
    tl.from(step.querySelector('.step-cube'), { y: -26, autoAlpha: 0, duration: 0.55 }, at);
    tl.from([...step.children].filter((c) => !c.classList.contains('step-cube')),
      { y: 12, autoAlpha: 0, duration: 0.5, stagger: 0.06 }, `${at}+=0.14`);
    if (i < steps.length - 1) {
      tl.fromTo(step, { '--line-k': 0 }, { '--line-k': 1, duration: 0.4, ease: 'power1.inOut' }, `${at}+=0.22`);
    }
  });

  const go = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    go.disconnect();
    tl.play();
  }, { rootMargin: '0px 0px -12% 0px' });
  go.observe(list);
  // Growing past phone width mid-way: jump to the settled picture.
  phone.addEventListener('change', () => { if (!phone.matches) { go.disconnect(); tl.progress(1); } });
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', stepsArrive);
else stepsArrive();
