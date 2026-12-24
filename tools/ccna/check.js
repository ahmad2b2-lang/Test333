const fs=require('fs'),vm=require('vm'); const d=require('path').join(__dirname,'../../ccna/'); // run: node tools/ccna/check.js
let src='const BANK=[];'; for(const f of ['art.js','data/cards.js','data/part1.js','data/part2.js','data/part3.js','data/part4.js','data/part5.js','data/pictures.js','labs.js','questions.js']) src+=fs.readFileSync(d+f,'utf8').replace('"use strict";','')+'\n';
src+=';globalThis.X={ART,TICON,DEV,drawing,BANK,TOPICS,PARTS,LABS,CLI,IP,makeQ,isRight,BY}';
const c={console,module:undefined,matchMedia:()=>({matches:false})}; c.globalThis=c; vm.createContext(c); vm.runInContext(src,c); const X=c.X; module.exports=X;
if(require.main===module){
 let bad=0; const E=(...a)=>{bad++;console.log('!!',...a)};
 const n={},x={},t={},k={}; const ids=new Set();
 for(const b of X.BANK){ if(ids.has(b.i))E('dup',b.i); ids.add(b.i); if(!X.TOPICS[b.tp])E('topic',b.i); if(b.i.slice(0,2)!==b.tp.replace('.',''))E('id',b.i); n[b.tp[0]]=(n[b.tp[0]]||0)+1; if(b.x)x[b.tp[0]]=(x[b.tp[0]]||0)+1; t[b.tp]=(t[b.tp]||0)+1;
  if(!b.g){ const q=X.makeQ(b.i,1); k[q.kind]=(k[q.kind]||0)+1; if(!b.s||!b.q)E('text',b.i); if(b.o){ if(b.o.some(o=>!o[0]||!o[1]))E('opt',b.i); if(q.need<1||q.need>3)E('need',b.i); if(new Set(b.o.map(o=>o[0])).size!==b.o.length)E('dupopt',b.i);} else if(!b.w)E('why',b.i);
   for(const s of JSON.stringify(b).match(/[—–]| -- /g)||[])E('dash',b.i,s); if(((JSON.stringify(b).match(/`/g)||[]).length)%2)E('tick',b.i); if(b.out) for(const l of b.out.split('\n')) if(l.length>64) console.log('wide',b.i,l.length); } }
 console.log(X.BANK.length,n,'reserved',x,k,'topics',Object.keys(t).length,JSON.stringify(t),'cards',Object.keys(X.TOPICS).length);
 // answers of the subnetting questions, recalculated in another way
 const toN=s=>s.split('.').reduce((a,b)=>a*256+ +b,0), toS=n=>[n/2**24,n/65536,n/256,n].map(v=>Math.floor(v)%256).join('.');
 for(const id of ['13a','13b','13c']) for(let s=1;s<=20000;s++){ const q=X.makeQ(id,s*7919), txt=q.o.map(o=>o[0]), right=q.o.filter(o=>o[2]); if(new Set(txt).size!==4||right.length!==1||txt.some(z=>/NaN|-|undefined/.test(z)))E(id,s,txt);
  if(id==='13b'){ const need=+q.q.match(/for (\d+)/)[1], hosts=q.o.map(o=>2**(32-+o[0].match(/\/(\d+)/)[1])-2), ok=Math.min(...[2,3,4,5,6,7,8,9,10,11].map(h=>2**h-2).filter(h=>h>=need)); if(2**(32-+right[0][0].match(/\/(\d+)/)[1])-2!==ok)E(id,s,q.q); }
  else{ const [,ip,p]=q.q.match(/([\d.]+)\/(\d+)/); const bits=toN(ip).toString(2).padStart(32,'0').slice(0,+p); const bc=parseInt(bits.padEnd(32,'1'),2), same=z=>toN(z).toString(2).padStart(32,'0').startsWith(bits);
   if(id==='13a'&&right[0][0]!==toS(bc-1))E(id,s,q.q,right[0][0],toS(bc-1)); if(id==='13c'){ for(const o of q.o) if(same(o[0])!==!!o[2])E(id,s,q.q,o[0]); if(right[0][0]===ip||toN(right[0][0])===bc||toN(right[0][0])===parseInt(bits.padEnd(32,'0'),2))E(id,s,'edge'); } } }
 // EUI-64 and a few fixed facts
 const mac='001A2B3C4D5E', b=mac.match(/../g).map(h=>parseInt(h,16)); b[0]^=2; const e=[...b.slice(0,3),0xff,0xfe,...b.slice(3)].map(v=>v.toString(16).padStart(2,'0')).join('').match(/..../g).map(g=>g.replace(/^0+(?=.)/,'')).join(':'); const r=X.BY['14a'].o.find(o=>o[2])[0]; if(r!=='`2001:db8:1:5:'+e+'`')E('eui',e,r);
 // labs: the given solution must pass, and an untouched device must fail
 for(const l of X.LABS){ const S=l.init(); if(l.check(S).some(z=>z[0])&&l.id!=='x')console.log('start',l.id,l.check(S).map(z=>z[0])); for(const cmd of l.sol){ const o=X.CLI.run(S,cmd); if(o.out.some(z=>/^\s*\^|%.*(Invalid|Incomplete|Ambig|Unrec)/.test(z)))E(l.id,cmd,o.out); if(cmd===l.sol[l.sol.length-1]||cmd.startsWith('show')||cmd.startsWith('ping'))console.log(o.out.join('\n')); } console.log(l.id,JSON.stringify(l.check(S))); if(!l.check(S).every(z=>z[0]))E('lab',l.id); JSON.parse(JSON.stringify(S)); }
 console.log('problems',bad);
}
