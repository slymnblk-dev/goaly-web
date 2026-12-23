from app_test import *
# Desktop: "Add task" fades after 3 seconds and returns while its list is pointed at.
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for calm in(False,True):
        d=ctx(b,1440,900,seed)
        if calm:d.emulate_media(reduced_motion='reduce');d.reload();d.wait_for_timeout(400)
        d.mouse.move(5,890);o=lambda s:float(d.locator(f'.{s} button.add').evaluate('e=>getComputedStyle(e).opacity'))
        d.wait_for_timeout(1200);assert o('today')==1;d.wait_for_timeout(2900);assert [o(s) for s in('today','week','backlog')]==[0,0,0],calm
        d.hover('.week .head');d.wait_for_timeout(80);assert o('week')==1 and o('today')==0;d.click('.week button.add');d.keyboard.type('Back again');d.keyboard.press('Enter');d.keyboard.press('Escape');d.wait_for_timeout(200)
        assert d.locator('.week .task:has-text("Back again")').count()==1 and o('week')==1
        d.mouse.move(5,890);d.wait_for_timeout(1000);assert o('week')==1;d.wait_for_timeout(3000);assert o('week')==0
        d.keyboard.press('n');assert d.locator('#quick').count()==1;d.keyboard.press('Escape');d.wait_for_timeout(150);d.keyboard.press('f');assert d.locator('.time').count()==1;assert not d.errs
    t=ctx(b,1000,700,seed,True);t.wait_for_timeout(4200);assert t.locator('.today button.add').evaluate('e=>getComputedStyle(e).opacity')=='1' # touch
    print('add leaves ok');b.close()
