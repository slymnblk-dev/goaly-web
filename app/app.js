{
  const R = window.Rules, S = window.Store, h = window.h, L = R.LISTS;
  const root = document.getElementById('app'), file = document.getElementById('file');
  const GO = 110, OPEN = -148, MINUTES = [10, 25, 45, 60, 90], PLUS = 'M12 5v14M5 12h14';
  const EASE = 'transform var(--ease)';
  const mem = { get: k => { try { return JSON.parse(localStorage.getItem('goaly.' + k)); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem('goaly.' + k) : localStorage.setItem('goaly.' + k, JSON.stringify(v)); } catch (e) {} } };

  // What this screen is showing. Projects and tasks live in the Store.
  const ui = { view: 'list', tab: 'today', cur: mem.get('project') || '', drag: null, toast: null, draft: null, assign: false, pd: null, ask: '', file: null, focus: null, flash: false, last: '', quick: null, slide: null, came: '', lift: null, solo: L[mem.get('solo')] ? mem.get('solo') : '', said: '' };
  let today = R.dayKey(Date.now()), toastTimer, flashTimer, press = null, moved = false;

  // Sound, vibration and motion: on unless switched off on this device.
  const isOn = k => mem.get(k) !== false;
  const feel = kind => window.Feel.play(kind, isOn('sound'), isOn('buzz'));
  const later = () => setTimeout(() => { fresh = party = ''; }, 900); // each movement plays once
  const calm = () => document.documentElement.classList.toggle('calm', !isOn('motion'));
  let fresh = '', party = ''; // the task that was just added, the project that was just finished
  calm();

  const set = o => { Object.assign(ui, o); render(); };
  const newId = k => k + '_' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
  // Sorted once after each change, not on every frame of a swipe.
  let from = null, sorted = {};
  const items = k => {
    if (from !== S.docs) { from = S.docs; sorted = {}; }
    return sorted[k] = sorted[k] || [...S.docs].filter(([, b]) => b.k === k).map(([id, b]) => ({ id, ...b })).sort((a, b) => a.c - b.c || (a.id < b.id ? -1 : 1));
  };
  const projects = () => items('p');
  const tasks = p => items('t').filter(t => t.p === p && R.isVisible(t, today));
  const list = (p, s) => tasks(p).filter(t => t.s === s);
  const done = t => R.isDone(t, today);
  const current = () => { const all = projects(); return all.find(p => p.id === ui.cur) || all[0] || null; };
  const minutes = () => (S.docs.get('settings') || {}).dm || R.DEFAULT;
  const timeOf = t => R.minutes(t, minutes());
  const many = n => n === 1 ? '1 task' : n + ' tasks';
  const goTo = id => { ui.cur = id; mem.set('project', id); };

  // ---------- Changes ----------
  // Every change to a list shows a short message with Undo.
  const change = (ops, text, more, base) => {
    const back = { ops: R.invert(base || S.docs, ops), cur: ui.cur };
    clearTimeout(toastTimer);
    Object.assign(ui, { toast: { text, back }, drag: null, draft: null, view: 'list' }, more);
    if (fresh) later();
    S.commit(ops);
    if (S.problem === 'full') return set({ toast: null }); // it wasn't saved, so say that instead
    toastTimer = setTimeout(() => set({ toast: null }), 5000);
  };
  const undo = () => {
    const b = ui.toast && ui.toast.back;
    if (!b) return;
    clearTimeout(toastTimer);
    ui.toast = null; goTo(b.cur); feel('undone');
    S.commit(b.ops);
  };
  const mark = (t, on) => {
    const all = on && t.s === 'today' && list(t.p, 'today').every(x => x.id === t.id || done(x));
    if (all) { party = t.p; later(); }
    feel(all ? 'all' : on ? 'done' : 'undone');
    S.commit([{ id: t.id, op: 'merge', b: { d: on ? today : '', v: R.until(on ? today : '', t.r) } }]);
  };
  const remove = id => { if (S.docs.has(id)) { feel('remove'); change([{ id, op: 'del' }], 'Task deleted'); } else set({ view: 'list', draft: null }); };
  // Moving out of Today ends a daily repeat, and an old "done" day must not hide the task.
  const place = t => { const r = !!t.r && t.s === 'today', d = t.d && t.d >= today ? t.d : ''; return { r, d, v: R.until(d, r) }; };

  const saveTask = () => {
    const d = ui.draft, t = d && R.clean(d.t);
    if (!t) return;
    const old = d.id && S.docs.get(d.id), cur = current(), p = S.docs.has(d.p) ? d.p : cur.id;
    const away = p !== cur.id || (!wide() && d.s !== ui.tab) || (wide() && old && old.s !== d.s);
    const where = p !== cur.id ? S.docs.get(p).name : L[d.s];
    const b = { p, s: d.s, t, m: d.m, own: !!d.own, ...place({ s: d.s, r: d.r, d: old ? old.d : '' }) };
    feel(old ? 'tock' : 'add');
    if (old) change([{ id: d.id, op: 'merge', b }], away ? 'Moved to ' + where : 'Saved');
    else change([{ id: fresh = newId('t'), op: 'put', b: { k: 't', c: Date.now(), ...b } }], away ? 'Added to ' + where : 'Task added');
  };
  const saveProject = () => {
    const d = ui.pd, name = d && R.clean(d.t);
    if (!name || R.taken(name, projects(), d.id)) return;
    feel(d.id ? 'tock' : 'add');
    if (d.id && S.docs.has(d.id)) return change([{ id: d.id, op: 'merge', b: { name } }], 'Saved', { view: 'pick', pd: null });
    const id = newId('p');
    change([{ id, op: 'put', b: { k: 'p', name, c: Date.now(), v: R.ALWAYS } }], 'Project added', { view: 'list', tab: 'today', pd: null });
    goTo(id); render();
  };
  const removeProject = id => {
    const p = S.docs.get(id), rest = projects().filter(x => x.id !== id);
    if (!p) return set({ view: 'pick', ask: '' });
    feel('remove');
    change([{ id, op: 'del' }, ...items('t').filter(t => t.p === id).map(t => ({ id: t.id, op: 'del' }))], p.name + ' deleted', { view: rest.length ? 'pick' : 'list', ask: '' });
  };

  // ---------- Pages ----------
  const type = id => { const el = document.getElementById(id); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  const openTask = d => { set({ view: 'edit', draft: d, drag: null }); type('task-name'); };
  const editTask = t => openTask({ id: t.id, t: t.t, p: t.p, s: t.s, m: t.m, own: !!t.own, r: !!t.r });
  const openProject = p => { set({ view: 'proj', pd: { id: p ? p.id : '', t: p ? p.name : '' }, drag: null }); type('project-name'); };
  const close = () => {
    clearTimeout(flashTimer);
    if (ui.view === 'focus') { saveFocus(null); ui.last = ''; if (wide()) ui.tab = 'today'; }
    if (ui.view === 'replace') return set({ view: 'set', file: null });
    if (ui.view === 'proj' || ui.view === 'ask') return set({ view: 'pick', pd: null, ask: '' });
    if (ui.view === 'pick' && ui.assign) return set({ view: 'edit', assign: false });
    set({ view: 'list', draft: null, drag: null, flash: false, said: '' });
  };

  // ---------- Focus ----------
  const saveFocus = f => { ui.focus = f; mem.set('focus', f && { ...f, p: (current() || {}).id, seen: Date.now() }); };
  const focusOn = (id, run = true) => { saveFocus({ id, acc: 0, at: run ? Date.now() : 0 }); set({ view: 'focus', drag: null, flash: false }); };
  const begin = id => { feel('start'); focusOn(id); };
  const pause = () => { feel('tock'); const f = ui.focus, n = Date.now(); saveFocus({ id: f.id, acc: R.elapsed(f, n), at: f.at ? 0 : n }); render(); };
  const finish = (t, next) => {
    if (ui.flash) return;
    ui.flash = true; ui.last = t.id;
    mark(t, true);
    flashTimer = setTimeout(() => focusOn(next ? next.id : ''), 1200);
  };
  const focusNow = () => {
    const T = list(current().id, ui.tab), f = ui.focus || { id: '', acc: 0, at: 0 };
    const open = T.filter(t => !done(t) || (ui.flash && t.id === f.id));
    let now = open.find(t => t.id === f.id);
    if (!now && open[0]) { now = open[0]; saveFocus({ id: now.id, acc: 0, at: Date.now() }); } // it was done or deleted on another device
    const F = ui.focus || f, min = now ? timeOf(now) : 1, total = min * 60000, ms = R.elapsed(F, Date.now()), left = Math.ceil((total - ms) / 60000);
    const next = open.length > 1 ? open[(open.indexOf(now) + 1) % open.length] : null;
    const acts = [];
    if (now && !ui.flash) {
      acts.push(['plain', F.at ? 'Pause' : ms ? 'Resume' : 'Start', pause]);
      if (next) acts.push(['quiet', 'Skip', () => { feel('tock'); focusOn(next.id); }]);
    }
    const last = ui.last && S.docs.get(ui.last);
    if (last && done(last) && !ui.flash) acts.push(['quiet', 'Undo', () => { mark(last, false); const id = ui.last; ui.last = ''; focusOn(id, false); }]);
    return { now, next, acts, title: now ? now.t : ui.tab === 'today' ? 'Done for today' : 'All done', share: now && !ui.flash ? Math.min(1, ms / total) : 1, paused: !ui.flash && !F.at, all: now && !ui.flash && left > 0 ? min + ' min' : '',
      time: !now ? 'Every ' + current().name + ' task is finished.' : ui.flash ? 'Done' : left > 0 ? left + ' min left' : 'Time’s up. Finish when you’re ready.' };
  };

  // The thin line. The task's name fills by the same share.
  const focusTime = f => [
    f.now && h('div', { key: 'line-' + f.now.id, class: 'line' + (f.paused ? ' paused' : ''), role: 'progressbar', 'aria-label': 'Focus time', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(f.share * 100)) }, h('i', { style: 'width:' + (f.share * 100).toFixed(2) + '%' })),
    h('p', { key: 'time', class: 'time' }, h('span', null, f.time), f.all && h('span', { class: 'all' }, f.all))
  ];

  // ---------- Backup ----------
  const exportAll = async () => {
    set({ said: 'Preparing your backup…' });
    try {
      const text = R.writeBackup(await S.everything(), Date.now());
      const d = await window.claude.use('downloads');
      if (!d) return set({ said: 'Export isn’t available here. Open Goaly in a browser.' });
      await d.save({ filename: 'goaly-' + R.dayKey(Date.now()) + '.json', data: text });
      set({ said: 'Backup saved.' });
    } catch (e) {
      const c = e && e.code;
      set({ said: c === 'declined' ? 'Nothing was saved.' : c === 'host_unavailable' ? 'This app can’t save files. Open Goaly in a browser or on your computer.' : 'The backup couldn’t be made. Try again in a moment.' });
    }
  };
  file.addEventListener('change', async () => {
    const f = file.files[0];
    if (!f) return;
    const docs = f.size < 2e7 ? R.readBackup(await f.text()) : null;
    file.value = '';
    if (!docs) return set({ said: 'This isn’t a Goaly backup. Nothing was changed.' });
    set({ view: 'replace', file: docs, said: '' });
  });
  const replaceAll = async () => {
    const docs = ui.file;
    if (!docs) return;
    set({ view: 'set', file: null, said: 'Importing…' });
    try {
      const all = await S.everything(), ops = [];
      for (const [id, b] of all) if (b.k !== 's' && !docs.has(id)) ops.push({ id, op: 'del' });
      for (const [id, b] of docs) ops.push({ id, op: 'put', b });
      change(ops, 'Backup imported', { tab: 'today', said: '' }, all);
    } catch (e) { set({ said: 'Goaly couldn’t reach your tasks. Nothing was changed.' }); }
  };

  // ---------- Measuring ----------
  let pen;
  const size = () => root.clientWidth || innerWidth;
  const wide = () => size() >= 700;
  const measure = (t, fs, gap) => {
    if (!pen) pen = document.createElement('canvas').getContext('2d');
    pen.font = '600 100px Geist, Inter, system-ui, sans-serif';
    // Letters are set one by one, so they are measured one by one.
    return R.chars(t).reduce((n, c) => n + pen.measureText(c).width - gap, 0) * fs / 100;
  };
  const fitter = (fs, gap, room) => t => measure(t, fs, gap) <= room;
  const even = (text, fs, gap, room, max) => { const n = R.wrap(text, fitter(fs, gap, room), 99).length; let W = room; if (n > 1 && n <= max) while (W > room * .5 && R.wrap(text, fitter(fs, gap, W - 10), 99).length === n) W -= 10; return R.wrap(text, fitter(fs, gap, W), max); };
  const name = (lines, share, fs, lh, left) => h('span', { class: 'name', 'aria-hidden': 'true', style: `font-size:${fs}px;line-height:${lh}px;margin-left:${left}px` },
    R.paint(lines, share).map(l => h('span', null, l.map(c => h('span', { class: c.c, style: `transition-delay:${c.d}ms;animation-delay:${c.d}ms` }, c.t)))));

  // ---------- Small parts ----------
  const icon = (d, s = 18, w = 1.8) => h('svg', { width: s, height: s, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, h('path', { d }));
  const btn = (cls, onclick, text, more) => h('button', { type: 'button', class: cls, onclick, ...more }, text);
  const cross = (label = 'Close') => btn('x', close, icon('M6 6l12 12M18 6L6 18', 20), { 'aria-label': label });
  const ring = (label, onclick, check, off) => btn('ring', onclick, check ? icon('M5 12.5l4.5 4.5L19 7.5', 20, 2) : icon(PLUS), { 'aria-label': label, 'aria-disabled': off ? 'true' : null, style: off ? 'opacity:.35' : null });
  const pageTop = (text, label) => h('header', null, h('h2', null, text), cross(label));
  const choice = (label, all, value, pick, cls) => h('div', { class: 'row' }, h('span', null, label), h('div', { class: cls, role: 'group', 'aria-label': label }, all.map(([v, t]) => btn(v === value ? 'on' : '', () => pick(v), t, { 'aria-pressed': String(v === value) }))));
  const field = (id, label, value, max, holder, input, enter) => [h('label', { for: id, class: 'hid' }, label),
    h('textarea', { id, maxlength: max, placeholder: holder, value, enterkeyhint: 'done', autocomplete: 'off', oninput: e => input(e.target.value), onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); enter(); } } })];
  const trouble = () => ({ late: 'Not saved yet. Goaly keeps trying.', slow: 'Can’t reach your tasks. This may be out of date.', lost: 'Connection lost. Open Goaly again.', full: 'Storage is full. Your last change wasn’t saved.' })[S.problem] || '';
  const note = () => {
    const t = ui.toast ? ui.toast.text : trouble();
    return h('div', { class: 'note', role: 'status', key: 'note', style: t ? null : 'visibility:hidden' }, h('span', null, t), ui.toast && btn('gold', undo, 'Undo'));
  };

  // Following a finger sideways, for tasks, projects and the project name. A mostly vertical move stays a scroll.
  const follow = (from, move, end) => {
    const up = e => {
      if (!press || press.id !== e.pointerId) return;
      press = null;
      if (!moved) return;
      setTimeout(() => { moved = false; }, 0); // after the click that may follow
      end(e.type === 'pointerup');
    };
    return {
      onpointerdown: e => { if (e.button) return; press = { id: e.pointerId, x: e.clientX, y: e.clientY, from }; moved = false; },
      onpointermove: e => {
        if (!press || press.id !== e.pointerId) return;
        const mx = e.clientX - press.x, my = e.clientY - press.y;
        if (!moved) {
          if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { press = null; return; }
          if (Math.abs(mx) < 8 || Math.abs(mx) < Math.abs(my)) return;
          moved = true;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
        }
        move(press.from + mx);
      },
      onpointerup: up, onpointercancel: up
    };
  };
  // ---------- Hold and drag ----------
  // Phone: hold a task, then drag it to a new place or onto a list's name at the bottom.
  // Desktop: drag it to a new place, also in another list.
  // ui.lift says where it would land: s is the list, i counts the other tasks above it. grab is what was measured at the start.
  let grab = null, held = null, holdTimer, scrollTimer;
  const scroller = () => wide() ? document.scrollingElement : root.querySelector('.list');
  const scrolled = () => scroller().scrollTop - grab.scroll;
  const lift = (t, li, at) => {
    const r = li.getBoundingClientRect(), look = getComputedStyle(li.querySelector('.t'));
    const lists = wide() ? Object.keys(L).map(s => [s, root.querySelector('section.' + s)]).filter(([, el]) => el.clientHeight) : [[ui.tab, root.querySelector('.list')]];
    grab = {
      at, last: at, left: r.left, top: r.top, w: r.width, h: r.height, scroll: scroller().scrollTop,
      font: `font-size:${look.fontSize};line-height:${look.lineHeight};letter-spacing:${look.letterSpacing}`,
      lists: lists.map(([s, el]) => {
        const all = list(current().id, s), box = el.getBoundingClientRect();
        const rows = [...el.querySelectorAll('li')].slice(0, all.length).map(x => x.getBoundingClientRect()).map(q => ({ top: q.top, h: q.height }));
        return { s, all, rows, from: all.findIndex(x => x.id === t.id), left: box.left, right: box.right, first: rows[0] ? rows[0].top : (el.querySelector('ul') || el).getBoundingClientRect().top };
      })
    };
    press = null; moved = true;
    feel('tick');
    set({ drag: null, lift: { id: t.id, t, from: t.s, s: t.s, i: grab.lists.find(l => l.from >= 0).from, dx: 0, dy: 0, tab: '', end: false } });
    scrollTimer = setInterval(roll, 16);
  };
  const aim = e => {
    const f = ui.lift, dx = e.clientX - grab.at.clientX, dy = e.clientY - grab.at.clientY, y = grab.top + dy + grab.h / 2 + scrolled();
    grab.last = { clientX: e.clientX, clientY: e.clientY };
    const name = !wide() && document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset && x.dataset.list);
    const tab = name && name.dataset.list !== f.from ? name.dataset.list : '';
    const l = wide() && grab.lists.find(q => e.clientX >= q.left - 20 && e.clientX < q.right + 44) || grab.lists.find(q => q.s === f.s);
    // It takes the place nearest to where it is held.
    const i = l.rows.filter((q, k) => k !== l.from && y > q.top + (q.h + grab.h) / 2 - (l.from >= 0 && k > l.from ? grab.h : 0)).length;
    if (tab !== f.tab || l.s !== f.s || (i !== f.i && !tab)) feel('tick');
    set({ lift: { ...f, dx: wide() ? dx : dx * .35, dy, s: l.s, i, tab } });
  };
  // Near the top or bottom edge a long list scrolls along.
  const roll = () => {
    if (!ui.lift || ui.lift.end) return;
    const el = scroller(), box = wide() ? { top: 0, bottom: innerHeight } : el.getBoundingClientRect(), y = grab.last.clientY, edge = 64;
    const by = y > box.bottom ? 0 : y > box.bottom - edge ? (y - box.bottom + edge) / 8 : y < box.top + edge ? (y - box.top - edge) / 8 : 0;
    const was = el.scrollTop;
    if (by) el.scrollTop += Math.max(-10, by);
    if (el.scrollTop !== was) aim(grab.last);
  };
  const letGo = () => { clearInterval(scrollTimer); ui.lift = null; grab = null; setTimeout(() => { moved = false; }, 0); }; // after the click that may follow
  const settle = ok => {
    const f = ui.lift;
    if (!f || f.end) return;
    if (!ok || !S.docs.has(f.id)) { letGo(); return render(); }
    // First it glides into the gap, then it is saved.
    const l = grab.lists.find(q => q.s === f.s), above = l.rows.filter((q, k) => k !== l.from).slice(0, f.i).reduce((n, q) => n + q.h, 0);
    ui.lift = { ...f, end: true, ...(f.tab ? {} : { dx: wide() ? l.left - grab.left : 0, dy: l.first + above - grab.top - scrolled() }) };
    render();
    setTimeout(() => {
      if (!ui.lift) return;
      const s = f.tab || f.s, i = f.tab ? Infinity : f.i, same = s === f.from && l.from === f.i;
      letGo();
      root.classList.add('swap'); // the real rows take over without a second movement
      if (same || !S.docs.has(f.id)) render(); else moveTo(f.t, s, i);
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('swap')));
    }, 170);
  };
  const moveTo = (t, s, i) => {
    const others = list(t.p, s).filter(x => x.id !== t.id), at = Math.min(i, others.length), to = s === t.s ? {} : { s, ...place({ ...t, s }) };
    const c = R.between(others[at - 1] && others[at - 1].c, others[at] && others[at].c, Date.now());
    const ops = c !== null ? [{ id: t.id, op: 'merge', b: { c, ...to } }]
      : [...others.slice(0, at), t, ...others.slice(at)].map((x, k) => ({ id: x.id, op: 'merge', b: { c: k + 1, ...(x.id === t.id ? to : {}) } })); // no room left between two: count anew
    feel('tock');
    if (s === t.s) S.commit(ops); else change(ops, 'Moved to ' + L[s]);
  };
  // How far a task steps aside while another one is being dragged.
  const aside = (t, s) => {
    const f = ui.lift, l = f && grab && grab.lists.find(q => q.s === s);
    if (!l) return '';
    const k = l.all.findIndex(x => x.id === t.id), gone = l.from >= 0 && k > l.from;
    if (k < 0 || t.id === f.id) return '';
    const n = k - (gone ? 1 : 0);
    return `transform:translateY(${(gone ? -grab.h : 0) + (f.s === s && !f.tab && n >= f.i ? grab.h : 0)}px)`;
  };
  const ghost = () => ui.lift && grab && h('div', { key: 'ghost', class: 'ghost' + (ui.lift.end ? ' end' : '') + (ui.lift.tab ? ' small' : '') + (done(ui.lift.t) ? ' did' : ''), 'aria-hidden': 'true', style: `left:${grab.left}px;top:${grab.top}px;width:${grab.w}px;min-height:${grab.h}px;${grab.font};transform:translate(${ui.lift.dx}px,${ui.lift.dy}px)` }, h('span', null, h('span', { class: 'ink' }, ui.lift.t.t)));
  // Starts it: after holding still for a moment with a finger, right away with a mouse on desktop.
  const holdable = (t, base) => ({
    ...base,
    oncontextmenu: e => { if (!wide()) e.preventDefault(); },
    onpointerdown: e => {
      if (base.onpointerdown) base.onpointerdown(e); else { if (e.button) return; press = { id: e.pointerId, x: e.clientX, y: e.clientY }; moved = false; }
      if (e.button || ui.quick || ui.drag || e.target.closest('.acts')) return;
      const li = e.currentTarget.closest('li'), at = { clientX: e.clientX, clientY: e.clientY };
      clearTimeout(holdTimer);
      if (!wide() || e.pointerType !== 'mouse') holdTimer = setTimeout(() => { if (press && !moved) lift(t, li, at); }, 380);
      else held = { t, li, at };
    },
    onpointermove: e => {
      if (ui.lift) return;
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) clearTimeout(holdTimer);
      if (base.onpointermove) base.onpointermove(e);
    },
    onpointerup: e => { clearTimeout(holdTimer); if (!ui.lift) { if (base.onpointerup) base.onpointerup(e); else press = null; } },
    onpointercancel: e => { clearTimeout(holdTimer); if (!ui.lift && base.onpointercancel) base.onpointercancel(e); }
  });
  addEventListener('pointermove', e => {
    if (held && !ui.lift && Math.hypot(e.clientX - held.at.clientX, e.clientY - held.at.clientY) > 7) lift(held.t, held.li, held.at); // a fast mouse is already outside the row
    if (ui.lift && !ui.lift.end) aim(e);
  });
  addEventListener('pointerup', () => { clearTimeout(holdTimer); held = null; settle(true); });
  addEventListener('pointercancel', () => { clearTimeout(holdTimer); held = null; settle(false); });
  addEventListener('touchmove', e => { if (ui.lift) e.preventDefault(); }, { passive: false }); // the page must not scroll along
  addEventListener('keydown', e => { if (e.key === 'Escape' && ui.lift) { e.stopImmediatePropagation(); settle(false); } }, true);

  // Only an open task can be pulled right.
  const swipe = (id, dx, right) => follow(dx,
    x => {
      const to = Math.max(OPEN - 24, Math.min(right ? 150 : 0, x)), was = ui.drag && ui.drag.id === id ? ui.drag.dx : 0;
      if (to >= GO !== was >= GO || to < -60 !== was < -60) feel('tick'); // letting go now does something else
      set({ drag: { id, dx: to, on: true } });
    },
    released => { const at = ui.drag ? ui.drag.dx : 0; if (right && released && at >= GO) right(); else set({ drag: at < -60 ? { id, dx: OPEN } : null }); });
  // Swipe the project name: left for the next project, right for the one before. It goes round. A tap still opens the list.
  let cameTimer;
  const step = by => {
    const all = projects(), i = all.findIndex(p => p.id === current().id);
    if (all.length < 2) return set({ slide: null });
    goTo(all[(i + by + all.length) % all.length].id); feel('tock');
    clearTimeout(cameTimer);
    set({ slide: null, drag: null, came: by > 0 ? ' next' : ' prev' });
    cameTimer = setTimeout(() => { ui.came = ''; }, 300);
  };
  const turn = () => follow(0,
    x => set({ slide: projects().length > 1 ? x : x / 5 }), // with one project it only gives a little
    released => { const by = ui.slide || 0; if (released && Math.abs(by) > 60) step(by < 0 ? 1 : -1); else set({ slide: null }); });
  const titleProps = (cur, tall) => ({ class: 'title' + ui.came + (party === cur.id ? ' party' : ''), key: 'title' + cur.id, style: `transform:translateX(${Math.round((ui.slide || 0) * .6)}px);opacity:${1 - Math.min(.7, Math.abs(ui.slide || 0) / 200)};transition:${ui.slide === null ? 'transform var(--ease),opacity .2s' : 'none'}` + (tall ? `;min-height:${tall}px` : '') });
  const keys = id => e => { if (e.key === 'ArrowLeft') set({ drag: { id, dx: OPEN } }); };
  const actions = (g, dx, label, edit, del) => h('span', { class: 'acts', style: `visibility:${dx < 0 ? 'visible' : 'hidden'};transform:translateX(${Math.max(0, dx - OPEN)}px);transition:${g && g.on ? 'none' : EASE}` }, btn('', edit, 'Edit', { 'aria-label': 'Edit ' + label }), btn('del', del, 'Delete', { 'aria-label': 'Delete ' + label }));

  // ---------- Pages both sizes share ----------
  const footer = (label, save, off, del, leave) => wide()
    ? h('div', { class: 'does' }, btn('gold', save, 'Save', { 'aria-label': label, 'aria-disabled': off ? 'true' : null, style: off ? 'opacity:.35' : null }), leave && btn('quiet', close, 'Cancel'), del && btn('del end', del, 'Delete'))
    : h('div', { class: 'bar' }, h('span', null, del && btn('del', del, 'Delete')), ring(label, save, true, off));
  const projectPage = d => {
    const busy = R.taken(d.t, projects(), d.id), bad = busy || !R.clean(d.t);
    const info = busy ? 'You already have a project with this name.' : d.id ? many(tasks(d.id).length) : '';
    return [projects().length ? pageTop(d.id ? 'Edit project' : 'New project', 'Close without saving') : h('header', null, h('h2', null, 'New project')),
      h('div', { class: 'mid' }, field('project-name', 'Project name', d.t, 50, 'Name your project', t => { ui.pd = { id: d.id, t }; render(); }, saveProject), h('p', { class: 'info', role: 'status' }, info)),
      footer('Save project', saveProject, bad, d.id && (() => set({ view: 'ask', ask: d.id })), projects().length)];
  };
  const zoom = () => Math.max(.62, Math.min(1, size() / 1200));

  const question = (top, big, info, yes, act) => [pageTop(top, 'Keep it'),
    h('div', { class: 'mid' }, h('h2', { class: 'big' }, big), h('p', { class: 'info l' }, info)),
    h('div', { class: wide() ? 'does' : 'bar', style: wide() ? null : 'font-size:16px' }, btn('plain', close, 'Keep it'), btn('del', act, yes))];

  const taskPage = d => {
    const put = o => { ui.draft = { ...ui.draft, ...o }; render(); }, p = S.docs.get(d.p) || current(), mine = timeOf(d), mins = [...new Set([...MINUTES, mine])].sort((a, b) => a - b);
    return [pageTop(d.id ? 'Edit task' : 'New task', 'Close without saving'),
      h('div', { class: 'mid' }, field('task-name', 'Task name', d.t, 80, 'What’s next?', t => put({ t }), saveTask),
        h('div', { class: 'form' },
          choice('When', Object.entries(L), d.s, s => put({ s, r: d.r && s === 'today' })),
          choice('Minutes', mins.map(m => [m, String(m)]), mine, m => put({ m, own: true }), 'nums'),
          choice('Repeat', [[false, 'Off'], [true, 'Daily']], d.r, r => put({ r, s: r ? 'today' : d.s })),
          h('div', { class: 'row' }, h('span', null, 'Project'), h('div', null, btn('wide', () => set({ view: 'pick', assign: true }), p.name, { 'aria-label': 'Project: ' + p.name + '. Change' }))))),
      footer('Save task', saveTask, !R.clean(d.t), d.id && (() => remove(d.id)), true)];
  };

  // Tasks added while another time was set carry that number. If nobody chose it, they follow along too.
  const setMinutes = dm => {
    const was = minutes();
    S.commit([{ id: 'settings', op: 'put', b: { k: 's', dm, v: R.ALWAYS } },
      ...items('t').filter(t => !t.own && t.m === was && t.m !== R.DEFAULT).map(t => ({ id: t.id, op: 'merge', b: { m: R.DEFAULT } }))]);
  };
  // Switching one on lets you hear or feel it at once.
  const flip = (label, k, sample) => choice(label, [[false, 'Off'], [true, 'On']], isOn(k), v => { mem.set(k, v ? null : false); calm(); if (v) feel(sample); render(); });
  const settingsPage = () => [pageTop('Goaly 2.5'),
    h('div', { class: 'mid set' }, h('h1', { class: 'big' }, 'Settings'),
      h('div', { class: 'form' },
        choice('Focus time', MINUTES.map(m => [m, String(m)]), minutes(), setMinutes, 'nums'),
        flip('Sounds', 'sound', 'done'), window.Feel.canBuzz() && flip('Vibration', 'buzz', 'done'), flip('Motion', 'motion', 'tick'),
        h('div', { class: 'row' }, h('span', null, 'Backup'), h('div', null, btn('on', exportAll, 'Export'), btn('on', () => file.click(), 'Import')))),
      h('p', { class: 'small', role: 'status' }, ui.said || trouble() || 'Focus takes ' + minutes() + ' minutes, unless a task has its own time. Everything is saved in your Claude account.'))];

  // ---------- Phone ----------
  const phone = cur => {
    const w = Math.min(size(), 520), room = w - 50, isToday = ui.tab === 'today';
    if (ui.view === 'focus') {
      const f = focusNow(), tall = R.wrap(f.title, fitter(60, 5, room), 9).length > 4, fs = tall ? 46 : 60;
      return [pageTop(cur.name, 'Leave focus'),
        h('div', { class: 'mid center' }, h('h1', { class: 'focus', 'aria-label': f.title }, name(R.wrap(f.title, fitter(fs, 5, room), tall ? 6 : 4), f.share, fs, tall ? 48 : 60, 0)), focusTime(f)),
        h('div', { class: 'bar' }, h('div', { class: 'tabs' }, f.acts.map(([c, t, go]) => btn(c, go, t))), f.now && !ui.flash && ring('Task done', () => finish(f.now, f.next), true))];
    }
    if (ui.view === 'pick') return [pageTop(ui.assign ? 'Move to' : { today: 'Projects, today', week: 'Projects, this week', backlog: 'Projects, backlog' }[ui.tab]),
      h('ul', { class: 'list pick' }, projects().map(p => {
        const on = p.id === (ui.assign ? ui.draft.p : cur.id), l = list(p.id, ui.tab), g = ui.drag && ui.drag.id === p.id ? ui.drag : null, dx = g ? g.dx : 0;
        return h('li', { key: p.id }, h('button', { type: 'button', class: 'proj', 'aria-pressed': String(on), onclick: () => moved ? null : ui.drag ? set({ drag: null }) : pick(p.id), ...(ui.assign ? {} : { ...swipe(p.id, dx), onkeydown: keys(p.id) }) },
          h('span', { class: 't ' + (on ? 'gold' : 'plain'), style: dx < 0 ? 'max-width:210px;white-space:nowrap' : 'max-width:' + (w - 110) + 'px' }, p.name), h('span', { class: 'tag' }, ui.assign || dx < 0 ? '' : isToday ? l.filter(done).length + ' of ' + l.length : String(l.length))),
          !ui.assign && actions(g, dx, p.name, () => openProject(p), () => set({ view: 'ask', ask: p.id, drag: null })));
      })),
      !ui.assign && note(),
      !ui.assign && h('div', { class: 'bar' }, h('span'), ring('New project', () => openProject(null)))];

    const T = list(cur.id, ui.tab), n = T.filter(done).length, F = Math.round(120 * Math.min(1, w / 390)), big = fitter(F, 5, room)(cur.name);
    const info = !T.length ? '' : isToday ? n + ' of ' + T.length + ' done' : ui.tab === 'week' ? T.length + ' this week' : T.length + (T.length === 1 ? ' idea' : ' ideas');
    return [h('h1', titleProps(cur), h('button', { type: 'button', draggable: 'false', onclick: () => moved ? null : openPicker(), ...turn(), 'aria-label': cur.name + (info ? ', ' + info : '') + '. Change project' },
        name(big ? [cur.name] : R.wrap(cur.name, fitter(46, 5, room), 3), isToday ? (T.length ? n / T.length : 0) : null, big ? F : 46, big ? Math.round(F * .783) : 48, big ? -Math.round(F * .058) : -2))),
      h('p', { class: 'count', key: 'count' }, info),
      h('ul', { class: 'list', key: 'list' + cur.id + ui.tab }, T.map(t => {
        const d = done(t), g = ui.drag && ui.drag.id === t.id ? ui.drag : null, dx = g ? g.dx : 0, c = R.chars(t.t), letters = c.filter(x => x !== ' ').length, gold = dx > 0 ? Math.round(Math.min(1, dx / GO) * letters) : 0;
        let i = 0, cut = 0;
        while (cut < c.length && (i < gold || c[cut] === ' ') && gold) { if (c[cut] !== ' ') i++; cut++; }
        return h('li', { key: t.id, class: (fresh === t.id ? 'fresh' : '') + (ui.lift && ui.lift.id === t.id ? ' gone' : ''), style: aside(t, ui.tab) || null }, h('span', { class: 'hint', 'aria-hidden': 'true', style: dx > 40 ? null : 'visibility:hidden' }, 'Focus'),
          h('button', { type: 'button', class: 'task' + (d ? ' did' : ''), 'aria-pressed': String(d), onclick: () => moved ? null : ui.drag ? set({ drag: null }) : mark(t, !d), onkeydown: keys(t.id), ...holdable(t, swipe(t.id, dx, d ? null : () => begin(t.id))), style: `transform:translateX(${Math.max(0, dx)}px);transition:${g && g.on ? 'none' : EASE}` },
            h('span', { class: 't', style: dx < 0 ? 'max-width:210px;white-space:nowrap' : null }, h('span', { class: gold ? 'gold' : 'ink' }, c.slice(0, gold ? cut : c.length).join('')), gold ? h('span', null, c.slice(cut).join('')) : ''),
            t.r && dx >= 0 && h('span', { class: 'tag' }, 'Daily')),
          actions(g, dx, t.t, () => editTask(t), () => remove(t.id)));
      }), !T.length && !ui.quick && h('li', { class: 'empty' }, 'Nothing here yet.'), ui.quick && h('li', { key: 'quick' }, quickLine(ui.tab, L[ui.tab]))),
      note(),
      ui.quick ? h('div', { class: 'bar', key: 'quickbar' }, btn('quiet', quickDetails, 'More options', hold), h('button', { type: 'button', class: 'ring', 'aria-label': 'Add task', onclick: () => addQuick(true), ...hold }, icon('M5 12.5l4.5 4.5L19 7.5', 20, 2)))
        : h('nav', { class: 'bar', key: 'nav', 'aria-label': 'Main' }, h('div', { class: 'tabs' }, Object.entries(L).map(([id, t]) => btn(ui.lift ? (ui.lift.tab === id ? 'gold over' : id === ui.lift.from ? 'quiet' : 'plain') : ui.tab === id ? 'plain' : 'quiet', () => { feel('tick'); set({ tab: id, drag: null }); }, t, { 'aria-pressed': String(ui.tab === id), 'data-list': id }))), h('div', { class: 'ends' }, ring('New task', () => openQuick(ui.tab)), avatar()))];
  };
  const avatar = () => btn('ava', () => set({ view: 'set', drag: null, said: '' }), h('span', null, 'S'), { 'aria-label': 'Settings' });
  const openPicker = () => set({ view: 'pick', assign: false, drag: null });
  const pick = id => { if (ui.assign) return set({ draft: { ...ui.draft, p: id }, assign: false, view: 'edit' }); goTo(id); set({ view: 'list' }); };

  // ---------- Desktop ----------
  const PLAY = 'M8 5.5v13l10.5-6.5z', PEN = 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM14 6.5l3.5 3.5', BIN = 'M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7';
  const tool = (cls, d, label, onclick) => btn(cls, onclick, icon(d, 18, 1.7), { 'aria-label': label, title: label.split(' ')[0] });

  // Type a task straight into a list. Enter adds it and keeps the line open for the next one.
  const toLine = () => setTimeout(() => { const el = document.getElementById('quick'); if (el) el.scrollIntoView({ block: 'nearest' }); }, 60);
  const openQuick = s => { set({ quick: { s, t: '' }, drag: null }); type('quick'); toLine(); };
  const addQuick = more => {
    const q = ui.quick, t = q && R.clean(q.t);
    if (!q) return;
    ui.quick = more && t ? { s: q.s, t: '' } : null;
    if (!t) return render();
    feel('add');
    change([{ id: fresh = newId('t'), op: 'put', b: { k: 't', c: Date.now(), p: current().id, s: q.s, t, m: R.DEFAULT, own: false, ...place({ s: q.s, r: false, d: '' }) } }], 'Task added');
    toLine();
  };
  const hold = { onpointerdown: e => e.preventDefault() }; // keeps the keyboard open
  const quickDetails = () => { const q = ui.quick; ui.quick = null; openTask({ id: '', t: q.t, p: current().id, s: q.s, m: R.DEFAULT, own: false, r: false }); };
  const quickLine = (s, label) => ui.quick && ui.quick.s === s
    ? h('div', { class: 'add', key: 'line' }, h('label', { for: 'quick', class: 'hid' }, 'New task in ' + label), h('input', { id: 'quick', maxlength: 80, autocomplete: 'off', enterkeyhint: 'done', placeholder: 'What’s next?', value: ui.quick.t,
        oninput: e => { ui.quick = { s, t: e.target.value }; }, onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!e.repeat) addQuick(true); } }, onblur: e => { if (!drawing && document.activeElement !== e.target) addQuick(false); } })) // not when the window itself loses focus or the phone is turned
    : !wide() ? null : h('button', { type: 'button', class: 'add', key: 'add', onclick: () => openQuick(s), 'aria-label': 'Add a task to ' + label }, icon(PLUS, 16, 1.8), 'Add task');

  // One list alone: click its title and it opens up. The choice is kept on this device.
  const showOnly = s => { mem.set('solo', s || null); set({ solo: s, quick: null }); };
  const listTitle = (s, label, l) => [h('span', null, label), l.length > 0 && h('span', { class: 'n' }, s === 'today' ? l.filter(done).length + ' of ' + l.length : String(l.length))];

  const desktop = cur => {
    const z = zoom(), room = Math.min(1200, size() - (size() < 1000 ? 80 : 160));
    if (ui.view === 'focus') {
      const f = focusNow(), W = Math.min(640, room), T = Math.round(80 * z), tall = R.wrap(f.title, fitter(T, 4, W), 9).length > 3, fs = tall ? Math.round(56 * z) : T;
      return [pageTop(cur.name, 'Leave focus'),
        h('main', { class: 'focus' }, h('h1', { 'aria-label': f.title }, name(even(f.title, fs, 4, W, tall ? 5 : 3), f.share, fs, Math.round(fs * 1.04), 0)), focusTime(f),
          h('div', { class: 'does' }, f.now && !ui.flash && btn('gold', () => finish(f.now, f.next), 'Done', { 'aria-label': 'Task done' }), f.acts.map(([c, t, go]) => btn(c, go, t))))];
    }
    if (ui.view === 'pick') return [pageTop(ui.assign ? 'Move to' : 'Projects'),
      h('ul', { class: 'pick' }, projects().map(p => { const l = list(p.id, 'today'), on = p.id === (ui.assign ? ui.draft.p : cur.id);
        return h('li', { key: p.id }, btn('proj ' + (on ? 'gold' : 'plain'), () => pick(p.id), p.name, { 'aria-pressed': String(on) }), h('span', { class: 'tag' }, ui.assign || !l.length ? '' : l.filter(done).length + ' of ' + l.length),
          !ui.assign && h('span', { class: 'acts' }, tool('', PEN, 'Edit ' + p.name, () => openProject(p)), tool('del', BIN, 'Delete ' + p.name, () => set({ view: 'ask', ask: p.id })))); })),
      !ui.assign && h('button', { type: 'button', class: 'add', onclick: () => openProject(null), 'aria-label': 'New project' }, icon(PLUS, 16, 1.8), 'New project'),
      !ui.assign && note()];

    const T = list(cur.id, 'today'), n = T.filter(done).length, F = Math.round(112 * z), W = room - 150, tall = Math.round(.8 * F), big = fitter(F, 4, W)(cur.name),
      // Every name keeps to the same height, so the lists never move when the project changes
      M = [64, 56, 48].map(x => Math.round(x * z)).find(x => fitter(x, 4, W)(cur.name)) || Math.floor(tall / 2 / 1.04), info = T.length ? n + ' of ' + T.length + ' done' : '';
    return [h('div', { class: 'top', key: 'top', style: `top:calc(var(--air) + ${tall / 2 - 22}px)` }, avatar()),
      h('h1', titleProps(cur, tall), h('button', { type: 'button', draggable: 'false', onclick: () => moved ? null : openPicker(), ...turn(), title: 'Change project', 'aria-label': cur.name + (info ? ', ' + info : '') + '. Change project' },
        name(big ? [cur.name] : R.wrap(cur.name, fitter(M, 4, W), 2), T.length ? n / T.length : 0, big ? F : M, Math.round(big ? .8 * F : 1.04 * M), -Math.round((big ? F : M) * .05)))),
      h('main', { class: 'cols' + (ui.solo ? ' solo' : ''), key: 'cols' }, Object.entries(L).map(([s, label]) => { const l = list(cur.id, s);
        return h('section', { key: s, class: s + (ui.solo === s ? ' on' : '') + (ui.lift && ui.lift.s === s && ui.lift.from !== s ? ' onto' : '') },
          h('h2', { class: 'head' }, h('button', { type: 'button', 'aria-expanded': String(ui.solo === s), title: ui.solo === s ? 'Show all lists' : 'Open ' + label, onclick: () => showOnly(ui.solo === s ? '' : s) }, listTitle(s, label, l), ui.solo === s && h('span', { class: 'back' }, 'All lists'))),
          h('ul', null, l.map(t => { const d = done(t);
            return h('li', { key: t.id, class: (fresh === t.id ? 'fresh' : '') + (ui.lift && ui.lift.id === t.id ? ' gone' : ''), style: aside(t, s) || null, ...holdable(t, {}) },
              h('button', { type: 'button', class: 'task' + (d ? ' did' : ''), 'aria-pressed': String(d), draggable: 'false', onclick: () => moved ? null : mark(t, !d) }, h('span', { class: 't' }, h('span', { class: 'ink' }, t.t)), t.r && h('span', { class: 'tag' }, 'Daily')),
              h('div', { class: 'acts' }, !d && tool('gold', PLAY, 'Focus on ' + t.t, () => { ui.tab = s; begin(t.id); }), tool('', PEN, 'Edit ' + t.t, () => { editTask(t); }), tool('del', BIN, 'Delete ' + t.t, () => { remove(t.id); }))); })),
          quickLine(s, label)); })),
      h('div', { class: 'bar' }, note())];
  };

  // ---------- Drawing ----------
  let waited = false, drawing = false;
  function render() {
    const big = wide(), cls = big ? 'dk' : 'ph', all = projects();
    let page;
    if (!S.ready) {
      const t = S.problem === 'lost' ? 'Goaly can’t open your tasks here. Sign in to Claude and open it again.' : S.problem ? 'Can’t reach your tasks yet. Still trying.' : waited ? 'Opening…' : '';
      page = [h('header', null, h('span', { role: 'status' }, t))];
    } else if (ui.view === 'set') page = settingsPage();
    else if (ui.view === 'replace') { const n = k => [...ui.file.values()].filter(b => b.k === k).length;
      page = question('Import', 'Replace everything?', 'The backup has ' + (n('p') === 1 ? '1 project' : n('p') + ' projects') + ' and ' + many(n('t')) + '. What you have now goes away.', 'Replace', replaceAll); }
    else if (!all.length) page = projectPage(ui.view === 'proj' && ui.pd ? ui.pd : ui.pd = { id: '', t: ui.pd && !ui.pd.id ? ui.pd.t : '' });
    else if (ui.view === 'proj' && ui.pd) page = projectPage(ui.pd);
    else if (ui.view === 'ask' && S.docs.has(ui.ask)) { const n = tasks(ui.ask).length; page = question('Delete project', 'Delete ' + S.docs.get(ui.ask).name + '?', !n ? 'It has no tasks.' : n === 1 ? 'Its 1 task goes too.' : 'Its ' + n + ' tasks go too.', 'Delete', () => removeProject(ui.ask)); }
    else if (ui.view === 'edit' && ui.draft) page = taskPage(ui.draft);
    else { if (ui.view === 'ask') ui.view = 'pick'; if (ui.view === 'edit' || ui.view === 'proj') ui.view = 'list'; page = (big ? desktop : phone)(current()); }
    if (S.ready && !all.length && ui.view !== 'set' && ui.view !== 'replace' && ui.toast) page.splice(-1, 0, note());
    drawing = true;
    window.draw(root, [h('div', { class: cls + (S.ready && ui.view === 'focus' && ui.focus && ui.focus.id && ui.focus.at ? ' run' : '') + (!big && ui.quick ? ' typing' : '') + (ui.lift ? ' lifting' : '') + (big && S.ready && ((ui.view !== 'list' && ui.view !== 'focus') || !all.length) ? ' sheet' : ''), key: cls + (S.ready ? ui.view : 'wait') }, page, ghost())]);
    drawing = false;
    keepDraft();
  }

  // A half-written task survives a reload, an update of Goaly or a press on Back.
  let kept = '';
  const draftNow = () => ui.view === 'edit' && ui.draft ? { view: 'edit', draft: ui.draft, tab: ui.tab } : ui.view === 'proj' && ui.pd ? { view: 'proj', pd: ui.pd, tab: ui.tab } : null;
  const keepDraft = () => { if (!S.ready) return; const d = draftNow(), s = JSON.stringify(d); if (s !== kept) { kept = s; mem.set('draft', d && { ...d, at: Date.now() }); } };

  let restored = false;
  const restore = () => {
    restored = true;
    const f = mem.get('focus'), d = mem.get('draft'), n = Date.now();
    if (f && f.id && n - (f.at || f.seen || n) < 12 * 3600e3 && S.docs.has(f.id) && !done(S.docs.get(f.id)) && S.docs.has(f.p)) {
      goTo(f.p); Object.assign(ui, { tab: S.docs.get(f.id).s, view: 'focus', focus: { id: f.id, acc: f.acc || 0, at: f.at || 0 } });
    } else { mem.set('focus', null); if (d && n - d.at < 1800e3 && (d.draft ? d.draft.t.trim() && (!d.draft.id || S.docs.has(d.draft.id)) : d.pd && d.pd.t.trim())) { const { at, ...o } = d; Object.assign(ui, o); } }
  };
  S.onchange = () => { if (S.ready && !restored) restore(); render(); };

  // A new day opens on Today, unless you are in the middle of something.
  const newDay = () => {
    const d = R.dayKey(Date.now());
    if (d === today) return false;
    today = d;
    if (ui.view === 'list' && !ui.quick) ui.tab = 'today';
    render();
    return true;
  };
  // Rings once when the focus time runs out while Goaly is open.
  let counting = '';
  const timeUp = () => {
    const f = ui.focus, t = ui.view === 'focus' && f && f.at && !ui.flash && S.docs.get(f.id);
    if (!t) { counting = ''; return; }
    const over = R.elapsed(f, Date.now()) >= timeOf(t) * 60000;
    if (over && counting === f.id) feel('up');
    counting = over ? '' : f.id;
  };
  setInterval(() => {
    timeUp();
    if (!newDay() && ui.view === 'focus' && ui.focus && ui.focus.at && !ui.flash) render();
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !newDay()) render(); });
  addEventListener('keydown', e => {
    if (!wide() || !S.ready || ui.view !== 'list' || ui.quick || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !projects().length || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase(), s = ui.solo || 'today', t = list(current().id, s).find(x => !done(x));
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') return step(e.key === 'ArrowRight' ? 1 : -1);
    if (k === 'n') { e.preventDefault(); openQuick(s); } else if (k === 'p') { e.preventDefault(); openPicker(); } else if (k === 'f' && t) { ui.tab = s; begin(t.id); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (ui.quick) set({ quick: null }); else if (ui.solo && wide() && ui.view === 'list') showOnly(''); else if (ui.drag) set({ drag: null }); else if (ui.view !== 'list' && projects().length) close(); } });
  // After a mouse click no button keeps the keyboard outline, so the next key doesn't draw a box around it.
  addEventListener('click', e => { const el = document.activeElement; if (e.detail && wide() && el && el.tagName === 'BUTTON') el.blur(); });
  // Focus: after 3 seconds without a touch, the mouse or a key, only the task and its time stay (see .still in app.css).
  let stillTimer, mouse = '', woke = false;
  const wake = () => { root.classList.remove('still'); clearTimeout(stillTimer); stillTimer = setTimeout(() => root.classList.add('still'), 3000); };
  addEventListener('pointermove', e => { const at = e.clientX + ',' + e.clientY; if (at !== mouse) { mouse = at; wake(); } }, { passive: true }); // browsers also report moves when only the page changed
  // The tap that brings the buttons back must not press one of them.
  addEventListener('pointerdown', () => { woke = root.classList.contains('still') && !!root.querySelector('.run'); }, { passive: true, capture: true });
  addEventListener('click', e => { if (woke && e.detail) { woke = false; e.stopPropagation(); e.preventDefault(); } }, true);
  for (const k of ['pointerdown', 'keydown', 'wheel']) addEventListener(k, wake, { passive: true, capture: true });
  wake();
  addEventListener('resize', () => { if (ui.quick) toLine(); }); // the phone keyboard just opened
  let lastW = 0;
  new ResizeObserver(() => { const w = size(); if (w !== lastW) { lastW = w; ui.drag = null; render(); } }).observe(root);
  if (document.fonts) document.fonts.load('600 60px Geist').then(render, () => {});
  setTimeout(() => { waited = true; if (!S.ready) render(); }, 700);
  render();
  S.start();
}
