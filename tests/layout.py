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
    print('layout ok');b.close()
