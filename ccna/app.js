"use strict";
/* CCNA Simulator: screens, progress and the exam. Questions are in data/, the command line is in labs.js. */
const SB_URL='https://bhfgwlkzkbwcwyoypwhy.supabase.co', SB_KEY='sb_publishable_9YylflVQca-62NHsBKSTeA_GY896nj3';
const view=document.getElementById('view'), root=document.documentElement;
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const load=k=>{ try{ return JSON.parse(store.get(k)||'null'); }catch(e){ return null; } };
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>');
const ico=(n,x='')=>`<svg class="ico" ${x} aria-hidden="true"><use href="#i-${n}"/></svg>`;
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const pct=x=>Math.round(x*100)+'%';
const now=()=>Date.now();
const dayNo=(t=now())=>{ const d=new Date(t); return Math.floor((t-d.getTimezoneOffset()*6e4)/864e5); };
const shuffle=a=>mix(a,Math.random);
const TP=Object.keys(TOPICS), partOf=tp=>+tp[0], topicsOf=k=>TP.filter(t=>partOf(t)===k);
const LAB={}; LABS.forEach(l=>{ LAB[l.id]=l; });

/* ---------- progress. Every entry ends with the time of its last change, so two devices can be joined ---------- */
const MAPS=['a','h','rv','mk','rp','lb','set'];   // answers, topic history, review, marked, reports, labs, settings
const fresh=()=>({v:1,a:{},h:{},rv:{},mk:{},rp:{},lb:{},set:{},ex:{},upd:0,owner:null});
let S=Object.assign(fresh(),load('ccna')||{});
let E=load('ccna-exam'), labSt=load('ccna-labs')||{};
let ME=null, sb=null, pushT=0, sync='';
const setting=(k,d)=>S.set[k]?S.set[k][0]:d;
const put=(k,v)=>{ S.set[k]=[v,now()]; save(); };
function save(){ S.upd=now(); store.set('ccna',JSON.stringify(S)); if(ME&&sb){ clearTimeout(pushT); pushT=setTimeout(push,1500); } }
function tidy(){ const ks=Object.keys(S.ex).sort((a,b)=>b-a); ks.slice(30).forEach(k=>delete S.ex[k]); ks.slice(3,30).forEach(k=>{ delete S.ex[k].it; }); }
function merge(r){
  if(!r||r.v!==1) return;
  for(const m of MAPS) for(const k in r[m]||{}){ const x=r[m][k], y=S[m][k]; if(!y||x[x.length-1]>y[y.length-1]) S[m][k]=x; }
  for(const k in r.ex||{}) if(!S.ex[k]||(r.ex[k].it&&!S.ex[k].it)) S.ex[k]=r.ex[k];
  tidy();
}
async function push(){
  if(!ME||!sb) return; clearTimeout(pushT); pushT=0; const {owner,...data}=S;
  try{ const {error}=await sb.from('ccna_progress').upsert({user_id:ME.id,data,updated_at:new Date().toISOString()}); sync=error?'fail':'ok'; }catch(e){ sync='fail'; }
  const el=document.getElementById('sync'); if(el) el.textContent=syncText();
}
const syncText=()=>!ME?'Saved on this device only.':sync==='fail'?'Not saved online yet. It is safe on this device, and the app tries again after your next answer.':'Saved to your JS Journey account.';

/* one answer: counters, topic history and the review list */
function record(id,ok){
  const tp=BY[id].tp, t=now(), a=S.a[id]||[0,0,0,0], d=dayNo();
  S.a[id]=[a[0]+1,a[1]+(ok?1:0),ok?1:0,t]; hist(tp,ok);
  const rv=S.rv[id], on=rv&&rv[0]>=0;
  if(!ok) S.rv[id]=[0,d+1,t];
  else if(on&&rv[1]<=d) S.rv[id]=rv[0]>=2?[-1,0,t]:[rv[0]+1,d+[3,7][rv[0]],t];
}
function hist(tp,ok){ S.h[tp]=[((S.h[tp]?S.h[tp][0]:'')+(ok?1:0)).slice(-12),now()]; }
const topic=tp=>{ const h=S.h[tp]?S.h[tp][0]:'', r=h.replace(/0/g,'').length, n=h.length, p=n?r/n:0; return {n,r,p,st:!n?'o':n>=4&&p>=.85?'g':'a'}; };
const part=k=>topicsOf(k).map(topic).reduce((s,t)=>({n:s.n+t.n,r:s.r+t.r}),{n:0,r:0});
const partText=k=>{ const p=part(k); return !p.n?'New':p.n<5?'Few answers':pct(p.r/p.n); };
const LEDN={g:'ready',a:'learning',o:'not started'};
const led=(s)=>`<i class="led ${s}" role="img" aria-label="${LEDN[s]}"></i>`;
const active=()=>Object.keys(S.rv).filter(id=>S.rv[id][0]>=0&&BY[id]);
const due=()=>active().filter(id=>S.rv[id][1]<=dayNo());
const marked=()=>Object.keys(S.mk).filter(id=>S.mk[id][0]&&BY[id]);
const examKeys=()=>Object.keys(S.ex).sort((a,b)=>a-b);

/* ---------- choosing questions ---------- */
const pool=f=>BANK.filter(b=>!b.x&&f(b)).map(b=>b.i);
/* new questions first, then the ones that were wrong, then the oldest */
const rank=ids=>shuffle(ids).sort((x,y)=>{ const k=id=>{ const a=S.a[id]; return !a?0:a[2]?1e14+a[3]:1+a[3]/1e3; }; return k(x)-k(y); });
const seeded=ids=>ids.map(id=>[id,newSeed()]);
function mixIds(){
  const old=shuffle(due()).slice(0,4), got=new Set(old);
  const tps=shuffle(TP).sort((a,b)=>{ const v=t=>{ const x=topic(t); return x.n?x.p:.55; }; return v(a)-v(b); });
  if(!Object.keys(S.a).length) return shuffle(PARTS.flatMap(p=>rank(pool(b=>partOf(b.tp)===p.id)).slice(0,p.id===5?1:p.id<3?3:p.id===3?3:2)));
  const lists=tps.map(t=>rank(pool(b=>b.tp===t)));
  for(let i=0;i<lists.length&&got.size<12;i++) lists[i].slice(0,2).forEach(id=>{ if(got.size<12) got.add(id); });
  return shuffle([...got]);
}

/* ---------- screens ---------- */
let V={n:'home'}, ACT={};
const TABS={home:'home',practice:'practice',start:'start',results:'start',labs:'labs',review:'review'};
const VIEWS={};
function render(keep){
  const y=keep&&view.querySelector('.scroll')?view.querySelector('.scroll').scrollTop:0; ACT={};
  view.innerHTML=VIEWS[V.n](); const t=TABS[V.n], sc=view.querySelector('.scr'); sc.classList.add('tint',V.c||COLOR[V.n]||'p2');
  const tc=document.querySelector('meta[name=theme-color]'); if(tc) tc.content=getComputedStyle(sc).getPropertyValue('--pc').trim()||'#1D56E8'; document.body.classList.toggle('tabbed',!!t);
  document.querySelectorAll('.tab').forEach(b=>{ const on=b.dataset.tab===t; b.classList.toggle('on',on); on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'); });
  const s=view.querySelector('.scroll'); if(s) s.scrollTop=y; if(V.after) V.after();
}
function go(n,o={}){ const sub=!TABS[n]; V={n,...o}; if(sub&&!(history.state&&history.state.sub)) history.pushState({sub:1},''); render(); if(!sub&&history.state&&history.state.sub) history.back(); }
addEventListener('popstate',()=>{ if(!TABS[V.n]){ if(document.querySelector('.dlg')){ document.querySelector('.dlg').remove(); history.pushState({sub:1},''); return; } if(ACT.close){ const f=ACT.close; history.pushState({sub:1},''); f(); } } });
document.addEventListener('click',e=>{ const t=e.target.closest('[data-tab]'); if(t) return go(t.dataset.tab); const b=e.target.closest('[data-a]'); if(b&&!b.disabled&&ACT[b.dataset.a]) ACT[b.dataset.a](b.dataset.v,b); });
const btn=(a,t,c='go',v)=>`<button class="btn ${c}" data-a="${a}"${v!=null?` data-v="${esc(v)}"`:''}>${t}</button>`;
const link=(a,t,v)=>`<button class="link" data-a="${a}"${v!=null?` data-v="${esc(v)}"`:''}>${t}</button>`;
const row=(a,v,main,sub,right,lead='')=>`<li><button class="row" style="width:100%" data-a="${a}" data-v="${esc(v)}">${lead}<span class="t">${main}${sub?`<small>${sub}</small>`:''}</span>${right?`<span class="v num">${right}</span>`:''}</button></li>`;
const hd=(t,back,right='')=>`<div class="top${back?' back':''}">${back?`<button class="ib" data-a="close" aria-label="${back==='x'?'Stop':'Back'}">${ico(back==='x'?'close':'back')}</button>`:''}<h1>${t}</h1>${right}</div>`;
const page=(head,body,foot='',w='',top='')=>`<section class="scr">${head}<div class="scroll">${top}<div class="wrap" ${w?`style="max-width:${w}px"`:''}>${body}</div></div>${foot?`<div class="foot">${foot}</div>`:''}</section>`;
/* the colored top of a screen: text on the left, a picture on the right, and the ribbon cable below */
const band=(html,pic='')=>`<div class="band"><div class="in"><div>${html}</div>${pic}</div><div class="ribbon"></div></div>`;
/* the color of each screen; questions, cards and labs take the color of their part */
const COLOR={home:'p2',practice:'p4',start:'p3',paused:'pn',exam:'pn',results:'p2',labs:'p1',review:'p5',drill:'p3',drilled:'p3',done:'p4',settings:'pn',sign:'pn'};
const bandArt=(k,px=92)=>`<svg class="art" width="${px}" height="${px}" viewBox="-34 -34 68 68" aria-hidden="true">${DEV[k]}</svg>`;
function dialog(title,text,buttons){
  const d=document.createElement('div'); d.className='dlg'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true');
  d.innerHTML=`<div class="dialog"><h3 style="font-size:21px">${title}</h3><div>${text}</div>${buttons.map((b,i)=>`<button class="btn ${b[2]||'go'}" data-i="${i}">${b[0]}</button>`).join('')}</div>`;
  document.body.append(d); d.onclick=e=>{ if(e.target===d) return d.remove(); const b=e.target.closest('[data-i]'); if(b){ const f=buttons[+b.dataset.i][1]; d.remove(); if(f) f(d); } };
  const f=d.querySelector('textarea,[data-i]'); if(f) f.focus({preventScroll:true}); return d;
}

/* sounds, only outside the exam */
let AC=null;
function tone(fs,len=.12,vol=.07){ if(!setting('snd',1)) return; try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); fs.forEach((f,i)=>{ const o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime+i*.09; o.type='triangle'; o.frequency.value=f; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+len+.08); o.connect(g).connect(AC.destination); o.start(t); o.stop(t+len+.1); }); }catch(e){} }
/* small pieces of cable fly up from a point */
function burst(el,n=22){ if(!el||STILL||!el.animate) return; const b=el.getBoundingClientRect(), x=b.left+b.width/2, y=b.top+b.height/2, C=['#00B7C2','#FFC91F','#FF7A1F','#FF3D8B','#9B5CFF','#3DF08A'];
  for(let i=0;i<n;i++){ const d=document.createElement('i'); d.className='bit'; d.style.cssText=`left:${x}px;top:${y}px;background:${C[i%6]};${i%3?'':'width:18px;height:6px'}`; document.body.append(d); const a=-Math.PI*(.12+.76*Math.random()), v=90+Math.random()*130, dx=Math.cos(a)*v, dy=Math.sin(a)*v;
    d.animate([{transform:'translate(-50%,-50%)'},{transform:`translate(${dx}px,${dy}px) rotate(${Math.random()*400}deg)`,offset:.45,easing:'ease-in'},{transform:`translate(${dx*1.35}px,${dy+260}px) rotate(${Math.random()*900}deg)`,opacity:0}],{duration:1100+Math.random()*500,easing:'cubic-bezier(.15,.8,.4,1)'}).onfinish=()=>d.remove(); } }
