{
const $=i=>document.getElementById(i),wait=ms=>new Promise(r=>setTimeout(r,ms)),pick=a=>a[Math.random()*a.length|0];
const line=(d,x='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/>${x}</svg>`;
const DATE='<svg viewBox="0 0 60 60"><ellipse cx="30" cy="34" rx="16" ry="22" fill="#8a3f16"/><path d="M22 22c-4 8-4 17 0 24M38 24c2 7 2 14 0 20" stroke="#5e270a" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="25" cy="27" rx="4" ry="8" fill="#d98a4e"/><path d="M22 14c4-6 12-6 16 0-5 3-11 3-16 0z" fill="#e3b04f"/></svg>';
const HAND='<svg viewBox="0 0 100 120"><path d="M28 116V74L12 54c-5-8 5-15 11-8l9 10V20c0-9 13-9 13 0v24-34c0-9 13-9 13 0v34-28c0-9 13-9 13 0v32-18c0-9 12-9 12 0v44c0 16-8 22-9 42z" fill="#f2b98f" stroke="#d08d60" stroke-width="3" stroke-linejoin="round"/></svg>';
const STAR='<svg viewBox="0 0 60 60"><path d="M30 4l8 17 18 2-13 13 3 19-16-9-16 9 3-19L4 23l18-2z" fill="#ffcf3f"/></svg>';
const MOON='<svg viewBox="0 0 60 60"><path d="M40 6a26 26 0 1 0 14 34A22 22 0 0 1 40 6z" fill="#f2c94c"/></svg>';
const IDEA='<svg viewBox="0 0 60 60"><path d="M30 5a19 19 0 0 1 11 34c-2 2-3 4-3 6H22c0-2-1-4-3-6A19 19 0 0 1 30 5z" fill="#ffe06b" stroke="#c99a10" stroke-width="3"/><path d="M23 49h14v3l-4 4h-6l-4-4z" fill="#6f7f92"/></svg>';
const MIC=line('M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3'),STOP='<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor"/></svg>',SEND=line('M20 12H5M11 6l-6 6 6 6'),LOCK=line('M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z');

/* ---------- saved on this device only ---------- */
let S={mins:15,who:'m',theme:'',day:'',used:0,extra:0};
try{Object.assign(S,JSON.parse(localStorage.getItem('nour-friend')||'{}'))}catch{}
delete S.pin;delete S.voice;
const save=()=>{try{localStorage.setItem('nour-friend',JSON.stringify(S))}catch{}};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const newDay=()=>{if(S.day!==today()){S.day=today();S.used=0;S.extra=0;save()}};newDay();
const leftSec=()=>(S.mins+S.extra)*60-S.used,num=n=>n.toLocaleString('ar-EG');
const g=(m,f)=>S.who==='f'?f:m;

/* ---------- the server: checks the PIN, thinks and speaks ---------- */
const API='https://bhfgwlkzkbwcwyoypwhy.supabase.co/functions/v1/nour';
let token='';try{token=sessionStorage.getItem('nour-pass')||''}catch{}
const keep=t=>{token=t;try{t?sessionStorage.setItem('nour-pass',t):sessionStorage.removeItem('nour-pass')}catch{}};
async function api(a,body={},ms=35000){try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,token,...body}),signal:AbortSignal.timeout(ms)});const j=await r.json();if(j.e==='auth'){keep('');entrance()}return j}catch{return{e:'net'}}}

