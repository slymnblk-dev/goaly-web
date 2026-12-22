import json,sys,datetime,asyncio
from playwright.sync_api import sync_playwright
import pathlib
D=str(pathlib.Path(__file__).resolve().parent.parent)+'/'
today=datetime.date.today();T=today.isoformat();Y=(today-datetime.timedelta(1)).isoformat()
W='Redesign the company website'
P={'SaaS':'p_1','DJ':'p_2','Habits':'p_3',W:'p_4'}
raw=[(1,'SaaS','today','Sketch the onboarding flow',45),(2,'SaaS','today','Fix the signup bug',25),(3,'SaaS','today','Reply to beta users',15),(4,'SaaS','today','Review landing page copy',15),(11,'SaaS','week','Talk to three beta users',90),(12,'SaaS','week','Write pricing page draft',60),(13,'SaaS','backlog','Onboarding email sequence',60),(14,'SaaS','backlog','Pricing page experiments',60),(15,'SaaS','backlog','Stripe webhooks cleanup',60),(5,'DJ','today','Build a sunset playlist',25),(16,'DJ','week','Practice transitions',60),(6,'Habits','today','Read for 20 minutes',20),(7,'Habits','today','Morning stretch',10),(8,W,'today','Write the new homepage',60),(9,W,'today','Collect three examples',25),(10,W,'today','Choose the photos',25)]
seed=[[i,{'k':'p','name':n,'c':k,'v':'9','u':1}] for k,(n,i) in enumerate(P.items())]
for i,p,s,t,m in raw:
    d=T if i in(4,7,9) else ''
    seed.append([f't_{i}',{'k':'t','p':P[p],'s':s,'t':t,'m':m,'r':False,'d':d,'c':i,'v':d or '9','u':1}])
def ctx(b,w,h,data,touch=False):
    c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch)
    def route(r):
        u=r.request.url
        if 'fonts.googleapis' in u: r.fulfill(content_type='text/css',body="@font-face{font-family:Geist;font-weight:100 900;src:url(https://fonts.gstatic.com/g.woff2) format('woff2')}")
        elif 'gstatic' in u: r.fulfill(path=D+'web/fonts/geist-latin-wght-normal.woff2',headers={'access-control-allow-origin':'*'})
        else:
            f=u.split('goaly.test/')[1] or 'index.html'
            r.fulfill(path=D+'app/'+f)
    c.route('**/*',route)
    c.add_init_script('if(!sessionStorage.srv)sessionStorage.srv='+json.dumps(json.dumps(data))+';')
    c.add_init_script(path=D+'tests/stub.js')
    p=c.new_page();p.errs=[];p.set_default_timeout(5000)
    p.on('pageerror',lambda e:p.errs.append(str(e)));p.on('console',lambda m:p.errs.append(m.text) if m.type=='error' else None)
    p.goto('https://goaly.test/');p.wait_for_timeout(500);return p
def shot(p,n):p.wait_for_timeout(850);p.screenshot(path=D+f'tests/shots/{n}.png')
srv=lambda p,i:p.evaluate('i=>window.__srv.get(i)',i)
def pull(p,text,dx,dy=0):
    b=p.locator('.task,.proj',has_text=text).first.bounding_box();x=b['x']+190;y=b['y']+b['height']/2
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx/2,y+dy/2,steps=4);p.mouse.move(x+dx,y+dy,steps=4)