const ding=ok=>ok?tone([660,880]):tone([247,208],.16);

/* ---------- home ---------- */
let booted=false;
const dateText=v=>new Date(v+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
function daysLeft(){ const v=setting('date',''); if(!v) return null; return dayNo(new Date(v+'T12:00').getTime())-dayNo(); }
VIEWS.home=()=>{
  const st={g:0,a:0,o:0}; TP.forEach(t=>st[topic(t).st]++); let i=0;
  const banks=PARTS.map(p=>`<div class="bank"><header><span>${p.n}</span><span class="num">${partText(p.id)}</span></header><div class="ports">${topicsOf(p.id).map(t=>`<button class="port p${p.id}" data-a="card" data-v="${t}" style="--i:${i++}" aria-label="${t} ${TOPICS[t].n}, ${LEDN[topic(t).st]}"><span class="cap">${t}${led(topic(t).st)}</span><svg><use href="#${topic(t).st==='o'?'jack':'plugged'}"/></svg></button>`).join('')}</div></div>`).join('');
  const d=daysLeft(), first=!Object.keys(S.a).length, done=setting('mix',0)===dayNo(), n=due().length, exs=examKeys(), last=exs.length?S.ex[exs[exs.length-1]]:null, dr=S.set.drill?S.set.drill[0]:null;
  const weak=TP.map(t=>[t,topic(t)]).filter(x=>x[1].n).sort((a,b)=>a[1].p-b[1].p).filter(x=>x[1].st!=='g').slice(0,2).map(x=>x[0]);
  let nx;
  if(E) nx=['Next: go on with your exam',`Question ${E.i+1} of ${E.items.length}. The clock is stopped.`,'exam','Continue the exam'];
  else if(first) nx=['Start here: 12 questions','A few from every part. After this, the lights show where you stand.','mix','Start'];
  else if(!done) nx=["Next: today's 10-minute mix",`Your weakest topics${n?`, plus ${Math.min(4,n)} from your review list`:''}.`,'mix',"Start today's mix"];
  else if(n) nx=['Next: your review list',`${plural(n,'question')} ${n===1?'is':'are'} due today.`,'rev','Review now'];
  else nx=['Today\'s mix is done',weak.length?`You can go on with ${esc(TOPICS[weak[0]].n)}, your weakest topic.`:'You can go on with a half exam.',weak.length?'weak':'start',weak.length?'Practice it':'Go to the exam'];
  const boot=!booted; booted=true;
  Object.assign(ACT,{card:v=>go('card',{tp:v,from:'home'}),set:()=>go('settings'),mix:startMix,rev:startReview,exam:resumeExam,start:()=>go('start'),weak:()=>startPractice(weak[0]),drill:startDrill,half:()=>go('start')});
  return page(hd('CCNA Simulator',0,`<button class="ib" data-a="set" aria-label="Settings">${ico('gear')}</button>`),
   `<div class="two ${boot?'boot':''}"><div><div class="gear switch">${banks}</div><div class="legend"><span>${led('g')}${st.g} ready</span><span>${led('a')}${st.a} learning</span><span>${led('o')}${st.o} not started</span></div></div>
   <div class="next"><div class="nexth">${ticon(weak[0]||'1.6',52)}<div><h3>${nx[0]}</h3><p class="small">${nx[1]}</p></div></div>${btn(nx[2],nx[3])}<ul class="rows" style="margin-top:8px">${row('drill','','Subnetting drill',dr?`Last time ${dr[0]} of 10 right`:'New numbers every time','',ticon('1.3',40))}${row('half','','Half exam',last?`Last score ${pct(last.r/last.n)}`:'50 questions in 60 minutes','',`<span class="tile p2">${icon('clock',40)}</span>`)}</ul></div></div>`,'','',
   `<div class="band hm ${boot?'first':''}"><svg class="cables" viewBox="0 0 360 200" preserveAspectRatio="xMaxYMax slice" fill="none" stroke-width="7" aria-hidden="true">${[[106,30,'#BFD3FF','#7F9FE8',9],[80,56,'#5FE3EA','#0E97A0',9],[52,84,'#FFC91F','#C98A00',13]].map(([y,q,c,e,w])=>{ const p=`M380 ${y}H290A${q} ${q} 0 0 0 ${290-q} ${y+q}V210`; return `<path d="${p}" stroke="${e}" stroke-width="${w+4}"/><path d="${p}" stroke="${c}" stroke-width="${w}"/><path d="${p}" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>`; }).join('')}</svg><div class="in"><div><p class="huge">${st.g}<small> of 29</small></p><h3>topics ready</h3><p class="small">${d==null?`<button data-a="set" style="text-decoration:underline;text-underline-offset:3px">Set your exam date</button>`:d>0?`${plural(d,'day')} to your exam<br>${dateText(setting('date'))}`:d===0?'Your exam is today. Good luck!':`Your exam was on ${dateText(setting('date'))}`}</p></div>${patch(st.g>=20?'cheer':'happy',104)}</div></div>`);
};

/* ---------- practice ---------- */
let openPart=null;
VIEWS.practice=()=>{
  const size=setting('size',10);
  if(openPart==null){ const w=PARTS.map(p=>[p.id,part(p.id)]).filter(x=>x[1].n).sort((a,b)=>a[1].r/a[1].n-b[1].r/b[1].n); openPart=w.length?w[0][0]:1; }
  Object.assign(ACT,{size:v=>{ put('size',+v); render(1); },tp:v=>startPractice(v),part:v=>startPractice(+v),drill:startDrill,open:v=>{ openPart=openPart===+v?0:+v; render(1); }});
  return page(hd('Practice'),`<p class="small" style="margin-bottom:8px;font-weight:650">Questions in one round</p><div class="seg" style="max-width:380px;margin-bottom:20px">${[[10,'10'],[20,'20'],[99,'All']].map(([v,t])=>`<button data-a="size" data-v="${v}" class="${v===size?'on':''}" aria-pressed="${v===size}">${t}</button>`).join('')}</div>`+
   PARTS.map(p=>`<div class="part p${p.id}"><button class="phead" data-a="open" data-v="${p.id}" aria-expanded="${openPart===p.id}"><span class="tile p${p.id}">${icon(PICON[p.id],48)}</span><span class="t">${p.n}<small>${topicsOf(p.id).length} topics, ${p.w}% of the exam</small></span><span class="num">${part(p.id).n<5?(part(p.id).n?'':'New'):partText(p.id)}</span>${ico('down')}<span class="bar"><i style="width:${part(p.id).n?part(p.id).r/part(p.id).n*100:0}%"></i></span></button>${openPart===p.id?`<ul>${topicsOf(p.id).map(t=>{ const x=topic(t); return row('tp',t,TOPICS[t].n,'',x.n?x.n<4?plural(x.n,'answer'):pct(x.p):'New',ticon(t,40)+led(x.st)); }).join('')}<li style="display:flex;padding:10px 14px 14px">${btn('part',`Practice all of this part`,'go',p.id)}</li></ul>`:''}</div>`).join('')+
   `<div class="block"><ul class="rows">${row('drill','','Subnetting drill','New numbers every time','',ticon('1.3',40))}</ul></div>`,'','',band(`<p class="huge">${BANK.filter(b=>!b.x&&S.a[b.i]).length}<small> of ${BANK.filter(b=>!b.x).length}</small></p><p class="small">practice questions seen</p>`,bandArt('lens')));
};

/* ---------- a round of questions ---------- */
let R=null, T=null;   // R: the round, T: the question on the screen
function startRound(kind,title,ids,from){ if(!ids.length) return; R={kind,title,q:seeded(ids),i:0,res:[],from}; T=null; go('run'); }
function startPractice(s){ const n=setting('size',10), ids=typeof s==='number'?pool(b=>partOf(b.tp)===s):pool(b=>b.tp===s); startRound('practice',typeof s==='number'?PARTS[s-1].n:TOPICS[s].n,rank(ids).slice(0,n),'practice'); if(R) R.scope=s; }
function startMix(){ startRound('mix','Today\'s mix',mixIds(),'home'); }
function startReview(){ startRound('review','Review',shuffle(due()).slice(0,20),'review'); }
const PRAISE=['Right','Right, well done','Right again','Right, keep going'];
const newT=(Q,sel,done)=>({Q,sel:sel||(Q.kind==='match'?Q.pairs.map(()=>null):[]),held:null,done:!!done,ok:done?isRight(Q,sel||[]):false});
function needText(Q,sel){ const k=Q.need-count(sel); return Q.kind==='match'||Q.kind==='seq'?`Place ${k} more`:Q.kind==='one'?'Choose an answer':`Choose ${k} more`; }

/* long lines may wrap when the output is only text; tables keep their columns and scroll */
function termBox(out){ const table=/\S {2,}\S/.test(out.split('\n').slice(1).join('\n')); return `<pre class="gear term${table?'':' fit'}" tabindex="0">${esc(out).split('\n').map((l,i)=>/^(\w+#|C:\\&gt;|\$) /.test(l)?l.replace(/^(\S+ )(.*)$/,'$1<b>$2</b>'):l).join('\n')}</pre>`; }

/* the question itself. exam = no right or wrong */
function qBody(t){
  const {Q,sel,done}=t, one=Q.kind==='one'; let h='';
  const stem=`<p class="stem">${md(Q.q)}</p>`;
  if(Q.kind==='one'||Q.kind==='many'){
    h=(Q.kind==='many'?`<p class="hint">Choose ${['','one','two','three'][Q.need]}</p>`:'')+`<div class="opts" role="${one?'radiogroup':'group'}">${Q.ord.map(i=>{ const o=Q.o[i], on=sel.includes(i), c=done?(o[2]?'right':on?'wrong':''):on?'sel':'';
      const label=/^`[^`]+`$/.test(o[0])?md(o[0]):done?`<b>${md(o[0])}</b>`:md(o[0]);
      return `<button class="opt ${one?'':'many'} ${c}" data-a="opt" data-v="${i}" role="${one?'radio':'checkbox'}" aria-checked="${on}" ${done?'disabled':''}><span class="mk">${done?(o[2]?ico('ok'):on?ico('close'):''):on&&!one?ico('ok'):''}</span><span>${label}${done&&(on||o[2])?(on&&o[2]?', your answer, right':o[2]?(one?', the right answer':', also right'):', your answer'):''}${done?`<span class="why">${md(o[1])}</span>`:''}</span></button>`; }).join('')}</div>`;
  }else if(Q.kind==='match'){
    h=(done?'':'<p class="hint">Tap a name, then tap its place. Tap a filled place to empty it.</p>')+`<div class="slots">${Q.left.map(i=>{ const v=sel[i], ok=v===i; return `<div class="slot"><span>${md(Q.pairs[i][0])}</span>${done?`<span class="hole ${ok?'good':'bad'}">${v==null?'Empty':md(Q.pairs[v][1])}</span>${ok?'':`<span class="fix">Right: ${md(Q.pairs[i][1])}</span>`}`:`<button class="hole ${v!=null?'on':t.held!=null?'open':''}" data-a="hole" data-v="${i}">${v!=null?md(Q.pairs[v][1]):t.held!=null?'Place here':'Empty'}</button>`}</div>`; }).join('')}</div>`+(done?'':`<div class="tray">${Q.pool.filter(i=>!sel.includes(i)).map(i=>`<button class="chip ${t.held===i?'held':''}" data-a="chip" data-v="${i}" aria-pressed="${t.held===i}">${md(Q.pairs[i][1])}</button>`).join('')}</div>`);
  }else{
    h=(done?'':'<p class="hint">Tap the items in the right order. Tap a placed item to take it back.</p>')+`<div class="slots seq">${Q.seq.map((_,k)=>{ const v=sel[k]; return `<div class="slot"><b>${k+1}</b>${done?`<span class="hole ${v===k?'good':'bad'}">${v==null?'Empty':md(Q.seq[v])}</span>${v===k?'':`<span class="fix">Right: ${md(Q.seq[k])}</span>`}`:`<button class="hole ${v!=null?'on':''}" data-a="unseq" data-v="${k}" ${v==null?'disabled':''}>${v!=null?md(Q.seq[v]):''}</button>`}</div>`; }).join('')}</div>`+(done?'':`<div class="tray">${Q.pool.filter(i=>!sel.includes(i)).map(i=>`<button class="chip" data-a="seq" data-v="${i}">${md(Q.seq[i])}</button>`).join('')}</div>`);
  }
  if(done&&Q.w) h+=`<p class="whybox">${md(Q.w)}</p>`;
  const ex=(Q.draw?drawing(Q.draw,Q.tp[0]):'')+(Q.out?termBox(Q.out):'');
  return ex?`<div class="two"><div>${ex}</div><div>${stem}${h}</div></div>`:`<div style="max-width:760px;margin:0 auto">${stem}${h}</div>`;
}
/* taps inside a question; after() draws the screen again */
function qActs(t,after){
  Object.assign(ACT,{
    opt:v=>{ v=+v; const s=t.sel; if(t.done) return; if(t.Q.kind==='one') t.sel=[v]; else if(s.includes(v)) t.sel=s.filter(x=>x!==v); else if(s.length<t.Q.need) s.push(v); else t.sel=[...s.slice(1),v]; after(); },
    chip:v=>{ t.held=t.held===+v?null:+v; after(); },
    hole:v=>{ v=+v; const left=t.Q.pool.filter(i=>!t.sel.includes(i)); if(t.sel[v]!=null&&t.held==null) t.sel[v]=null; else{ const put=t.held!=null?t.held:left.length===1?left[0]:null; if(put!=null){ t.sel[v]=put; t.held=null; } } after(); },
    seq:v=>{ let k=0; while(t.sel[k]!=null) k++; t.sel[k]=+v; after(); },
    unseq:v=>{ t.sel[+v]=null; while(t.sel.length&&t.sel[t.sel.length-1]==null) t.sel.pop(); after(); }});
}
const flagBtn=id=>`<button class="ib" data-a="flag" data-v="${id}" aria-pressed="${!!(S.mk[id]&&S.mk[id][0])}" aria-label="Mark for later" ${S.mk[id]&&S.mk[id][0]?'style="color:var(--brand)"':''}>${ico('flag',S.mk[id]&&S.mk[id][0]?'style="fill:currentColor"':'')}</button>`;
const flag=id=>{ S.mk[id]=[S.mk[id]&&S.mk[id][0]?0:1,now()]; save(); render(1); };
const afterLinks=Q=>`<div class="after">${link('read',`Read the card: ${TOPICS[Q.tp].n}`,Q.tp)}${S.rp[Q.id]&&S.rp[Q.id][0]!=null?'<span class="link" style="color:var(--ink2);text-decoration:none;font-weight:400">Reported</span>':link('report','This looks wrong',Q.id)}</div>`;
function report(id){
  dialog('What looks wrong?','<p class="small" style="margin-bottom:10px">The question goes on your report list. You find it in Settings and can send it to Claude.</p><textarea rows="3" maxlength="400" aria-label="What looks wrong" placeholder="For example: B is also right"></textarea>',[['Add to my report list',d=>{ S.rp[id]=[d.querySelector('textarea').value.trim(),now()]; save(); render(1); }],['Cancel',null,'alt']]);
}
VIEWS.run=()=>{
  const [id,seed]=R.q[R.i]; if(!T||T.Q.id!==id||T.Q.seed!==seed) T=newT(makeQ(id,seed)); const t=T,Q=t.Q, last=R.i===R.q.length-1; V.c='p'+Q.tp[0];
  const r=R.res.filter(x=>x).length, w=R.res.length-r, stop=()=>{ T=null; const f=R.from; R=null; go(f); };
  qActs(t,()=>render(1));
  Object.assign(ACT,{close:()=>!R.res.length||t.done&&last?stop():dialog('Stop this round?','The answers that you gave are saved.',[['Go on',null],['Stop',stop,'alt']]),
    check:()=>{ if(!full(Q,t.sel)) return; t.done=true; t.ok=isRight(Q,t.sel); R.res.push(t.ok); record(id,t.ok); if(R.kind==='mix'&&last) S.set.mix=[dayNo(),now()]; save(); ding(t.ok); render(1); const el=view.querySelector('#vd'); if(el){ el.scrollIntoView({block:'center'}); if(t.ok) burst(el.querySelector('.patch')); } },
    next:()=>{ T=null; if(last) go('done'); else{ R.i++; render(); } },flag,report,read:v=>go('card',{tp:v,from:'run'})});
  const n=R.q.length, ticks=n<=20?`<div class="ticks">${R.q.map((_,i)=>`<i class="${i<R.res.length?(R.res[i]?'r':'w'):i===R.i?'c':''}"></i>`).join('')}</div>`:'<div style="height:12px"></div>';
  return page(hd(esc(R.kind==='practice'?R.title:TOPICS[Q.tp].n),'x',flagBtn(id)),`<div class="meta"><span>Question ${R.i+1} of ${n}</span><span>${R.res.length?`${r} right, ${w} wrong`:''}</span></div>${ticks}${qBody(t)}${t.done?`<div style="${Q.out||Q.draw?'':'max-width:760px;margin:0 auto'}"><div class="say ${t.ok?'y':'n'}" id="vd">${patch(t.ok?'cheer':'oops',64)}<p class="verdict" role="status">${t.ok?PRAISE[R.i%PRAISE.length]:'Not right. It comes back tomorrow.'}</p></div>${afterLinks(Q)}${art(Q.tp)}</div>`:''}`,
   t.done?btn('next',last?'Finish':'Next question'):full(Q,t.sel)?btn('check','Check answer'):`<button class="btn wait" disabled>${needText(Q,t.sel)}</button>`);
};
VIEWS.done=()=>{
  const r=R.res.filter(x=>x).length, bad=[...new Set(R.q.filter((_,i)=>!R.res[i]).map(x=>x[0]))], from=R.from, scope=R.scope, kind=R.kind;
  Object.assign(ACT,{close:()=>{ R=null; go(from); },again:()=>startPractice(scope),read:v=>go('card',{tp:v,from:'done'}),exam:()=>go('start'),home:()=>{ R=null; go('home'); }});
  const tps=[...new Set(bad.map(id=>BY[id].tp))];
  if(r/R.q.length>=.85) V.after=()=>{ V.after=null; burst(view.querySelector('.band .patch'),34); };
  return page(hd(esc(R.title),'x'),`<p>${bad.length?`${plural(bad.length,'question')} went to your review list and ${bad.length===1?'comes':'come'} back tomorrow.`:'Everything right.'}</p>${tps.length?`<div class="block"><h3>Read before you go on</h3><ul class="rows">${tps.map(t=>row('read',t,TOPICS[t].n,'',LEDN[topic(t).st],ticon(t,40))).join('')}</ul></div>`:''}`,
   (kind==='practice'?btn('again','Another round','alt'):'')+btn(kind==='practice'||kind==='wrong'?'close':'home','Done'),760,band(`<p class="huge">${pct(r/R.q.length)}</p><p>${r} of ${R.q.length} right</p>`,patch(r/R.q.length>=.85?'cheer':r/R.q.length>=.5?'happy':'think',112)));
};

/* ---------- reading card ---------- */
VIEWS.card=()=>{
  const tp=V.tp, c=TOPICS[tp], from=V.from, x=topic(tp); V.c='p'+tp[0];
  Object.assign(ACT,{close:()=>go(from,from==='look'?V.back:{}),go:()=>startPractice(tp),drill:startDrill});
  return page(hd('Reading card','b'),`<div class="read">${art(tp)}<p>${md(c.x)}</p><table class="rec">${c.tb.map(r=>`<tr><td style="width:36%">${md(r[0])}</td><td>${md(r[1])}</td></tr>`).join('')}</table>${c.f?`<h3 style="margin-top:22px">Find the fault</h3><p style="margin-top:6px">${md(c.f)}</p>`:''}${c.c?`<h3 style="margin-top:22px">Try this command</h3><div style="margin-top:8px">${termBox(c.c)}</div>`:''}</div>`,
   (tp==='1.3'?btn('drill','Subnetting drill','alt'):'')+btn(from==='run'?'close':'go',from==='run'?'Back to the question':'Practice this topic'),680,band(`<h2>${c.n}</h2><p class="small">Topic ${tp}${x.n?`, your last answers: ${x.r} of ${x.n} right`:''}</p>`,bandArt(TICON[tp],84)));
};

/* ---------- exam ---------- */
const MIN=60;
function chart(keys){
  const ks=keys.slice(-8), v=ks.map(k=>S.ex[k].r/S.ex[k].n*100), lo=Math.min(40,Math.floor(Math.min(...v)/10)*10), y=p=>130-(p-lo)/(100-lo)*110, x=i=>ks.length<2?182:52+i*(256/(ks.length-1)), n0=keys.length-ks.length, P=v.map((p,i)=>`${x(i).toFixed(1)} ${y(p).toFixed(1)}`), last=v.length-1;
  const t85=y(85), lab=i=>{ const yy=y(v[i]), hit=yy-12>t85-20&&yy-12<t85+14; return `<text class="strong" x="${x(i)}" y="${hit?yy+23:yy-12}" text-anchor="middle">${Math.round(v[i])}%</text>`; };
  return `<div class="plot"><svg viewBox="0 0 340 158" role="img" aria-label="Exam scores: ${v.map(p=>Math.round(p)+' percent').join(', ')}. The target is 85 percent."><path d="M34 130H330M34 ${y(70)}H330" stroke="var(--line)"/><path d="M34 ${y(85)}H330" stroke="var(--ink)" stroke-width="1.5"/><text x="34" y="${y(85)-6}">85% target</text><text x="28" y="134" text-anchor="end">${lo}</text><text x="28" y="${y(70)+4}" text-anchor="end">70</text>${last?`<path d="M${P.join('L')}" fill="none" stroke="var(--brand)" stroke-width="2" stroke-linejoin="round"/>`:''}<g fill="var(--brand)" stroke="var(--paper)" stroke-width="2">${v.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p)}" r="5.5"><title>Exam ${n0+i+1}: ${Math.round(p)}%</title></circle>`).join('')}</g>${last?lab(0):''}${lab(last)}${last?`<text x="${x(0)}" y="150" text-anchor="middle">Exam ${n0+1}</text>`:''}<text x="${x(last)}" y="150" text-anchor="middle">Exam ${n0+last+1}</text></svg></div>`;
}
const clock=s=>{ s=Math.max(0,Math.ceil(s)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };
VIEWS.start=()=>{
  const ks=examKeys();
  Object.assign(ACT,{half:startExam,go:resumeExam,open:v=>go('results',{k:v}),drop:()=>dialog('Throw away this exam?','Your answers in it are not counted.',[['Keep it',null],['Throw it away',()=>{ E=null; store.del('ccna-exam'); render(); },'alt']])});
  return page(hd('Exam'),`<div class="exams"><div class="examcard"><h3>Half exam</h3>${E?`<p>You stopped at question ${E.i+1} of ${E.items.length}, with ${clock(E.left)} left.</p>${btn('go','Continue')}${btn('drop','Throw it away','alt')}`:`<div class="big"><div><b>50</b>questions</div><div><b>60</b>minutes</div></div><p class="small">With one lab. You can pause it, and it also pauses when you leave the app.</p>${btn('half','Start half exam')}`}</div>
   <div class="examcard"><h3>Full exam</h3><div class="big"><div><b>100</b>questions</div><div><b>120</b>minutes</div></div><p class="small">As long as the real one, and the clock never stops. It opens when all 240 questions are ready.</p><button class="btn wait" disabled>Not open yet</button></div></div>
   <div class="two"><div class="block"><h3>Same rules as the real exam</h3><ul class="rules"><li>After Next, a question is closed. You cannot go back.</li><li>You see right and wrong only at the end.</li><li>An empty answer counts as wrong, so always choose something.</li><li>10 of the 50 questions never appear in practice, so you cannot know them by heart.</li></ul></div>
   <div class="block"><h3>Your scores</h3>${ks.length?chart(ks)+`<ul class="rows" style="margin-top:10px">${ks.slice(-5).reverse().map(k=>row('open',k,new Date(+k).toLocaleDateString('en-GB',{day:'numeric',month:'long'}),'',`${S.ex[k].r} of ${S.ex[k].n}`)).join('')}</ul>`:'<p class="small">Your scores appear here after the first exam.</p>'}</div></div>`,'','',band(ks.length?`<p class="huge">${pct(Math.max(...ks.map(k=>S.ex[k].r/S.ex[k].n)))}</p><p class="small">your best score, and 85% is the target</p>`:`<h2>Ready for the real thing?</h2><p class="small">Same clock, same rules, no help</p>`,bandArt('clock',96)));
};
function startExam(){
  const big=Math.random()<.5, want=big?[13,12,10,10,5]:[12,13,10,10,5], res=big?[3,2,2,2,1]:[2,3,2,2,1], used=S.set.used?S.set.used[0]:{};
  const pickBy=(list,n)=>shuffle(list).sort((a,b)=>(used[a.i]||0)-(used[b.i]||0)).slice(0,n);
  const lab=pickBy(LABS.map(l=>({i:'lab:'+l.id,l})),1)[0].l, lp=partOf(lab.tp), items=[];
  PARTS.forEach((p,k)=>{ const all=BANK.filter(b=>partOf(b.tp)===p.id), a=pickBy(all.filter(b=>b.x),res[k]); const b=pickBy(all.filter(b=>!b.x),want[k]-a.length-(p.id===lp?1:0)); [...a,...b].forEach(q=>items.push({id:q.i,seed:newSeed(),a:null})); });
  const L=shuffle(items); L.splice(8+Math.floor(Math.random()*34),0,{lab:lab.id,a:null});
  L.forEach(q=>{ const k=q.id||'lab:'+q.lab; used[k]=(used[k]||0)+1; }); S.set.used=[used,now()]; save();
  E={start:now(),dur:60*MIN,left:60*MIN,items:L,i:0}; T=null; saveExam(); go('exam'); runClock();
}
const saveExam=()=>{ if(E) store.set('ccna-exam',JSON.stringify(E)); };
let tick=0, tickAt=0;
function runClock(){ clearInterval(tick); tickAt=now(); tick=setInterval(()=>{ if(!E||V.n!=='exam'){ clearInterval(tick); return; } const t=now(); E.left-=Math.min(5,(t-tickAt)/1000); tickAt=t; if(E.left<=0){ E.left=0; keepAnswer(); finishExam(true); return; } if(Math.floor(E.left)%5===0) saveExam(); drawClock(); },500); }
function drawClock(){ const a=document.getElementById('ck'), b=document.getElementById('pc'); if(a) a.textContent=clock(E.left); if(b) b.textContent=pace(); }
function pace(){ const m=((E.dur-E.left)-E.i*E.dur/E.items.length)/60, k=Math.floor(Math.abs(m)); return k<1?'On time':m>0?`About ${plural(k,'minute')} behind`:`About ${plural(k,'minute')} ahead`; }
function resumeExam(){ T=null; go('exam'); runClock(); }
function pauseExam(){ if(!E) return; keepAnswer(); saveExam(); clearInterval(tick); go('paused'); }
function keepAnswer(){ const it=E.items[E.i]; if(it&&!it.lab&&T) it.a=T.sel; }
VIEWS.paused=()=>{ Object.assign(ACT,{close:()=>go('start'),go:resumeExam}); return page(hd('Exam paused','x'),`<h2>${clock(E.left)} left</h2><p style="margin-top:8px">You are at question ${E.i+1} of ${E.items.length}. The clock is stopped. In the real exam there is no pause.</p><div style="margin-top:24px;text-align:center;display:grid;place-items:center">${patch('sleep',150)}</div>`,btn('close','Leave for now','alt')+btn('go','Continue'),620); };
VIEWS.exam=()=>{
  const it=E.items[E.i], last=E.i===E.items.length-1, head=`<div class="clock"><div><span class="time num" id="ck">${clock(E.left)}</span><small>left</small></div><div class="pace" id="pc">${pace()}</div><div class="count">Question ${E.i+1}<small>of ${E.items.length}</small></div><i class="run" style="width:${(E.i+1)/E.items.length*100}%"></i></div>`;
  const next=()=>{ keepAnswer(); T=null; if(last) return finishExam(); E.i++; saveExam(); render(); };
  ACT.close=pauseExam; ACT.pause=pauseExam;
  const foot=`<button class="btn alt" data-a="pause" style="flex:0 1 auto">Pause</button>${btn('next',last?'Finish the exam':'Next')}`;
  if(it.lab){
    const l=LAB[it.lab]; if(!it.S) it.S={S:l.init(),log:[],cmds:[]};
    ACT.next=()=>l.check(it.S.S).every(x=>x[0])?next():dialog('Go to the next question?','You cannot come back to this lab. It counts only when all its tasks are done.',[['Stay in the lab',null],['Go on',next,'alt']]);
    V.after=()=>mountLab(l,it.S,{exam:true,save:saveExam});
    return `<section class="scr">${head}${labHtml(l,it.S,true)}<div class="foot">${foot}</div></section>`;
  }
  V.after=null; if(!T||T.Q.id!==it.id) T=newT(makeQ(it.id,it.seed),it.a?it.a.slice():null); qActs(T,()=>{ keepAnswer(); render(1); });
  ACT.next=()=>full(T.Q,T.sel)?next():count(T.sel)?dialog('This answer is not complete',`${needText(T.Q,T.sel)}. An incomplete answer counts as wrong, and you cannot come back.`,[['Stay and answer',null],['Go on',next,'alt']]):dialog('Leave this question empty?','You cannot come back to it. An empty answer counts as wrong, so a guess is always better.',[['Stay and answer',null],['Leave it empty',next,'alt']]);
  return `<section class="scr">${head}<div class="scroll" style="padding-top:14px"><div class="wrap">${qBody(T)}</div></div><div class="foot">${foot}</div></section>`;
};
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden'){ if(E&&V.n==='exam') pauseExam(); if(pushT) push(); } });
function finishExam(timeUp){
  clearInterval(tick); const x={d:dayNo(E.start),n:E.items.length,r:0,s:Math.round(E.dur-E.left),p:PARTS.map(()=>[0,0]),it:[]}; if(timeUp) x.t=1;
  E.items.forEach(q=>{ let ok, tp; if(q.lab){ const l=LAB[q.lab]; tp=l.tp; const c=q.S?l.check(q.S.S).filter(y=>y[0]).length:0; ok=c===l.tasks.length; hist(tp,ok); x.it.push(['lab:'+q.lab,c,ok?1:0]); } else{ const Q=makeQ(q.id,q.seed); tp=Q.tp; ok=isRight(Q,q.a||[]); record(q.id,ok); x.it.push([q.id,q.seed,ok?1:0,q.a||[]]); } const k=partOf(tp)-1; x.p[k][1]++; if(ok){ x.p[k][0]++; x.r++; } });
  const key=String(E.start); S.ex[key]=x; tidy(); E=null; T=null; store.del('ccna-exam'); save(); go('results',{k:key});
}
let resFilter='wrong';
VIEWS.results=()=>{
  const ks=examKeys(), k=V.k&&S.ex[V.k]?V.k:ks[ks.length-1], x=S.ex[k]; if(!x){ return VIEWS.start(); } const prev=S.ex[ks[ks.indexOf(k)-1]];
  const it=(x.it||[]).map((q,i)=>({q,i,lab:q[0].startsWith('lab:'),ok:!!q[2],empty:q[0].startsWith('lab:')?!q[1]:!count(q[3]||[])})), wrong=it.filter(y=>!y.ok&&!y.empty), empty=it.filter(y=>!y.ok&&y.empty);
  const ids=[...new Set([...wrong,...empty].filter(y=>!y.lab).map(y=>y.q[0]))], list=resFilter==='all'?it:resFilter==='empty'?empty:wrong;
  const low=PARTS.map((p,i)=>[p,x.p[i]]).filter(y=>y[1][1]&&y[1][0]<y[1][1]).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1])[0];
  let tip='Everything right. Well done.'; if(low){ const c={}; it.filter(y=>!y.ok).forEach(y=>{ const tp=y.lab?LAB[y.q[0].slice(4)].tp:BY[y.q[0]]&&BY[y.q[0]].tp; if(tp&&partOf(tp)===low[0].id) c[tp]=(c[tp]||0)+1; }); const w=Object.entries(c).sort((a,b)=>b[1]-a[1])[0], miss=low[1][1]-low[1][0]; tip=`Work on ${low[0].n} first.`+(w&&w[1]>1?` ${w[1]} of your ${miss} mistakes there are about ${TOPICS[w[0]].n}.`:''); }
  V.c=x.r/x.n>=.85?'pg':x.r/x.n>=.6?'p2':'p3'; const diff=prev?Math.round(x.r/x.n*100)-Math.round(prev.r/prev.n*100):null;
  Object.assign(ACT,{wrong:()=>startRound('wrong','Wrong questions',shuffle(ids),'results'),f:v=>{ resFilter=v; render(1); },look:v=>{ const y=it[+v]; y.lab?go('lab',{id:y.q[0].slice(4),from:'results',k}):go('look',{q:y.q,k}); }});
  const seg=(v,t)=>`<button data-a="f" data-v="${v}" class="${resFilter===v?'on':''}" aria-pressed="${resFilter===v}">${t}</button>`;
  return page(hd('Half exam result'),`<div class="two"><div><div class="tipbox">${patch(x.r/x.n>=.85?'cheer':x.r/x.n>=.6?'happy':'think',66)}<p>${esc(tip)}</p></div>${ids.length?`<div style="margin-top:14px;display:flex">${btn('wrong',`Practice my ${plural(ids.length,'wrong question')}`)}</div>`:''}
   <div class="block"><h3>By part</h3><div class="rows">${PARTS.map((p,i)=>`<div class="barrow p${p.id}"><header><span>${p.n}</span><span>${x.p[i][0]} of ${x.p[i][1]}</span></header><div class="track"><i style="width:${x.p[i][1]?x.p[i][0]/x.p[i][1]*100:0}%"></i></div></div>`).join('')}</div><p class="small" style="margin-top:8px">The line marks your 85% target. Cisco does not publish the real passing score.</p></div></div>
   <div class="block" ${x.it?'':'hidden'}><h3>Every question</h3><div class="seg" style="margin-bottom:10px">${seg('all','All '+it.length)}${seg('wrong','Wrong '+wrong.length)}${seg('empty','Empty '+empty.length)}</div>${list.length?`<ul class="rows">${list.map(y=>{ const l=y.lab?LAB[y.q[0].slice(4)]:null, b=l?null:BY[y.q[0]]; return `<li><button class="row" style="width:100%" data-a="look" data-v="${y.i}"><span class="v num" style="min-width:22px">${y.i+1}</span><span class="t">${l?'Lab: '+l.n:b?b.s:'Old question'}<small>${l?`${y.q[1]} of ${l.tasks.length} tasks done`:b?TOPICS[b.tp].n:''}</small></span><span class="state ${y.ok?'y':'n'}">${y.ok?'Right':y.empty?'Empty':'Wrong'}</span></button></li>`; }).join('')}</ul>`:'<p class="small">Nothing here.</p>'}</div></div>`,'','',band(`<div class="nexth" style="gap:16px"><div class="ringbox"><svg viewBox="0 0 136 136" aria-hidden="true"><circle cx="68" cy="68" r="58" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="15"/><circle cx="68" cy="68" r="58" fill="none" stroke="#FFC91F" stroke-width="15" stroke-linecap="round" stroke-dasharray="${(x.r/x.n*364.4).toFixed(1)} 365" transform="rotate(-90 68 68)"/></svg><b>${pct(x.r/x.n)}</b></div><div><h3>${x.r} of ${x.n} right</h3><p class="small">${x.t?'The time ran out':plural(Math.round(x.s/60),'minute')}${diff==null?'':diff===0?', the same as last time':`, ${plural(Math.abs(diff),'point')} ${diff>0?'better':'lower'} than last time`}</p></div></div>`));
};
/* one question of a finished exam */
VIEWS.look=()=>{ const q=V.q||(V.back&&V.back.q), k=V.k, Q=makeQ(q[0],q[1]), t=newT(Q,q[3]&&q[3].length?q[3]:null,true); const me={q,k}; V.c='p'+Q.tp[0];
  Object.assign(ACT,{close:()=>go('results',{k}),flag,report,read:v=>go('card',{tp:v,from:'look',back:me})});
  return page(hd(TOPICS[Q.tp].n,'b',flagBtn(Q.id)),`${qBody(t)}<div style="${Q.out||Q.draw?'':'max-width:760px;margin:0 auto'}"><p class="verdict ${t.ok?'y':'n'}">${t.ok?'You had this right':count(q[3]||[])?'You had this wrong':'You left this empty'}</p>${afterLinks(Q)}${art(Q.tp)}</div>`,btn('close','Back to the result')); };

