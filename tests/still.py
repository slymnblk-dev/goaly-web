from app_test import *
# Desktop focus: after 3 seconds only the task and its time stay, until the mouse moves or a key is pressed.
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
    p=ctx(b,384,832,seed,True);pull(p,'Fix the signup',130);p.mouse.up();p.wait_for_timeout(4200);assert p.evaluate("()=>[...document.querySelectorAll('header,.bar')].every(e=>getComputedStyle(e).opacity=='1')")  # the phone keeps its buttons
    print('still ok');b.close()
