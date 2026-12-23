// =============================================================
//  Quadramind Tank Tracker
//  Live project tracking for fermenter tank factories
//  Plain JavaScript. Data is saved in the browser (localStorage).
// =============================================================
{

// ---------- 1. The six stages every tank goes through ----------
const STAGES = ['Design approval', 'Cutting & rolling', 'Welding', 'Polishing', 'Pressure testing', 'Dispatch'];
const STAGE_ICONS = ['pencil-ruler', 'cylinder', 'flame', 'sparkles', 'gauge', 'truck'];

// Draws one icon from the icon list at the top of index.html
const icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const stageIcon = order => icon(STAGE_ICONS[order.stage] || 'package-check');

// Status colours (they match the CSS variables)
const STATUS = {
  ontrack: { label: 'On track',   color: 'var(--green)', icon: 'circle-check' },
  delayed: { label: 'Delayed',    color: 'var(--amber)', icon: 'clock-alert' },
  late:    { label: 'Late',       color: 'var(--red)',   icon: 'triangle-alert' },
  hold:    { label: 'On hold',    color: 'var(--hold)',  icon: 'circle-pause' },
  done:    { label: 'Dispatched', color: 'var(--blue)',  icon: 'package-check' }
};

const KEY = 'quadramind-tracker-v1';   // name of our saved data in localStorage

// ---------- 2. Small date helpers ----------
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysFromToday = n => { const d = today(); d.setDate(d.getDate() + n); return iso(d); };
const nice = s => parse(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);

// Turn any text into safe HTML (so a client name can't break the page)
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 3. Sample orders (dates are counted from today, so the demo always looks live) ----------
function sampleOrders() {
  const o = (id, client, product, cap, mat, startOff, dueOff, stage, hold, notes) => ({
    id, client, product, capacity: cap, material: mat,
    start: daysFromToday(startOff), due: daysFromToday(dueOff), stage, hold,
    // done[i] = the day stage i was finished (spread evenly from start to today)
    done: Object.fromEntries(Array.from({ length: stage }, (_, i) =>
      [i, daysFromToday(Math.round(startOff - startOff * (i + 1) / (stage + 1)))])),
    log: notes.map(([off, text]) => ({ date: daysFromToday(off), text }))
  });
  return [
    o('FT-1041', 'Nandi Craft Brewing', '2,000 L conical beer fermenter', 2000, 'SS 304', -40, 5, 5, '',
      [[-40, 'Order confirmed'], [-33, 'Drawing approved by client'], [-12, 'Welding complete'], [-3, 'Passed 3 bar pressure test'], [0, 'Packing for dispatch']]),
    o('FT-1042', 'Kaveri Dairy Co-op', '5,000 L curd culture tank', 5000, 'SS 316L', -20, 25, 2, '',
      [[-20, 'Order confirmed'], [-14, 'Drawing approved by client'], [-6, 'Shell rolled, cone ready'], [-1, 'Welding started on main shell']]),
    o('FT-1043', 'Malnad Pharma Labs', '500 L jacketed bioreactor', 500, 'SS 316L, electropolished', -30, 10, 1, '',
      [[-30, 'Order confirmed'], [-18, 'Drawing approved after 2 revisions'], [-4, 'Waiting for 316L sheet from supplier']]),
    o('FT-1044', 'Chamundi Biotech', '1,000 L seed fermenter', 1000, 'SS 316L', -35, -2, 4, '',
      [[-35, 'Order confirmed'], [-28, 'Drawing approved by client'], [-10, 'Polishing done'], [-2, 'Leak found at bottom valve, re-welding']]),
    o('FT-1045', 'Hampi Valley Winery', '3,000 L wine fermenter with cooling jacket', 3000, 'SS 304', -5, 40, 0, '',
      [[-5, 'Order confirmed'], [-2, 'Drawing sent to client for approval']]),
    o('FT-1046', 'Coorg Kombucha Co', '800 L fermenter with sampling valve', 800, 'SS 304', -25, 3, 6, '',
      [[-25, 'Order confirmed'], [-5, 'Passed pressure test'], [-1, 'Dispatched by truck, reaches in 2 days']]),
    o('FT-1047', 'Srirangapatna Distillers', '10,000 L wash fermenter', 10000, 'SS 304', -12, 30, 1, 'Client changed manway position. Waiting for revised drawing approval.',
      [[-12, 'Order confirmed'], [-7, 'Drawing approved by client'], [-2, 'Put on hold: design change from client']])
  ];
}

// ---------- 4. Load and save ----------
let orders = [];
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    orders = Array.isArray(saved) ? saved : sampleOrders();
  } catch (err) { orders = sampleOrders(); }
  // older saved data has no stage dates yet
  orders.forEach(o => { if (!o.done) o.done = {}; if (!o.log) o.log = []; });
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(orders)); } catch (err) { /* storage blocked: keep working in memory */ }
}