/* ---------- labs ---------- */
VIEWS.labs=()=>{
  Object.assign(ACT,{lab:v=>go('lab',{id:v,from:'labs'})});
  return page(hd('Labs'),`<div class="labs">${LABS.map(l=>{ const s=S.lb[l.id], d=s?s[0]:0, st=!s?'o':d===s[1]?'g':'a'; return `<button class="labcard" data-a="lab" data-v="${l.id}">${l.pic(l.init(),false)}<span class="row"><span class="t">${l.n}<small>${l.dev}, about ${l.min} minutes</small></span><span class="v">${!s?'Not started':st==='g'?'Done':`${d} of ${s[1]} tasks`}</span>${led(st)}</span></button>`; }).join('')}</div><div class="block"><h3>Coming in the second release</h3><p class="small">Trunk, EtherChannel, Rapid PVST+, NAT, access lists, DHCP and port security.</p></div><p class="small" style="margin-top:20px">The pretend device knows only the commands for these labs. Before the real exam, also practice with Packet Tracer, the free program from Cisco.</p>`,'','',band(`<h2>Type real commands</h2><p class="small">The network in the picture reacts to what you do</p>`,bandArt('switch',96)));
};
function labHtml(l,st,exam){
  const res=st.res;
  return `<div class="labgrid"><div class="labcol"><div class="labpic" id="labpic"></div><div class="lablong"><div class="labq hidekb"><p class="stem" style="font-size:17px">${md(l.q)}</p></div><div class="tasks"><button class="tsum" data-a="tasks"><span>${exam?`${l.dev}: ${l.tasks.length} tasks`:res?`${res.filter(x=>x[0]).length} of ${l.tasks.length} tasks done`:`${l.dev}: ${l.tasks.length} tasks`}</span>${ico('down')}</button><ul>${l.tasks.map((t,i)=>{ const r=!exam&&res?res[i]:null; return `<li class="${r&&r[0]?'done':'todo'}">${ico(r&&r[0]?'ok':'ring')}<span>${md(t)}${r&&!r[0]&&r[1]?`<span class="note">${md(r[1])}</span>`:''}</span></li>`; }).join('')}</ul></div></div></div>
  <div class="gear console"><div class="term" id="log" aria-live="polite"></div><div class="keys" id="keys">${['?','Tab',...l.keys,'Last'].map(k=>`<button data-k="${k}">${k}</button>`).join('')}</div><form class="entry" id="cf" autocomplete="off"><span id="pr"></span><input id="ci" aria-label="Command" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="send"><button type="submit">Enter</button></form></div></div>`;
}
function mountLab(l,st,o){
  ACT.tasks=()=>document.querySelector('.lablong').classList.toggle('shut');
  const $=i=>document.getElementById(i), log=$('log'), inp=$('ci'); let hi=st.cmds.length;
  const block=([k,t])=>k==='c'?`<div class="b w">${esc(t[0])} <b>${esc(t[1])}</b></div>`:k==='t'?(o.exam?'':`<div class="tip">${md(t)}</div>`):`<div class="b${/\n/.test(t)||/^ /.test(t)?'':' w'}">${esc(t)||' '}</div>`;
  const draw=()=>{ log.innerHTML=(st.log.length?'':`<div class="tip">${md('Type `enable` to begin. A ? shows what you can type.')}</div>`)+st.log.map(block).join(''); log.scrollTop=log.scrollHeight; $('labpic').innerHTML=l.pic(o.exam?l.init():st.S,!o.exam); $('pr').textContent=st.S.ask?'[no]:':CLI.prompt(st.S); };
  const add=(k,t)=>{ st.log.push([k,t]); if(st.log.length>220) st.log.splice(0,60); };
  const help=()=>{ add('c',[CLI.prompt(st.S),inp.value+'?']); CLI.help(st.S,inp.value).forEach(x=>add('o',x)); draw(); };
  const type=t=>{ inp.value=t; if(document.activeElement===inp) inp.setSelectionRange(t.length,t.length); };
  const last=()=>{ if(st.cmds.length){ hi=Math.max(0,hi-1); type(st.cmds[hi]||''); } };
  const send=()=>{ const t=inp.value; inp.value=''; const p=st.S.ask?'':CLI.prompt(st.S); add('c',[p,t]); if(t.trim()&&!st.S.ask){ st.cmds.push(t.trim()); if(st.cmds.length>60) st.cmds.shift(); } hi=st.cmds.length; const r=CLI.run(st.S,t); r.out.forEach(x=>add('o',x)); if(r.tip) add('t',r.tip); draw(); o.save(); };
  $('cf').onsubmit=e=>{ e.preventDefault(); send(); };
  inp.oninput=()=>{ if(inp.value.includes('?')){ inp.value=inp.value.replace(/\?/g,''); help(); } };
  inp.onkeydown=e=>{ if(e.key==='Tab'&&inp.value){ e.preventDefault(); type(CLI.tab(st.S,inp.value)); } else if(e.key==='ArrowUp'){ e.preventDefault(); last(); } else if(e.key==='ArrowDown'){ e.preventDefault(); hi=Math.min(st.cmds.length,hi+1); type(st.cmds[hi]||''); } else if(e.key==='z'&&e.ctrlKey){ e.preventDefault(); inp.value='end'; send(); } };
  $('keys').onpointerdown=e=>{ if(document.activeElement===inp) e.preventDefault(); };
  $('keys').onclick=e=>{ const b=e.target.closest('[data-k]'); if(!b) return; const k=b.dataset.k; if(k==='?') help(); else if(k==='Tab') type(CLI.tab(st.S,inp.value)); else if(k==='Last') last(); else{ const v=inp.value; type(v+(v&&!/\s$/.test(v)?' ':'')+k+' '); } };
  draw(); if(matchMedia('(hover:hover) and (min-width:900px)').matches) inp.focus({preventScroll:true});
}
VIEWS.lab=()=>{
  const l=LAB[V.id], from=V.from||'labs', st=labSt[l.id]=labSt[l.id]||{S:l.init(),log:[],cmds:[]}, saveLab=()=>store.set('ccna-labs',JSON.stringify(labSt));
  Object.assign(ACT,{close:()=>go(from,V.k?{k:V.k}:{}),
    over:()=>dialog('Start this lab again?','The device goes back to the beginning. Your result stays.',[['Start again',()=>{ delete labSt[l.id]; saveLab(); render(); }],['Cancel',null,'alt']]),
    check:()=>{ const r=l.check(st.S), d=r.filter(x=>x[0]).length, old=S.lb[l.id]; st.res=r; saveLab(); const best=old?Math.max(old[0],d):d; S.lb[l.id]=[best,r.length,now()]; if(d===r.length&&!st.won){ st.won=1; hist(l.tp,true); } save(); ding(d===r.length); render();
      if(d===r.length) burst(document.getElementById('labpic'),34); if(d===r.length) dialog('All tasks are done',`<p>${md(l.more||'You can compare your way with `show running-config`.')}</p>`,[['Stay in the lab',null,'alt'],['Back to the labs',()=>go('labs')]]);
      else dialog(`${d} of ${r.length} tasks done`,`<ul class="rules">${r.map((x,i)=>x[0]?'':`<li><b>${md(l.tasks[i])}</b><br>${md(x[1])}</li>`).join('')}</ul>`,[['Go on',null],['Show one solution',()=>dialog('One solution',`<div class="gear term">${esc(l.sol.join('\n'))}</div><p class="small" style="margin-top:10px">Close this and type it yourself. That is how it stays in your memory.</p>`,[['Close',null]]),'alt']]); }});
  V.c='p'+l.tp[0]; V.after=()=>mountLab(l,st,{save:saveLab});
  return `<section class="scr">${hd(l.n,'b',`<button class="link" data-a="over" style="padding:0 10px">Start over</button>`)}${labHtml(l,st)}<div class="foot">${btn('check','Check my work')}</div></section>`;
};