/* ---------- the room ---------- */
$('room').innerHTML=`<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice"><g transform="translate(34 118)"><rect width="126" height="150" rx="63" style="fill:light-dark(#fff6e6,#565ba8)"/><rect x="9" y="9" width="108" height="132" rx="54" style="fill:light-dark(#9ed8ee,#10143f)"/><circle cx="80" cy="50" r="15" style="fill:light-dark(#ffe28a,#f6eccb)"/><path d="M9 104q30-26 56-8t52-6v14a54 37 0 0 1-108 0z" style="fill:light-dark(#8ec07a,#23305f)"/><path d="M63 9v132M9 78h108" style="stroke:light-dark(#fff6e6,#565ba8)" stroke-width="6"/></g><g transform="translate(262 190)"><rect width="122" height="10" rx="5" fill="#a9683f"/><rect x="10" y="-46" width="15" height="46" rx="3" fill="#c8401f"/><rect x="27" y="-54" width="13" height="54" rx="3" fill="#0f7a73"/><rect x="42" y="-40" width="16" height="40" rx="3" fill="#e8a02c"/><path d="M84 0l-6-24h32l-6 24z" fill="#d9774f"/><path d="M94-24q-24-22-16-40 14 8 18 30 4-24 20-30 4 20-18 40z" fill="#4f9a6a"/></g><path d="M250 0v20M300 0v34M350 0v16" stroke="#0003" stroke-width="2"/><g fill="#ffcf3f"><path d="M250 18l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/><path d="M300 32l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/><path d="M350 14l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/></g></svg>`;
$('bPar').innerHTML=LOCK;$('mic').innerHTML=MIC;document.querySelector('#type button').innerHTML=SEND;
[['five',HAND],['date',DATE],['joke',IDEA],['sleep',MOON]].forEach(([k,v])=>document.querySelector(`[data-a=${k}] i`).innerHTML=v);

/* ---------- her face ---------- */
const NAMES=[...['calm','happy','curious','care'].flatMap(m=>['0','1','2','3','4','b','c'].map(x=>m+x)),'laugh0','laugh1','laugh2','sleep0','sleep1','lookl','lookr','chew0','chew1','wink'];
const cv=$('cv'),cx=cv.getContext('2d'),IM={};cv.width=768;cv.height=960;
const load=n=>new Promise(r=>{const i=new Image();i.onload=()=>{IM[n]=i;r()};i.onerror=r;i.src='img/'+n+'.webp'});
let cur='calm0',old=null,fade=1,fadeMs=90,tick0=0,busy=false,mood='calm',talking=false,asleep=false,mouth=0;
function show(n,ms=80){if(n===cur||!IM[n])return;old=cur;cur=n;fade=0;fadeMs=ms}
function paint(t){const dt=t-tick0;tick0=t;if(fade<1||paint.first!==cur){fade=Math.min(1,fade+dt/fadeMs);cx.globalCompositeOperation='source-over';cx.clearRect(0,0,768,960);
  if(fade<1&&IM[old]){cx.globalAlpha=1-fade;cx.drawImage(IM[old],0,0);cx.globalCompositeOperation='lighter'}
  if(IM[cur]){cx.globalAlpha=fade;cx.drawImage(IM[cur],0,0)}cx.globalAlpha=1;if(fade>=1)paint.first=cur}
 requestAnimationFrame(paint)}
const rest=(ms=200)=>show(asleep?'sleep0':mood+'0',ms);
/* A change of head position always hides behind a blink, so two faces never overlap. */
let shift=0;const MOODS=['calm','happy','curious','care'];
async function turnTo(m){const from=mood;mood=m;if(from===m||asleep||!IM[from+'c'])return;const k=++shift;moving=true;show(from+'c',55);await wait(75);if(k!==shift)return;show(m+'c',50);await wait(70);if(k!==shift)return;moving=false;if(!talking&&!busy)show(m+'0',80)}
let moving=false;const feel=m=>{if(!MOODS.includes(m))return;if(m!==mood)turnTo(m);else if(!talking&&!busy)rest(120)};
async function blinkLoop(){for(;;){await wait(2300+Math.random()*2900);if(busy||asleep||talking||moving)continue;
  const base=mood;show(base+'b',50);await wait(60);show(base+'c',50);await wait(100);
  if(!busy&&!talking&&!asleep&&base==='calm'&&Math.random()<.3){show(pick(['lookl','lookr']),70);await wait(1100);if(busy||talking||asleep)continue;show('calmc',60);await wait(90)}
  if(!busy&&!talking&&!asleep)show(mood+'0',90)}}
async function mouthLoop(){let n=0;const buf=new Uint8Array(512),me=turn;while(talking&&me===turn){if(moving){await wait(30);continue}n++;
  if(ana){ana.getByteTimeDomainData(buf);let q=0;for(const x of buf)q+=(x-128)**2;const v=Math.sqrt(q/512)/128;show(mood+(v<.02?0:v<.06?pick([1,4]):v<.13?pick([2,4]):3),55);await wait(75)}
  else{show(mood+(n%9===8?0:pick(n%2?[1,2,4]:[2,3,1,4])),65);await wait(95+Math.random()*60)}}if(!busy&&me===turn)rest(140)}
