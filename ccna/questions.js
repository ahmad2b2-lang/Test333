"use strict";
/* CCNA Simulator: turns an entry of the question bank into a question on the screen.
   The same id and seed always give the same question, so a stopped exam can go on. */
const rngOf=seed=>{ let a=seed>>>0; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };
const mix=(a,r)=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const int=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const newSeed=()=>Math.floor(Math.random()*2**31);

/* a random private address that is neither the network nor the broadcast address */
function rndHost(r,p){
  for(;;){ const k=int(r,0,2), ip=k===0?[10,int(r,1,250),int(r,0,255),int(r,1,254)]:k===1?[172,int(r,16,31),int(r,0,255),int(r,1,254)]:[192,168,int(r,1,254),int(r,1,254)];
    if(k===2&&p<24) continue; const s=ip.join('.'), n=IP.n(s), net=IP.net(s,p); if(n!==net&&n!==net+2**(32-p)-1) return s; }
}
const ORD=['first','second','third','fourth'];
/* explains the block of an address: "In the third number the blocks go up by 16 ..." */
function blockText(ip,p){
  const k=Math.ceil(p/8), size=2**(8*k-p), v=+ip.split('.')[k-1], lo=Math.floor(v/size)*size;
  return size===1?`/${p} keeps the first ${k===1?'number':k+' numbers'} of the address.`:`/${p} means that the blocks go up by ${size} in the ${ORD[k-1]} number. ${v} is in the block from ${lo} to ${lo+size-1}.`;
}
const GEN={
  last(r){
    let p; do p=int(r,18,29); while(p===24); const ip=rndHost(r,p), net=IP.net(ip,p), sz=2**(32-p), right=net+sz-2;
    const o=[[IP.s(right),`${blockText(ip,p)} The last address of the block, ${IP.s(net+sz-1)}, is the broadcast address, so the one before it is the last usable one.`,1],
      [IP.s(net+sz-1),'This is the broadcast address of the subnet. No device can have it.'],
      [IP.s(net+1),'This is the first usable address, not the last.'],
      net+sz*2-2<2**32&&IP.n(ip)+sz<2**32?[IP.s(net+sz*2-2),'This is the last usable address of the next subnet.']:[IP.s(net-2),'This is the last usable address of the subnet before.']];
    return {q:`A PC has the address ${ip}/${p}. What is the last address in this subnet that a device can use?`,o};
  },
  fit(r){
    const h=int(r,4,9), cap=2**h-2, need=int(r,2**(h-1)-1,cap), mk=x=>[`${IP.mask(32-x)} (/${32-x})`,x];
    const o=[mk(h),mk(h-1),mk(h+1),mk(h+2)].map(([t,x])=>{ const c=2**x-2; return x===h?[t,`It has ${c} usable addresses. That is enough, and the next smaller subnet has only ${2**(h-1)-2}.`,1]:c<need?[t,`It has only ${c} usable addresses.`]:[t,`It has ${c} usable addresses. This works, but it wastes more than needed.`]; });
    return {q:`A new subnet must have room for ${need} devices, including the router. Which mask fits and wastes the fewest addresses?`,o};
  },
  same(r){
    const p=int(r,26,28), sz=2**(32-p); let ip,net,lo; do{ ip=rndHost(r,p); net=IP.net(ip,p); lo=net%256; }while(lo<sz||lo+sz*2>256);
    const me=IP.n(ip); let good; do good=int(r,net+1,net+sz-2); while(good===me);
    const why=x=>`This address is in the block that starts at ${IP.s(IP.net(IP.s(x),p))}.`, a=net+sz+int(r,1,sz-2), b=net-int(r,2,sz-1), c=net+256+(good-net)<2**32?good+256:good-256;
    return {q:`A PC has the address ${ip}/${p}. Which other address is in the same subnet?`,
      o:[[IP.s(good),`${blockText(ip,p)} This address is in the same block.`,1],[IP.s(a),why(a)],[IP.s(b),why(b)],[IP.s(c),'The third number is different, and with this mask it belongs to the network part.']]};
  }
};

const BY={}; BANK.forEach(b=>{ BY[b.i]=b; });
/* kind: one, many, match or seq. ord = order of the options on the screen */
function makeQ(id,seed){
  const b=BY[id], r=rngOf(seed), g=b.g?GEN[b.g](r):b, Q={id,seed,tp:b.tp,s:b.s,q:g.q,out:b.out,draw:b.draw,w:b.w};
  if(b.pairs){ Q.kind='match'; Q.pairs=b.pairs; Q.need=b.pairs.length; Q.left=mix(b.pairs.map((_,i)=>i),r); Q.pool=mix(b.pairs.map((_,i)=>i),r); }
  else if(b.seq){ Q.kind='seq'; Q.seq=b.seq; Q.need=b.seq.length; do Q.pool=mix(b.seq.map((_,i)=>i),r); while(Q.pool.every((x,i)=>x===i)); }
  else{ Q.o=g.o; Q.need=g.o.filter(x=>x[2]).length; Q.kind=Q.need>1?'many':'one'; Q.ord=mix(g.o.map((_,i)=>i),r); }
  return Q;
}
/* sel: options = list of option numbers, match = answer number for each left side, seq = the order chosen */
const count=sel=>sel.filter(x=>x!=null&&x>=0).length;
const full=(Q,sel)=>count(sel)===Q.need;
function isRight(Q,sel){
  if(!full(Q,sel)) return false;
  if(Q.kind==='match'||Q.kind==='seq') return sel.every((x,i)=>x===i);
  return sel.every(x=>Q.o[x][2]);
}
if(typeof module!=='undefined') module.exports={makeQ,isRight,IP};
