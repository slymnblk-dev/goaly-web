from app_test import *
# Lists go Backlog, Week, Today everywhere, and Goaly opens on Today.
O=['Backlog','Week','Today']
with sync_playwright() as pw:
    b=pw.chromium.launch();p=ctx(b,384,832,seed,True);on=lambda:p.locator('nav .tabs [aria-pressed=true]').inner_text()
    assert p.locator('nav .tabs button').all_inner_texts()==O and on()=='Today' and p.locator('.task').count()==4;shot(p,'Order')
    p.click('nav >> text=Week');p.reload();p.wait_for_timeout(500);assert on()=='Today'                        # opens on Today
    p.click('nav >> text=Backlog');p.evaluate("()=>{const n=Date.now;Date.now=()=>n()+864e5}");p.wait_for_timeout(1300);assert on()=='Today' # so does a new day
    p.click('nav >> text=Week');p.click('[aria-label="New task"]');p.keyboard.type('Half');p.evaluate("()=>{const n=Date.now;Date.now=()=>n()+864e5}");p.wait_for_timeout(1300);assert on() if p.locator('#quick').count()==0 else p.locator('#quick').input_value()=='Half' # typing goes on
    p.click('text=More options');p.wait_for_timeout(200);assert p.locator('.row:has-text("When") button').all_inner_texts()==O;assert not p.errs,p.errs
    for w,H in((1440,900),(1000,700),(720,650)):
        d=ctx(b,w,H,seed);r=d.evaluate("()=>[...document.querySelectorAll('section')].map(s=>[s.querySelector('.head span').textContent,s.getBoundingClientRect().x,s.getBoundingClientRect().width])")
        assert [x[0] for x in r]==O and r[0][1]<r[1][1]<r[2][1] and r[2][2]>r[0][2]*1.2 and d.evaluate('()=>document.documentElement.scrollWidth')<=w,r    # Today is the widest
        d.hover('.today .task');shot(d,f'Order{w}');d.keyboard.press('n');assert d.locator('.today #quick').count()==1;d.keyboard.press('Escape')
        d.click('.today .head button');assert [x.strip('0123456789 of\n') for x in d.locator('.lists button span:first-child').all_inner_texts()]==O;assert not d.errs,d.errs
    print('order ok');b.close()