async function snore(){while(asleep){show('sleep1',900);await wait(1500);if(!asleep)break;show('sleep0',900);await wait(1700)}}
const hop=c=>{const e=$('girl');e.classList.remove('wig','hop');void e.offsetWidth;e.classList.add(c)};

/* ---------- small sounds ---------- */
let ac;const wake=()=>{try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}};
document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('#mic')||!ac)wake()},true);
const tone=(f,t=.2,w=0,v=.12)=>{if(!ac)return;const o=ac.createOscillator(),k=ac.createGain(),s=ac.currentTime+w;o.type='triangle';o.frequency.value=f;k.gain.setValueAtTime(0,s);k.gain.linearRampToValueAtTime(v,s+.02);k.gain.exponentialRampToValueAtTime(.001,s+t);o.connect(k).connect(ac.destination);o.start(s);o.stop(s+t+.05)};

/* ---------- speaking ---------- */
let turn=0,ana=null,src=null;
/* Her voice is a little girl's and is made by the page itself. The phone's own voice is never used: it can be a man's. */
const PITCH=1.35,V=t=>t.replace(/[\u064b-\u0652\u0670]/g,'').replace(/^ه{3,}!?\s*/,'').trim();
let lines={},W=null,voiceState='',jobs={},jid=0;const linesReady=fetch('voice.json').then(r=>r.json()).then(j=>lines=j).catch(()=>{});
const pill=t=>{$('prep').textContent=t;$('prep').hidden=!t};
function engine(){if(W)return;voiceState='loading';try{W=new Worker('voice-worker.js')}catch{voiceState='failed';return}
 const fail=()=>{voiceState='failed';pill('');for(const k in jobs)jobs[k](null);jobs={}};
 W.onerror=fail;W.onmessage=({data:d})=>{if(d.progress!=null)pill(`نور تجهّز صوتها… ${num(d.progress)}٪`);else if(d.ready){voiceState='ready';pill('')}else if(d.failed)fail();else if(jobs[d.id]){jobs[d.id](d.error?null:d);delete jobs[d.id]}}}
const make=text=>new Promise(ok=>{if(voiceState!=='ready')return ok(null);const id=++jid;jobs[id]=ok;W.postMessage({id,text});setTimeout(()=>{if(jobs[id]){delete jobs[id];ok(null)}},25000)});
const bubble=(t,me)=>{const b=$('say');b.textContent=t;b.classList.toggle('me',!!me);b.classList.toggle('off',!t)};
const quiet=()=>{turn++;talking=false;if(src){const x=src;src=null;x.onended=null;try{x.stop()}catch{}}ana=null;};
async function clip(x){ /* a recorded line (mp3 text) or freshly made sound -> something to play */
 wake();if(typeof x==='string')return ac.decodeAudioData(Uint8Array.from(atob(x),c=>c.charCodeAt(0)).buffer);
 const b=ac.createBuffer(1,x.pcm.length,Math.round(x.sr*PITCH));b.copyToChannel(x.pcm,0);return b}
function play(b,me){return new Promise(ok=>{if(me!==turn)return ok();const x=ac.createBufferSource(),a=ac.createAnalyser();a.fftSize=512;x.buffer=b;x.connect(a).connect(ac.destination);src=x;ana=a;x.onended=()=>{if(src===x)src=null;ok()};x.start();setTimeout(ok,b.duration*1000+1200);if(!talking){talking=true;mouthLoop()}})}
async function speak(t,m='happy',remember=true){
 quiet();const me=turn;if(remember)log('assistant',t);await Promise.race([linesReady,wait(2500)]);if(me!==turn)return;
 const v=V(t),show1=()=>{turnTo(m);bubble(t)};
 const parts=lines[v]?[Promise.resolve(lines[v])]:(v.match(/[^.!?؟…]+[.!?؟…]*/g)||[v]).map(x=>x.trim()).filter(x=>/[\u0621-\u064a]/.test(x)).map(make);
 let shown=false;for(const p of parts){const x=await p;if(me!==turn)return;if(!shown){shown=true;show1()}if(!x)continue;try{const b=await clip(x);await play(b,me)}catch{}if(me!==turn)return}
 if(!shown)show1();talking=false;ana=null}

