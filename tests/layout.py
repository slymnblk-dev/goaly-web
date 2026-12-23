from app_test import *
# Phone layout: name on top, count below, + and S the same size in the bottom right corner.
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,H in((384,832),(360,640),(412,915),(320,568)):
        p=ctx(b,w,H,seed,True);B=lambda s:p.locator(s).first.bounding_box()
        ring=p.evaluate("()=>{const r=document.querySelector('nav .ring').getBoundingClientRect(),c=getComputedStyle(document.querySelector('nav .ring'),'::before');return [parseFloat(c.width),r.x+5,r.y+5]}");s=B('.ava span')
        assert abs(ring[0]-s['width'])<=2 and abs(ring[2]-s['y'])<1 and ring[1]<s['x'],(ring,s)
        assert abs(s['x']+s['width']-(w-24))<1 and B('nav .ring')['width']==44 and B('.ava')['width']==44
        t,c,l=B('.name'),B('.count'),B('.task');assert t['y']<115 and t['y']+t['height']<=c['y']<l['y'];tabs=B('nav .tabs');assert tabs['x']+tabs['width']<=B('nav .ring')['x'],(w,'tabs touch the plus')
        p.tap('.ava');assert p.locator('.set').count()==1;p.tap('.x');p.tap('[aria-label="New task"]');assert p.locator('#quick').count()==1;p.keyboard.press('Escape')
        p.tap('h1 button');p.tap('.proj:has-text("Redesign")');p.wait_for_timeout(200);assert B('.count')['y']>=B('.name')['y']+B('.name')['height'];shot(p,f'layout{w}');assert not p.errs,p.errs
    p=ctx(b,384,832,seed,True);t=B('.name')['y'];n=B('nav');assert abs(t-92)<3 and abs(832-n['y']-n['height']-56)<2,(t,n) # approved spacing
    for go in('.ava','h1 button'):p.tap(go);p.wait_for_timeout(150);assert abs(B('header')['y']-92)<2;p.tap('.x');p.wait_for_timeout(150)
    for w,H in((1440,900),(1920,1000),(1100,700),(760,700)): # desktop: the lists stay put whatever the name
        more=[[f'p_{i}',{'k':'p','name':n,'c':10+i,'v':'9','u':1}] for i,n in enumerate(('Marketing plan for the spring launch','Everything I want to finish before we move house!!'),7)]
        d=ctx(b,w,H,seed+more);y=[]
        for i in range(6):
            r=d.evaluate("()=>{const q=s=>document.querySelector(s).getBoundingClientRect();return [q('.cols').y,q('.name').y,q('.name').bottom,q('.name').right,q('.dk .top').x]}");y.append(r[0]);assert r[1]>=40 and r[2]<=r[0]-60 and r[3]<=r[4],(w,i,r)
            if i==5:shot(d,f'dname{w}')
            d.keyboard.press('ArrowRight');d.wait_for_timeout(350)
        assert max(y)-min(y)<1,(w,y);assert not d.errs
        if w==1440:assert abs(d.locator('.dk').evaluate("e=>parseFloat(getComputedStyle(e).paddingTop)")-96)<1
    print('layout ok');b.close()
