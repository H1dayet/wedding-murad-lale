const C = CONFIG;
const T = C.text;
const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const start = new Date(C.date);
const [y, mo, dd] = new Intl.DateTimeFormat('en-CA', { timeZone: C.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
  .format(start).split('-').map(Number);
const dow = new Date(Date.UTC(y, mo - 1, dd)).getUTCDay();
const dateDots = `${pad(dd)} · ${pad(mo)} · ${y}`;

// ponytail: Azerbaijani names hardcoded, many browsers ship Intl without 'az'
const WEEKDAYS = ['bazar', 'bazar ertəsi', 'çərşənbə axşamı', 'çərşənbə', 'cümə axşamı', 'cümə', 'şənbə'];
const WD = ['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const UNIT = { d: 'gün', h: 'saat', m: 'dəqiqə', s: 'saniyə' };   // Azerbaijani nouns don't change after numbers

// ---- Fill the invitation (textContent only, never innerHTML with user data) ----
const [groom, bride] = C.names;
const weekday = WEEKDAYS[dow];
const vals = {
  ...T, groom, bride,
  initials: `${groom[0]}&${bride[0]}`,
  dateDots,
  dateLong: `${weekday[0].toLocaleUpperCase('az') + weekday.slice(1)}, ${dd} ${MONTHS[mo - 1]} ${y}`,
  monthYear: `${MONTHS[mo - 1]} ${y}`,
};
document.title = T.pageTitle;
document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = vals[el.dataset.t] ?? ''; });
$('#map').title = T.mapTitle;

// personal link: ?to=Name replaces "Qonaq"
const to = new URLSearchParams(location.search).get('to');
if (to) $('#guest').textContent = to.slice(0, 60);

// Program timeline
T.program.forEach(({ time, title, who }) => {
  const li = document.createElement('li');
  const t = document.createElement('time');
  t.textContent = time;
  const box = document.createElement('div');
  for (const [cls, val] of [['t-title', title], ['t-who', who]]) {
    if (!val) continue;
    const p = document.createElement('p');
    p.className = cls;
    p.textContent = val;
    box.append(p);
  }
  li.append(t, box);
  $('#timeline').append(li);
});

// Venue
T.events.forEach((ev) => {
  const box = document.createElement('div');
  box.className = 'event';
  for (const [cls, val] of [['e-title', ev.title], ['e-time', ev.time], ['e-place', ev.place], ['e-addr', ev.address]]) {
    if (!val) continue;
    const el = document.createElement('p');
    el.className = cls;
    el.textContent = val;
    box.append(el);
  }
  $('#events').append(box);
});
$('#map').src = `https://maps.google.com/maps?q=${encodeURIComponent(C.mapQuery)}&z=15&hl=az&output=embed`;
$('#directions').href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(C.mapQuery)}`;

// Calendar (month of the wedding, Monday first)
const firstDow = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7;
const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
const cells = WD.map((d) => `<span class="wd">${d}</span>`);
for (let i = 0; i < firstDow; i++) cells.push('<span></span>');
for (let d = 1; d <= daysInMonth; d++) {
  cells.push(d === dd
    ? `<span class="the-day">${d}<svg viewBox="0 0 60 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M44 9C33 2 12 6 7 24c-4 16 8 30 25 29 17-1 25-14 22-29-2-9-10-14-20-14"/></svg></span>`
    : `<span>${d}</span>`);
}
$('#cal').innerHTML = cells.join('');

// ---- Opening: the video plays the shell opening; its last frame (ivory light) fades into the invitation ----
const gate = $('#gate');
const video = $('#coverVideo');
const audio = $('#audio');
const musicBtn = $('#music');
let revealed = false;
function reveal() {
  if (revealed) return;
  revealed = true;
  window.scrollTo(0, 0);
  document.body.classList.add('revealing', 'revealed');
  gate.classList.add('gone');
  setTimeout(() => { gate.remove(); document.body.classList.remove('locked'); }, 1400);
}
function openInvite() {
  if (gate.classList.contains('open')) return;
  gate.classList.add('open');
  if (rm) return reveal();
  video.addEventListener('ended', reveal);
  video.play().catch(reveal);                     // can't play (data saver, old phone): straight to the invitation
  setTimeout(reveal, 9000);                        // safety net if 'ended' never comes (stalled network)
  if (C.music) {   // the tap is the user gesture browsers require for audio
    audio.src = C.music;
    audio.volume = 0.7;
    musicBtn.hidden = false;
    audio.play().catch(() => {});
  }
}
$('#open').addEventListener('click', openInvite);
video.addEventListener('click', openInvite);
musicBtn.addEventListener('click', () => (audio.paused ? audio.play() : audio.pause()));
audio.addEventListener('play', () => { musicBtn.classList.add('playing'); musicBtn.ariaLabel = T.musicOff; });
audio.addEventListener('pause', () => { musicBtn.classList.remove('playing'); musicBtn.ariaLabel = T.musicOn; });

// ---- Petals ----
// ponytail: 14 CSS-animated imgs; canvas only if you want hundreds
const petals = $('.petals');
for (let i = 0; i < 14; i++) {
  const p = document.createElement('img');
  p.src = `assets/petal-${1 + (i % 6)}.webp`;
  p.alt = '';
  const size = 14 + Math.random() * 14;
  Object.assign(p.style, {
    left: `${Math.random() * 100}%`,
    width: `${size}px`,
    animationDuration: `${10 + Math.random() * 9}s`,
    animationDelay: `${-Math.random() * 18}s`,
  });
  p.style.setProperty('--x', `${(Math.random() - 0.5) * 220}px`);
  petals.append(p);
}

// ---- Countdown ----
let timer;
function set(id, v) {
  const el = $(id);
  el.nextElementSibling.textContent = UNIT[id[1]];
  if (el.textContent === String(v)) return;
  el.textContent = v;
  if (!rm) el.animate([{ transform: 'translateY(-55%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' });
}
function tick() {
  const ms = start - Date.now();
  if (ms <= 0) {
    const p = document.createElement('p');
    p.className = 'verse';
    p.style.margin = '0 auto';
    p.textContent = T.married;
    $('#timer').replaceWith(p);
    return clearInterval(timer);
  }
  set('#d', Math.floor(ms / 864e5));
  set('#h', pad(Math.floor(ms / 36e5) % 24));
  set('#m', pad(Math.floor(ms / 6e4) % 60));
  set('#s', pad(Math.floor(ms / 1e3) % 60));
}
tick();
timer = setInterval(tick, 1000);
