import pathlib,shutil,hashlib,json
# Puts the ready-to-host app in docs/. Run: python3 build.py
R=pathlib.Path(__file__).resolve().parent;A=R/'app';S=R/'web';O=R/'docs'
shutil.rmtree(O,ignore_errors=True);O.mkdir()
def sub(t,a,b):
    assert t.count(a)==1,(a,t.count(a));return t.replace(a,b)
app=(A/'app.js').read_text()
app=sub(app,'Everything is saved in your Claude account.','Everything is saved on this device only.')
app=sub(app,'Goaly can’t open your tasks here. Sign in to Claude and open it again.','This browser blocks saving. Turn off private mode and open Goaly again.')
app=sub(app,"'Export isn’t available here. Open Goaly in a browser.'","'Export isn’t available here.'")
(O/'app.js').write_text(app)
for f in('rules.js','view.js','feel.js'):shutil.copy(A/f,O/f)
for f in('store.js','pwa.js'):shutil.copy(S/f,O/f)
F=S/'fonts'
for k in('latin','latin-ext'):shutil.copy(F/f'geist-{k}-wght-normal.woff2',O/f'geist-{k}.woff2')
shutil.copy(F/'LICENSE',O/'geist-LICENSE.txt')
import re
css=(F/'index.css').read_text();rng=lambda k:re.search(r'geist-'+k+r'-wght-normal.*?unicode-range:\s*([^;]+);',css,re.S).group(1)
faces=''.join(f"@font-face{{font-family:Geist;font-weight:100 900;font-display:swap;src:url(geist-{k}.woff2) format('woff2');unicode-range:{rng(k)}}}\n" for k in('latin-ext','latin'))
(O/'app.css').write_text(faces+(A/'app.css').read_text())
h=(A/'index.html').read_text()
h=re.sub(r'<meta name="claude:search".*?>\n','<meta name="description" content="A calm to-do app. One project at a time.">\n<meta name="robots" content="noindex">\n',h)
h=re.sub(r'<link href="https://fonts.*?>\n','<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n',h)
h=sub(h,'<script src="app.js"></script>','<script src="app.js"></script>\n<script src="pwa.js"></script>');assert 'claude' not in h and 'googleapis' not in h
(O/'index.html').write_text(h)
for s in(192,512):shutil.copy(S/f'icon-{s}.png',O/f'icon-{s}.png')
(O/'manifest.webmanifest').write_text(json.dumps({'name':'Goaly','short_name':'Goaly','description':'A calm to-do app.','start_url':'./','scope':'./','display':'standalone','background_color':'#0C0C0D','theme_color':'#0C0C0D','icons':[{'src':f'icon-{s}.png','sizes':f'{s}x{s}','type':'image/png','purpose':p} for s in(192,512) for p in('any','maskable')]},indent=1))
files=sorted(p.name for p in O.iterdir() if p.suffix!='.txt' and p.name!='.nojekyll');v=hashlib.sha256(b''.join((O/f).read_bytes() for f in files)).hexdigest()[:10]
(O/'sw.js').write_text("""// Newest version when online, the saved copy when offline or slow.
const CACHE = 'goaly-%s', FILES = %s;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('goaly-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; });
  const slow = new Promise(r => setTimeout(r, 3000)).then(saved).then(r => r || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
"""%(v,json.dumps(['./']+files)))
(O/'.nojekyll').write_text('')
print(v,sorted(p.name for p in O.iterdir()))
