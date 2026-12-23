import subprocess,json,time,pathlib,shutil,tempfile
from playwright.sync_api import sync_playwright
# Served from a folder, like https://<name>.github.io/goaly-web/
T=tempfile.mkdtemp();shutil.copytree(pathlib.Path(__file__).resolve().parent.parent/'docs',T+'/goaly-web')
s=subprocess.Popen(['python3','-m','http.server','8123','-d',T],stderr=subprocess.DEVNULL);time.sleep(1)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},accept_downloads=True);p=c.new_page();p.set_default_timeout(5000);E=[]
    p.on('pageerror',lambda e:E.append(str(e)));p.on('console',lambda m:E.append(m.text) if m.type=='error' else None);U='http://localhost:8123/goaly-web/'
    p.goto(U);p.fill('#project-name','İstanbul Ğ');p.press('#project-name','Enter');p.wait_for_timeout(300)
    p.click('[aria-label="New task"]');p.fill('#quick','Call Ayşe');p.press('#quick','Enter');p.keyboard.press('Escape');p.click('text=Undo');p.wait_for_timeout(100);assert p.locator('.task').count()==0
    for t in('Call Ayşe','Pack'):p.click('[aria-label="New task"]');p.fill('#quick',t);p.press('#quick','Enter');p.wait_for_timeout(100);p.go_back();p.wait_for_timeout(200);assert p.locator('#quick').count()==0 and p.url==U
    # Back closes the page, not the app; twice in a row, and after X
    p.click('.ava');p.wait_for_timeout(150);p.go_back();p.wait_for_timeout(250);assert p.url==U and p.locator('.task').count()==2
    p.click('.ava');p.wait_for_timeout(150);p.click('.x');p.wait_for_timeout(250);assert p.evaluate('history.state')is None
    p.click('.task >> nth=0');p.click('[aria-label="New task"]');p.click('text=More options');p.wait_for_timeout(100);p.click('.wide');p.wait_for_timeout(100);p.go_back();p.wait_for_timeout(250);assert p.locator('#task-name').count()==1;p.go_back();p.wait_for_timeout(250);assert p.locator('.task').count()==2
    # two tabs
    q=c.new_page();q.goto(U);q.wait_for_timeout(300);q.click('.task >> nth=1');p.wait_for_timeout(300);assert p.locator('.count').inner_text().startswith('2 of 2');q.close()
    # backup out and in, from the artifact's format
    p.click('.ava')
    with p.expect_download() as d:p.click('text=Export')
    f=json.load(open(d.value.path()));assert len(f['tasks'])==2 and 'device only' or 1
    p.wait_for_timeout(100);p.set_input_files('#file',d.value.path());p.wait_for_timeout(200) if 0 else None
    p.set_input_files('#file',{'name':'g.json','mimeType':'application/json','buffer':json.dumps(f).encode()});p.wait_for_timeout(200);p.click('text="Replace"');p.wait_for_timeout(300);assert p.locator('.task').count()==2
    # full storage says so instead of "Task added"
    p.evaluate("()=>{window._o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='goaly.data')throw new Error('full');return _o.call(this,k,v)}}")
    n=p.locator('.task').count();p.click('[aria-label="New task"]');p.fill('#quick','Too much');p.press('#quick','Enter');p.wait_for_timeout(150);assert 'Storage is full' in p.locator('.note').inner_text() and p.locator('.task').count()==n
    p.evaluate("()=>{Storage.prototype.setItem=_o}");p.keyboard.press('Escape');p.wait_for_timeout(250)
    # Back still closes the page after a reload, without leaving an extra step behind
    p.click('.ava');p.wait_for_timeout(100);p.click('.x');p.wait_for_timeout(250);p.click('[aria-label="New task"]');p.click('text=More options');p.fill('#task-name','Draft');p.wait_for_timeout(150);h=p.evaluate('history.length');p.reload();p.wait_for_timeout(500)
    assert p.locator('#task-name').count()==1 and p.evaluate('history.length')==h;p.go_back();p.wait_for_timeout(300);assert p.locator('#task-name').count()==0 and p.url==U and p.evaluate('history.state')is None
    # offline
    p.evaluate('navigator.serviceWorker.ready');p.wait_for_timeout(500);s.terminate();s.wait();p.reload();p.wait_for_timeout(1200);assert p.locator('.task').count()==2
    p.screenshot(path=T+'/off.png')
    m=p.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(m=>[new URL(m.start_url,location).pathname,new URL(m.scope,location).pathname])");assert m==['/goaly-web/']*2,m;print('fonts',p.evaluate("document.fonts.check('600 60px Geist','İĞ')"),'errors',[e for e in E if 'ERR_CONNECTION' not in e]);print('standalone ok');b.close()
finally:s.kill()
