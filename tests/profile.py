from app_test import *
# Desktop: the profile circle stands in the middle of the project name's letters and never moves. Settings: labels keep their distance.
CAP="()=>{const n=document.querySelector('.name'),r=n.getBoundingClientRect(),s=getComputedStyle(n),c=document.createElement('canvas').getContext('2d');c.font='600 '+s.fontSize+' Geist';const m=c.measureText('L'),q=document.querySelector('.ava span').getBoundingClientRect();return [r.top+parseFloat(s.lineHeight)/2+(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2-m.actualBoundingBoxAscent/2,(q.top+q.bottom)/2]}"
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,H in((720,650),(1000,700),(1440,900),(1530,800),(1920,1080)):
        p=ctx(b,w,H,seed);seen=set()
        for _ in range(4):
            cap,mid=p.evaluate(CAP);seen.add(round(mid,1))
            if p.locator('.name>span').count()==1 and p.locator('h1 button').get_attribute('aria-label').startswith(('SaaS','DJ','Habits')):assert abs(cap-mid)<=2.5,(w,cap,mid)
            p.keyboard.press('ArrowRight');p.wait_for_timeout(330)
        assert len(seen)==1,(w,seen);shot(p,f'Profile{w}');assert not p.errs
    for w,H in((320,568),(360,740),(384,832),(1440,900)):
        p=ctx(b,w,H,seed,w<700);p.click('.ava');p.wait_for_timeout(250)
        r=p.evaluate("()=>[...document.querySelectorAll('.row')].map(r=>{const g=document.createRange();g.selectNodeContents(r.firstElementChild);const l=g.getBoundingClientRect(),b=[...r.querySelectorAll('button')].map(x=>x.getBoundingClientRect());return [b[0].left-l.right,new Set(b.map(x=>x.top)).size]})")
        assert all(a>=14 and n==1 for a,n in r),(w,r);shot(p,f'Set{w}')
    print('profile ok');b.close()
