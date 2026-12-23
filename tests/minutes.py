from app_test import *
# The focus time in Settings counts for every task without its own time, also for tasks that already exist.
more=seed+[['t_90',{'k':'t','p':'p_1','s':'today','t':'Added under 60','m':60,'r':False,'d':'','c':90,'v':'9','u':1}],['settings',{'k':'s','dm':60,'v':'9','u':1}]]
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for touch,w,H in((True,384,832),(False,1440,900)):
        p=ctx(b,w,H,seed,touch)
        def setting(m):p.click('.ava');p.click(f'text="{m}"');assert p.locator('.nums .on').inner_text()==str(m) and f'{m} minutes' in p.locator('.small').inner_text();p.click('.x')
        def focus(t):
            if touch:pull(p,t,130);p.mouse.up()
            else:p.hover(f'.task:has-text("{t}")');p.click(f'li:has(.task:has-text("{t}")) [aria-label^="Focus on"]')
            p.wait_for_timeout(150);s=p.locator('.time').inner_text().replace('\n',' ');p.click('.x');p.wait_for_timeout(150);return s
        def edit(t):
            if touch:pull(p,t,-130);p.mouse.up();p.wait_for_timeout(300);p.click(f'li:has(.task:has-text("{t}")) >> text="Edit"')
            else:p.hover(f'.task:has-text("{t}")');p.click(f'li:has(.task:has-text("{t}")) [aria-label^="Edit"]')
        save=lambda:p.click('[aria-label="Save task"]')
        assert focus('Fix the signup')=='25 min left 25 min'
        setting(45);assert focus('Fix the signup')=='45 min left 45 min'                    # an old task follows
        assert focus('Reply to beta')=='15 min left 15 min'                                 # one with its own time doesn't
        p.keyboard.press('n') if not touch else p.click('[aria-label="New task"]');p.keyboard.type('Brand new');p.keyboard.press('Enter');p.keyboard.press('Escape');assert focus('Brand new')=='45 min left 45 min'
        edit('Brand new');assert p.locator('.nums .on').inner_text()=='45';save();p.wait_for_timeout(200)  # saving without choosing keeps it following
        setting(10);assert focus('Brand new')=='10 min left 10 min' and focus('Fix the signup')=='10 min left 10 min'
        edit('Fix the signup');p.click('.nums >> text="25"');save();p.wait_for_timeout(200);assert focus('Fix the signup')=='25 min left 25 min'  # 25 on purpose stays 25
        setting(90);assert focus('Fix the signup')=='25 min left 25 min' and focus('Brand new')=='90 min left 90 min'
        edit('Brand new');p.click('.nums >> text="60"');save();p.click('text=Undo');p.wait_for_timeout(200);assert focus('Brand new')=='90 min left 90 min'
        p.reload();p.wait_for_timeout(500);assert focus('Brand new')=='90 min left 90 min';assert not p.errs,p.errs
    p=ctx(b,384,832,more,True);p.click('.ava');p.click('text="25"');p.click('.x');pull(p,'Added under 60',130);p.mouse.up();p.wait_for_timeout(200);assert '25 min left' in p.locator('.time').inner_text()  # added before 2.3 under another setting
    print('minutes ok');b.close()
