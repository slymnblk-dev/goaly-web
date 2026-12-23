// Works offline, and the phone's Back button closes the open page instead of leaving Goaly.
{
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  const app = document.getElementById('app');
  const page = () => app.querySelector('header .x, #quick');
  let added = !!(history.state && history.state.goaly), skip = false; // true after a reload with a page open
  const sync = () => {
    if (page() && !added) { added = true; history.pushState({ goaly: 1 }, ''); }
    else if (!page() && added) { added = false; skip = true; history.back(); }
  };
  addEventListener('popstate', () => {
    if (skip) { skip = false; sync(); return; }
    added = false;
    const x = page();
    if (x && x.id === 'quick') dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); else if (x) x.click();
    sync();
  });
  new MutationObserver(() => { if (!skip) sync(); }).observe(app, { childList: true, subtree: true });
  sync();
}
