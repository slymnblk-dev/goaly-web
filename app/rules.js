// Goaly's rules as plain functions, with no page code, so they can be tested alone.
{
  const LISTS = { today: 'Today', week: 'Week', backlog: 'Backlog' };
  const ALWAYS = '9'; // sorts after every date, so open items always match the query

  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const chars = t => seg ? Array.from(seg.segment(t), x => x.segment) : Array.from(t);
  const clean = t => String(t).trim().replace(/\s+/g, ' ');

  // Local calendar day, never UTC. back = days to go back.
  const dayKey = (now, back) => {
    const d = new Date(now);
    if (back) d.setDate(d.getDate() - back);
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };

  // A task keeps the day it was done. A new day needs no saving: it only changes how that day reads.
  const isDone = (t, today) => !!t.d && t.d >= today;
  const isVisible = (t, today) => !!t.r || !t.d || t.d >= today;
  const until = (d, r) => d && !r ? d : ALWAYS;

  // A task follows the focus time from Settings until it gets its own (own). Older tasks have no such mark:
  // there 25, the first default, means nobody chose it.
  const DEFAULT = 25;
  const minutes = (t, setting) => t.own || t.m !== DEFAULT ? t.m : setting;

  // Tasks are sorted by c. A place between two others is a number between theirs; null means there is no room left.
  const between = (a, b, now) => {
    if (a === undefined) return b === undefined ? now : b - 1000;
    if (b === undefined) return Math.min(a + 1000, Math.max(now, a + 1));
    const m = (a + b) / 2;
    return m > a && m < b ? m : null;
  };

  // Whole letters only. At least one once something is done, never all before everything is.
  const fill = (total, share) => {
    if (!(share > 0)) return 0;
    if (share >= 1) return total;
    return Math.min(total - 1, Math.max(1, Math.round(share * total)));
  };
  // share null means plain, without progress.
  const paint = (lines, share) => {
    const total = lines.reduce((n, l) => n + chars(l).filter(c => c !== ' ').length, 0);
    const n = share === null ? 0 : fill(total, share);
    let i = 0;
    return lines.map(l => chars(l).map(t => {
      const on = i < n, d = Math.min(i * 18, 400);
      if (t !== ' ') i++;
      return { t, d, c: share === null ? 'plain' : on ? 'gold' : 'rest' };
    }));
  };

  // fits(text) says whether a text fits on one line.
  const wrap = (name, fits, max) => {
    const out = [];
    let line = '';
    for (let w of name.split(' ')) {
      if (line && fits(line + ' ' + w)) { line += ' ' + w; continue; }
      if (line) out.push(line);
      let c = chars(w);
      while (c.length > 1 && !fits(c.join(''))) {
        let k = c.length - 1;
        while (k > 1 && !fits(c.slice(0, k).join(''))) k--;
        out.push(c.slice(0, k).join(''));
        c = c.slice(k);
      }
      line = c.join('');
    }
    out.push(line);
    if (out.length > max) {
      out.length = max;
      let l = chars(out[max - 1]);
      while (l.length > 1 && !fits(l.join('') + '…')) l = l.slice(0, -1);
      out[max - 1] = l.join('').trimEnd() + '…';
    }
    return out;
  };

  const taken = (name, projects, id) => {
    const t = clean(name).toLocaleLowerCase();
    return projects.some(p => p.id !== id && p.name.toLocaleLowerCase() === t);
  };

  // Focus time comes from the clock, so it stays right after sleep or a restart.
  const elapsed = (f, now) => f.acc + (f.at ? Math.max(0, now - f.at) : 0);

  // Changes waiting to be saved: joins a new change to the one already waiting for the same item.
  const join = (a, b) => {
    if (!a || b.op !== 'merge' || a.op === 'del') return b;
    return { id: b.id, op: a.op, b: { ...a.b, ...b.b } };
  };
  const apply = (map, o) => {
    if (o.op === 'del') map.delete(o.id);
    else if (o.op === 'put') map.set(o.id, o.b);
    else if (map.has(o.id)) map.set(o.id, { ...map.get(o.id), ...o.b });
    return map;
  };
  const invert = (map, ops) => ops.map(o => {
    const old = map.get(o.id);
    if (!old) return { id: o.id, op: 'del' };
    if (o.op !== 'merge') return { id: o.id, op: 'put', b: old };
    return { id: o.id, op: 'merge', b: Object.fromEntries(Object.keys(o.b).map(k => [k, k in old ? old[k] : false])) };
  });

  // Reads a backup file. Returns null unless every part of it makes sense.
  const readBackup = text => {
    let f;
    try { f = JSON.parse(text); } catch (e) { return null; }
    if (!f || f.app !== 'goaly' || !Array.isArray(f.projects) || !Array.isArray(f.tasks) || !f.projects.length) return null;
    const id = x => typeof x === 'string' && /^[pt]_[A-Za-z0-9-]{1,60}$/.test(x), num = x => Number.isFinite(x);
    const docs = new Map(), names = new Set();
    for (const p of f.projects) {
      if (!p || !id(p.id) || docs.has(p.id) || typeof p.name !== 'string') return null;
      const name = chars(clean(p.name)).slice(0, 50).join('');
      if (!name || names.has(name.toLocaleLowerCase())) return null;
      names.add(name.toLocaleLowerCase());
      docs.set(p.id, { k: 'p', name, c: num(p.c) ? p.c : 0, v: ALWAYS });
    }
    for (const t of f.tasks) {
      if (!t || !id(t.id) || docs.has(t.id) || typeof t.t !== 'string' || !LISTS[t.s] || (docs.get(t.p) || {}).k !== 'p') return null;
      const name = chars(clean(t.t)).slice(0, 80).join('');
      if (!name) return null;
      const r = !!t.r && t.s === 'today', d = /^\d{4}-\d\d-\d\d$/.test(t.d) ? t.d : '';
      docs.set(t.id, { k: 't', p: t.p, s: t.s, t: name, m: num(t.m) && t.m >= 1 && t.m <= 600 ? Math.round(t.m) : DEFAULT, own: t.own === true, r, d, c: num(t.c) ? t.c : 0, v: until(d, r) });
    }
    return docs;
  };
  const writeBackup = (all, now) => {
    const of = k => [...all].filter(([, b]) => b.k === k), projects = of('p').map(([id, b]) => ({ id, name: b.name, c: b.c }));
    const known = new Set(projects.map(p => p.id));
    return JSON.stringify({ app: 'goaly', version: 1, saved: new Date(now).toISOString(), projects,
      tasks: of('t').filter(([, b]) => known.has(b.p)).map(([id, b]) => ({ id, p: b.p, s: b.s, t: b.t, m: b.m, own: !!b.own, r: b.r, d: b.d, c: b.c })) }, null, 1);
  };

  const Rules = { LISTS, ALWAYS, DEFAULT, minutes, between, chars, clean, dayKey, isDone, isVisible, until, fill, paint, wrap, taken, elapsed, join, apply, invert, readBackup, writeBackup };
  if (typeof module !== 'undefined') module.exports = Rules; else window.Rules = Rules;
}
