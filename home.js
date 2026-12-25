/* ============================================================
   home.js – the console home screen on index.html.
   Pick a game with the mouse, arrow keys, a swipe or a gamepad; it also moves on by itself until you do.
   Per-game text, colour and effect come from CONFIG.look in shared.js. Load after shared.js.
   ============================================================ */
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const look = id => ({ text: '', color: '#ff5c9d', fx: 'petals', ...(CONFIG.look?.[id]) });
const ids = CONFIG.games, hero = $('games'), row = $('tiles'), bg = $('bg');
const state = ids.map(id => ({ id, name: CONFIG.names?.[id] || look(id).soon || 'Game', soon: !!look(id).soon, shots: [], next: 0 }));
let sel = -1, auto = !calm;
const back = () => document.documentElement.classList.contains('arrive');   // came from another page of this site: skip the intro

/* ---------- tiles ---------- */
const PETALS = '<svg class="mystery" viewBox="0 0 64 64" aria-hidden="true">' + [0, 90, 180, 270].map(r => `<path transform="rotate(${r} 32 32)" d="M29 29H16A13 13 0 0 1 3 16A13 13 0 0 1 16 3A13 13 0 0 1 29 16Z"/>`).join('') + '</svg>';
row.innerHTML = state.map((g, i) => `<button class="tile" type="button" data-i="${i}" aria-pressed="false" style="--c:${esc(look(g.id).color)};--n:${i}">
  <span class="pic"><i class="halo"></i>${g.soon ? PETALS : ''}<img alt="" hidden></span><span class="cap">${esc(g.name)}</span><i class="time"></i></button>`).join('');
const tiles = [...row.children];
const center = el => { const a = el.getBoundingClientRect(), b = hero.getBoundingClientRect(); return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2]; };

