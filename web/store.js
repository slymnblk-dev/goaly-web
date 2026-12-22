// Stand-alone Goaly: everything is stored on this device, in this browser. No account, no server.
{
  const R = window.Rules, KEY = 'goaly.data';
  const Store = window.Store = { docs: new Map(), ready: false, live: true, problem: '', onchange: () => {} };
  const read = () => {
    const text = localStorage.getItem(KEY);
    if (!text) return new Map();
    try { return new Map(JSON.parse(text)); }
    catch (e) { localStorage.setItem(KEY + '.damaged', text); return new Map(); } // never overwrite what can't be read
  };

  Store.commit = ops => {
    const u = Date.now();
    let m = Store.docs;
    try { m = read(); } catch (e) {} // another tab may have saved something since
    m = new Map(m);
    for (const o of ops) R.apply(m, o.op === 'del' ? o : { ...o, b: { ...o.b, u } });
    try { localStorage.setItem(KEY, JSON.stringify([...m])); Store.problem = ''; Store.docs = m; }
    catch (e) { Store.problem = 'full'; }
    Store.onchange();
  };
  Store.everything = async () => read();
  Store.start = async () => {
    try { Store.docs = read(); Store.ready = true; } catch (e) { Store.problem = 'lost'; }
    Store.onchange();
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {} // ask the browser not to clear it
  };
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) { Store.docs = read(); Store.onchange(); } });

  // The app asks for "downloads" to save a backup. Here that is an ordinary browser download.
  window.claude = { use: async name => name !== 'downloads' ? null : { save: async ({ filename, data }) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return { status: 'saved' };
  } } };
}
