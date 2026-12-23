from app_test import *
import os;os.makedirs(D+'tests/shots',exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    # ---- phone
    p=ctx(b,390,844,seed);shot(p,'FinalProject')
    B=lambda s:{k:round(v,1) for k,v in p.locator(s).first.bounding_box().items()}
    print('name',B('.name'),'task',B('.task'),'nav',B('nav'),'ring',B('.ring'))
    p.click('.task:has-text("Fix the signup")');p.wait_for_timeout(150);assert srv(p,'t_2')['d']==T and srv(p,'t_2')['v']==T
    assert p.locator('.count').inner_text().startswith('2 of 4');p.click('.task:has-text("Fix the signup")');p.wait_for_timeout(150);assert srv(p,'t_2')['d']==''
    pull(p,'Reply to beta',95);shot(p,'SwipeFocus');p.mouse.up();p.wait_for_timeout(300);assert p.locator('.task').count()==4  # not far enough
    pull(p,'Fix the signup',-100);p.mouse.up();shot(p,'SwipeEdit');assert srv(p,'t_2')['d']==''
    p.click('[aria-label="Edit Fix the signup bug"]');shot(p,'TaskEdit')
    p.fill('#task-name','  Fix   the signup form ');p.click('text=Week');p.click('.ring');p.wait_for_timeout(200)
    assert srv(p,'t_2')['t']=='Fix the signup form' and srv(p,'t_2')['s']=='week';assert 'Moved to Week' in p.locator('.note').inner_text()
    p.click('text=Undo');p.wait_for_timeout(200);assert srv(p,'t_2')['t']=='Fix the signup bug' and srv(p,'t_2')['s']=='today'
    pull(p,'Fix the signup',-100);p.mouse.up();p.wait_for_timeout(300);p.click('[aria-label="Delete Fix the signup bug"]');shot(p,'TaskDeleted');assert srv(p,'t_2') is None
    p.click('text=Undo');p.wait_for_timeout(200);assert srv(p,'t_2')['m']==25
    pull(p,'Review landing',140);p.mouse.up();p.wait_for_timeout(300);assert p.locator('.time').count()==0 # done: no focus
    pull(p,'Fix the signup',130);p.mouse.up();p.wait_for_timeout(300);assert '25 min left' in p.locator('.time').inner_text()
    p.evaluate("()=>{const n=Date.now;Date.now=()=>n()+18*60000}");p.wait_for_timeout(1100);assert '7 min left' in p.locator('.time').inner_text();shot(p,'FinalFocus')
    p.click('text=Pause');p.evaluate("()=>{const n=Date.now;Date.now=()=>n()+5*60000}");p.wait_for_timeout(1100);assert '7 min left' in p.locator('.time').inner_text();p.click('text=Resume')
    p.evaluate("()=>{const n=Date.now;Date.now=()=>n()+9*60000}");p.wait_for_timeout(1100);assert 'Time’s up' in p.locator('.time').inner_text()
    p.dblclick('[aria-label="Task done"]');p.wait_for_timeout(100);assert p.locator('.time').inner_text()=='Done';p.wait_for_timeout(1400);assert srv(p,'t_2')['d']==T
    assert 'Reply to beta' in p.locator('h1').get_attribute('aria-label')
    # reload while focusing: it continues
    p.reload();p.wait_for_timeout(500);assert 'Reply to beta' in p.locator('h1').get_attribute('aria-label')
    for _ in range(2):p.click('[aria-label="Task done"]');p.wait_for_timeout(1500)
    shot(p,'FocusDone');assert 'Done for today' in p.locator('h1').get_attribute('aria-label')
    p.click('.x');p.wait_for_timeout(300);assert p.locator('.name .gold').count()==4;shot(p,'AllDone')
    # new task, draft survives reload, blank blocked
    p.click('text=Backlog');p.wait_for_timeout(200);shot(p,'Backlog');p.click('[aria-label="New task"]');shot(p,'Quick');n0=p.evaluate('()=>__srv.size');p.click('.ring');p.wait_for_timeout(100);assert p.evaluate('()=>__srv.size')==n0 and p.locator('#quick').count()==0  # empty adds nothing
    p.click('[aria-label="New task"]');p.keyboard.type('First idea');p.keyboard.press('Enter');p.keyboard.type('Second idea');p.click('[aria-label="Add task"]');p.wait_for_timeout(200)
    assert [p.evaluate("t=>[...__srv].filter(x=>x[1].t===t&&x[1].s==='backlog').length",t) for t in('First idea','Second idea')]==[1,1] and p.locator('#quick').count()==1
    p.keyboard.type('nope');p.keyboard.press('Escape');p.wait_for_timeout(150);assert p.locator('#quick').count()==0 and p.evaluate("()=>[...__srv].every(x=>x[1].t!=='nope')")
    p.click('[aria-label="New task"]');p.keyboard.type('Wat');p.click('text=More options');assert p.input_value('#task-name')=='Wat';p.fill('#task-name','');p.click('.ring',force=True);assert p.locator('#task-name').count()==1;shot(p,'TaskNew')
    p.type('#task-name','Water plants');p.wait_for_timeout(100);p.reload();p.wait_for_timeout(500);assert p.input_value('#task-name')=='Water plants'
    p.click('text=Daily');p.press('#task-name','Enter');p.wait_for_timeout(250);assert 'Added to Today' in p.locator('.note').inner_text()
    k=p.evaluate("()=>[...__srv].find(x=>x[1].t==='Water plants')");assert k[1]['r'] and k[1]['s']=='today'
    p.click('nav >> text=Today');p.click('.task:has-text("Water")');p.wait_for_timeout(200);shot(p,'Daily')
    # tomorrow: done ones leave, daily comes back
    p.evaluate("()=>{const n=Date.now;Date.now=()=>n()+24*3600000}");p.wait_for_timeout(1200);assert p.locator('.task').all_inner_texts()[0].startswith('Water') and p.locator('.task').count()==1 and p.locator('.count').inner_text().startswith('0 of 1')
    p.reload();p.wait_for_timeout(400)
    # projects
    p.click('.title button');shot(p,'FinalPicker');pull(p,'DJ',-100);p.mouse.up();shot(p,'ProjectSwipe');p.click('[aria-label="Edit DJ"]');shot(p,'ProjectEdit')
    p.fill('#project-name','saas');p.wait_for_timeout(60);assert 'already have' in p.locator('.info').inner_text();p.click('.ring',force=True);assert p.locator('#project-name').count()==1
    p.fill('#project-name','DJ sets');p.click('.ring');p.wait_for_timeout(200);assert srv(p,'p_2')['name']=='DJ sets'
    pull(p,'DJ sets',-100);p.mouse.up();p.wait_for_timeout(300);p.click('[aria-label="Delete DJ sets"]');shot(p,'ProjectDelete');p.click('.bar >> text=Delete');p.wait_for_timeout(300);assert srv(p,'t_5') is None and srv(p,'p_2') is None
    p.click('text=Undo');p.wait_for_timeout(300);assert srv(p,'t_5')['p']=='p_2'
    p.click('.proj:has-text("Redesign")');shot(p,'Long')
    p.click('.ava');shot(p,'FinalSettings');p.click('text=60');p.wait_for_timeout(100);assert srv(p,'settings')['dm']==60
    p.click('text=Export');p.wait_for_timeout(200);bk=p.evaluate('()=>__saved');assert bk['filename'].endswith('.json') and len(json.loads(bk['data'])['projects'])==4
    p.set_input_files('#file',{'name':'x.json','mimeType':'application/json','buffer':b'{"a":1}'});p.wait_for_timeout(150);assert 'isn’t a Goaly' in p.locator('.small').inner_text()
    mini=json.dumps({'app':'goaly','projects':[{'id':'p_9','name':'New'}],'tasks':[]}).encode();n0=p.evaluate('()=>__srv.size')
    p.set_input_files('#file',{'name':'x.json','mimeType':'application/json','buffer':mini});shot(p,'Replace');p.click('text="Replace"');p.wait_for_timeout(900);assert p.evaluate('()=>__srv.size')==2
    p.click('text=Undo');p.wait_for_timeout(900);assert p.evaluate('()=>__srv.size')==n0,(p.evaluate('()=>__srv.size'),n0)
    # offline: change shows, survives reload, arrives later
    p.evaluate("()=>{__fail={code:'unavailable'}}");p.click('.title button');p.click('.proj:has-text("SaaS")');p.click('nav >> text=Week');p.click('.task:has-text("Talk")');p.wait_for_timeout(7000)
    assert 'Not saved yet' in p.locator('.note').inner_text();assert srv(p,'t_11')['d']=='';p.reload();p.wait_for_timeout(600);assert srv(p,'t_11')['d']!=''
    # change from another device
    p.evaluate("()=>{__srv.set('t_12',{...__srv.get('t_12'),t:'From the PC'});__fire()}");p.click('nav >> text=Week');p.wait_for_timeout(100);assert p.locator('text=From the PC').count()==1
    assert not p.errs,p.errs
    # first start
    e=ctx(b,390,844,[]);shot(e,'First');assert e.locator('.x').count()==0;e.keyboard.press('Escape');e.fill('#project-name','Goaly');e.click('.ring');shot(e,'ProjectAdded');e.click('text=Undo');e.wait_for_timeout(200);assert e.locator('#project-name').count()==1 and e.evaluate('()=>__srv.size')==0;assert not e.errs,e.errs
    # real touch: vertical scroll must not swipe or tick
    many=seed+[[f't_x{i}',{'k':'t','p':'p_1','s':'today','t':f'Task number {i}','m':25,'r':False,'d':'','c':100+i,'v':'9','u':1}] for i in range(120)]
    t=ctx(b,360,640,many,True);shot(t,'Small');cd=t.context.new_cdp_session(t)
    def swipe(x,y,dx,dy):
        cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for i in range(1,11):cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx*i/10,'y':y+dy*i/10}]});t.wait_for_timeout(16)
        cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});t.wait_for_timeout(500)
    swipe(150,500,12,-200);assert t.evaluate("()=>document.querySelector('.list').scrollTop")>80;assert not t.evaluate('()=>__writes.length') and t.locator('.time').count()==0
    swipe(80,400,-120,4) ;assert t.locator('.acts[style*="visible"]').count()==1;t.tap('.title button') ;t.wait_for_timeout(200);t.tap('.x');t.wait_for_timeout(200)
    swipe(80,400,180,4);assert t.locator('.time').count()==1;shot(t,'SmallFocus');t.tap('.x');t.tap('[aria-label="New task"]');t.keyboard.type('Tiny');shot(t,'SmallNew');assert not t.errs,t.errs
    t.set_viewport_size({'width':360,'height':330});shot(t,'Keyboard');t.keyboard.press('Enter');t.keyboard.type('Again');shot(t,'Keyboard2');q=t.locator('#quick').bounding_box();o=t.locator('.note').bounding_box();assert q['y']>40 and q['y']+44<=o['y']+2,(q,o)
    # ---- desktop
    d=ctx(b,1440,900,seed);shot(d,'DeskProject');d.hover('.task:has-text("Fix the signup")');shot(d,'DeskHover')
    d.mouse.move(700,850);d.drag_and_drop('li:has(.task:has-text("Fix the signup"))','section:nth-child(2)');d.wait_for_timeout(300);assert srv(d,'t_2')['s']=='week';d.click('text=Undo');d.wait_for_timeout(200);assert srv(d,'t_2')['s']=='today'
    d.hover('.task:has-text("Talk to")');d.click('[aria-label="Focus on Talk to three beta users"]');shot(d,'DeskFocus');d.keyboard.press('Escape');d.wait_for_timeout(200)
    d.click('.title button');shot(d,'DeskPicker');d.click('.add');d.keyboard.type('Zzz');d.click('text=Save');d.wait_for_timeout(100);d.click('text=Undo');d.wait_for_timeout(100);d.click('.title button');d.click('.proj:has-text("Redesign")');shot(d,'DeskLong');d.hover('.task:has-text("Choose")');d.click('[aria-label="Edit Choose the photos"]');shot(d,'DeskEdit');d.click('text=Cancel');d.keyboard.press('n');d.keyboard.type('Fast one');d.keyboard.press('Enter');d.keyboard.type('Second');d.click('.week button.add');d.keyboard.type('Weekly');d.keyboard.press('Enter');d.keyboard.press('Escape');d.wait_for_timeout(250);assert sorted((x[1]['t'],x[1]['s'],x[1]['p']) for x in d.evaluate('()=>[...__srv]') if x[1].get('t') in('Fast one','Second','Weekly'))==[('Fast one','today','p_4'),('Second','today','p_4'),('Weekly','week','p_4')];d.keyboard.press('p');d.wait_for_timeout(100);assert d.locator('.pick').count()==1;d.keyboard.press('Escape');d.keyboard.press('f');d.wait_for_timeout(100);assert d.locator('.time').count()==1;d.click('text=Done >> nth=0');d.wait_for_timeout(1500);assert srv(d,'t_8')['d']==T;d.keyboard.press('Escape');d.keyboard.press('Escape');d.click('.ava');shot(d,'DeskSettings')
    d.keyboard.press('Escape');d.set_viewport_size({'width':760,'height':700});shot(d,'Desk760');assert not d.errs,d.errs
    for q in (p,t,d):assert q.evaluate('()=>document.documentElement.scrollWidth<=innerWidth')
    print('app ok');b.close()
