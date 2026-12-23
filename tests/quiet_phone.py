from app_test import *
with sync_playwright() as pw:
    b=pw.chromium.launch();p=ctx(b,384,832,seed,True)
    assert p.locator('text="Focus"').locator('visible=true').count()==0 and 'wipe' not in p.locator('#app').inner_text();shot(p,'v12')
    pull(p,'Fix the signup',130);p.mouse.up();p.wait_for_timeout(300);assert '25 min left' in p.locator('.time').inner_text();p.tap('.x');p.wait_for_timeout(200)
    pull(p,'Fix the signup',-100);p.mouse.up();p.wait_for_timeout(300);p.tap('[aria-label="Delete Fix the signup bug"]');p.wait_for_timeout(200);assert 'Undo' in p.locator('.note').inner_text();p.tap('text=Undo');p.wait_for_timeout(200)
    p.tap('.title button');p.wait_for_timeout(200);assert 'wipe' not in p.locator('#app').inner_text()
    d=ctx(b,1440,900,seed);assert 'Point at' not in d.locator('#app').inner_text() and d.locator('text="Focus"').count()==0;d.hover('.task:has-text("Fix the signup")');d.click('[aria-label="Focus on Fix the signup bug"]');assert d.locator('.time').count()==1
    assert not p.errs+d.errs,(p.errs,d.errs);print('1.2 ok');b.close()