// ---------- 5. Work out an order's status ----------
// Expected progress = how much of the time has passed.
// Actual progress   = how many stages are finished.
// If actual is far behind expected, the order is "Delayed".
function statusOf(order) {
  if (order.stage >= STAGES.length) return 'done';
  if (order.hold) return 'hold';
  if (parse(order.due) < today()) return 'late';
  const total = Math.max(1, daysBetween(order.start, order.due));
  const passed = Math.min(Math.max(daysBetween(order.start, iso(today())), 0), total);
  const expected = passed / total;
  const actual = order.stage / STAGES.length;
  return expected - actual > 0.2 ? 'delayed' : 'ontrack';
}
const progress = order => Math.round(Math.min(order.stage, STAGES.length) / STAGES.length * 100);
// How many days the order has been in its current stage
function daysInStage(order) {
  const since = order.stage > 0 && order.done[order.stage - 1] ? order.done[order.stage - 1] : order.start;
  return Math.max(0, daysBetween(since, iso(today())));
}
const find = id => orders.find(o => o.id.toLowerCase() === String(id).trim().toLowerCase());

// ---------- 6. Drawing pieces ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;   // the person asked for less motion

// Play the "arrive one by one" animation on everything inside el
function playIn(el, cls = 'enter') {
  el.classList.remove(cls);
  void el.offsetWidth;            // makes the browser start the animation again
  el.classList.add(cls);
  clearTimeout(el['t_' + cls]);
  el['t_' + cls] = setTimeout(() => el.classList.remove(cls), 1800);
}

// Count numbers up from 0 when the dashboard opens
function countUp() {
  if (calm) return;
  document.querySelectorAll('.kpi b, .stop .count').forEach(el => {
    const end = Number(el.textContent), t0 = performance.now();
    if (!end) return;
    const tick = t => {
      const p = Math.min(1, Math.max(0, (t - t0) / 800));
      el.textContent = Math.round(end * (1 - (1 - p) ** 3));
      if (p < 1) requestAnimationFrame(tick);
    };
    tick(t0);
  });
}

function miniLine(order) {
  let html = '';
  STAGES.forEach((_, i) => {
    const cls = i < order.stage ? 'done' : i === order.stage ? 'now' : '';
    if (i > 0) html += `<i class="${i <= order.stage ? 'done' : ''}" style="--n:${i}"></i>`;
    html += `<b class="${cls}" title="${STAGES[i]}"></b>`;
  });
  return `<span class="mini">${html}</span>`;
}

function stageList(order) {
  return `<ol class="stages">${STAGES.map((name, i) => {
    const cls = i < order.stage ? 'done' : i === order.stage ? 'now' : '';
    const tag = i < order.stage ? (order.done[i] ? 'Done ' + nice(order.done[i]) : 'Done')
      : i === order.stage ? `In progress, ${daysInStage(order)} day${daysInStage(order) === 1 ? '' : 's'}` : '';
    return `<li class="${cls}"><span class="tile">${icon(STAGE_ICONS[i])}</span>${name}<span class="when">${tag}</span></li>`;
  }).join('')}</ol>`;
}

function pill(st) {
  return `<span class="pill" style="--c:${STATUS[st].color}">${icon(STATUS[st].icon)}${STATUS[st].label}</span>`;
}

function dueText(order) {
  if (order.stage >= STAGES.length) return 'Dispatched';
  const d = daysBetween(iso(today()), order.due);
  if (d < 0) return `${-d} day${d === -1 ? '' : 's'} overdue`;
  if (d === 0) return 'Due today';
  return `Due in ${d} day${d === 1 ? '' : 's'}`;
}

