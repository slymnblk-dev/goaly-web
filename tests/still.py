from app_test import *
# Focus: after 3 seconds only the task and its time stay, until the mouse moves, a key is pressed or the screen is tapped.
with sync_playwright() as pw:
    b=pw.chromium.launch();d=ctx(b,1440,900,seed)
    see=lambda:[d.evaluate("s=>+getComputedStyle(document.querySelector(s)).opacity",s) for s in('header','.does','h1','.line','.time')]
    gone=[0,0,1,1,1];all_=[1]*5;w=d.wait_for_timeout
    d.mouse.move(700,700);d.keyboard.press('f');w(2300);assert see()==all_,see()
    w(1400);assert see()==gone,see();shot(d,'Still')
    w(2500);assert see()==gone                                                   # the clock ticking doesn't bring them back
    d.mouse.move(705,702);w(600);assert see()==all_;w(3200);assert see()==gone    # the mouse does, and they leave again
    d.keyboard.press('Shift');w(600);assert see()==all_
    x=d.locator('text=Skip').bounding_box();t=d.locator('h1').get_attribute('aria-label');d.mouse.move(x['x']+9,x['y']+9);w(3700);assert see()==gone
    d.mouse.down();d.mouse.up();w(600);assert see()==all_ and d.locator('h1').get_attribute('aria-label')==t   # a click on a hidden button only shows it
    d.mouse.down();d.mouse.up();w(300);assert d.locator('h1').get_attribute('aria-label')!=t
    d.click('text=Pause');w(4000);assert see()==all_                             # paused: Resume stays in sight
    d.click('text=Resume');w(3800);assert see()==gone
    d.keyboard.press('Escape');w(4000);assert d.locator('section').count()==3 and d.evaluate("()=>[...document.querySelectorAll('.top,h1,.cols')].every(e=>getComputedStyle(e).opacity=='1')")
    assert not d.errs,d.errs
    p=ctx(b,384,832,seed,True);w=p.wait_for_timeout;on=lambda:p.evaluate("()=>[...document.querySelectorAll('header,.bar,h1,.line,.time')].map(e=>+getComputedStyle(e).opacity)");title=lambda:p.locator('h1').get_attribute('aria-label')
    pull(p,'Fix the signup',130);p.mouse.up();w(2000);assert on()==[1]*5;w(1900);assert on()==[0,1,1,1,0],on();shot(p,'StillPhone')
    for t in('Skip','Pause'):  # a tap where a hidden button is only brings them back; the next one works
        x=p.locator(f'text={t}').bounding_box();n=title();p.touchscreen.tap(x['x']+9,x['y']+20);w(600);assert on()==[1]*5 and title()==n and p.locator('text=Pause').count()==1,t
        p.touchscreen.tap(x['x']+9,x['y']+20);w(200);assert (title()!=n) if t=='Skip' else p.locator('text=Resume').count()==1
        w(3900);assert on()==([0,1,1,1,0] if t=='Skip' else [1]*5),(t,on())   # paused: they stay
    p.tap('text=Resume');w(3900);assert on()[0]==0;p.touchscreen.tap(200,500);w(600);p.tap('.x');w(3900);assert p.locator('nav').count()==1 and p.evaluate("()=>getComputedStyle(document.querySelector('nav')).opacity")=='1';p.tap('.task >> nth=0');assert not p.errs,p.errs
    print('still ok');b.close()
