const R=require('../app/rules.js'),a=require('assert');
a.equal(R.fill(4,0),0);a.equal(R.fill(4,.25),1);a.equal(R.fill(4,.99),3);a.equal(R.fill(4,1),4);a.equal(R.fill(2,.01),1);
a.equal(R.fill(1,.5),0); // one letter: grey until all is done
a.equal(R.chars('👨‍👩‍👧ü').length,2);
a.equal(R.dayKey(new Date(2026,2,1,0,5)),'2026-03-01');a.equal(R.dayKey(new Date(2026,2,1),2),'2026-02-27');
a.equal(R.dayKey(new Date(2026,2,30,0,30),1),'2026-03-29'); // summer time
const T='2026-12-22',t=(d,r)=>({d,r});
a(R.isVisible(t('',false),T));a(R.isVisible(t(T,false),T));a(!R.isVisible(t('2026-12-21',false),T));a(R.isVisible(t('2026-12-21',true),T));a(!R.isDone(t('2026-12-21',true),T));
a.equal(R.until(T,true),'9');a.equal(R.until(T,false),T);a.equal(R.until('',false),'9');
const f=n=>s=>s.length<=n;
a.deepEqual(R.wrap('aa bb cc',f(5),3),['aa bb','cc']);a.deepEqual(R.wrap('abcdefgh',f(3),2),['abc','de…']);
a(R.taken(' saas ',[{id:'1',name:'SaaS'}],'2'));a(!R.taken('SaaS',[{id:'1',name:'SaaS'}],'1'));
a.equal(R.elapsed({acc:5,at:10},30),25);a.equal(R.elapsed({acc:5,at:0},30),5);a.equal(R.elapsed({acc:5,at:50},30),5);
const m=new Map([['x',{a:1,b:2}]]),inv=R.invert(m,[{id:'x',op:'merge',b:{a:9}},{id:'y',op:'put',b:{}}]);
a.deepEqual(inv,[{id:'x',op:'merge',b:{a:1}},{id:'y',op:'del'}]);
a.deepEqual(R.join({id:'x',op:'put',b:{a:1}},{id:'x',op:'merge',b:{a:2}}),{id:'x',op:'put',b:{a:2}});
const all=new Map([['p_1',{k:'p',name:'A',c:1,v:'9'}],['t_1',{k:'t',p:'p_1',s:'today',t:'Hi',m:25,own:false,r:true,d:'',c:2,v:'9'}],['t_2',{k:'t',p:'p_gone',s:'week',t:'orphan',m:25,r:false,d:'',c:2,v:'9'}],['settings',{k:'s',dm:25,v:'9'}]]);
const b=R.readBackup(R.writeBackup(all,0));a.deepEqual([...b],[...all].slice(0,2));
for(const x of ['','{','{}','[]','null','{"app":"goaly","projects":[],"tasks":[]}','{"app":"goaly","projects":[{"id":"p_1","name":"A"}],"tasks":[{"id":"t_1","p":"p_9","s":"today","t":"x"}]}','{"app":"goaly","projects":[{"id":"../x","name":"A"}],"tasks":[]}','{"app":"goaly","projects":[null],"tasks":[]}'])a.equal(R.readBackup(x),null);
{const w=R.writeBackup(new Map([['p_1',{k:'p',name:'A',c:1}],['t_1',{k:'t',p:'p_1',s:'today',t:'x',m:25,own:true,r:false,d:'',c:1}],['t_2',{k:'t',p:'p_1',s:'today',t:'y',m:25,r:false,d:'',c:2}]]),0),b=R.readBackup(w);if(R.minutes(b.get('t_1'),45)!==25||R.minutes(b.get('t_2'),45)!==45||R.minutes({m:60},45)!==60)throw new Error('minutes');}
a.equal(R.between(undefined,undefined,9),9);a.equal(R.between(1,3,9),2);a(R.between(undefined,5,9)<5);a.equal(R.between(5,5,9),null);{const n=R.between(5,undefined,9e5);a(n>5&&n<=9e5)}
console.log('rules ok');
