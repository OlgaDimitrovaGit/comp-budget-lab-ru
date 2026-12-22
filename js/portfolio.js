// Portfolio page: load the live hero cubes once the text and the portrait are in.
// Phones and reduced motion keep the still cubes (portfolio.css), so they never download Three.js.
const live = matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');
const showStills = () => document.documentElement.classList.add('stills');

function load() {
  import('./portfolio-cubes.js?v=1').catch(showStills);
}
if (live.matches) {
  if (document.readyState === 'complete') load(); else addEventListener('load', load, { once: true });
}

// Wide screens: the bar stays on top. It is see-through at the very top, where the hero cubes fly behind it.
const atTop = () => document.documentElement.classList.toggle('at-top', scrollY < 4);
addEventListener('scroll', atTop, { passive: true });
atTop();

// The address stays clean, so a copied link always opens the top of the page:
// "Tools" scrolls without adding #tools, and links already sent with a section tail lose it on arrival.
if (location.hash === '#tools' || location.hash === '#contact') {
  history.replaceState(null, '', location.pathname + location.search);
  scrollTo({ top: 0, behavior: 'instant' });
}
const tools = document.getElementById('tools');
tools.tabIndex = -1;
for (const link of document.querySelectorAll('a[href="#tools"]')) {
  link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    tools.scrollIntoView();
    tools.focus({ preventScroll: true }); // Tab goes on from the tools, as after a plain link.
  });
}

// Phones: a card shows the question, the rest opens on "Details". Wide screens show everything.
// Without this script the cards stay fully open.
document.documentElement.classList.add('folds');
for (const button of document.querySelectorAll('.more')) {
  button.addEventListener('click', () => {
    const open = button.closest('.card').classList.toggle('open');
    button.setAttribute('aria-expanded', String(open));
  });
}

// "Get in touch" buttons ([data-contact]) open one shared choice: phone, Telegram or mail.
// The box is fixed to the viewport next to the button and closes on scroll.
// Without this script the buttons stay plain links to the contacts section.
const icon = (d) => `<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">${d}</svg></span>`;
const pop = document.createElement('div');
pop.className = 'contact-pop';
pop.id = 'contact-pop';
pop.hidden = true;
// Icons: lucide "phone", "send" and "mail", ISC licence.
pop.innerHTML = `
<a href="tel:+79130677998">${icon('<path d="M13.8 16.6a1 1 0 0 0 1.2-.3l.4-.5a2 2 0 0 1 1.6-.8h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.5.4a1 1 0 0 0-.3 1.2 14 14 0 0 0 6.4 6.4"/>')}<span>Позвонить<small>+7&nbsp;913&nbsp;067-79-98</small></span></a>
<a href="https://t.me/DimitrovaOlga" target="_blank" rel="noopener">${icon('<path d="M14.5 21.7a.5.5 0 0 0 .9 0l6.6-19a.5.5 0 0 0-.7-.6l-19 6.5a.5.5 0 0 0 0 .9l7.9 3.2a2 2 0 0 1 1.1 1.1z"/><path d="M21.9 2.1 10.9 13.1"/>')}<span>Написать в&nbsp;Telegram<small>@DimitrovaOlga</small></span></a>
<a href="mailto:dovdov1984@gmail.com">${icon('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-9 5.7a2 2 0 0 1-2 0L2 7"/>')}<span>Написать на&nbsp;почту<small>dovdov1984@gmail.com</small></span></a>`;
document.body.append(pop);
let owner = null;

function close(focusBack) {
  if (!owner) return;
  // A hidden box must not swallow the focus: it goes back to the button.
  const back = focusBack || pop.contains(document.activeElement);
  pop.hidden = true;
  owner.setAttribute('aria-expanded', 'false');
  if (back) owner.focus({ preventScroll: true });
  owner = null;
}
function open(button) {
  owner = button;
  button.setAttribute('aria-expanded', 'true');
  pop.hidden = false;
  // Under the button if it fits, otherwise above; as wide as the button, at least 264px.
  const edge = 12, gap = 10, r = button.getBoundingClientRect();
  const width = Math.min(Math.max(264, r.width), innerWidth - 2 * edge);
  const left = r.left + width > innerWidth - edge ? r.right - width : r.left;
  pop.style.width = `${width}px`;
  pop.style.left = `${Math.max(edge, left)}px`;
  const height = pop.offsetHeight;
  const below = r.bottom + gap + height <= innerHeight - edge;
  pop.style.top = `${below ? r.bottom + gap : Math.max(edge, r.top - gap - height)}px`;
}
for (const button of document.querySelectorAll('[data-contact]')) {
  button.setAttribute('role', 'button');
  button.setAttribute('aria-haspopup', 'true');
  button.setAttribute('aria-controls', pop.id);
  button.setAttribute('aria-expanded', 'false');
  button.addEventListener('click', (e) => {
    e.preventDefault();
    const again = owner === button;
    close(false);
    if (again) return;
    open(button);
    // Opened from the keyboard: go straight to the first choice.
    if (e.detail === 0) pop.querySelector('a').focus({ preventScroll: true });
  });
  button.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); button.click(); }
  });
}
pop.addEventListener('click', (e) => { if (e.target.closest('a')) close(false); });
pop.addEventListener('keydown', (e) => {
  // The box is the last thing in the page: Tab past its ends goes on from the button, not out of the page.
  const links = pop.querySelectorAll('a');
  if (e.key !== 'Tab' || e.target !== links[e.shiftKey ? 0 : links.length - 1]) return;
  if (e.shiftKey) e.preventDefault();
  close(true);
});
pop.addEventListener('focusout', (e) => { if (e.relatedTarget && !pop.contains(e.relatedTarget)) close(false); });
document.addEventListener('click', (e) => {
  if (owner && !e.target.closest('.contact-pop, [data-contact]')) close(false);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(true); });
addEventListener('scroll', () => close(false), { passive: true });
addEventListener('resize', () => close(false));

// The contacts are reachable from the bar now, so the computer layout may hide the section at the bottom.
document.documentElement.classList.add('pop-ready');
