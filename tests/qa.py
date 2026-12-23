from app_test import *
# Rare situations found in the 2.0 check of the whole app.
old=[[f't_o{i}',{'k':'t','p':'p_1','s':'today','t':'Old '+str(i),'m':25,'r':False,'d':'2026-01-02','c':i,'v':'9','u':1}] for i in range(3)]
with sync_playwright() as pw:
    b=pw.chromium.launch();E=[]
    def new(*a):
        p=ctx(b,*a);E.append(p.errs);return p
    # looking at another window keeps the half-typed task in its line; leaving the line adds it
    d=new(1440,900,seed);d.keyboard.press('n');d.keyboard.type('Half wri');d.evaluate("()=>document.getElementById('quick').dispatchEvent(new FocusEvent('blur'))");d.wait_for_timeout(150);assert d.locator('.task:has-text("Half wri")').count()==0
    d.keyboard.type('tten');d.mouse.click(700,880);d.wait_for_timeout(150);assert d.locator('.task:has-text("Half written")').count()==1
    # turning the phone while typing keeps the text and breaks nothing
    d=new(384,832,seed,True);d.click('[aria-label="New task"]');d.keyboard.type('Rotate me')
    for v in((832,384),(384,832)):d.set_viewport_size({'width':v[0],'height':v[1]});d.wait_for_timeout(300);assert d.locator('#quick').input_value()=='Rotate me' and d.locator('.task:has-text("Rotate")').count()==0
    # Undo belongs to the focus it was made in
    d=new(1440,900,seed);d.keyboard.press('f');d.click('text=Done');d.wait_for_timeout(1500);assert d.locator('.does >> text=Undo').count()==1;d.keyboard.press('Escape');d.keyboard.press('f');assert d.locator('.does >> text=Undo').count()==0
    # a paused focus comes back the same day, not days later
    d=new(384,832,seed,True);pull(d,'Fix the signup',130);d.mouse.up();d.click('text=Pause');d.reload();d.wait_for_timeout(500);assert d.locator('.time').count()==1
    d.add_init_script("{const n=Date.now;Date.now=()=>n()+3*864e5}");d.reload();d.wait_for_timeout(500);assert d.locator('.time').count()==0
    # deleting a project also deletes its long finished tasks, and Undo brings all of it back
    d=new(384,832,seed+old,True);left=lambda:d.evaluate("()=>[...__srv].filter(x=>x[1].p==='p_1').length");n=left();d.click('.title button');pull(d,'SaaS',-130);d.mouse.up();d.wait_for_timeout(300);d.click('[aria-label="Delete SaaS"]');d.click('.bar .del');d.wait_for_timeout(500)
    assert d.evaluate("()=>[...__srv].filter(x=>x[1].k==='t'&&x[1].p==='p_1'&&x[1].d!=='2026-01-02').length")==0;d.click('text=Undo');d.wait_for_timeout(500);assert left()==n
    # no script error anywhere: walk through every page at many sizes, with names that are long, short or odd
    odd=[[i,dict(x)] for i,x in seed];[x.update(name='İşÇöğü 👩‍💻🇨🇭') for i,x in odd if i=='p_3'];[x.update(t='Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichenverleihungsurkunde') for i,x in odd if i=='t_2']
    for w,H,t in((320,568,True),(360,740,True),(412,915,True),(832,384,True),(700,600,False),(1000,700,False),(1440,900,False),(2560,1300,False)):
        p=new(w,H,odd,t);wide=w>=700;fit=lambda:p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth")
        def back():p.keyboard.press('Escape');p.wait_for_timeout(30)
        for _ in range(4):
            assert fit(),(w,'list');p.click('.title button');assert fit(),(w,'projects');back()
            p.click('.ava');assert fit(),(w,'settings');back()
            if wide:
                for s in('backlog','week','today'):p.click(f'.{s} .head button');p.wait_for_timeout(560);assert fit(),(w,s);p.click(f'.{s} .head button');p.wait_for_timeout(30)
                p.wait_for_timeout(560);p.keyboard.press('ArrowRight')
            else:
                for s in('Backlog','Week','Today'):p.click(f'nav >> text={s}');assert fit(),(w,s)
                x=p.locator('.title button').bounding_box();p.mouse.move(200,x['y']+20);p.mouse.down();p.mouse.move(100,x['y']+20,steps=4);p.mouse.up()
            p.wait_for_timeout(320)
        if not wide:p.wait_for_timeout(300);r=p.evaluate("()=>[...document.querySelectorAll('.task .t')].map(e=>e.getBoundingClientRect()).map(r=>[r.top,r.bottom])");assert all(b[0]-a[1]>=14 for a,b in zip(r,r[1:])),r  # long tasks keep their distance
        shot(p,f'qa{w}')
    assert not any(E),E;print('qa ok');b.close()