// ---------- 7. Factory dashboard ----------
let filter = 'all';
let stageFilter = null;

function renderFactory() {
  // Stage tiles: count of active tanks at each stage
  document.getElementById('metroBig').innerHTML = STAGES.map((name, i) => {
    const n = orders.filter(o => o.stage === i).length;
    return `<button class="stop ${n ? '' : 'empty'} ${stageFilter === i ? 'sel' : ''}" data-stage="${i}" aria-label="${n} orders in ${name}">
      <span class="tile">${icon(STAGE_ICONS[i])}</span><span class="count">${n}</span><span class="name">${name}</span></button>`;
  }).join('');

  // Key numbers
  const active = orders.filter(o => o.stage < STAGES.length);
  const count = st => orders.filter(o => statusOf(o) === st).length;
  const dueSoon = active.filter(o => { const d = daysBetween(iso(today()), o.due); return d >= 0 && d <= 7; }).length;
  const kpis = [
    ['Active orders', active.length, 'var(--forest)', 'factory'],
    ['On track', count('ontrack'), 'var(--green)', 'circle-check'],
    ['Delayed or late', count('delayed') + count('late'), 'var(--red)', 'triangle-alert'],
    ['Due in 7 days', dueSoon, 'var(--amber)', 'calendar-clock']
  ];
  document.getElementById('kpis').innerHTML = kpis.map(([label, n, c, ic], i) =>
    `<div class="kpi ${i === 0 ? 'main' : ''}" style="--c:${c}"><div class="top-row">${label}${icon(ic)}</div><b>${n}</b></div>`).join('');

  // Filter chips
  const chips = [['all', 'All'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])];
  document.getElementById('chips').innerHTML = chips.map(([k, label]) =>
    `<button class="chip ${filter === k ? 'on' : ''}" data-filter="${k}">${label}</button>`).join('');

  // Order rows
  const q = document.getElementById('search').value.trim().toLowerCase();
  const list = orders
    .filter(o => filter === 'all' || statusOf(o) === filter)
    .filter(o => stageFilter === null || o.stage === stageFilter)
    .filter(o => !q || [o.id, o.client, o.product].some(t => t.toLowerCase().includes(q)))
    .sort((a, b) => a.due.localeCompare(b.due));

  document.getElementById('orders').innerHTML = list.length ? list.map((o, i) => {
    const st = statusOf(o);
    const stageName = o.stage >= STAGES.length ? 'Delivered to client' : STAGES[o.stage];
    return `<button class="order" data-id="${esc(o.id)}" style="--c:${STATUS[st].color};--i:${Math.min(i, 10) + 2}">
      <span class="tile">${stageIcon(o)}</span>
      <span class="left"><span class="id">${esc(o.id)} · <span class="who">${esc(o.client)}</span></span>
        <span class="what">${esc(o.product)}</span></span>
      ${miniLine(o)}
      <span class="right">${pill(st)}<span>${esc(stageName)} · ${progress(o)}%</span><span>${dueText(o)}</span></span>
    </button>`;
  }).join('') : `<div class="empty-list">No orders match. Try another filter.</div>`;
}

// ---------- 8. Detail pop-up for one order ----------
const dialog = document.getElementById('detail');
let openId = null;
let holdOpen = false;   // is the 'reason for hold' box showing?

function openDetail(id) {
  openId = id;
  holdOpen = false;
  renderDetail();
  if (!dialog.open) { try { dialog.showModal(); } catch (e) { dialog.setAttribute('open', ''); } }
}

