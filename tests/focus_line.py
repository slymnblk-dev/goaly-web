from app_test import *
# Focus page: a thin line shows how much of the time has passed.
fwd=lambda p,m:(p.evaluate("m=>{const n=Date.now;Date.now=()=>n()+m*60000}",m),p.wait_for_timeout(2000))
part=lambda p:p.evaluate("()=>{const l=document.querySelector('.line');return l.firstElementChild.getBoundingClientRect().width/l.getBoundingClientRect().width}")
text=lambda p:p.locator('.time').inner_text().replace('\n',' ')
near=lambda a,b:abs(a-b)<.012
def tap(p,s):p.mouse.move(5,5);p.mouse.move(50,50);p.click(s)  # moving the mouse brings the buttons back
gold=lambda p:p.evaluate("()=>{const n=c=>document.querySelectorAll('.name .'+c).length;return n('gold')/(n('gold')+n('rest'))}")  # the part of the name that is gold
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for touch,w,H in((True,384,832),(False,1440,900)):
        p=ctx(b,w,H,seed,touch)
        if touch:pull(p,'Fix the signup',130);p.mouse.up()
        else:p.hover('.task:has-text("Fix the signup")');p.click('[aria-label="Focus on Fix the signup bug"]')
        p.wait_for_timeout(1000);assert part(p)<.01 and text(p)=='25 min left 25 min',(part(p),text(p))
        assert gold(p)<.1 and p.locator('.name .plain').count()==0
        fwd(p,10);assert abs(gold(p)-.4)<.06,gold(p)
        assert near(part(p),.4) and text(p)=='15 min left 25 min',(part(p),text(p));shot(p,f'Line{w}')
        a,c=p.locator('.line').bounding_box(),p.locator('.time').bounding_box();assert abs(a['x']-c['x'])<1 and abs(a['width']-c['width'])<1
        tap(p,'text=Pause');fwd(p,8);assert near(part(p),.4) and p.locator('.line.paused').count()==1;shot(p,f'LinePaused{w}')
        p.reload();p.wait_for_timeout(1500);assert near(part(p),.4) and p.locator('.line.paused').count()==1  # paused survives a restart
        tap(p,'text=Resume');assert p.locator('.line.paused').count()==0
        fwd(p,40);assert gold(p)==1 and part(p)>.99 and 'Time’s up' in text(p) and p.locator('.all').count()==0;shot(p,f'LineUp{w}')
        tap(p,'text=Skip');p.wait_for_timeout(300);assert part(p)<.05                      # the next task starts empty, without running back
        tap(p,'[aria-label="Task done"]');p.wait_for_timeout(1000);assert part(p)>.99 and text(p)=='Done' and p.locator('.name .rest,.name .plain').count()==0;p.wait_for_timeout(800)
        for _ in range(2):tap(p,'[aria-label="Task done"]');p.wait_for_timeout(1600)
        assert 'Done for today' in p.locator('h1').get_attribute('aria-label') and p.locator('.line').count()==0;assert not p.errs,p.errs
    long=[[i,dict(x)] for i,x in seed];[x.update(t='Prepare the complete launch checklist with everybody on the marketing team',m=240) for i,x in long if i=='t_2']
    for w,H in((320,568),(384,832)):
        p=ctx(b,w,H,long,True);pull(p,'Prepare the',130);p.mouse.up();p.wait_for_timeout(300);fwd(p,60);assert near(part(p),.25) and text(p)=='180 min left 240 min',text(p)
        r=p.evaluate("()=>[document.querySelector('.time').getBoundingClientRect().bottom,document.querySelector('.bar').getBoundingClientRect().top,document.documentElement.scrollWidth]");assert r[0]<=r[1] and r[2]<=w,(w,r)
        fwd(p,300);r=p.evaluate("()=>[document.querySelector('.time').getBoundingClientRect().bottom,document.querySelector('.bar').getBoundingClientRect().top]");assert r[0]<=r[1],(w,r);shot(p,f'LineLong{w}');assert not p.errs,p.errs
    print('focus line ok');b.close()
