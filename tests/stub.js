// Test stand-in for Claude's storage. "Server" lives in sessionStorage so it survives reloads.
(()=>{const S=window.__srv=new Map(JSON.parse(sessionStorage.srv||'[]')),subs=[];window.__writes=[];window.__fail=null;window.__saved=null;
const keep=()=>sessionStorage.srv=JSON.stringify([...S]);const wait=()=>new Promise(r=>setTimeout(r,25));
const snap=min=>({docs:[...S].filter(([,b])=>!min||b.v>=min).map(([id,b])=>({id,exists:true,data:()=>Object.freeze({...b})})),metadata:{fromCache:false}});
window.__fire=()=>{keep();subs.forEach(f=>f())};
const w=async(n,id,f)=>{await wait();if(window.__fail)throw window.__fail;f();window.__writes.push([n,id]);window.__fire()};
const col={doc:id=>({set:b=>w('set',id,()=>S.set(id,{...b})),update:b=>w('update',id,()=>{if(!S.has(id))throw{code:'invalid_argument'};S.set(id,{...S.get(id),...b})}),delete:()=>w('del',id,()=>S.delete(id))}),
get:async()=>snap(),where:(f,o,v)=>({onSnapshot:(n)=>{const f=()=>n(snap(v));subs.push(f);setTimeout(f,40);return()=>{}}})};
window.claude={use:async n=>n==='db'?{collection:p=>{if(p!=='data/users/u1')throw 1;return col}}:n==='user'?{id:async()=>'u1'}:n==='downloads'?{save:async x=>{window.__saved=x;return{status:'saved'}}}:null}})();