function renderDetail() {
  const o = find(openId);
  if (!o) { dialog.close(); return; }
  const st = statusOf(o);
  const finished = o.stage >= STAGES.length;
  dialog.style.setProperty('--c', STATUS[st].color);
  dialog.innerHTML = `
    <div class="d-head">
      <span class="tile">${stageIcon(o)}</span>
      <div><h2 id="dTitle">${esc(o.id)} · ${esc(o.client)}</h2><p class="sub">${esc(o.product)}</p></div>
      <button class="close" data-act="close" aria-label="Close">${icon('x')}</button>
    </div>
    <div class="d-body">
      ${o.hold ? `<div class="hold-box">${icon('circle-pause')}<span><b>On hold:</b> ${esc(o.hold)}</span></div>` : ''}
      <div class="facts">
        <div><span class="k">${icon('flag')}Status</span>${pill(st)}</div>
        <div><span class="k">${icon('chart-no-axes-column')}Progress</span><b>${progress(o)}%</b></div>
        <div><span class="k">${icon('calendar-clock')}Promised dispatch</span><b>${nice(o.due)}</b></div>
        <div><span class="k">${icon('droplets')}Capacity</span><b>${Number(o.capacity).toLocaleString('en-IN')} L</b></div>
        <div><span class="k">${icon('layers')}Material</span><b>${esc(o.material)}</b></div>
        <div><span class="k">${icon('calendar')}Started</span><b>${nice(o.start)}</b></div>
        ${finished ? '' : `<div><span class="k">${icon('timer')}In this stage</span><b>${daysInStage(o)} day${daysInStage(o) === 1 ? '' : 's'}</b></div>`}
      </div>
      ${stageList(o)}
      <div class="actions">
        <button class="btn primary" data-act="next" ${finished ? 'disabled' : ''}>${icon(o.stage === STAGES.length - 1 ? 'truck' : 'arrow-right')}${o.stage === STAGES.length - 1 ? 'Mark as dispatched' : 'Move to next stage'}</button>
        <button class="btn" data-act="back" ${o.stage === 0 ? 'disabled' : ''}>${icon('undo-2')}Back one stage</button>
        <button class="btn" data-act="hold" ${finished ? 'disabled' : ''}>${icon(o.hold ? 'play' : 'pause')}${o.hold ? 'Resume work' : 'Put on hold'}</button>
        <button class="btn" data-act="copy">${icon('link')}Copy client link</button>
        <button class="btn danger" data-act="delete">${icon('trash-2')}Delete</button>
      </div>
      ${holdOpen ? `<form class="addnote" id="holdForm">
        <input id="holdReason" placeholder="Why is it on hold? e.g. Waiting for steel sheets" aria-label="Reason for hold" required>
        <button class="btn primary" type="submit">Put on hold</button>
      </form>` : ''}
      <p class="err" id="detailMsg" role="status"></p>
      ${finished ? '' : `<form class="addnote" id="dueForm">
        <label class="inline">Promised dispatch <input id="newDue" type="date" value="${esc(o.due)}"></label>
        <button class="btn" type="submit">Change date</button>
      </form>`}
      <h3>Updates</h3>
      <form class="addnote" id="noteForm">
        <input id="noteText" placeholder="Add an update, e.g. Shell welding 50% done" aria-label="New update">
        <button class="btn" type="submit">${icon('plus')}Add</button>
      </form>
      <ul class="log">${o.log.slice().reverse().map(l => `<li><time>${nice(l.date)}</time>${esc(l.text)}</li>`).join('')}</ul>
    </div>`;
}

function addLog(o, text) { o.log.push({ date: iso(today()), text }); }

dialog.setAttribute('aria-labelledby', 'dTitle');
dialog.addEventListener('click', e => {
  if (e.target === dialog) { dialog.close(); return; }       // click outside the box closes it
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const o = find(openId);
  const act = btn.dataset.act;
  if (act === 'close') { dialog.close(); return; }
  if (act === 'next' && o.stage < STAGES.length) {
    if (o.hold) { o.hold = ''; addLog(o, 'Work resumed'); }   // moving forward means work restarted
    o.done[o.stage] = iso(today());
    o.stage++;
    addLog(o, o.stage >= STAGES.length ? 'Dispatched to client' : `Moved to ${STAGES[o.stage]}`);
  }
  if (act === 'back' && o.stage > 0) {
    o.stage--;
    delete o.done[o.stage];
    addLog(o, `Moved back to ${STAGES[o.stage]}`);
  }
  if (act === 'hold') {
    if (o.hold) { o.hold = ''; addLog(o, 'Work resumed'); }
    else { holdOpen = !holdOpen; renderDetail(); document.getElementById('holdReason')?.focus(); return; }
  }
  if (act === 'copy') {
    const link = location.href.split('#')[0] + '#track-' + o.id;
    const msg = document.getElementById('detailMsg');
    navigator.clipboard.writeText(link).then(() => msg.textContent = 'Client link copied.', () => msg.textContent = link);
    return;
  }
  if (act === 'delete') {
    if (btn.dataset.sure) { orders = orders.filter(x => x !== o); save(); dialog.close(); renderAll(); return; }
    btn.dataset.sure = '1'; btn.textContent = 'Tap again to delete'; return;
  }
  save(); renderDetail(); renderAll();
  if (act === 'next' || act === 'back') playIn(dialog, 'moved');
});