/* ---------- thinking ---------- */
const hist=[];const log=(role,content)=>{const l=hist.at(-1);if(l&&l.role===role)l.content+=' '+content;else hist.push({role,content});while(hist.length>14)hist.shift()};
let think=0;
async function reply(text){
 text=text.trim().slice(0,200);if(!text||asleep||think)return;
 if(leftSec()<=0)return bed(true);
 quiet();log('user',text);bubble(text,true);feel('curious');think=1;$('mic').disabled=true;
 const me=turn;const r=await api('chat',{msgs:hist,who:S.who});think=0;$('mic').disabled=false;
 if(!r.ok){hist.pop();if(me!==turn||r.e==='auth')return;return speak(r.e==='day'?'تكلّمنا كثيراً اليوم! هيّا نكمل غداً إن شاء الله.':'لم أسمع جيّداً. هل نحاول مرّة أخرى، من فضلك؟','care',false)}
 if(r.adult)$('help').hidden=false;if(me!==turn||asleep)return;
 return speak(r.text,MOODS.includes(r.mood)?r.mood:'happy')}

/* ---------- listening ---------- */
const SR=self.SpeechRecognition||self.webkitSpeechRecognition;let rec=null,typing=false;
const showType=v=>{typing=v;$('type').hidden=!v};if(!SR)showType(true);
const micUI=on=>{$('mic').classList.toggle('hear',on);$('mic').innerHTML=on?STOP:MIC;$('mic').setAttribute('aria-label',on?'توقّف':'تكلّم مع نور')};
/* iPhone: Safari often never says that the words are final and never stops by itself, and any sound the page is
   making can block the microphone. So the page goes silent first, keeps the last words it saw, and decides by
   itself when the child has finished: 1.5 seconds without a new word. A second tap also sends at once. */
const HINT={'service-not-allowed':'الاستماع مغلق في الهاتف. افتحوا: الإعدادات، ثمّ عامّ، ثمّ لوحة المفاتيح، ثمّ فعّلوا الإملاء.','not-allowed':'الميكروفون غير مسموح لهذه الصفحة. اضغطوا الزرّ بجانب العنوان في المتصفّح، ثمّ اسمحوا بالميكروفون.','audio-capture':'الميكروفون مشغول. أغلقوا التطبيقات الأخرى، ثمّ حاولوا مرّة أخرى.','network':'لا يوجد اتّصال للاستماع. نحاول مرّة أخرى.','language-not-supported':'الاستماع بالعربيّة غير متاح في هذا الهاتف.'};
function listen(){
 if(asleep)return wakeUp();if(rec){rec.finish();return}
 if(think)return;if(leftSec()<=0)return bed(true);
 if(!SR){showType(true);$('msg').focus();return}
 quiet();try{ac?.suspend()?.catch?.(()=>{})}catch{}
 feel('curious');bubble('أنا أسمعك…');
 let words='',done=false,idle=0,started=false;const r=new SR();
 r.lang='ar-SA';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
 const end=async why=>{if(done)return;done=true;clearTimeout(idle);clearTimeout(limit);rec=null;micUI(false);
  r.onresult=r.onerror=null;const closed=new Promise(k=>{r.onend=k;setTimeout(k,500)});try{words?r.stop():r.abort()}catch{}await closed;
  try{await Promise.race([ac?.resume(),wait(500)])}catch{}
  if(words)return reply(words);
  if(HINT[why]){showType(true);feel('calm');bubble(HINT[why]+' أو اكتبوا في الصندوق.');return}
  if(why==='tap'){bubble('');return feel('calm')}
  showType(true);speak('لم أسمع جيّداً. هل نحاول مرّة أخرى، من فضلك؟','care',false)};
 const limit=setTimeout(()=>end('silence'),12000);
 r.finish=()=>end('tap');
 r.onstart=r.onaudiostart=()=>{started=true};
 r.onresult=e=>{started=true;let a='';for(const x of e.results)a+=(a&&!/\s$/.test(a)?' ':'')+x[0].transcript;a=a.trim();if(!a)return;
  if(a!==words){words=a;bubble(a,true);clearTimeout(idle);idle=setTimeout(()=>end('pause'),1500)}
  if(e.results[e.results.length-1].isFinal){clearTimeout(idle);idle=setTimeout(()=>end('final'),250)}};
 r.onerror=e=>{if(e.error==='aborted'&&words)return end('pause');end(e.error||'error')};
 r.onend=()=>end('end');
 rec=r;try{r.start();micUI(true)}catch{end('audio-capture')}}
