// Goaly's storage: one private document per project and task, in the viewer's own Claude account.
// The page never waits for it. A change shows at once, is kept on the device, and is sent until it arrives.
{
  const R = window.Rules;
  const Store = window.Store = {
    docs: new Map(), // what the page shows: saved items plus changes still on their way
    ready: false,    // something real to show
    live: false,     // the storage itself has answered
    problem: '',     // '', 'slow', 'late', 'lost', 'full'
    onchange: () => {}
  };
  let col = null, all = null, saved = new Map(), key = '', fails = 0, resting = false, since = 0;
  const wait = new Map(), busy = new Set();

  const keep = () => { try { wait.size ? localStorage.setItem(key, JSON.stringify([...wait.values()])) : localStorage.removeItem(key); } catch (e) {} };
  const show = () => {
    const m = new Map(saved);
    for (const o of wait.values()) R.apply(m, o);
    Store.docs = m;
    Store.onchange();
  };

  Store.commit = ops => {
    const u = Date.now();
    for (const o of ops) wait.set(o.id, R.join(wait.get(o.id), o.op === 'del' ? { id: o.id, op: 'del', u } : { id: o.id, op: o.op, b: { ...o.b, u } }));
    keep(); show(); pump();
  };

  const pump = () => {
    if (!wait.size) { since = 0; if (Store.problem === 'late') { Store.problem = ''; show(); } return; }
    if (!since) { since = Date.now(); setTimeout(late, 6500); }
    if (!Store.live || resting) return;
    for (const [id, o] of wait) { if (busy.size >= 5) break; if (!busy.has(id)) send(id, o); }
  };
  const late = () => { if (since && Date.now() - since > 6000 && !Store.problem) { Store.problem = 'late'; Store.onchange(); } };

  const send = async (id, o) => {
    busy.add(id);
    const arrived = () => { if (wait.get(id) === o) wait.delete(id); };
    try {
      const ref = col.doc(id);
      if (o.op === 'del') await ref.delete(); else if (o.op === 'put') await ref.set(o.b); else await ref.update(o.b);
      R.apply(saved, o); arrived(); fails = 0;
    } catch (e) {
      const c = e && e.code;
      if (c === 'invalid_argument' || c === 'transform_error') arrived(); // the item was deleted on another device
      else if (c === 'quota_exceeded') { arrived(); Store.problem = 'full'; }
      else {
        if (c === 'revoked' || c === 'not_granted') Store.problem = 'lost';
        resting = true;
        setTimeout(() => { resting = false; pump(); }, Math.min(30000, 1000 * 2 ** fails++));
      }
    }
    busy.delete(id); keep(); show(); pump();
  };

  const listen = () => {
    let slow = setTimeout(() => { Store.problem = Store.problem || 'slow'; Store.onchange(); }, 10000);
    // Tasks finished on earlier days stay stored but are not loaded, so the app stays fast.
    all.where('v', '>=', R.dayKey(Date.now(), 2)).onSnapshot(snap => {
      saved = new Map(snap.docs.map(d => [d.id, { ...d.data() }]));
      if (!snap.metadata.fromCache) {
        clearTimeout(slow);
        if (Store.problem === 'slow') Store.problem = '';
        if (!Store.live) for (const [id, o] of wait) { // changes left from a visit that ended offline
          const s = saved.get(id), mine = o.op === 'del' ? o.u : o.b.u;
          if (s && s.u > mine) wait.delete(id);
        }
        Store.live = Store.ready = true;
      } else if (saved.size) Store.ready = true;
      show(); pump();
    }, e => {
      clearTimeout(slow);
      Store.live = false;
      if (e && e.code === 'unavailable') setTimeout(listen, 5000);
      Store.problem = e && e.code === 'unavailable' ? 'slow' : 'lost';
      Store.onchange();
    });
  };

  // Everything, with finished tasks from earlier days too. For the backup.
  Store.everything = async () => {
    const snap = await all.get();
    if (snap.metadata.fromCache) throw new Error('not reached');
    const m = new Map(snap.docs.map(d => [d.id, { ...d.data() }]));
    for (const o of wait.values()) R.apply(m, o);
    return m;
  };

  Store.start = async () => {
    const slow = setTimeout(() => { Store.problem = 'slow'; Store.onchange(); }, 10000);
    const use = n => window.claude && window.claude.use ? window.claude.use(n).catch(() => null) : null;
    const [db, user] = await Promise.all([use('db'), use('user')]);
    const id = user && await user.id();
    clearTimeout(slow);
    if (!db || !id) { Store.problem = 'lost'; Store.onchange(); return; }
    Store.problem = '';
    all = col = db.collection('data/users/' + id);
    key = 'goaly.waiting.' + id;
    try { for (const o of JSON.parse(localStorage.getItem(key) || '[]')) if (o && o.id) wait.set(o.id, wait.has(o.id) ? R.join(o, wait.get(o.id)) : o); } catch (e) {}
    listen();
  };
  addEventListener('online', () => { fails = 0; pump(); });
}
