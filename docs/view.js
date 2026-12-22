// A very small renderer. h() describes the page, draw() changes only what is different.
// Keeping the same elements lets the letters fade to gold and keeps the cursor in a field.
{
  window.h = (tag, props, ...kids) => ({ tag, props: props || {}, kids: kids.flat(9).filter(k => k != null && k !== false && k !== '').map(k => typeof k === 'object' ? k : String(k)) });

  const SVG = 'http://www.w3.org/2000/svg';
  const make = (v, svg) => {
    if (typeof v === 'string') return document.createTextNode(v);
    const el = svg || v.tag === 'svg' ? document.createElementNS(SVG, v.tag) : document.createElement(v.tag);
    el._p = {}; el._tag = v.tag; el._key = v.props.key;
    return el;
  };
  const props = (el, next) => {
    const old = el._p;
    for (const k in old) if (!(k in next)) set(el, k, null);
    for (const k in next) if (next[k] !== old[k] || k === 'value') set(el, k, next[k]);
    el._p = next;
  };
  const set = (el, k, v) => {
    if (k === 'key') return;
    if (k.startsWith('on')) {
      const type = k.slice(2).toLowerCase();
      if (!el._on) el._on = {};
      if (!(type in el._on)) el.addEventListener(type, e => el._on[type] && el._on[type](e));
      el._on[type] = v;
    } else if (k === 'value') { if (el.value !== v) el.value = v == null ? '' : v; }
    else if (v == null || v === false) el.removeAttribute(k);
    else el.setAttribute(k, v === true ? '' : v);
  };
  window.draw = (el, kids, svg) => {
    const free = [...el.childNodes], keyed = new Map();
    for (const n of free) if (n._key != null) keyed.set(n._key, n);
    let at = 0;
    for (const v of kids) {
      let n;
      if (typeof v !== 'string' && v.props.key != null) { n = keyed.get(v.props.key); if (n && n._tag !== v.tag) n = null; }
      else n = free.find(x => x && x._key == null && (typeof v === 'string' ? x.nodeType === 3 : x._tag === v.tag));
      if (n) free[free.indexOf(n)] = null; else n = make(v, svg);
      if (typeof v === 'string') { if (n.data !== v) n.data = v; }
      else { window.draw(n, v.kids, svg || v.tag === 'svg'); props(n, v.props); }
      if (el.childNodes[at] !== n) el.insertBefore(n, el.childNodes[at] || null);
      at++;
    }
    for (const n of free) if (n) n.remove();
  };
}