/* ---------- subnetting drill ---------- */
let D=null;
const KINDS=[
  {k:'net',q:(i,p)=>`What is the network address of <b>${i}/${p}</b>?`,a:(i,p)=>IP.s(IP.net(i,p)),w:()=>'Set all bits that are not in color to 0.'},
  {k:'bc',q:(i,p)=>`What is the broadcast address of the subnet of <b>${i}/${p}</b>?`,a:(i,p)=>IP.s(IP.net(i,p)+2**(32-p)-1),w:()=>'Set all bits that are not in color to 1.'},
  {k:'first',q:(i,p)=>`What is the first usable address in the subnet of <b>${i}/${p}</b>?`,a:(i,p)=>IP.s(IP.net(i,p)+1),w:()=>'It is the network address plus 1.'},
  {k:'last',q:(i,p)=>`What is the last usable address in the subnet of <b>${i}/${p}</b>?`,a:(i,p)=>IP.s(IP.net(i,p)+2**(32-p)-2),w:()=>'It is the broadcast address minus 1.'},
  {k:'mask',q:(i,p)=>`Write <b>/${p}</b> as a subnet mask.`,a:(i,p)=>IP.mask(p),w:p=>`Write ${p} ones and then zeros. Eight ones are 255.`},
  {k:'pre',one:1,q:(i,p)=>`Which prefix length is <b>${IP.mask(p)}</b>?`,a:(i,p)=>String(p),w:()=>'Count the ones in the mask.'},
  {k:'hosts',one:1,q:(i,p)=>`How many usable addresses does a <b>/${p}</b> have?`,a:(i,p)=>String(2**(32-p)-2),w:p=>`${32-p} bits are left for devices. 2 to the power of ${32-p}, minus 2.`}];