$('mic').onclick=listen;
$('type').onsubmit=e=>{e.preventDefault();const v=$('msg').value;$('msg').value='';reply(v)};

/* ---------- touch ---------- */
const fly=(svg,css,ms,kf)=>{const s=document.createElement('span');s.innerHTML=svg;s.style.cssText=css;$('fx').append(s);const a=s.animate(kf,{duration:ms,easing:'ease-out',fill:'forwards'});a.onfinish=()=>s.remove();return a.finished.catch(()=>{})};
const stars=()=>{for(let i=0;i<7;i++){const a=Math.PI*(1+i/6);fly(STAR,'left:74%;top:70%;width:30px',800,[{transform:'scale(.3)',opacity:1},{transform:`translate(${Math.cos(a)*120}px,${Math.sin(a)*120}px) scale(1.1) rotate(80deg)`,opacity:0}])}};
const act=async f=>{if(busy||think||rec)return;if(asleep)return wakeUp();if(leftSec()<=0)return bed(true);busy=true;quiet();try{await f()}finally{busy=false;if(!talking&&!asleep)rest()}};
const say=(a,m)=>{busy=false;return speak(pick(a),m)};
const tickle=()=>act(async()=>{hop('wig');[700,820,760,900,820].forEach((f,i)=>tone(f,.12,i*.11,.07));bubble('هههههه!');await turnTo('happy');show('happyc',60);await wait(70);for(let i=0;i<7;i++){show(i%2?'laugh1':'laugh2',90);await wait(150)}show('laugh0',160);await wait(300);
 say([`هههه! هذا يضحكني! شكراً لأنّك لطيف${g('','ة')} معي.`,'هههه! أنا أضحك كثيراً! هل نرتاح قليلاً الآن؟','هههه! دغدغة خفيفة وممتعة!'],'happy')});
const A={
 five:()=>act(async()=>{await turnTo('happy');show('happy2',120);await fly(HAND,'left:66%;bottom:17%;width:104px',380,[{transform:'translateY(190px) rotate(14deg)'},{transform:'translateY(0) rotate(-4deg)'}]);tone(300,.1,0,.25);tone(880,.25,.04);stars();hop('hop');show('wink',90);await wait(420);say(['رائع! نحن فريق جميل!',`أحسنت${g('','ِ')}! كفّ قويّة!`,'ياي! هيّا نفعلها مرّة أخرى لاحقاً!'],'happy')}),
 date:()=>act(async()=>{await turnTo('happy');show('happy3',120);const c=cv.getBoundingClientRect(),dy=innerHeight*.84-35-(c.top+c.height*.475);await fly(DATE,'left:50%;bottom:16%;width:70px;margin-left:-35px',650,[{transform:'translateY(0) scale(1.1)'},{transform:`translateY(${-dy}px) scale(.4)`}]);tone(420,.08);for(let i=0;i<6;i++){show(i%2?'chew1':'chew0',110);if(i%2)tone(240,.05,0,.06);await wait(190)}say(['الحمد لله! التمر لذيذ جداً، شكراً لك!',`شكراً لك! هل تحبّ${g('','ين')} التمر أيضاً؟`,'بسم الله… لذيذ! سأغسل يديّ بعد الأكل.'],'happy')}),
 joke:()=>act(async()=>say(['عندي لغز! شيء له أسنان ولا يأكل. ما هو؟','عندي لغز! أبيض في الليل، ويصير هلالاً وبدراً. ما هو؟','عندي لغز! كلّما أخذنا منه كبر. ما هو؟','عندي لغز! بيت ليس له باب، وفي داخله شيء أصفر. ما هو؟','عندي لغز! يمشي بلا رجلين ويبكي بلا عينين. ما هو؟'],'curious')),
 sleep:()=>asleep?wakeUp():bed(false)};
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>A[b.dataset.a]());
$('girl').onclick=()=>asleep?wakeUp():tickle();$('girl').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('girl').onclick()}};
$('bHelp').onclick=()=>$('help').hidden=true;
async function bed(over){
 if(asleep||busy)return;quiet();busy=false;
 await speak(over?'انتهى وقتنا اليوم. لعبنا جيّداً! هيّا نلعب مع العائلة الآن. إلى اللقاء!':'حان وقت النوم. نظّفت أسناني! تصبح على خير.',over?'happy':'calm',false);
 asleep=true;document.body.classList.add('asleep');show('sleep0',900);snore();bubble(over?'نور نائمة. نلتقي غداً إن شاء الله.':'المس نور بلطف لتستيقظ')}