/* ---------- backdrop: the new game's screenshot opens as a circle from its tile ---------- */
let bgTicket = 0;
function backdrop(g, x, y, first) {
  const url = g.shots[g.next % g.shots.length];
  if (!url && !g.soon) return;
  g.next++;
  const ticket = ++bgTicket, img = new Image();
  img.alt = '';
  const open = () => {
    if (ticket !== bgTicket) return;                 // another game was picked meanwhile
    const l = document.createElement('div');
    l.className = 'layer';
    if (url) l.append(img); else l.innerHTML = PETALS;
    bg.append(l);
    const old = [...bg.children].slice(0, -1);
    old.forEach(o => o.getAnimations({ subtree: true }).forEach(a => a.pause()));
    const done = () => old.forEach(o => o.remove());
    if (calm || (first && back())) return done();
    const r = Math.hypot(hero.clientWidth, hero.clientHeight), b = bg.getBoundingClientRect(), h = hero.getBoundingClientRect();
    const at = `${x - (b.left - h.left)}px ${y - (b.top - h.top)}px`;
    l.animate([{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${r * 1.1}px at ${at})` }], { duration: first ? 1500 : 950, easing: 'cubic-bezier(.6,0,.2,1)' }).finished.then(done, done);
  };
  if (!url) return open();
  img.onload = () => img.decode().then(open, open);   // decoded up front, so opening it doesn't drop a frame
  img.src = url;
}

/* ---------- select a game ---------- */
function letters(name) {                             // every letter flips up on its own; words never break
  let n = 0;
  return name.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="ch" style="--i:${n++}">${esc(c)}</span>`).join('')}</span>`).join(' ');
}
function numbers(g) {
  $('play').hidden = $('stat').hidden = g.soon;
  const html = g.soon ? `<span><b>${esc(look(g.id).soon)}</b></span>` : g.visits == null ? '<span>Loading live numbers…</span>'
    : `<span><i class="live"></i><b>${nf.format(g.playing)}</b> online</span><span><b>${fmt(g.visits)}</b> visits</span><span><b>${nf.format(g.favoritedCount)}</b> favorites</span>`;
  if ($('meta').dataset.now !== html) { $('meta').dataset.now = html; $('meta').innerHTML = html; }
}
function select(i, user, force) {
  i = (i + state.length) % state.length;
  if (user) auto = false;
  hero.classList.toggle('auto', auto && state.length > 1);
  if (i === sel && !force) return;
  const first = sel < 0, g = state[i], k = look(g.id);
  sel = i;
  const was = first || calm ? null : tiles.map(t => [t.offsetLeft, t.firstElementChild.offsetWidth]);
  tiles.forEach((t, n) => { t.classList.toggle('on', n === i); t.setAttribute('aria-pressed', n === i); });
  document.documentElement.style.setProperty('--acc', k.color);
  $('name').setAttribute('aria-label', g.name);
  $('name').innerHTML = `<span aria-hidden="true">${letters(g.name)}</span>`;
  $('text').textContent = k.text;
  $('play').href = 'https://www.roblox.com/games/' + encodeURIComponent(g.id);
  $('stat').href = 'stats?id=' + encodeURIComponent(g.id);
  numbers(g);
  if (!first) document.documentElement.classList.remove('arrive');
  const parts = calm || first ? [] : [...$('detail').querySelectorAll('.in')];
  parts.forEach(el => { el.style.animation = 'none'; });
  const [x, y] = center(tiles[i]);                   // also makes the browser notice the line above, so the animations restart
  parts.forEach(el => { el.style.animation = ''; });
  if (was) {                                         // the row jumps to its new layout and only slides / scales there, instead of a new layout every frame
    const now = tiles.map(t => [t.offsetLeft, t.firstElementChild.offsetWidth]), how = { duration: 520, easing: 'cubic-bezier(.3,1.4,.4,1)' };
    tiles.forEach((t, n) => {
      if (was[n][0] !== now[n][0]) t.animate([{ translate: was[n][0] - now[n][0] + 'px 0' }, { translate: '0 0' }], how);
      if (was[n][1] !== now[n][1]) t.firstElementChild.animate([{ scale: was[n][1] / now[n][1], transformOrigin: '0 100%' }, { scale: 1, transformOrigin: '0 100%' }], how);
    });
  }
  backdrop(g, x, y, first);
  fx.set(k.fx, x, y, first, k.color);
  try { sessionStorage.setItem('sel', i); } catch (e) {}
  if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tiles[i].offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
  if (k.fx === 'bricks' && !first && !calm)          // the punch
    $('stage').animate([0, -9, 8, -6, 4, -2, 0].map((d, n) => ({ transform: `translate(${d}px,${n % 2 ? d / 2 : -d / 2}px)` })), { duration: 420, delay: 120 });
}

/* ---------- particles: embers, bricks, snow, petals ----------
   One canvas. Each particle is a small picture drawn once and then only moved, the canvas has a capped resolution,
   and if frames still come late there are fewer particles. Paused when not visible. */
const fx = (() => {
  const c = $('fx'), ctx = c.getContext('2d'), R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const LEVELS = [[1, 1], [.6, .8], [.35, .65]];     // [how many, resolution]
  let W = 0, H = 0, D = 1, kind = '', list = [], rings = [], raf = 0, last = 0, seen = true, mx = -1e4, my = -1e4, level = 0, late = 0, bx = 0, by = 0, tbx = 0, tby = 0;
  const KINDS = {                                    // ext = half size of the picture, in units of the particle's size s
    embers: { n: 34, ext: 3.2, big: 4.2, make: () => ({ x: R(0, W), y: H + R(0, H), vx: R(-.2, .5), vy: R(-2.4, -.8), s: R(1.4, 4.2), c: pick(['#ffd24a', '#ff8a2b', '#ff5420']) }),
      art: g => { g.globalAlpha = .28; dot(g, 3.2); g.globalAlpha = 1; dot(g, 1); } },
    bricks: { n: 12, ext: 1, big: 21, make: () => ({ x: R(0, W), y: -R(20, H), vx: R(-.4, .4), vy: R(.9, 2.2), s: R(9, 21), c: pick(['#e0202f', '#c3122a', '#ff4a4a']) }),
      art: g => { g.fillRect(-.95, -.5, 1.9, 1); g.fillRect(-.65, -.74, .46, .26); g.fillRect(.19, -.74, .46, .26); g.fillStyle = '#0004'; g.fillRect(-.95, .22, 1.9, .28); g.fillStyle = '#fff5'; g.fillRect(-.95, -.5, 1.9, .13); } },
    snow: { n: 44, ext: 1, big: 4.4, make: () => ({ x: R(0, W), y: -R(0, H), vx: R(-.3, .3), vy: R(.5, 1.6), s: R(1.3, 4.4), c: '#fff' }), art: g => dot(g, 1) },
    petals: { n: 22, ext: 1, big: 12, make: () => ({ x: R(0, W), y: -R(0, H), vx: R(-.3, .3), vy: R(.5, 1.2), s: R(6, 12), c: pick(['#ffb3d1', '#ff8fbd', '#ff5c9d']) }),
      art: g => { g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(1, -.5, .5, .7, 0, 1); g.bezierCurveTo(-.5, .7, -1, -.5, 0, -1); g.fill(); } }
  };
  function dot(g, r) { g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.fill(); }
  const pics = {};
  function pic(k, color) {
    return pics[k + color] ??= (() => {
      const K = KINDS[k], unit = K.big * 1.5, el = document.createElement('canvas');
      el.width = el.height = Math.ceil(K.ext * unit * 2) + 2;
      const g = el.getContext('2d');
      g.translate(el.width / 2, el.width / 2); g.scale(unit, unit); g.fillStyle = color;
      K.art(g);
      return { el, unit, half: el.width / 2 };
    })();
  }
  const make = k => { const p = { k, ph: R(0, 6.28), r: R(0, 6.28), vr: R(-.03, .03), a: 1, ...KINDS[k].make() }; p.pic = pic(k, p.c); return p; };
  function size() {
    W = hero.clientWidth; H = hero.clientHeight;
    D = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (W * H))) * LEVELS[level][1];
    c.width = Math.round(W * D); c.height = Math.round(H * D);
  }
  function frame(now) {
    raf = 0;
    if (!seen || document.hidden) return;
    const gap = last ? now - last : 16.7, k = Math.min(3, gap / 16.7), t = now / 1000;
    last = now;
    late = Math.max(0, late + (gap > 25 ? 1 : -.5));
    if (late > 40 && level < 2) { level++; late = 0; size(); const keep = LEVELS[level][0] / LEVELS[level - 1][0]; list = list.filter(p => p.burst || Math.random() < keep); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (p.burst) { p.vy += .16 * k; p.vx *= .985; p.a -= .018 * k; } else if (p.k !== kind) p.a -= .04 * k;   // old effect fades out
      p.x += (p.vx + (p.k === 'bricks' || p.burst ? 0 : Math.sin(t * 1.2 + p.ph) * .5)) * k; p.y += p.vy * k; p.r += p.vr * k;
      const dx = p.x - mx, dy = p.y - my, q = dx * dx + dy * dy;
      if (q < 16900) { const l = Math.sqrt(q) || 1, f = (1 - l / 130) * 3.4 * k; p.x += dx / l * f; p.y += dy / l * f; }   // dodge the cursor
      if (p.a <= 0) { list[i] = list[list.length - 1]; list.pop(); continue; }
      if (!p.burst && (p.vy < 0 ? p.y < -30 : p.y > H + 30)) { p.x = R(0, W); p.y = p.vy < 0 ? H + 20 : -20; }
      if (p.y < -30 || p.y > H + 30) continue;       // waiting outside the picture
      const z = p.s * D / p.pic.unit, sx = p.k === 'petals' ? z * Math.max(.15, Math.abs(Math.cos(t * 2 + p.ph))) : z, cos = Math.cos(p.r), sin = Math.sin(p.r);
      ctx.globalAlpha = Math.min(1, p.a) * .9 * (p.k === 'embers' ? .55 + .45 * Math.sin(t * 9 + p.ph) : 1);
      ctx.setTransform(cos * sx, sin * sx, -sin * z, cos * z, p.x * D, p.y * D);
      ctx.drawImage(p.pic.el, -p.pic.half, -p.pic.half);
    }
    ctx.setTransform(D, 0, 0, D, 0, 0);
    rings = rings.filter(o => {                      // the wave that spreads from a picked tile
      o.t += gap / 1000;
      if (o.t >= 1) return false;
      const e = o.t * o.t * (3 - 2 * o.t);
      ctx.globalAlpha = .9 * (1 - e); ctx.strokeStyle = o.c; ctx.lineWidth = 3 + e * 14;
      ctx.beginPath(); ctx.arc(o.x, o.y, 1 + e * W, 0, 6.29); ctx.stroke();
      return true;
    });
    if (Math.abs(tbx - bx) + Math.abs(tby - by) > .1) { bx += (tbx - bx) * .08 * k; by += (tby - by) * .08 * k; bg.style.translate = `${bx.toFixed(1)}px ${by.toFixed(1)}px`; }   // backdrop drifts against the mouse
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && !calm) { last = 0; raf = requestAnimationFrame(frame); } };
  function burst(x, y, n) {
    for (let i = 0; i < n * LEVELS[level][0] && list.length < 90; i++) { const a = R(-Math.PI, 0), s = R(3, 11); list.push({ ...make(kind), x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, vr: R(-.2, .2), burst: 1, a: 1.2 }); }
    start();
  }
  if (!calm) {
    size();
    addEventListener('resize', size);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; hero.classList.toggle('away', !seen); if (seen) start(); }).observe(hero);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    const mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
    hero.addEventListener('pointermove', e => {
      mx = e.pageX; my = e.pageY;                    // the hero starts at the top left corner of the page
      if (mouse) { tbx = (.5 - e.clientX / innerWidth) * 34; tby = (.5 - e.clientY / innerHeight) * 22; }
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { mx = my = -1e4; });
    hero.addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) burst(e.pageX, e.pageY, 16); });
  }
  return { set(k, x, y, first, color) {
    if (calm) return;
    kind = KINDS[k] ? k : 'petals';
    const fill = () => { const n = Math.round(KINDS[kind].n * Math.min(1, .45 + W / 2200) * LEVELS[level][0]); for (let i = 0; i < n; i++) list.push(make(kind)); start(); };
    if (first) return void setTimeout(fill, back() ? 1100 : 600);    // let the page itself appear first
    fill();
    rings.push({ x, y, t: 0, c: color });
    burst(x, y, 16);
  } };
})();

/* ---------- input ---------- */
row.addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) select(+t.dataset.i, true); });
row.addEventListener('animationend', e => { if (e.animationName === 'time' && auto) select(sel + 1); });   // the timer bar ran out
addEventListener('keydown', e => {
  if (e.target.closest?.('input') || e.ctrlKey || e.metaKey || e.altKey || scrollY > hero.clientHeight / 2) return;
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (d) { e.preventDefault(); select(sel + d, true); if (document.activeElement?.closest('.tile')) tiles[sel].focus(); }
});
let tx = 0, ty = 0;
$('stage').addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
$('stage').addEventListener('touchend', e => {
  if (e.target.closest('#tiles')) return;
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) select(sel + (dx < 0 ? 1 : -1), true);
}, { passive: true });
let padHeld = true, padOn = false;                   // gamepad: d-pad or left stick to browse, A for statistics
addEventListener('gamepadconnected', () => { if (padOn) return; padOn = true; $('hint').textContent = 'D-pad to browse, A for statistics'; requestAnimationFrame(pad); });
function pad() {
  const p = [...navigator.getGamepads()].find(Boolean);
  if (!p) { padOn = false; return; }
  const x = p.axes[0] || 0, d = p.buttons[15]?.pressed || x > .6 ? 1 : p.buttons[14]?.pressed || x < -.6 ? -1 : 0, a = p.buttons[0]?.pressed;
  if (!padHeld && d) select(sel + d, true);
  if (!padHeld && a) $('stat').click();
  padHeld = !!(d || a);
  requestAnimationFrame(pad);
}

/* the icon that flies to the statistics page needs its picture there at once */
$('stat').addEventListener('click', () => { try { sessionStorage.setItem('icon_' + state[sel].id, state[sel].icon || ''); } catch (e) {} });

/* ---------- studio numbers, milestones, quick DevEx ---------- */
const shown = {};
function count(el, to, f) {
  const from = shown[el.id] ?? 0;
  shown[el.id] = to;
  if (calm || from === to) { el.textContent = f(to); return; }
  const t0 = performance.now();
  (function step(t) { const p = Math.min(1, Math.max(0, t - t0) / 1600); el.textContent = f(from + (to - from) * (1 - (1 - p) ** 4)); if (p < 1 && shown[el.id] === to) requestAnimationFrame(step); })(t0);
}
let inView = false, totals = null;
const paint = () => { if (!totals || !inView) return; count($('tVisits'), totals[0], n => nf.format(Math.round(n))); count($('tOnline'), totals[1], n => nf.format(Math.round(n))); count($('tGames'), totals[2], n => nf.format(Math.round(n))); };
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { inView = true; o.disconnect(); paint(); } }, { threshold: .3 }).observe($('studio'));
new IntersectionObserver(([e]) => { $('studio').classList.toggle('away', !e.isIntersecting); }).observe($('studio'));

const GOALS = [1e3, 5e3, 1e4, 5e4, 1e5, 5e5, 1e6, 5e6, 1e7, 5e7, 1e8, 1e9];
const short = n => n >= 1e9 ? n / 1e9 + 'B' : n >= 1e6 ? n / 1e6 + 'M' : n / 1e3 + 'K';
function milestones(games) {
  $('miles').innerHTML = games.map(g => {
    const goal = GOALS.find(x => x > g.visits) || g.visits, pct = Math.floor(g.visits / goal * 1000) / 10;
    const day = new Date(g.created).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    return `<a class="mile" href="stats?id=${encodeURIComponent(g.inputId)}" style="--c:${esc(look(g.inputId).color)};--p:${pct}%">
      ${g.icon ? `<img src="${esc(g.icon)}" alt="" loading="lazy">` : '<span></span>'}<div><h3>${esc(g.name)}</h3><p>${nf.format(g.visits)} of ${short(goal)} visits, launched ${day}</p><div class="track"><i></i></div></div><b>${pct}%</b></a>`;
  }).join('');
}
const rbxIn = $('rbx'), usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const devex = () => { const n = Number(rbxIn.value.replace(/[^\d.]/g, '')); $('usd').textContent = usd.format((n || 0) * CONFIG.robuxUsd); };
rbxIn.addEventListener('input', devex);
devex();

/* ---------- live data; what was shown last is kept for this visit, so coming back from another page is instant ---------- */
let drawn = '', lastGames = null;
function merge(games) {
  lastGames = games;
  for (const g of games) {
    const i = ids.indexOf(g.inputId), s = state[i], released = s.soon;
    if (!s) continue;
    Object.assign(s, { playing: g.playing, visits: g.visits, favoritedCount: g.favoritedCount, universe: String(g.id), name: g.name, soon: false });
    if (released) { tiles[i].querySelector('.mystery')?.remove(); tiles[i].querySelector('.cap').textContent = g.name; if (i === sel) select(i, false, true); }
    if (g.icon && g.icon !== s.icon) { s.icon = g.icon; const im = tiles[i].querySelector('img'); im.onload = () => { im.hidden = false; }; im.src = g.icon; }
  }
  totals = [games.reduce((a, g) => a + g.visits, 0), games.reduce((a, g) => a + g.playing, 0), games.length];
  paint();
  const key = games.map(g => g.visits).join();
  if (key !== drawn) { drawn = key; milestones(games); }
}
function keep() {
  const games = lastGames.map(({ id, inputId, name, playing, visits, favoritedCount, created, icon }) => ({ id, inputId, name, playing, visits, favoritedCount, created, icon }));
  try { sessionStorage.setItem('home', JSON.stringify({ games, shots: Object.fromEntries(state.map(s => [s.id, s.shots])) })); } catch (e) {}
}
async function refresh() {
  try {
    const games = (await fetchGames()).filter(g => !g.soon);
    if (!games.length) throw new Error('No games found');
    merge(games);
    numbers(state[sel]);
    if (state.some(s => s.universe && !s.shots.length)) await loadShots();
    keep();
  } catch (err) {
    console.warn('Could not fetch data from Roblox:', err);
    if (state[sel].visits == null && !state[sel].soon) $('meta').innerHTML = $('meta').dataset.now = '<span>Live numbers are unavailable right now.</span>';
  }
}
async function loadShots() {
  const known = state.filter(s => s.universe && !s.shots.length), bare = known.includes(state[sel]);
  let all = [];
  try { all = await fetchShots(known.map(s => s.universe)); } catch (e) {}
  known.forEach((s, n) => {
    const want = look(s.id).shot || 0, list = all[n]?.length ? all[n] : s.icon ? [s.icon] : [];
    s.shots = [...list.slice(want), ...list.slice(0, want)];
    s.shots.forEach(u => { new Image().src = u; });
  });
  if (bare || known.includes(state[sel])) backdrop(state[sel], ...center(tiles[sel]), true);
}
let start = 0;
try {
  const old = JSON.parse(sessionStorage.getItem('home'));
  if (old) { for (const s of state) s.shots = old.shots[s.id] || []; merge(old.games); start = +sessionStorage.getItem('sel') || 0; }
} catch (e) {}
select(start);
refresh();
if (CONFIG.refreshMs) setInterval(() => { if (!document.hidden) refresh(); }, CONFIG.refreshMs);

/* ---------- page furniture ---------- */
$('yr').textContent = new Date().getFullYear();
const solid = () => $('nav').classList.toggle('solid', scrollY > 40);
addEventListener('scroll', solid, { passive: true });
solid();
const boot = $('boot');
if (document.documentElement.classList.contains('booting')) {
  const end = () => { document.documentElement.classList.remove('booting'); boot.remove(); };
  boot.addEventListener('animationend', e => { if (e.target === boot) end(); });
  boot.addEventListener('pointerdown', end);
  addEventListener('keydown', end, { once: true });
} else boot.remove();
}