/* the block of the address on a line from 0 to 255 */
function blockBar(ip,p){ const k=Math.ceil(p/8), size=2**(8*k-p), v=+ip.split('.')[k-1], lo=Math.floor(v/size)*size, X=n=>10+n*300/256, n=256/size, w=Math.max(3,size*300/256), mid=Math.min(292,Math.max(28,X(lo)+w/2));
  return `<svg class="art blockbar p1" viewBox="0 0 320 74" width="100%" style="margin-top:8px" role="img" aria-label="Block from ${lo} to ${lo+size-1}"><rect x="10" y="26" width="300" height="20" rx="4" class="f5" opacity=".45"/>${n<=32?Array.from({length:n-1},(_,i)=>`<path d="M${X((i+1)*size)} 26v20" stroke="var(--paper)" stroke-width="1.5"/>`).join(''):''}<rect x="${X(lo)}" y="23" width="${w}" height="26" rx="3" class="fp"/><path d="M${X(v+.5)} 20l-5-8h10z" class="lr"/><text x="${Math.min(300,Math.max(18,X(v)))}" y="9" text-anchor="middle" class="b">${v}</text><text x="${mid}" y="66" text-anchor="middle" class="b">${lo} to ${lo+size-1}</text><text x="10" y="66" class="d">${mid>70?'0':''}</text><text x="310" y="66" text-anchor="end" class="d">${mid<250?'255':''}</text></svg>`; }
