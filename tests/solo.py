from app_test import *
# Desktop: click a list's title and it opens up under the project name; the other lists leave.
name=lambda d:d.locator('h1 button').get_attribute('aria-label').split(',')[0].split('.')[0]
with sync_playwright() as pw:
    b=pw.chromium.launch();d=ctx(b,1440,900,seed);w=d.wait_for_timeout
    X=lambda s:d.locator(s).first.bounding_box()['x']
    seen=lambda:[s for s in('backlog','week','today') if d.locator('.'+s+' .head').is_visible()]
    on=lambda:d.locator('section.on .head span').first.inner_text() if d.locator('section.on').count() else ''
    allof=['backlog','week','today'];N=d.locator('.name').bounding_box();before=[X('.'+s) for s in allof];assert seen()==allof and on()==''
    d.click('.backlog .head button');w(170);m=X('.backlog .task');assert 121<m<before[0],m;w(600);assert X('.backlog .task')==120;d.keyboard.press('Escape');w(700)  # it moves, it doesn't jump
    d.click('.today .head button');w(700);shot(d,'solo')
    assert seen()==['today'] and X('.today .task')==120 and d.locator('.name').bounding_box()==N              # the project name never moves
    assert d.locator('.today .head').inner_text().split()==['Today','1','of','4','All','lists'];assert d.evaluate("()=>getComputedStyle(document.querySelector('.today .t')).fontSize")=='26px'
    d.keyboard.press('Tab');assert d.evaluate("()=>!!document.activeElement.closest('.today')||!document.activeElement.closest('section')")  # hidden lists can't be reached
    d.click('.today .head button');w(700);assert seen()==allof and [X('.'+s) for s in allof]==before and d.locator('.back').count()==0
    box=lambda:d.evaluate("()=>document.querySelectorAll('button:focus-visible').length")
    d.click('.today .head button');d.keyboard.press('Escape');w(700);assert seen()==allof and box()==0        # no gold box after a mouse click
    d.keyboard.press('Tab');assert box()==1;d.mouse.click(700,880)                                            # with the keyboard it still shows
    d.click('.week .head button');w(700);assert seen()==['week'] and X('.week .task')==120
    d.keyboard.press('n');d.keyboard.type('Added alone');d.keyboard.press('Enter');d.keyboard.press('Escape');w(200);assert d.evaluate("()=>[...__srv].some(x=>x[1].t==='Added alone'&&x[1].s==='week')") and on()=='Week' # Esc first only leaves typing
    d.reload();w(500);assert seen()==['week']                                          # remembered
    d.keyboard.press('ArrowRight');assert name(d)=='DJ' and on()=='Week';d.keyboard.press('ArrowLeft')
    d.keyboard.press('f');assert 'Talk to three' in d.locator('h1').get_attribute('aria-label');d.keyboard.press('Escape');w(100);assert on()=='Week'
    d.click('.ava');assert d.locator('.set').count()==1;d.keyboard.press('Escape');assert on()=='Week'
    d.keyboard.press('Escape');w(700);assert seen()==allof;d.reload();w(400);assert seen()==allof
    d.drag_and_drop('li:has(.task:has-text("Talk to three"))','.backlog');w(200);assert srv(d,'t_11')['s']=='backlog';d.click('text=Undo');w(200);assert srv(d,'t_11')['s']=='week'
    d.click('.backlog .head button');d.click('.backlog .head button');d.click('.today .head button');w(800);assert seen()==['today']   # quick clicks end well
    for W,H in((1440,900),(1000,700),(720,650)):
        d.set_viewport_size({'width':W,'height':H});w(700);assert d.evaluate('()=>document.documentElement.scrollWidth')<=W and X('.today .task')==X('.cols'),W
    d.set_viewport_size({'width':384,'height':832});w(200);assert d.locator('nav .tabs button').count()==3 and d.locator('section').count()==0   # the phone is not affected
    many=[x for x in seed]+[[f't_x{i}',{'k':'t','p':'p_1','s':'backlog','t':'A longer idea for some day number '+str(i),'m':25,'r':False,'d':'','c':50+i,'v':'9','u':1}] for i in range(40)]
    e=ctx(b,1440,900,many);e.click('.today .head button');e.wait_for_timeout(800);assert e.evaluate('()=>document.documentElement.scrollHeight')<=900   # a long hidden list leaves no empty scroll
    assert not d.errs and not e.errs,(d.errs,e.errs);print('one list ok');b.close()