function wakeUp(){if(leftSec()<=0){bubble('نور نائمة. نلتقي غداً إن شاء الله.');return}asleep=false;document.body.classList.remove('asleep');speak('صباح الخير! نمت جيّداً. ماذا نفعل اليوم؟','happy')}

/* ---------- time ---------- */
const clock=()=>{const m=Math.max(0,Math.ceil(leftSec()/60));$('left').textContent=m>10||m===0?`${num(m)} دقيقة`:m===1?'دقيقة واحدة':m===2?'دقيقتان':`${num(m)} دقائق`};
setInterval(()=>{newDay();if(!document.hidden&&!asleep&&$('dlg').hidden&&token){S.used++;if(S.used%5===0)save();if(leftSec()<=0&&!talking&&!think&&!rec&&!busy)bed(true)}clock()},1000);

/* ---------- for parents ---------- */
const seg=(id,opts,key)=>`<div class="seg" data-k="${key}">${opts.map(([v,t])=>`<button type="button" data-v="${v}">${t}</button>`).join('')}</div>`;
const wire=()=>$('box').querySelectorAll('.seg').forEach(s=>{const k=s.dataset.k,up=()=>[...s.children].forEach(b=>b.setAttribute('aria-pressed',String(S[k])===b.dataset.v));[...s.children].forEach(b=>b.onclick=()=>{S[k]=k==='mins'?+b.dataset.v:b.dataset.v;save();up();if(k==='theme')theme();clock()});up()});
const theme=()=>S.theme?document.documentElement.dataset.theme=S.theme:delete document.documentElement.dataset.theme;if(S.theme)theme();
const digits=v=>v.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'').slice(0,8);
const pinBox=(id='gate')=>`<input class="pin" id="${id}" type="password" inputmode="numeric" maxlength="8" autocomplete="off" aria-label="الرقم السرّي">`;
const open=h=>{$('box').innerHTML=h;$('dlg').hidden=false;$('box').querySelectorAll('.pin').forEach(p=>p.oninput=()=>p.value=digits(p.value));wire()};
const err=t=>{$('er').textContent=t;$('er').hidden=!t};
const WHY={wrong:'الرقم غير صحيح.',locked:'محاولات كثيرة. نحاول بعد ١٥ دقيقة.',taken:'تمّ اختيار الرقم من قبل. أعيدوا فتح الصفحة.',net:'لا يوجد اتّصال. نحاول مرّة أخرى.'};
const WHO=()=>`<div><div class="lab">من سيتكلّم مع نور؟</div>${seg('w',[['m','ولد'],['f','بنت']],'who')}</div>`,TIME=()=>`<div><div class="lab">الوقت كلّ يوم</div>${seg('m',[[10,'١٠'],[15,'١٥'],[20,'٢٠'],[30,'٣٠']],'mins')}</div>`;
const working=on=>{$('ok').disabled=on;$('ok').style.opacity=on?.6:1};
/* The door. The PIN is chosen once, by the first person here; after that only that PIN opens it. */
let door=false;
async function entrance(){
 if(door)return;door=true;quiet();$('help').hidden=true;open('<h2>لحظة من فضلك…</h2>');const s=await api('status');
 if(!s.ok){open('<h2>لا يوجد اتّصال</h2><p>تأكّدوا من الإنترنت ثمّ حاولوا مرّة أخرى.</p><button class="big" id="ok">نحاول مرّة أخرى</button>');$('ok').onclick=()=>{door=false;entrance()};return}
 if(!s.set){
  open(`<h2>أهلاً! هذه الخطوة للوالدين</h2><p>نور شخصيّة ذكاء اصطناعي وليست طفلة حقيقية، وقد تخطئ أحياناً. من الأفضل أن تبقوا قريبين عند اللعب.</p>${WHO()}${TIME()}<div><div class="lab">اختاروا رقماً سرّيّاً (من ٤ إلى ٨ أرقام)</div>${pinBox()}</div><div><div class="lab">اكتبوا الرقم مرّة أخرى</div>${pinBox('gate2')}</div><p>يُختار الرقم مرّة واحدة فقط، ولا يفتح نور غيره.</p><p class="err" id="er" hidden></p><button class="big" id="ok">حفظ الرقم والبدء</button>`);
  $('ok').onclick=async()=>{const v=$('gate').value;if(v.length<4)return err('نحتاج إلى ٤ أرقام على الأقلّ.');if(v!==$('gate2').value)return err('الرقمان مختلفان.');working(true);const r=await api('claim',{pin:v});working(false);if(!r.ok)return err(WHY[r.e]||WHY.net);keep(r.token);enter()}}
 else{open(`<h2>نور خلف الباب</h2><p>اكتبوا الرقم السرّي للدخول.</p>${pinBox()}<p class="err" id="er" hidden></p><button class="big" id="ok">دخول</button>`);
  $('ok').onclick=async()=>{working(true);const r=await api('unlock',{pin:$('gate').value});working(false);if(!r.ok){$('gate').value='';return err(WHY[r.e]||WHY.net)}keep(r.token);enter()};$('gate').onkeydown=e=>{if(e.key==='Enter')$('ok').click()}}}