function drillQ(){ const r=Math.random, k=D.plan[D.i], K=KINDS[k]; let p; do p=int(r,K.k==='hosts'?20:17,30); while(p===24); const ip=rndHost(r,p); D.c={k,p,ip,v:K.one?['']:['','','',''],at:0,help:false,done:false}; }
function startDrill(){ D={i:0,ok:0,from:TABS[V.n]&&V.n!=='results'?V.n:'home',plan:shuffle([0,0,1,1,2,3,3,4,5,6])}; drillQ(); go('drill'); }
VIEWS.drill=()=>{
  const c=D.c, K=KINDS[c.k], ans=K.a(c.ip,c.p), last=D.i===9;
  const fin=()=>{ S.set.drill=[[D.ok,dayNo()],now()]; save(); go('drilled'); };
  const key=x=>{ if(c.done) return; let v=c.v[c.at]; if(/\d/.test(x)){ if(v.length>=(K.one?5:3)) return; v=v==='0'?x:v+x; if(!K.one&&+v>255) return; c.v[c.at]=v; if(!K.one&&c.at<3&&(v.length===3||+v*10>255||v==='0')) c.at++; } else if(x==='del'){ if(!v&&c.at) c.at--; c.v[c.at]=c.v[c.at].slice(0,-1); } else if(x==='dot'){ if(!K.one&&v&&c.at<3) c.at++; } else if(x==='clr'){ c.v=c.v.map(()=>''); c.at=0; } render(1); };
  const check=()=>{ if(c.done) return next(); if(c.v.some(x=>x==='')) return; c.done=true; c.ok=c.v.map(Number).join('.')===ans; if(c.ok&&!c.help) D.ok++; ding(c.ok); render(1); if(c.ok) burst(view.querySelector('.ip'),16); };
  const next=()=>{ if(last) return fin(); D.i++; drillQ(); render(); };
  Object.assign(ACT,{close:()=>go(D.from),key,check,next,at:v=>{ if(!c.done){ c.at=+v; render(1); } },skip:()=>{ c.done=true; c.ok=false; render(1); },help:()=>{ c.help=true; render(1); }});
  const parts=ans.split('.'), show=c.help||c.done, src=c.k===4||c.k===5?IP.mask(c.p):c.k===6?null:c.ip;
  const bits=src?`<table><tr>${src.split('.').map((o,i)=>{ const b=(+o).toString(2).padStart(8,'0'), n=Math.max(0,Math.min(8,c.p-i*8)); return `<td class="hb">${n?`<span class="n">${b.slice(0,n)}</span>`:''}${b.slice(n)}</td>`; }).join('')}</tr><tr class="dec">${src.split('.').map(o=>`<td>${o}</td>`).join('')}</tr></table>`:'';
  return `<section class="scr">${hd('Subnetting drill','x',`<span class="small num" style="padding-right:12px">${D.i+1} of 10</span>`)}<div class="scroll"><div class="wrap" style="max-width:560px"><p class="stem">${K.q(c.ip,c.p)}</p>
   <div class="ip num ${K.one?'one':''}">${c.v.map((v,i)=>`${i?'.':''}<span data-a="at" data-v="${i}" class="${c.done?(v!==''&&+v===+parts[i]?'g':'r'):i===c.at?'now':''}">${v}</span>`).join('')}</div>
   ${c.done?`<p class="verdict ${c.ok?'y':'n'}" role="status">${c.ok?(c.help?'Right, with help':'Right'):`The answer is ${ans}`}</p>`:c.help?'':link('help','Show the working')}
   ${show?`<div class="bits">${bits}${c.k<4?blockBar(c.ip,c.p):''}<p class="small" ${bits?'style="margin-top:8px"':''}>${c.k<4?blockText(c.ip,c.p)+' ':''}${K.w(c.p)}</p></div>`:''}${!c.done&&!c.help?'<p class="small">With the working, the question does not count as right.</p>':''}</div></div>
   ${c.done?`<div class="foot">${btn('next',last?'Finish':'Next')}</div>`:`<div class="pad">${[['1'],['2'],['3'],['Delete','key','del'],['4'],['5'],['6'],K.one?['Clear','key','clr']:['Dot','key','dot'],['7'],['8'],['9'],['Check','check','','go'],K.one?['','','','x']:['Clear','key','clr'],['0'],['Skip','skip','']].map(k=>k[3]==='x'?'<span></span>':`<button class="${k[3]||(k[1]?'fn':'')}" data-a="${k[1]||'key'}" data-v="${k[1]?k[2]:k[0]}">${k[0]}</button>`).join('')}</div>`}</section>`;
};
VIEWS.drilled=()=>{ const f=D.from; Object.assign(ACT,{close:()=>go(f),again:startDrill}); return page(hd('Subnetting drill','x'),`<p>${D.ok>=9?'Very safe. In the exam this saves you minutes.':D.ok>=6?'Good. Repeat it every day until you need no paper.':'Open the working when you are not sure, and repeat it tomorrow.'}</p>`,btn('again','Again','alt')+btn('close','Done'),620,band(`<p class="huge">${D.ok}<small> of 10</small></p><p class="small">right without help</p>`,patch(D.ok>=9?'cheer':D.ok>=6?'happy':'think',112))); };
addEventListener('keydown',e=>{ if(V.n!=='drill'||document.querySelector('.dlg')||e.ctrlKey||e.metaKey) return; if(/^\d$/.test(e.key)) ACT.key(e.key); else if(e.key==='Backspace'){ e.preventDefault(); ACT.key('del'); } else if(e.key==='.'){ ACT.key('dot'); } else if(e.key==='Enter'){ e.preventDefault(); ACT.check(); } });