dialog.addEventListener('submit', e => {
  e.preventDefault();
  const o = find(openId);
  const id = e.target.id;
  if (id === 'noteForm') {
    const text = document.getElementById('noteText').value.trim();
    if (!text) return;
    addLog(o, text);
  }
  if (id === 'holdForm') {
    const reason = document.getElementById('holdReason').value.trim();
    if (!reason) return;
    o.hold = reason; holdOpen = false;
    addLog(o, `Put on hold: ${reason}`);
  }
  if (id === 'dueForm') {
    const nd = document.getElementById('newDue').value;
    const msg = document.getElementById('detailMsg');
    if (!nd || nd === o.due) return;
    if (nd <= o.start) { msg.textContent = 'The dispatch date must be after the start date.'; return; }
    addLog(o, `Promised dispatch moved from ${nice(o.due)} to ${nice(nd)}`);
    o.due = nd;
  }
  save(); renderDetail(); renderAll();
});

// ---------- 9. Client tracking view ----------
function renderTrack(id) {
  const box = document.getElementById('trackResult');
  if (!id) { box.innerHTML = ''; return; }
  const o = find(id);
  if (!o) { box.innerHTML = `<p class="err">No order found with ID "${esc(id)}". Check the ID on your quotation.</p>`; return; }
  const st = statusOf(o);
  const finished = o.stage >= STAGES.length;
  const headline = finished ? 'Your tank has been dispatched'
    : o.hold ? 'Your order is paused'
    : `Your tank is in ${STAGES[o.stage]}`;
  const line2 = finished ? `Stage 6 of 6 complete.`
    : o.hold ? esc(o.hold)
    : `Stage ${o.stage + 1} of ${STAGES.length}. Promised dispatch: ${nice(o.due)}.`;
  const last = o.log[o.log.length - 1];
  box.innerHTML = `<div class="track-card" style="--c:${STATUS[st].color}">
    <div class="track-top"><span>${esc(o.id)} · ${esc(o.product)}</span>${pill(st)}</div>
    <div class="big-status">${headline}</div>
    <div class="sub">${line2}</div>
    <div class="bar"><div style="width:${progress(o)}%"></div></div>
    <div class="note">${progress(o)}% complete${last ? ` · Last update ${nice(last.date)}: ${esc(last.text)}` : ''}</div>
    ${stageList(o)}
  </div>`;
}

document.getElementById('trackForm').addEventListener('submit', e => {
  e.preventDefault();
  const id = document.getElementById('trackId').value.trim();
  renderTrack(id);
  playIn(document.getElementById('trackResult'));
  if (find(id)) history.replaceState(null, '', '#track-' + find(id).id);
});

// ---------- 10. New order form ----------
document.getElementById('newForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = id => document.getElementById(id).value.trim();
  const err = document.getElementById('formErr');
  if (v('fDue') <= v('fStart')) { err.textContent = 'The dispatch date must be after the start date.'; return; }
  const nextNum = Math.max(1040, ...orders.map(o => parseInt(o.id.split('-')[1], 10) || 0)) + 1;
  const order = {
    id: 'FT-' + nextNum, client: v('fClient'), product: v('fProduct'), capacity: Number(v('fCap')),
    material: v('fMat'), start: v('fStart'), due: v('fDue'), stage: 0, hold: '', done: {},
    log: [{ date: iso(today()), text: 'Order confirmed' }]
  };
  if (v('fNote')) order.log.push({ date: iso(today()), text: v('fNote') });
  orders.push(order);
  save();
  e.target.reset(); err.textContent = '';
  setDefaultDates();
  filter = 'all'; stageFilter = null;
  location.hash = 'factory';
  openDetail(order.id);
});

function setDefaultDates() {
  document.getElementById('fStart').value = iso(today());
  document.getElementById('fDue').value = daysFromToday(45);
}

