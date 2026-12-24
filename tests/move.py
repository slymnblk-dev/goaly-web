from app_test import *
# Hold and drag: new order and other lists, with a finger on the phone and with the mouse on desktop.
many=[x for x in seed if x[1].get('p')!='p_1' or x[1]['k']=='p']+[[f't_m{i:02}',{'k':'t','p':'p_1','s':'today','t':f'Task {i:02}','m':25,'r':False,'d':'','c':100+i,'v':'9','u':1}] for i in range(30)]
with sync_playwright() as pw:
    b=pw.chromium.launch();names=lambda p,s='.task':[x.split('\n')[0] for x in p.locator(s).all_inner_texts()]
    mid=lambda p,t:(lambda q:(q['x']+min(60,q['width']/2),q['y']+q['height']/2))(p.locator(f'.task:has-text("{t}")').bounding_box())
    # ---- phone, with real touch events
    p=ctx(b,384,832,seed,True);w=p.wait_for_timeout;cdp=p.context.new_cdp_session(p)
    def touch(kind,x=0,y=0):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if kind in('touchEnd','touchCancel') else [{'x':x,'y':y}]})
    def drag(p,a,to,hold=480,steps=10,end='touchEnd',look=None,stay=0):
        x,y=a;touch('touchStart',x,y);w(hold)
        for i in range(1,steps+1):touch('touchMove',x+(to[0]-x)*i/steps,y+(to[1]-y)*i/steps);w(16)
        w(120+stay)
        if look:shot(p,look)
        if end:touch(end);w(450)
    A=names(p);assert A==['Sketch the onboarding flow','Fix the signup bug','Reply to beta users','Review landing page copy']
    x,y=mid(p,'Reply to');_,top=mid(p,'Sketch the');drag(p,(x,y),(x,top-10),look='MoveUp');assert names(p)==[A[2],A[0],A[1],A[3]],names(p)
    p.reload();w(500);assert names(p)==[A[2],A[0],A[1],A[3]]                                     # the order is saved
    x,y=mid(p,'Reply to');_,low=mid(p,'Review');drag(p,(x,y),(x,low+20));assert names(p)==[A[0],A[1],A[3],A[2]],names(p)
    assert p.locator('.did').count()==1 and p.locator('.ghost').count()==0                        # letting go doesn't mark it done
    p.tap('.task >> nth=0');w(100);assert p.locator('.did').count()==2;p.tap('.task >> nth=0');w(100)
    t=p.locator('[data-list=week]').bounding_box();drag(p,mid(p,'Fix the'),(t['x']+20,t['y']+22),look='MoveTab');assert names(p)==[A[0],A[3],A[2]] and 'Moved to Week' in p.locator('.note').inner_text() and srv(p,'t_2')['s']=='week'
    p.tap('nav >> text=Week');assert names(p)[-1]==A[1];p.tap('text=Undo');w(200);p.tap('nav >> text=Today');assert names(p)==[A[0],A[1],A[3],A[2]]     # back in its old place
    drag(p,mid(p,'Fix the'),(200,700),end='touchCancel');assert names(p)==[A[0],A[1],A[3],A[2]] and p.locator('.lifting').count()==0
    x,y=mid(p,'Fix the');drag(p,(x,y),(x+140,y),hold=20);assert p.locator('.time').count()==1     # a quick swipe is still Focus
    p.tap('.x');w(300);x,y=mid(p,'Sketch the');drag(p,(x,y),(x-140,y),hold=20);assert p.locator('.acts:visible >> text=Edit').count()==1;p.tap('.task >> nth=1');w(200)
    p.tap('[aria-label="New task"]');p.keyboard.type('Newest');p.keyboard.press('Enter');p.keyboard.press('Escape');w(200);assert names(p)[-1]=='Newest'   # new tasks still go last
    assert not p.errs,p.errs
    # a long list: a quick move scrolls, holding near the edge scrolls along
    p=ctx(b,384,832,many,True);w=p.wait_for_timeout;cdp=p.context.new_cdp_session(p);top=lambda:p.evaluate("()=>document.querySelector('.list').scrollTop")
    x,y=mid(p,'Task 05');drag(p,(x,y),(x,y-250),hold=10);w(300);assert top()>80 and names(p)[5]=='Task 05';p.evaluate("()=>document.querySelector('.list').scrollTop=0");w(100)
    box=p.locator('.list').bounding_box();drag(p,mid(p,'Task 01'),(x,box['y']+box['height']-20),stay=1500);k=names(p).index('Task 01');assert top()>300 and k>10,(top(),k)
    r=p.evaluate("()=>{const l=document.querySelector('.list').getBoundingClientRect(),q=[...document.querySelectorAll('.task')].find(e=>e.textContent==='Task 01').getBoundingClientRect();return [q.top,q.bottom,l.top,l.bottom]}");assert abs((r[0]+r[1])/2-(box['y']+box['height']-20))<=30,(r,k,top());assert not p.errs,p.errs
    # no room left between two neighbours: they are counted anew
    tight=[[i,dict(d)] for i,d in seed];[d.update(c=5) for i,d in tight if i in('t_1','t_2','t_3','t_4')]
    p=ctx(b,384,832,tight,True);w=p.wait_for_timeout;cdp=p.context.new_cdp_session(p);x,y=mid(p,'Review');_,to=mid(p,'Fix the');drag(p,(x,y),(x,to-10));assert names(p)==[A[0],A[3],A[1],A[2]],names(p)
    # ---- desktop
    d=ctx(b,1440,900,seed);w=d.wait_for_timeout
    def mouse(a,to,up=True,look=None):
        d.mouse.move(*a);d.mouse.down();d.mouse.move((a[0]+to[0])/2,(a[1]+to[1])/2,steps=6);d.mouse.move(*to,steps=6);w(250)
        if look:shot(d,look)
        if up:d.mouse.up();w(400)
    T=lambda s:names(d,f'.{s} .task')
    x,y=mid(d,'Reply to');_,t=mid(d,'Sketch the');mouse((x,y),(x,t-6));assert T('today')==[A[2],A[0],A[1],A[3]]
    wk=T('week');x,y=mid(d,wk[0]);mouse(mid(d,'Fix the'),(x,y+36),look='MoveDesk');assert T('week')==[wk[0],A[1],wk[1]] and T('today')==[A[2],A[0],A[3]],T('week')   # to an exact place in another list
    d.click('text=Undo');w(200);assert T('week')==wk and T('today')==[A[2],A[0],A[1],A[3]]
    mouse(mid(d,'Fix the'),(900,500),up=False);d.keyboard.press('Escape');w(100);d.mouse.up();w(200);assert T('today')==[A[2],A[0],A[1],A[3]] and d.locator('.ghost').count()==0
    n=d.locator('.today .did').count();d.click('.today .task >> nth=0');assert d.locator('.today .did').count()==n+1
    d.keyboard.press('ArrowRight');w(400);d.keyboard.press('ArrowRight');w(400);empty=[s for s in('week','backlog') if not T(s)]
    if empty:q=d.locator(f'.{empty[0]}').bounding_box();a=T('today')[0];mouse(mid(d,a),(q['x']+60,q['y']+90));assert T(empty[0])==[a]                      # into an empty list
    assert not d.errs,d.errs;print('move ok');b.close()
