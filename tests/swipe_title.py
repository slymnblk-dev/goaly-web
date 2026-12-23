from app_test import *
name=lambda p:p.locator('h1 button').get_attribute('aria-label').split(',')[0].split('.')[0]
with sync_playwright() as pw:
    b=pw.chromium.launch();p=ctx(b,384,832,seed,True);cd=p.context.new_cdp_session(p)
    def sw(x,dx,dy=3,up=True,y=130):
        cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for i in range(1,9):cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx*i/8,'y':y+dy*i/8}]});p.wait_for_timeout(16)
        if up:cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(400)
    p.tap('nav >> text=Week');order=[]
    for _ in range(5):order.append(name(p));sw(280,-150)
    assert order==['SaaS','DJ','Habits',W,'SaaS'],order            # goes round
    assert p.locator('nav button[aria-pressed=true]').inner_text()=='Week' # same tab
    sw(80,150);assert name(p)=='SaaS';sw(80,150);assert name(p)==W;sw(280,-150);assert name(p)=='SaaS'
    sw(200,-40);assert name(p)=='SaaS';sw(200,10,120);assert name(p)=='SaaS' and p.locator('.pick').count()==0 # short or vertical: nothing
    sw(250,-110,up=False);shot(p,'title_swipe');cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(400);assert name(p)=='DJ'
    p.reload();p.wait_for_timeout(500);assert name(p)=='DJ'          # remembered
    p.tap('h1 button');p.wait_for_timeout(200);assert p.locator('.proj').count()==4 and p.locator('[aria-label="New project"]').count()==1;p.tap('.x');p.wait_for_timeout(200)
    assert p.evaluate('()=>__writes.length')==0
    o=ctx(b,384,832,seed[:1]);o.mouse.move(280,130);o.mouse.down();o.mouse.move(100,132,steps=6);o.mouse.up();o.wait_for_timeout(300);assert name(o)=='SaaS' and o.locator('.pick').count()==0
    d=ctx(b,1440,900,seed);d.keyboard.press('ArrowRight');assert name(d)=='DJ';d.keyboard.press('ArrowLeft');d.keyboard.press('ArrowLeft');assert name(d)==W
    d.keyboard.press('n');d.keyboard.type('ab');d.keyboard.press('ArrowLeft');assert name(d)==W;d.keyboard.press('Escape')
    d.mouse.move(400,150);d.mouse.down();d.mouse.move(200,152,steps=6);d.mouse.up();d.wait_for_timeout(300);assert name(d)=='SaaS' and d.locator('.pick').count()==0;d.click('h1 button');assert d.locator('.pick').count()==1
    d.keyboard.press('Escape');d.click('.ava');assert d.locator('.set').count()==1;d.keyboard.press('Escape');d.keyboard.press('f');assert d.locator('.time').count()==1 # the name must not cover these
    assert not p.errs+o.errs+d.errs,(p.errs,o.errs,d.errs);print('title swipe ok');b.close()
