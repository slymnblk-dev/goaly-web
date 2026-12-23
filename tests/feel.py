from app_test import *
# Sounds, vibration and motion: on by default, each can be switched off, and none can break the app.
SPY="""{window.__n=0;window.__b=[];const f=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){window.__n++;return f.call(this)};Object.defineProperty(navigator,'vibrate',{configurable:true,value:x=>{window.__b.push(x);return true}})}"""
with sync_playwright() as pw:
    b=pw.chromium.launch()
    def new(w,H,touch,js=SPY):
        p=ctx(b,w,H,seed,touch);p.add_init_script(js);p.reload();p.wait_for_timeout(500);return p
    def heard(p):
        p.wait_for_timeout(60);r=p.evaluate("()=>{const r=[__n,__b.length];__n=0;__b=[];return r}");return r
    def turn(p,k,v):p.click('.ava');p.click(f'[role=group][aria-label="{k}"] >> text="{v}"');p.wait_for_timeout(60);p.click('.x');p.wait_for_timeout(60)
    p=new(384,832,True);assert heard(p)==[0,0]
    p.tap('.task >> nth=0');assert heard(p)==[2,1];p.tap('.task >> nth=0');assert heard(p)==[2,1]          # done, not done
    p.tap('nav >> text=Week');assert heard(p)==[0,1];p.tap('nav >> text=Today');heard(p)                   # changing the list only vibrates
    p.tap('[aria-label="New task"]');p.keyboard.type('Ping');p.keyboard.press('Enter');assert heard(p)==[2,1];assert p.locator('.fresh').count()==1;p.keyboard.press('Escape');p.wait_for_timeout(1000)
    p.tap('nav >> text=Week');p.tap('nav >> text=Today');assert p.locator('.fresh').count()==0;heard(p)     # moves in once only
    pull(p,'Fix the signup',130);assert heard(p)==[0,1];p.mouse.up();assert heard(p)==[2,1]                 # a tick where letting go starts Focus
    p.evaluate("()=>{const n=Date.now;Date.now=()=>n()+24.98*60000}");p.wait_for_timeout(2600);r=heard(p);assert r==[4,1],r;p.wait_for_timeout(2200);assert heard(p)==[0,0]  # time's up rings once
    p.touchscreen.tap(200,500);p.click('[aria-label="Task done"]');heard(p);p.wait_for_timeout(1400);assert heard(p)==[0,0];p.keyboard.press('Escape')
    for t in('Sketch the','Reply to','Ping'):heard(p);p.click(f'.task:has-text("{t}")')
    assert heard(p)[0]==4 and p.locator('.party').count()==1;shot(p,'Party');p.wait_for_timeout(300);p.click('.ava');p.click('.x');assert p.locator('.party').count()==0  # all done: a small melody
    p.click('.ava');shot(p,'SettingsFeel');p.click('.x')
    turn(p,'Sounds','Off');heard(p);p.click('.task >> nth=0');assert heard(p)==[0,1]
    turn(p,'Vibration','Off');heard(p);p.click('.task >> nth=0');assert heard(p)==[0,0]
    turn(p,'Motion','Off');assert p.evaluate("()=>getComputedStyle(document.querySelector('.ink')).transitionDuration")=='0s'
    p.reload();p.wait_for_timeout(500);p.click('.task >> nth=0');assert heard(p)==[0,0] and p.evaluate("()=>document.documentElement.className")=='calm'   # remembered
    p.click('.ava');p.click('[aria-label="Sounds"] >> text="On"');assert heard(p)==[2,0];p.click('[aria-label="Vibration"] >> text="On"');assert heard(p)==[2,1];assert not p.errs,p.errs
    d=new(1440,900,False);d.click('.ava');assert d.locator('.row:has-text("Vibration")').count()==0;shot(d,'SettingsFeelDesk');d.keyboard.press('Escape');d.click('.today .task >> nth=0');assert heard(d)==[2,0]  # a computer can't vibrate
    turn(d,'Motion','Off');d.mouse.move(5,5);d.wait_for_timeout(3300);assert d.evaluate("()=>getComputedStyle(document.querySelector('.cols button.add')).opacity")=='0';assert not d.errs,d.errs
    q=new(384,832,True,"delete window.AudioContext;delete window.webkitAudioContext;Object.defineProperty(navigator,'vibrate',{configurable:true,value:()=>{throw new Error('no')}})");q.tap('.task >> nth=0');q.wait_for_timeout(100);assert srv(q,'t_1')['d']==T and not q.errs,q.errs
    print('feel ok');b.close()
