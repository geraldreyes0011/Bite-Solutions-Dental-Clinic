const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const WHATSAPP = '639245433773';
const MESSENGER = 'https://m.me/BiteSolutions';
const CLOSED_DAYS = [0, 3]; // Sunday, Wednesday

// Today's date in Cebu as YYYY-MM-DD, whatever the visitor's own time zone
const manilaToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
const dayOf = iso => new Date(iso + 'T00:00:00Z').getUTCDay();

$('#year').textContent = manilaToday().slice(0, 4);
$(`.hours [data-day="${dayOf(manilaToday())}"]`).classList.add('today');

/* Mobile menu */
const menuBtn = $('.menu-btn'), nav = $('#nav');
const setMenu = open => {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
};
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => e.target.closest('a') && setMenu(false));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});

/* Mark the current section in the menu */
const links = $$('#nav a:not(.btn)');
const spy = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  links.forEach(a => a.hash === '#' + en.target.id
    ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}), { rootMargin: '-40% 0px -55%' });
$$('main > section').forEach(s => spy.observe(s));

/* Services: on wide screens one item stays open so the photo panel is never empty */
const wide = matchMedia('(min-width: 861px)');
$$('.svc-list summary').forEach(s => s.addEventListener('click', e => {
  const d = s.parentElement;
  if (wide.matches && d.open) return e.preventDefault();
  if (!d.open) $$('.svc-list details[open]').forEach(o => { if (o !== d) o.open = false; });
}));

/* Before and after */
const compare = $('#compare'), range = $('input', compare);
const setPos = v => compare.style.setProperty('--pos', v + '%');
range.addEventListener('input', () => setPos(range.value));
$$('.cases button').forEach(b => b.addEventListener('click', () => {
  $$('.cases button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const c = b.dataset.case;
  for (const side of ['before', 'after']) {
    const img = $('.' + side, compare);
    img.src = `assets/img/${c}-${side}.webp`;
    img.alt = `Teeth ${side} ${c}`;
  }
  $('#case-note').textContent = b.dataset.note;
  range.value = 50; setPos(50);
}));

/* Gallery lightbox */
const box = $('#lightbox'), shots = $$('.grid a');
let at = 0;
const show = i => {
  at = (i + shots.length) % shots.length;
  const alt = $('img', shots[at]).alt;
  $('img', box).src = shots[at].href;
  $('img', box).alt = alt;
  $('figcaption', box).textContent = alt;
  $('#lb-count').textContent = `${at + 1} of ${shots.length}`;
};
shots.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); show(i); box.showModal(); }));
box.addEventListener('click', e => {
  if (e.target === box || e.target.closest('[data-close]')) return box.close();
  const go = e.target.closest('[data-go]');
  if (go) show(at + Number(go.dataset.go));
});
box.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') show(at + 1);
  if (e.key === 'ArrowLeft') show(at - 1);
});

/* Appointment request: builds a message and hands it to WhatsApp or Messenger.
   Nothing is stored or sent by this website. */
const form = $('#book'), status = $('#status');
form.date.min = manilaToday();

const checks = {
  name: v => v.trim().length > 1 ? '' : 'Please enter your name.',
  phone: v => {
    const digits = v.replace(/\D/g, '');
    return /^[\d\s()+.-]+$/.test(v.trim()) && digits.length >= 7 && digits.length <= 15
      ? '' : 'Please enter a phone number we can reach you on.';
  },
  service: v => v ? '' : 'Please choose what you need.',
  date: v => {
    if (!v) return 'Please choose a date.';
    if (v < manilaToday()) return 'Please choose today or a later date.';
    return CLOSED_DAYS.includes(dayOf(v)) ? 'We\'re closed on Wednesdays and Sundays. Please choose another day.' : '';
  }
};
const validate = key => {
  const el = form.elements[key], msg = checks[key](el.value);
  $('#e-' + key).textContent = msg;
  el.setAttribute('aria-invalid', !!msg);
  el.setAttribute('aria-describedby', 'e-' + key);
  return !msg;
};
Object.keys(checks).forEach(k => form.elements[k].addEventListener('change', () => validate(k)));

form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = Object.keys(checks).filter(k => !validate(k));
  if (bad.length) { status.hidden = true; form.elements[bad[0]].focus(); return; }

  const f = form.elements;
  const date = new Date(f.date.value + 'T00:00:00Z').toLocaleDateString('en-PH',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  const text = [
    'Hello Bite Solutions, I would like to request an appointment.', '',
    `Name: ${f.name.value.trim()}`,
    `Phone: ${f.phone.value.trim()}`,
    `For: ${f.service.value}`,
    `Preferred date: ${date}, ${f.time.value.toLowerCase()}`,
    f.message.value.trim() ? `Notes: ${f.message.value.trim()}` : ''
  ].join('\n').trim();

  const viaMessenger = e.submitter?.value === 'messenger';
  const url = viaMessenger ? MESSENGER : `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  let copied = false;
  if (viaMessenger) {
    try { await navigator.clipboard.writeText(text); copied = true; } catch { /* shown below to copy by hand */ }
  }
  window.open(url, '_blank', 'noopener');

  const p = document.createElement('p'), a = document.createElement('a'), pre = document.createElement('pre');
  p.textContent = viaMessenger
    ? (copied ? 'Your message is copied. Paste it into Messenger and press send. ' : 'Copy the message below, paste it into Messenger and press send. ')
    : 'Your message is ready in WhatsApp. Press send there to reach the clinic. ';
  a.href = url; a.target = '_blank'; a.rel = 'noopener';
  a.textContent = `Open ${viaMessenger ? 'Messenger' : 'WhatsApp'} again`;
  p.append(a); pre.textContent = text;
  status.replaceChildren(p, pre);
  status.hidden = false;
});