// ---------- The tank on the welcome page builds itself, stage by stage ----------
const art = document.getElementById('heroArt');
const stepBtns = [...document.querySelectorAll('.steps button')];
let artTimer = null;

function showBuild(n) {
  const goingBack = !art.classList.contains('at' + n) || art.classList.contains('at' + (n + 1));
  if (goingBack) art.classList.add('reset');       // jump, then animate only the new part
  STAGES.forEach((_, i) => {
    art.classList.toggle('at' + i, i < n);
    art.classList.toggle('now' + i, false);
  });
  void art.getBoundingClientRect();
  art.classList.remove('reset');
  void art.getBoundingClientRect();
  art.classList.add('at' + n, 'now' + n);
  document.getElementById('artName').textContent = STAGES[n];
  art.querySelectorAll('.segs i').forEach((s, i) => s.classList.toggle('on', i <= n));
  stepBtns.forEach((b, i) => b.parentElement.classList.toggle('now', i === n));
}
function playBuild() {
  clearInterval(artTimer);
  if (calm) { showBuild(STAGES.length - 1); return; }
  let n = 0;
  showBuild(0);
  artTimer = setInterval(() => {
    showBuild(++n);
    if (n === STAGES.length - 1) clearInterval(artTimer);
  }, 1300);
}
stepBtns.forEach(b => b.addEventListener('click', () => {   // tap a stage to see it on the tank
  clearInterval(artTimer);
  showBuild(Number(b.dataset.step));
}));

// ---------- 11. Page switching (uses the # part of the address) ----------
function route() {
  const h = location.hash.slice(1) || 'welcome';
  const view = h.startsWith('track-') ? 'client' : (['welcome', 'factory', 'client', 'new'].includes(h) ? h : 'welcome');
  document.querySelectorAll('.view').forEach(s => s.hidden = s.id !== 'view-' + view);
  document.body.classList.toggle('welcome', view === 'welcome');   // the welcome page has its own two buttons
  window.scrollTo(0, 0);
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.dataset.view === view));
  if (h.startsWith('track-')) {
    const id = h.slice(6);
    document.getElementById('trackId').value = id;
    renderTrack(id);
  }
  playIn(document.getElementById('view-' + view));
  if (view === 'factory') countUp();
  if (view === 'welcome') playBuild(); else clearInterval(artTimer);
}

// Change page with a smooth glide where the browser can do it
function smoothRoute() {
  if (calm || !document.startViewTransition) { route(); return; }
  const t = document.startViewTransition(route);
  t.ready.catch(() => {});      // a quick second click skips the first glide, which is fine
}

// ---------- 12. Clicks on the dashboard ----------
document.getElementById('chips').addEventListener('click', e => {
  const c = e.target.closest('[data-filter]');
  if (c) { filter = c.dataset.filter; renderFactory(); playIn(document.getElementById('orders')); }
});
document.getElementById('metroBig').addEventListener('click', e => {
  const s = e.target.closest('[data-stage]');
  if (!s) return;
  const i = Number(s.dataset.stage);
  stageFilter = stageFilter === i ? null : i;   // tap again to clear
  renderFactory();
  playIn(document.getElementById('orders'));
});
document.getElementById('orders').addEventListener('click', e => {
  const row = e.target.closest('[data-id]');
  if (row) openDetail(row.dataset.id);
});
document.getElementById('search').addEventListener('input', renderFactory);
document.getElementById('resetBtn').addEventListener('click', e => {
  const b = e.target;
  if (!b.dataset.sure) {   // first tap only asks, so nobody wipes their orders by mistake
    b.dataset.sure = '1'; b.textContent = 'Tap again to delete your orders and reload the demo';
    setTimeout(() => { delete b.dataset.sure; b.textContent = 'Reset demo data'; }, 4000);
    return;
  }
  delete b.dataset.sure; b.textContent = 'Reset demo data';
  orders = sampleOrders(); save(); renderAll();
});

function renderAll() {
  renderFactory();
  const id = document.getElementById('trackId').value.trim();
  if (id && !document.getElementById('view-client').hidden) renderTrack(id);
}

// ---------- 13. Start ----------
load();
setDefaultDates();
window.addEventListener('hashchange', smoothRoute);
renderFactory();
route();

}
