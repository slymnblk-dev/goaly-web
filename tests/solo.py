from app_test import *
# Desktop: click a list's title to see only that list.
name=lambda d:d.locator('h1 button').get_attribute('aria-label').split(',')[0].split('.')[0]
with sync_playwright() as pw:
    b=pw.chromium.launch();d=ctx(b,1440,900,seed);c=lambda s:d.locator(s).count();on=lambda:d.locator('.lists .on span').first.inner_text()
    y=d.locator('.name').bounding_box()['y'];assert c('section')==3 and c('.lists')==0
    d.click('.today .head button');d.wait_for_timeout(150);assert c('section')==1 and on()=='Today' and c('.task')==4;x=[d.locator(s).first.bounding_box()['x'] for s in('.lists','.task')];assert x==[400,400] and abs(d.locator('.name').bounding_box()['x']-394)<3 and abs(d.locator('.name').bounding_box()['y']-y)<1;shot(d,'solo')
    d.click('.lists >> text=Week');assert on()=='Week' and c('.task')==2
    d.keyboard.press('n');d.keyboard.type('Added alone');d.keyboard.press('Enter');d.keyboard.press('Escape');d.wait_for_timeout(200);assert d.evaluate("()=>[...__srv].some(x=>x[1].t==='Added alone'&&x[1].s==='week')") and c('section')==1 # Esc first only leaves typing
    d.reload();d.wait_for_timeout(500);assert on()=='Week'                                   # remembered
    d.keyboard.press('ArrowRight');assert name(d)=='DJ' and on()=='Week';d.keyboard.press('ArrowLeft')
    d.drag_and_drop('li:has(.task:has-text("Talk to three"))','.lists button:has-text("Backlog")');d.wait_for_timeout(200);assert srv(d,'t_11')['s']=='backlog';d.click('text=Undo');d.wait_for_timeout(200);assert srv(d,'t_11')['s']=='week'
    d.keyboard.press('f');assert 'Talk to three' in d.locator('h1').get_attribute('aria-label');d.keyboard.press('Escape');d.wait_for_timeout(100);assert on()=='Week'
    d.click('.ava');assert c('.set')==1;d.keyboard.press('Escape');assert on()=='Week'
    d.keyboard.press('Escape');assert c('section')==3 and c('.lists')==0;d.reload();d.wait_for_timeout(400);assert c('section')==3
    d.click('.backlog .head button');d.click('.lists .on');assert c('section')==3              # same title again
    d.click('.today .head button')
    for w,H in((1440,900),(1000,700),(720,650)):
        d.set_viewport_size({'width':w,'height':H});d.wait_for_timeout(200)
        for _ in range(4):
            r=d.evaluate("()=>{const q=s=>document.querySelector(s).getBoundingClientRect();return [q('.name').right,q('.dk .top').x,q('.name').bottom,q('.lists').y,document.documentElement.scrollWidth]}");assert r[0]<=r[1] or w==1440 and r[0]<=1060,(w,r);assert r[2]<=r[3]-40 and r[4]<=w,(w,r);d.keyboard.press('ArrowRight');d.wait_for_timeout(320)
    d.set_viewport_size({'width':384,'height':832});d.wait_for_timeout(200);assert c('.lists')==0 and c('nav .tabs button')==3 # the phone is not affected
    assert not d.errs,d.errs;print('one list ok');b.close()