/* ---------- review ---------- */
VIEWS.review=()=>{
  const d=due(), t=dayNo(), later={}; active().filter(id=>S.rv[id][1]>t).forEach(id=>{ const k=S.rv[id][1]-t; later[k]=(later[k]||0)+1; }); const mk=marked(), nth=['1st','2nd','3rd'];
  Object.assign(ACT,{go:startReview,one:v=>startRound('review','Review',[v],'review'),mk:()=>startRound('review','Marked questions',shuffle(mk),'review'),un:v=>{ S.mk[v]=[0,now()]; save(); render(1); }});
  const at=k=>Object.values(S.rv).filter(v=>v[0]===k).length;
  return page(hd('Review list'),`<div class="steps"><div class="p5"><b>${at(0)}</b>back after<br>1 day</div><div class="p3"><b>${at(1)}</b>back after<br>3 days</div><div class="p4"><b>${at(2)}</b>back after<br>7 days</div><div class="pg"><b>${at(-1)}</b>known<br>for good</div></div>${d.length?btn('go',`Review ${plural(Math.min(20,d.length),'question')}`).replace('class="btn','style="width:100%" class="btn'):''}
   ${d.length?`<div class="block"><h3>Today</h3><ul class="rows">${d.slice(0,20).map(id=>row('one',id,BY[id].s,TOPICS[BY[id].tp].n,nth[S.rv[id][0]]+' return',ticon(BY[id].tp,40))).join('')}</ul></div>`:''}
   ${Object.keys(later).length?`<div class="block"><h3>Later</h3><ul class="rows">${Object.keys(later).map(Number).sort((a,b)=>a-b).map(k=>`<li><div class="row"><span class="t">${k===1?'Tomorrow':`In ${k} days`}</span><span class="v">${plural(later[k],'question')}</span></div></li>`).join('')}</ul></div>`:''}
   ${mk.length?`<div class="block"><h3>Marked by you</h3><ul class="rows">${mk.map(id=>`<li style="display:flex;align-items:center"><button class="row" style="flex:1" data-a="one" data-v="${id}"><span class="t">${BY[id].s}<small>${TOPICS[BY[id].tp].n}</small></span></button><button class="ib" data-a="un" data-v="${id}" aria-label="Remove the mark">${ico('close')}</button></li>`).join('')}</ul>${mk.length>1?link('mk','Practice the marked questions'):''}</div>`:'<p class="small" style="margin-top:24px">With the flag on a question you can keep it here for later.</p>'}`,'',760,band(`<h2>${d.length?`${plural(d.length,'question')} for today`:'Nothing due today'}</h2><p class="small">Get a question right three times, and it leaves the list</p>`,patch(d.length?'think':'sleep',96)));
};