function enter(){door=false;engine();$('dlg').hidden=true;newDay();if(leftSec()<=0){dream()}else hello()}
function gate(){quiet();open(`<h2>للوالدين فقط</h2><p>اكتبوا الرقم السرّي.</p>${pinBox()}<p class="err" id="er" hidden></p><button class="big" id="ok">دخول</button><button class="plain" id="no">رجوع</button>`);
 $('ok').onclick=async()=>{working(true);const r=await api('unlock',{pin:$('gate').value});working(false);if(r.ok){keep(r.token);panel()}else{$('gate').value='';err(WHY[r.e]||WHY.net)}};$('no').onclick=()=>$('dlg').hidden=true;$('gate').focus()}
function panel(){open(`<h2>إعدادات الوالدين</h2>${TIME()}<button class="plain" id="more">خمس دقائق إضافية اليوم</button>${WHO()}<div><div class="lab">الألوان</div>${seg('t',[['','الجهاز'],['light','نهار'],['dark','ليل']],'theme')}</div><button class="plain" id="ty">${typing?'إخفاء الكتابة':'إظهار الكتابة'}</button><button class="big" id="ok">تمّ</button>`);
 $('more').onclick=()=>{S.extra+=5;save();clock();$('more').textContent='أُضيفت خمس دقائق'};$('ty').onclick=()=>{showType(!typing);$('ty').textContent=typing?'إخفاء الكتابة':'إظهار الكتابة'};
 $('ok').onclick=()=>{$('dlg').hidden=true;if(asleep&&leftSec()>0)wakeUp()}}
$('bPar').onclick=gate;
const hello=()=>speak('السلام عليكم! أنا نور. كيف حالك اليوم؟','happy');
function dream(){asleep=true;document.body.classList.add('asleep');show('sleep0',300);snore();bubble('نور نائمة. نلتقي غداً إن شاء الله.')}

/* ---------- behave like an app ---------- */
['gesturestart','gesturechange','gestureend'].forEach(v=>document.addEventListener(v,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden){quiet();rec?.finish();save()}});
clock();load('calm0').then(()=>{requestAnimationFrame(paint);Promise.all(NAMES.slice(1).map(load)).then(blinkLoop)});
if(token)engine();if(!token)entrance();else if(leftSec()<=0)dream();else bubble('المس الميكروفون، وتكلّم معي!');
}