/* ---------- settings and account ---------- */
const reports=()=>Object.keys(S.rp).filter(id=>S.rp[id][0]!=null&&BY[id]);
VIEWS.settings=()=>{
  const th=store.get('ccna-theme')||'device', dt=setting('date',''), snd=!!setting('snd',1), rp=reports();
  Object.assign(ACT,{close:()=>go('home'),theme:v=>{ if(v==='device'){ store.del('ccna-theme'); delete root.dataset.theme; } else{ store.set('ccna-theme',v); root.dataset.theme=v; } render(1); },
    snd:()=>{ put('snd',snd?0:1); ding(true); render(1); },sign:()=>go('sign'),
    out:()=>dialog('Sign out?','This also signs you out of JS Journey and Tag Quest on this device. Your progress stays in your account.',[['Stay signed in',null],['Sign out',async()=>{ await push(); try{ await sb.auth.signOut(); }catch(e){} ME=null; S=fresh(); E=null; labSt={}; ['ccna','ccna-exam','ccna-labs'].forEach(store.del); go('home'); },'alt']]),
    copy:async()=>{ const t='Please check these questions in my CCNA Simulator (Test333 repo, /ccna/data):\n'+rp.map(id=>`- ${id}, ${BY[id].s}: ${S.rp[id][0]||'looks wrong'}`).join('\n'); let ok=true; try{ await navigator.clipboard.writeText(t); }catch(e){ ok=false; } dialog(ok?'Copied':'Copy this text',ok?'Paste it into a chat with Claude.':`<textarea rows="8" readonly>${esc(t)}</textarea>`,[['Close',null]]); },
    clr:()=>dialog('Empty the report list?','Do this after the questions are corrected.',[['Empty it',()=>{ rp.forEach(id=>{ S.rp[id]=[null,now()]; }); save(); render(); }],['Cancel',null,'alt']])});
  V.after=()=>{ const i=document.getElementById('dt'); if(i) i.onchange=()=>{ put('date',i.value); render(1); }; };
  return page(hd('Settings','b'),`<div class="rows field"><h3>Look</h3><div class="seg theme">${['device','light','dark'].map(t=>`<button data-a="theme" data-v="${t}" class="${t===th?'on':''}" aria-pressed="${t===th}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</div></div>
   <ul class="rows" style="margin-top:12px"><li><label class="row" for="dt"><span class="t">Exam date<small>${dt&&dt<'2027-02-03'?'On this date the exam is still version 1.1. This app trains for version 2.0.':'Version 2.0 of the exam starts on 3 February 2027'}</small></span><input type="date" id="dt" value="${esc(dt)}"></label></li>
   <li><div class="row"><span class="t">Sounds in practice<small>The exam is always silent</small></span><button class="toggle" role="switch" aria-checked="${snd}" aria-label="Sounds in practice" data-a="snd"></button></div></li>
   <li><div class="row"><span class="t">Account<small id="sync">${syncText()}</small></span>${ME?`<span class="v">${esc(ME.name||'Signed in')}</span>`:''}</div></li></ul>
   <div style="display:flex;margin-top:10px">${ME?btn('out','Sign out','alt'):btn('sign','Sign in to save your progress')}</div>
   ${rp.length?`<div class="block"><h3>Questions that look wrong</h3><ul class="rows">${rp.map(id=>`<li><div class="row"><span class="t">${BY[id].s}<small>${esc(S.rp[id][0]||'No note')}</small></span></div></li>`).join('')}</ul><div style="display:flex;gap:10px;margin-top:10px">${btn('clr','Empty the list','alt')}${btn('copy','Copy for Claude')}</div></div>`:''}
   <p class="small" style="margin-top:20px">This is a personal training app. It is not made by or connected to Cisco. All questions are newly written and are not from the real exam.</p>`,'',620);
};
const unorm=u=>String(u).normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
async function emailFor(u){ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(unorm(u))); return 'u'+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,40)+'@students.qudurat.local'; }
VIEWS.sign=()=>{
  ACT.close=()=>go('settings');
  V.after=()=>{ const $=i=>document.getElementById(i), b=$('sb'), bad=t=>{ $('se').textContent=t; b.disabled=false; b.textContent='Sign in'; };
    $('sf').onsubmit=async e=>{ e.preventDefault(); $('se').textContent=''; if(!unorm($('su').value)||!$('sp').value) return bad('Fill in your username and your password.'); b.disabled=true; b.textContent='One moment'; const c=await sbReady; if(!c) return bad('No connection. Check your internet and try again.');
      try{ const {data,error}=await c.auth.signInWithPassword({email:await emailFor($('su').value),password:$('sp').value}); if(error||!data.user) return bad(error&&/invalid/i.test(error.message)?'Wrong username or password.':'Signing in did not work. Try again in a minute.'); await enter(data.user); go('settings'); }catch(x){ bad('No connection. Check your internet and try again.'); } }; };
  return page(hd('Sign in','b'),`<p>Use your JS Journey account. Then your progress is the same on your phone and your computer.</p><form id="sf" novalidate><label class="fl"><span>Username</span><input id="su" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="30"></label><label class="fl"><span>Password</span><input id="sp" type="password" autocomplete="current-password" maxlength="72"></label><p class="err" id="se" role="alert" style="margin-top:8px"></p><div style="display:flex"><button class="btn go" id="sb" type="submit">Sign in</button></div></form>`,'',480);
};
const sbReady=new Promise(res=>{ if(window.__sb) return res(sb=window.__sb); const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
  s.onload=()=>{ try{ sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{storageKey:'jsj-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}); }catch(e){ sb=null; } res(sb); }; s.onerror=()=>res(null); document.head.append(s); });
async function enter(user){
  if(S.owner&&S.owner!==user.id){ S=fresh(); E=null; labSt={}; ['ccna-exam','ccna-labs'].forEach(store.del); }
  ME={id:user.id,name:(user.user_metadata&&user.user_metadata.username)||''}; S.owner=user.id;
  const p=await sb.from('ccna_progress').select('data').maybeSingle(); if(p.error){ sync='fail'; return; } merge(p.data&&p.data.data); store.set('ccna',JSON.stringify(S)); await push();
  if(['home','practice','start','review','labs','settings'].includes(V.n)) render(1);
}

/* ---------- start ---------- */
['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{ if(e.touches.length>1) e.preventDefault(); },{passive:false});
/* the phone keyboard covers the page: give the command line the space that is left */
if(window.visualViewport){ const fit=()=>{ const v=visualViewport, kb=innerHeight-v.height>120&&V.n!=='sign'; root.style.setProperty('--vh',innerHeight-v.height>120?v.height+'px':'100dvh'); document.body.classList.toggle('kb',kb&&!!document.getElementById('log')); if(innerHeight-v.height>120) scrollTo(0,0); const l=document.getElementById('log'); if(l) l.scrollTop=l.scrollHeight; }; visualViewport.addEventListener('resize',fit); }
if(history.state&&history.state.sub) history.replaceState(null,'');
if(E&&(!E.items||!E.items.every(q=>q.lab?LAB[q.lab]:BY[q.id]))){ E=null; store.del('ccna-exam'); }
render();
sbReady.then(async c=>{ if(!c) return; try{ const {data}=await c.auth.getSession(); if(data.session) await enter(data.session.user); }catch(e){} });
