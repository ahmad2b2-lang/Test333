// Bytewise: one short, useful topic at a time.
// Topics come from Supabase (bw_topics). What you read, saved and wrote is kept on
// the phone and copied to Supabase under a private key that only your devices hold.
'use strict';
const SB='https://bhfgwlkzkbwcwyoypwhy.supabase.co', PK='sb_publishable_9YylflVQca-62NHsBKSTeA_GY896nj3';
const $=id=>document.getElementById(id), view=$('view'), nav=$('nav'), reader=$('reader'), rin=$('rin');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k){try{return JSON.parse(localStorage.getItem('bw.'+k))}catch(e){return null}},set(k,v){try{localStorage.setItem('bw.'+k,JSON.stringify(v));return true}catch(e){return false}}};
const hex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
const uid=()=>'u-'+Date.now().toString(36)+hex(3);

async function call(path,body,ms=15000){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
  try{
    const r=await fetch(SB+path,{method:body?'POST':'GET',signal:c.signal,headers:{apikey:PK,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    if(!r.ok)throw new Error('http '+r.status);
    return await r.json();
  }finally{clearTimeout(t)}
}

/* ---------- pictures ---------- */
const ICONS={
 pulse:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',bars:'<path d="M4 20h16M6 16v-4M11 16V7M16 16v-7"/>',
 flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 14h9"/>',
 bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
 column:'<path d="M4 20h16M5 8h14M12 3 4 8M12 3l8 5M7 8v9M12 8v9M17 8v9M5 17h14"/>',
 leaf:'<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15zM5 19l8-8"/>',
 chip:'<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
 code:'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.6-6 6-6s6 2.4 6 6M15.5 5.2a3.2 3.2 0 0 1 0 5.8M17.5 14.4c2.2.8 3.5 2.8 3.5 5.6"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
 palette:'<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/>',
 pen:'<path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/>',book:'<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2V5zM19 18v3H6a2 2 0 0 1-2-2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',mark:'<path d="M6 3h12v18l-6-4-6 4z"/>',share:'<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.3M8.3 13.3l7.4 4.3"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',
 gear:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/>',
 shield:'<path d="M12 3l7.5 3v5.5c0 4.6-3 8-7.5 9.5-4.5-1.5-7.5-4.9-7.5-9.5V6z"/><path d="M8.7 12l2.3 2.3 4.3-4.5"/>',star:'<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17.1 6.7 20l1.1-6L3.4 9.8l6-.8z"/>',
 bell:'<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4"/>',spark:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>'
};
const icon=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]||ICONS.book}</svg>`;
const BG='<rect class="bg" width="320" height="180"/>';
const MOTIF={
 wave:'<path class="soft" d="M0 120Q40 100 80 120T160 120T240 120T320 120V180H0Z"/><path class="l" d="M0 96Q40 76 80 96T160 96T240 96T320 96"/><path class="l2" d="M0 70Q40 50 80 70T160 70T240 70T320 70"/><circle class="a" cx="250" cy="36" r="14"/>',
 coin:'<g class="b"><ellipse cx="120" cy="140" rx="46" ry="12"/><rect x="74" y="104" width="92" height="36"/></g><ellipse class="a" cx="120" cy="104" rx="46" ry="12"/><g class="soft"><rect x="164" y="80" width="92" height="60"/><ellipse cx="210" cy="140" rx="46" ry="12"/></g><ellipse class="a" cx="210" cy="80" rx="46" ry="12"/>',
 bolt:'<circle class="soft" cx="160" cy="90" r="66"/><path class="a" d="M172 24L118 100H156L140 158L206 74H166Z"/>',
 sprout:'<path class="b" d="M0 140Q160 118 320 140V180H0Z"/><path class="l" d="M160 140V80"/><path class="a" d="M160 92C130 92 112 72 110 46C138 46 158 64 160 92Z"/><path class="a" d="M160 80C186 80 206 62 208 36C180 36 162 52 160 80Z"/><circle class="soft" cx="262" cy="38" r="16"/>',
 globe:'<circle class="b" cx="160" cy="90" r="62"/><g class="l thin"><circle cx="160" cy="90" r="62"/><path d="M98 90H222M160 28C186 54 186 126 160 152M160 28C134 54 134 126 160 152M108 56H212M108 124H212"/></g>',
 book:'<path class="b" d="M60 54Q110 40 160 58V150Q110 132 60 146Z"/><path class="soft" d="M260 54Q210 40 160 58V150Q210 132 260 146Z"/><path class="l thin" d="M84 76Q112 70 140 80M84 98Q112 92 140 102M180 80Q208 70 236 76M180 102Q208 92 236 98"/>',
 heart:'<path class="a" d="M160 150C100 110 76 84 76 60A44 34 0 0 1 160 52A44 34 0 0 1 244 60C244 84 220 110 160 150Z"/>',
 gear:'<g transform="translate(160 90)"><g class="a">'+[0,45,90,135].map(a=>`<rect x="-10" y="-68" width="20" height="136" rx="4" transform="rotate(${a})"/>`).join('')+'</g><circle class="a" r="50"/><circle class="bg" r="22"/></g>',
 mountain:'<circle class="soft" cx="240" cy="44" r="20"/><path class="b" d="M0 180L90 60L150 120L200 80L320 180Z"/><path class="a" d="M50 180L130 90L220 180Z"/>',
 chart:'<g class="b"><rect x="70" y="110" width="34" height="40" rx="5"/><rect x="120" y="84" width="34" height="66" rx="5"/><rect x="170" y="60" width="34" height="90" rx="5"/></g><rect class="a" x="220" y="36" width="34" height="114" rx="5"/>',
 star:'<path class="a" d="M160 36L176 76L218 78L185 104L197 146L160 122L123 146L135 104L102 78L144 76Z"/><g class="soft"><circle cx="60" cy="50" r="5"/><circle cx="270" cy="40" r="6"/><circle cx="250" cy="140" r="4"/><circle cx="70" cy="140" r="6"/></g>',
 sun:'<circle class="a" cx="160" cy="90" r="44"/><circle class="l thin" cx="160" cy="90" r="64"/>'
};
// A photo sits on top of a drawn picture, so there is always something to see.
function pic(t,w){
  const p=t.photo&&/^https:\/\/images\.unsplash\.com\//.test(t.photo.url)?t.photo.url.replace(/([?&])w=\d+/,'$1w='+w):(/^data:image\//.test(t.image||'')?t.image:'');
  return `<span class="pic"><svg class="art" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${BG+(MOTIF[t.motif]||MOTIF.book)}</svg>${p?`<img src="${esc(p)}" alt="" decoding="async">`:''}</span>`;
}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove()},true);

/* ---------- your data ---------- */
const blank=()=>({done:{},votes:{},saved:[],customTopics:[],customCats:[],showCompleted:false});
const fix=s=>{const b=blank();if(s&&typeof s==='object')for(const k in b)if(s[k]!=null&&Array.isArray(s[k])===Array.isArray(b[k])&&typeof s[k]===typeof b[k])b[k]=s[k];return b};
let KEY=LS.get('key'); if(!/^bw_[0-9a-f]{48}$/.test(KEY||'')){KEY='bw_'+hex(24);LS.set('key',KEY)}
let S=fix(LS.get('state')), dirty=!!LS.get('dirty'), changes=0, saveT=0, syncing=null;
let topics=LS.get('topics')||[], cats=LS.get('cats')||[], loadErr=false;

function save(){changes++;dirty=true;LS.set('dirty',true);const ok=LS.set('state',S);clearTimeout(saveT);saveT=setTimeout(sync,700);return ok}
// Add what another device did since this one last synced, then upload.
function merge(server,since){
  const o=fix(server);
  for(const k in o.done)if(!S.done[k]&&o.done[k]>since)S.done[k]=o.done[k];
  for(const k in o.votes)if(!(k in S.votes))S.votes[k]=o.votes[k];
  for(const x of o.saved)if((x.at||0)>since&&!S.saved.some(y=>y.k===x.k))S.saved.push(x);
  for(const list of ['customTopics','customCats'])for(const x of o[list]){
    const i=S[list].findIndex(y=>y.id===x.id);
    if(i<0){if((x.at||0)>since)S[list].push(x)}else if((x.at||0)>(S[list][i].at||0))S[list][i]=x;
  }
}
function sync(){
  if(syncing)return syncing;
  return syncing=(async()=>{
    try{
      for(let i=0;i<4;i++){
        const seen=changes, server=await call('/rest/v1/rpc/bw_load',{p_key:KEY}), since=LS.get('syncAt')||0;
        if(changes!==seen)continue;
        if(!dirty){if(server){const n=fix(server),diff=JSON.stringify(n)!==JSON.stringify(S);S=n;LS.set('state',S);LS.set('syncAt',Date.now());if(diff)refresh()}return true}
        if(server)merge(server,since);
        await call('/rest/v1/rpc/bw_save',{p_key:KEY,p_state:S});
        LS.set('state',S);LS.set('syncAt',Date.now());
        if(changes===seen){dirty=false;LS.set('dirty',false);return true}
      }
    }catch(e){/* offline: kept on the phone and sent later */}
    finally{syncing=null}
    return false;
  })();
}
async function loadTopics(){
  try{
    const [c,t]=await Promise.all([call('/rest/v1/bw_categories?select=*&order=sort'),call('/rest/v1/bw_topics?select=id,category_id,title,hook,motif,cards,try_it,source,photo&order=category_id,sort,created_at')]);
    cats=c;topics=t;loadErr=false;LS.set('cats',c);LS.set('topics',t);
  }catch(e){loadErr=true}
}
function allTopics(){return topics.concat(S.customTopics.map(t=>({...t,mine:true})))}
function allCats(){return cats.concat(S.customCats.map(c=>({...c,color:'custom',icon:'pen',blurb:''})))}
const topicOf=id=>allTopics().find(t=>t.id===id)||AD.archived.find(t=>t.id===id);
const catOf=t=>allCats().find(c=>c.id===t.category_id)||{id:'',name:'Bytewise',color:'custom',icon:'book'};
const cvar=c=>`--c:var(--c-${/^(health|econ|sci|psy|hist|agri|tech|arts|world|code)$/.test(c.color)?c.color:'custom'})`;
const isDone=t=>!!S.done[t.id];
const mins=t=>Math.max(1,Math.round((t.cards.map(c=>c.h+' '+c.t).join(' ')+' '+(t.try_it||'')).split(/\s+/).length/130));

/* ---------- admin ---------- */
// The server checks the session on every one of these calls. Hiding the buttons is only for looks.
const REASONS=[['great-idea','Great idea'],['not-useful','Not useful'],['badly-written','Badly written']];
const noAdmin=()=>({ready:false,reviews:{},archived:[]});
let ADM=LS.get('adm')||'', AD=noAdmin(), admTab='new', admCat='', admBusy=false, admErr='', admSetup=false, admDel=null, admQ=Promise.resolve();
const rev=id=>AD.reviews[id]||{reviewed:false,stars:null,reason:null};
const adminOn=t=>!!ADM&&AD.ready&&!t.mine;
const isArchived=id=>AD.archived.some(t=>t.id===id);
const starText=n=>n?'\u2605'.repeat(n)+'\u2606'.repeat(5-n):'';
function signedOut(msg){ADM='';LS.set('adm','');AD=noAdmin();if(R)drawReader();else render();if(msg)toast(msg)}
async function loadAdmin(){
  if(!ADM)return;const tok=ADM;
  try{const d=await call('/rest/v1/rpc/bw_admin_data',{p_token:tok});if(tok!==ADM)return;
    if(!d.ok)return signedOut('Please sign in as admin again.');
    AD={ready:true,reviews:d.reviews,archived:d.archived};
  }catch(e){/* offline: the admin tools come back with the connection */}
}
// One at a time, in the order they were tapped.
function admAct(id,action,value={}){
  return admQ=admQ.then(async()=>{
    const d=await call('/rest/v1/rpc/bw_admin_act',{p_token:ADM,p_topic:id,p_action:action,p_value:value});
    if(d.ok)return true;
    if(d.error==='session')signedOut('Please sign in as admin again.');else if(d.error==='gone')toast('That article no longer exists.');else toast('That didn\u2019t work. Try again.');
    return false;
  }).catch(()=>{toast('Not saved. Check your connection and try again.');return false});
}
async function note(id,change,action,value){
  const old=rev(id);AD.reviews[id]={...old,...change};drawReader();
  if(!await admAct(id,action,value)&&ADM){AD.reviews[id]=old;if(R)drawReader();else render()}
}
const rate=(id,stars,reason)=>note(id,{stars,reason,...(stars?{reviewed:true}:{})},'rate',{stars,reason});
async function setLive(id,live){
  if(admBusy)return;admBusy=true;
  try{
    if(!await admAct(id,live?'restore':'archive'))return;
    const t=topicOf(id);
    if(live){AD.archived=AD.archived.filter(x=>x.id!==id);if(t&&!topics.some(x=>x.id===id))topics.push(t)}
    else{topics=topics.filter(x=>x.id!==id);if(t)AD.archived.unshift(t);AD.reviews[id]={...rev(id),reviewed:true};if(todayId===id)pickNew()}
    LS.set('topics',topics);toast(live?'Restored. Everyone can read it again.':'Archived. Readers can\u2019t see it any more.');
    if(R&&R.id===id)closeReader();else render();
  }finally{admBusy=false}
}
async function signIn(){
  if(admBusy)return;
  const pass=$('a-pass').value,setup=admSetup,who=setup?$('a-code').value.trim():$('a-user').value;
  if(!who.trim()||!pass){admErr=setup?'Enter the setup code and a new password.':'Enter the user name and password.';return showErr()}
  if(setup&&pass.length<12){admErr='Use at least 12 characters. A short sentence is easy to remember.';return showErr()}
  admBusy=true;admErr='';showErr();
  try{
    const d=await call('/rest/v1/rpc/'+(setup?'bw_admin_setup':'bw_admin_login'),setup?{p_code:who,p_pass:pass}:{p_user:who,p_pass:pass});
    if(d.ok){ADM=d.token;LS.set('adm',ADM);admSetup=false;await loadAdmin();admTab='new';
      if(route.name==='signin'){route={name:'admin'};history.replaceState({r:route},'');render();scrollTo(0,0)}
      toast(setup?'Password saved. You\u2019re signed in.':'Signed in as admin');return}
    admErr={locked:'Too many wrong tries. Wait 15 minutes, then try again.',wrong:'The user name or password is wrong.',code:'That code is wrong, used or expired. Ask Claude for a new one.',short:'Use at least 12 characters.',nopass:'No password has been chosen yet. Tap “Use a setup code” below.'}[d.error]||'That didn\u2019t work. Try again.';
  }catch(e){admErr='Couldn\u2019t reach the server. Check your connection and try again.'}
  finally{admBusy=false;showErr()}
}
// Only the message and button change, so what was typed stays.
function showErr(){const e=$('a-err'),b=$('a-go');if(e){e.textContent=admErr;e.hidden=!admErr}if(b)b.disabled=admBusy}
function signInPage(){
  const f=(id,label,attrs)=>`<div class="field"><label for="${id}">${label}</label><input id="${id}" ${attrs} autocapitalize="off" spellcheck="false"></div>`;
  return `<button class="back" data-a="back">${icon('back')}Back</button><header class="head"><h1>${admSetup?'Choose your password':'Admin sign-in'}</h1>${admSetup?'<p>The setup code works once. Your user name is \u201cadmin\u201d.</p>':''}</header>
  <form class="note" id="a-form" novalidate>${admSetup?f('a-code','Setup code','type="text" autocomplete="off" placeholder="XXXX-XXXX-XXXX"'):f('a-user','User name','type="text" autocomplete="username"')}
  ${f('a-pass',admSetup?'New password (12 characters or more)':'Password',`type="password" maxlength="200" autocomplete="${admSetup?'new-password':'current-password'}"`)}
  <button type="button" class="switch" role="switch" aria-checked="false" data-a="show-pass">Show password<span class="track"></span></button>
  <p class="err" id="a-err" role="alert" ${admErr?'':'hidden'}>${esc(admErr)}</p>
  <button type="submit" class="btn main" id="a-go">${admSetup?'Save password and sign in':'Sign in'}</button></form>
  <button class="btn" data-a="adm-mode">${admSetup?'I already have a password':'Use a setup code'}</button>`;
}
const notReviewed=()=>topics.filter(t=>!rev(t.id).reviewed);
function adminPage(){
  if(!ADM)return signInPage();
  const top=`<button class="back" data-a="back">${icon('back')}Back</button><header class="head"><h1>Admin</h1><p>Only you can see this page, the stars and the review notes.</p></header>`;
  if(!AD.ready)return top+`<div class="empty">Couldn\u2019t load the admin list. Check your connection.<br><br><button class="btn" data-a="adm-retry">Try again</button></div>`;
  const un=notReviewed(),done=topics.filter(t=>rev(t.id).reviewed).sort((a,b)=>(rev(b.id).stars||0)-(rev(a.id).stars||0)),all={new:un,done,arch:AD.archived};
  const L=all[admTab].filter(t=>!admCat||t.category_id===admCat);
  return top+`<div class="seg">${[['new','Not reviewed'],['done','Reviewed'],['arch','Archived']].map(([k,l])=>`<button data-a="adm-tab" data-v="${k}" aria-pressed="${admTab===k}">${l}<br>${all[k].length}</button>`).join('')}</div>
  <select id="a-cat" aria-label="Category"><option value="">All categories</option>${cats.map(c=>`<option value="${esc(c.id)}" ${admCat===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
  ${L.length?`<div class="list">${L.map(t=>{const v=rev(t.id),why=(REASONS.find(x=>x[0]===v.reason)||[])[1];
    const info=[v.stars?`<span class="stars-s" aria-label="${v.stars} of 5 stars">${starText(v.stars)}</span>`:admTab==='done'?'No stars':'',why].filter(Boolean).join(' · ');
    return `<article class="saved" style="${cvar(catOf(t))}"><button class="arow" data-a="read" data-id="${esc(t.id)}"><span class="cn">${esc(catOf(t).name)}</span><h3>${esc(t.title)}</h3>${info?`<span class="small">${info}</span>`:''}</button>${admTab!=='arch'?'':admDel===t.id?`<p>Delete this article for good? This can\u2019t be undone. Its title is kept so the same idea isn\u2019t written again.</p><div class="row"><button class="btn danger" data-a="adm-del-yes" data-id="${esc(t.id)}">Delete for good</button><button class="btn" data-a="adm-del-no">Keep it</button></div>`:`<div class="row"><button class="btn" data-a="adm-restore" data-id="${esc(t.id)}">Restore</button><button class="btn danger" data-a="adm-del" data-id="${esc(t.id)}">Delete</button></div>`}</article>`}).join('')}</div>`
   :`<p class="empty">${admTab==='new'?'Everything here is reviewed.':admTab==='done'?'Nothing reviewed yet. Give an article stars, or mark it as reviewed.':'No archived articles.'}</p>`}`;
}
function adminPanel(t){
  const v=rev(t.id),arch=isArchived(t.id),id=esc(t.id);
  return `<div class="adm"><div class="boxh"><span class="lbl">Your rating</span><span class="small">Only you see this</span></div>
  <div class="stars" role="group" aria-label="Stars">${[1,2,3,4,5].map(n=>`<button data-a="star" data-v="${n}" class="${v.stars>=n?'on':''}" aria-pressed="${v.stars===n}" aria-label="${n} star${n>1?'s':''}">${icon('star')}</button>`).join('')}</div>
  ${v.stars?`<div class="why">${REASONS.map(([k,l])=>`<button class="btn" data-a="why" data-v="${k}" aria-pressed="${v.reason===k}">${l}</button>`).join('')}</div>`:''}
  <button class="switch" role="switch" aria-checked="${v.reviewed}" data-a="reviewed">${v.reviewed?'Reviewed':'Not reviewed'}<span class="track"></span></button>
  ${arch?`<button class="btn" data-a="adm-restore" data-id="${id}">Restore for everyone</button>`:`<button class="btn danger" data-a="adm-archive" data-id="${id}">Archive this article</button>`}</div>`;
}

/* ---------- something new each time ---------- */
let todayId=null;
function pickNew(){
  const un=allTopics().filter(t=>!isDone(t));
  if(!un.length){todayId=null;return}
  let recent=(LS.get('recent')||[]).filter(id=>un.some(t=>t.id===id));
  let pool=un.filter(t=>!recent.includes(t.id));
  if(!pool.length){pool=un.length>1?un.filter(t=>t.id!==recent[recent.length-1]):un;recent=recent.slice(-1)}
  const read={};allTopics().forEach(t=>{if(isDone(t))read[t.category_id]=(read[t.category_id]||0)+1});
  const lastCat=(topicOf(recent[recent.length-1])||{}).category_id;
  const score=t=>(read[t.category_id]||0)+(t.category_id===lastCat?1.5:0)+Math.random();
  todayId=pool.map(t=>[score(t),t.id]).sort((a,b)=>a[0]-b[0])[0][1];
  recent.push(todayId);LS.set('recent',recent);
}

/* ---------- screens ---------- */
let route={name:'home'}, draft=LS.get('draft'), errs=[], confirmDel=null, installEvt=null, pushBusy=false, linkMsg='';
const can=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const pushOn=()=>can()&&LS.get('push')===true&&Notification.permission==='granted';
const isIOS=/iPhone|iPad/.test(navigator.userAgent), standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

function render(){
  const f={home,cat:catPage,saved:savedPage,admin:adminPage,signin:signInPage,create:()=>draft?editor():createPage(),settings:settingsPage}[route.name]||home;
  view.innerHTML=f();
  const tab=/^(cat|settings|admin|signin)$/.test(route.name)?'home':route.name;
  nav.innerHTML=[['home','Learn','book'],['saved','Saved','mark'],['create','Create','pen']].map(([id,l,i])=>`<button data-a="tab" data-to="${id}" ${tab===id?'aria-current="page"':''}>${icon(i)}${l}</button>`).join('');
}
// Redraw after background news, but never while someone is typing.
function refresh(){const a=document.activeElement;if(R||(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))return;if(todayId&&(!topicOf(todayId)||isDone(topicOf(todayId))))pickNew();render()}
function go(r){route=r;history.pushState({r},'');render();scrollTo(0,0)}

function home(){
  const top=`<header class="top"><div class="brand">Byte<b>wise</b></div><div class="row">${ADM?`<button class="icon-btn" data-a="admin" aria-label="Admin">${icon('shield')}</button>`:''}<button class="icon-btn" data-a="settings" aria-label="Settings">${icon('gear')}</button></div></header>`;
  if(!allTopics().length)return top+`<div class="empty">${loadErr?'Your topics couldn\u2019t load. Check your connection.<br><br><button class="btn" data-a="retry">Try again</button>':'Loading your topics…'}</div>`;
  let h=top;
  const t=todayId&&topicOf(todayId);
  if(t){const c=catOf(t);
    h+=`<section class="hero" style="${cvar(c)}">${pic(t,1080)}<div class="in"><span class="chip">${esc(c.name)}</span><h1>${esc(t.title)}</h1><p>${esc(t.hook)}</p><div class="row"><button class="btn go" data-a="read" data-id="${esc(t.id)}">Read · ${mins(t)} min</button><button class="btn alt" data-a="another">Another</button></div></div></section>`;
  }else h+=`<section class="note"><h2>You\u2019ve read everything</h2><p>New topics are added every week. Until then, open a category and turn on “Show completed” to read a favourite again.</p></section>`;
  if(!pushOn()&&!LS.get('noAsk')&&(can()||isIOS))h+=`<section class="note"><h2>One topic every morning</h2><p>${can()?'Get a notification at 7:00 am with something new to read.':'On iPhone, first add Bytewise to your Home Screen from the Share menu. Then open it from there to turn on the 7:00 am reminder.'}</p><div class="row">${can()?`<button class="btn main" data-a="push-on" ${pushBusy?'disabled':''}>${icon('bell')}${pushBusy?'Turning on…':'Turn on'}</button>`:''}<button class="btn" data-a="no-ask">Not now</button></div></section>`;
  h+=`<h2 class="h2">Categories</h2><div class="cats">`;
  for(const c of allCats()){const ts=allTopics().filter(x=>x.category_id===c.id);if(!ts.length)continue;const n=ts.filter(x=>!isDone(x)).length;
    h+=`<button class="cat" style="${cvar(c)}" data-a="cat" data-id="${esc(c.id)}"><span class="mark">${icon(c.icon)}</span><h3>${esc(c.name)}</h3><span class="n">${n?`${n} to read`:'All read'}</span></button>`}
  return h+`</div>`;
}
const card=(t,c)=>`<button class="tcard" data-a="read" data-id="${esc(t.id)}">${pic(t,720)}<span class="tx"><h3>${esc(t.title)}</h3><p>${esc(t.hook)}</p><span class="small">${mins(t)} min${t.mine?' · written by you':''}${adminOn(t)?' · '+(starText(rev(t.id).stars)||(rev(t.id).reviewed?'Reviewed':'Not reviewed')):''}</span></span></button>`;
function catPage(){
  const c=allCats().find(x=>x.id===route.id);if(!c){route={name:'home'};return home()}
  const ts=allTopics().filter(t=>t.category_id===c.id),un=ts.filter(t=>!isDone(t)),dn=ts.filter(isDone);
  let h=`<button class="back" data-a="back">${icon('back')}Learn</button><header class="head"><h1>${esc(c.name)}</h1>${c.blurb?`<p>${esc(c.blurb)}</p>`:''}</header>`;
  if(!un.length)h+=`<p class="empty">You\u2019ve read everything here. New topics are added every week.</p>`;
  h+=`<div class="tgrid" style="${cvar(c)}">${un.map(t=>card(t,c)).join('')}</div><button class="add" data-a="new" data-cat="${esc(c.id)}">${icon('plus')}Write your own topic</button>`;
  if(dn.length)h+=`<div class="sect" style="${cvar(c)}"><h2 class="h2">Completed</h2><button class="switch" role="switch" aria-checked="${S.showCompleted}" data-a="show-done">Show completed<span class="track"></span></button></div>${S.showCompleted?`<div class="tgrid" style="${cvar(c)}">${dn.map(t=>card(t,c)).join('')}</div>`:''}`;
  return h;
}
function savedPage(){
  let h=`<header class="head"><h1>Saved</h1><p>Cards you bookmarked while reading.</p></header>`;
  const L=S.saved.map(s=>({s,t:topicOf(s.t)})).filter(x=>x.t&&x.t.cards[x.s.i]).reverse();
  if(!L.length)return h+`<p class="empty">Tap the bookmark on any card to keep it here.</p>`;
  return h+`<div class="list">${L.map(({s,t})=>{const q=t.cards[s.i];return `<article class="saved" style="${cvar(catOf(t))}"><span class="cn">${esc(t.title)}</span>${q.h?`<h3>${esc(q.h)}</h3>`:''}<p>${esc(q.t)}</p><div class="row"><button class="btn" data-a="read" data-id="${esc(t.id)}" data-step="${s.i+1}">Open</button><button class="btn" data-a="share" data-id="${esc(t.id)}" data-i="${s.i}">Share</button><button class="btn" data-a="unsave" data-k="${esc(s.k)}">Remove</button></div></article>`}).join('')}</div>`;
}
function createPage(){
  let h=`<header class="head"><h1>Create</h1><p>Write a topic of your own. It joins the others in Learn.</p></header><button class="btn main" data-a="new">${icon('plus')}New topic</button>`;
  if(!S.customTopics.length)return h+`<p class="empty">You haven\u2019t written a topic yet. A title and one card are enough to start.</p>`;
  return h+`<div class="list">${S.customTopics.map(t=>`<div class="saved" style="${cvar(catOf(t))}"><span class="cn">${esc(catOf(t).name)}</span><h3>${esc(t.title)}</h3>${confirmDel===t.id?`<p>Delete this topic? This can\u2019t be undone.</p><div class="row"><button class="btn danger" data-a="del-yes" data-id="${esc(t.id)}">Delete</button><button class="btn" data-a="del-no">Keep it</button></div>`:`<div class="row"><button class="btn" data-a="read" data-id="${esc(t.id)}">Read</button><button class="btn" data-a="edit" data-id="${esc(t.id)}">Edit</button><button class="btn danger" data-a="del" data-id="${esc(t.id)}">Delete</button></div>`}</div>`).join('')}</div>`;
}
function settingsPage(){
  const th=LS.get('themeName')||'device';
  let push;
  if(!can())push=`<p>${isIOS&&!standalone?'On iPhone, add Bytewise to your Home Screen from the Share menu, then open it from there.':'This browser can\u2019t show notifications. Open Bytewise in Chrome.'}</p>`;
  else if(Notification.permission==='denied')push=`<p>Notifications are blocked for this site. Open your browser\u2019s site settings, allow notifications, then come back here.</p>`;
  else push=`<p>One unread topic every day at 7:00 am, your phone\u2019s time.</p><button class="switch" role="switch" aria-checked="${pushOn()}" data-a="${pushOn()?'push-off':'push-on'}" ${pushBusy?'disabled':''}>${pushBusy?'One moment…':pushOn()?'On':'Off'}<span class="track"></span></button>${pushOn()?'<button class="btn" data-a="push-test">Send a test now</button>':''}`;
  return `<button class="back" data-a="back">${icon('back')}Learn</button><header class="head"><h1>Settings</h1></header>
  <section class="note"><h2>Morning reminder</h2>${push}</section>
  <section class="note"><h2>Look</h2><div class="seg">${[['device','Device'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button data-a="theme" data-v="${k}" aria-pressed="${th===k}">${l}</button>`).join('')}</div></section>
  ${installEvt?`<section class="note"><h2>Install</h2><p>Put Bytewise on your home screen like any other app.</p><button class="btn main" data-a="install">Install Bytewise</button></section>`:''}
  <section class="note"><h2>Use on another device</h2><p>What you\u2019ve read and saved is stored online under a private code. Copy it here and paste it into Bytewise on the other device. Anyone with the code can see and change your list, so keep it to yourself.</p><button class="btn" data-a="copy-code">Copy my code</button><input id="code" class="selectable" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste a code from another device" aria-label="Code from another device"><button class="btn" data-a="use-code">Use this code</button>${linkMsg?`<p>${esc(linkMsg)}</p>`:''}</section>
  ${ADM?`<section class="note"><h2>Admin</h2><p>You\u2019re signed in as admin on this device.</p><div class="row"><button class="btn main" data-a="admin">Open admin</button><button class="btn" data-a="adm-out">Sign out</button></div></section>`:''}
  <p class="small">Photos from Unsplash.${ADM?'':' <button class="link" data-a="admin">Admin sign-in</button>'}</p>`;
}
function editor(){
  const d=draft,L=allCats();
  return `<button class="back" data-a="cancel">${icon('back')}Cancel</button><header class="head"><h1>${d.id?'Edit topic':'New topic'}</h1></header>
  <div class="field"><label for="f-cat">Category</label><select id="f-cat" data-f="category_id">${L.map(c=>`<option value="${esc(c.id)}" ${d.category_id===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}<option value="+" ${d.category_id==='+'?'selected':''}>New category…</option></select></div>
  ${d.category_id==='+'?`<div class="field"><label for="f-nc">Name of the new category</label><input id="f-nc" type="text" maxlength="60" data-f="newCat" value="${esc(d.newCat||'')}"></div>`:''}
  <div class="field"><label for="f-title">Title</label><input id="f-title" type="text" maxlength="80" data-f="title" value="${esc(d.title)}" placeholder="e.g. Choosing the right pump"></div>
  <div class="field"><label for="f-hook">Why read it?</label><input id="f-hook" type="text" maxlength="160" data-f="hook" value="${esc(d.hook)}" placeholder="One sentence that makes you want to open it"></div>
  <div class="field"><span class="lbl">Picture</span>${d.image?`<span style="${cvar({})};display:block;border-radius:16px;overflow:hidden"><span style="display:block;aspect-ratio:16/9;position:relative">${pic(d,720).replace('class="pic"','class="pic" style="position:absolute;inset:0"')}</span></span>`:''}<div class="row"><input class="vh" id="f-img" type="file" accept="image/*"><label class="btn" for="f-img">${d.image?'Change picture':'Choose picture'}</label>${d.image?'<button class="btn" data-a="no-img">Remove</button>':''}</div></div>
  ${d.cards.map((c,i)=>`<div class="box"><div class="boxh"><span class="lbl">Card ${i+1}</span>${d.cards.length>1?`<button class="btn" data-a="rm-card" data-i="${i}">Remove</button>`:''}</div><input id="c${i}h" type="text" maxlength="100" data-f="cards.${i}.h" value="${esc(c.h)}" placeholder="Heading" aria-label="Card ${i+1} heading"><textarea id="c${i}t" maxlength="1500" data-f="cards.${i}.t" placeholder="One idea in two or three sentences" aria-label="Card ${i+1} text">${esc(c.t)}</textarea></div>`).join('')}
  ${d.cards.length<10?`<button class="add" data-a="add-card">${icon('plus')}Add a card</button>`:''}
  <div class="field"><label for="f-try">Try it today (optional)</label><textarea id="f-try" maxlength="400" data-f="try_it" placeholder="One small action">${esc(d.try_it)}</textarea></div>
  ${errs.length?`<div class="err" id="errs" role="alert"><b>Before saving:</b><ul>${errs.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>`:''}
  <div class="row"><button class="btn main" data-a="save-topic">Save topic</button><button class="btn" data-a="cancel">Cancel</button></div>`;
}
function saveTopic(){
  const d=draft;errs=[];
  const cards=d.cards.map(c=>({h:c.h.trim(),t:c.t.trim()})).filter(c=>c.h||c.t);
  if(d.category_id==='+'&&!(d.newCat||'').trim())errs.push('Name the new category.');
  if(!d.title.trim())errs.push('Add a title.');
  if(!cards.length)errs.push('Write at least one card.');
  if(errs.length){render();$('errs').scrollIntoView({block:'center'});return}
  const before=JSON.stringify(S),at=Date.now();let cid=d.category_id;
  if(cid==='+'){cid=uid();S.customCats.push({id:cid,name:d.newCat.trim(),at})}
  const t={id:d.id||uid(),category_id:cid,title:d.title.trim(),hook:d.hook.trim(),motif:'book',cards,try_it:d.try_it.trim(),image:d.image||'',at};
  const i=S.customTopics.findIndex(x=>x.id===t.id);if(i<0)S.customTopics.push(t);else S.customTopics[i]=t;
  if(JSON.stringify(S).length>2800000||!save()){S=JSON.parse(before);LS.set('state',S);errs=['There\u2019s no room left for this picture. Remove a picture from this or another topic, then save again.'];render();$('errs').scrollIntoView({block:'center'});return}
  draft=null;LS.set('draft',null);render();scrollTo(0,0);toast('Topic saved');
}

/* ---------- reading ---------- */
let R=null; // {id, step, dir, justDone}
function openReader(id,step=0,replace=false){
  if(!topicOf(id)){toast('That topic isn\u2019t available any more.');return}
  R={id,step,dir:1};history[replace?'replaceState':'pushState']({r:route,t:id},'');drawReader();
}
function closeReader(){history.back()}
function steps(t){return 1+t.cards.length+(t.try_it?1:0)} // cover, cards, action; then the end screen
function drawReader(){
  const t=topicOf(R.id);if(!t){R=null;reader.hidden=true;document.body.classList.remove('locked');render();return}
  const c=catOf(t),n=steps(t),s=R.step,side=R.dir<0?' l':R.dir?'':' still',at=R.dir?0:($('stage')||{}).scrollTop||0;
  reader.hidden=false;document.body.classList.add('locked');reader.style.cssText=cvar(c);
  const isCard=s>=1&&s<=t.cards.length,k=t.id+':'+(s-1);
  let body,bot='';
  if(s===0){const p=t.photo;
    body=`<section class="hero cover">${pic(t,1080)}${p&&p.by?`<a class="credit" href="${esc(/^https:\/\/unsplash\.com\//.test(p.page)?p.page:'https://unsplash.com')}?utm_source=bytewise&utm_medium=referral" target="_blank" rel="noopener">Photo: ${esc(p.by)} / Unsplash</a>`:''}<div class="in"><span class="chip">${esc(c.name)}</span><h1>${esc(t.title)}</h1><p>${esc(t.hook)}</p></div></section>`;
    bot=`<button class="btn go" data-a="next">Start · ${mins(t)} min</button>`;
  }else if(isCard){const q=t.cards[s-1];
    body=`<article class="card${side}">${q.h?`<h2>${esc(q.h)}</h2>`:''}<p class="body">${esc(q.t)}</p></article>`;
    bot=`<button class="btn" data-a="prev">Back</button><button class="btn go" data-a="next">${s===n-1?'Finish':'Next'}</button>`;
  }else if(s<n){
    body=`<article class="card try${side}"><span class="k">${icon('spark')}Try it today</span><p class="body">${esc(t.try_it)}</p></article>`;
    bot=`<button class="btn" data-a="prev">Back</button><button class="btn go" data-a="next">Finish</button>`;
  }else{const v=S.votes[t.id],more=allTopics().some(x=>!isDone(x)),next=route.name==='admin'&&notReviewed().some(x=>x.id!==t.id),shut=isArchived(t.id);
    body=`<article class="card${side}"><span class="badge">${icon('check')}</span><h2>Done</h2>${adminOn(t)?adminPanel(t)+(next?`<button class="btn c" data-a="adm-next">Next not reviewed</button>`:''):`<div class="col"><span class="small">Your answer decides what gets added next.</span><div class="vote"><button class="btn" data-a="vote" data-v="1" aria-pressed="${v===1}">More like this</button><button class="btn" data-a="vote" data-v="-1" aria-pressed="${v===-1}">Not for me</button></div></div>`}<div class="col">${more&&!(next&&adminOn(t))?`<button class="btn c" data-a="read-next">Read another</button>`:''}${shut?'':`<button class="btn" data-a="share" data-id="${esc(t.id)}">${icon('share')}Share this topic</button>`}<button class="btn" data-a="close">That\u2019s enough for now</button><button class="btn" data-a="unread">Keep as unread</button></div>${t.source?`<p class="src"><b>Where this comes from:</b> ${esc(t.source)}</p>`:''}</article>`;
  }
  const saved=S.saved.some(x=>x.k===k);
  rin.innerHTML=`<div class="rtop"><button class="icon-btn" data-a="close" aria-label="Close">${icon('close')}</button><div class="segs" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i<=s?'on':''}"></i>`).join('')}</div>${adminOn(t)?`<button class="icon-btn" data-a="panel" aria-expanded="${!!R.panel}" aria-label="Admin tools">${icon('shield')}</button>`:''}${isCard?`<button class="icon-btn" data-a="bookmark" aria-pressed="${saved}" aria-label="${saved?'Remove bookmark':'Bookmark this card'}">${icon('mark')}</button>`:''}${isArchived(t.id)?'':`<button class="icon-btn" data-a="share" data-id="${esc(t.id)}" ${isCard?`data-i="${s-1}"`:''} aria-label="${isCard?'Share this card':'Share this topic'}">${icon('share')}</button>`}</div><div class="stage" id="stage">${body}</div><div class="rbot">${bot}</div>${R.panel&&adminOn(t)?`<button class="shade" data-a="panel" aria-label="Close admin tools"></button><div class="sheet" role="dialog" aria-label="Admin tools"><h2 class="h2">${esc(t.title)}</h2>${adminPanel(t)}<button class="btn" data-a="panel">Close</button></div>`:''}`;
  if(at)$('stage').scrollTop=at;
}
function step(d){
  if(!R)return;const t=topicOf(R.id),n=steps(t);
  if(d>0&&R.step>=n||d<0&&(R.step===0||R.step>=n))return;
  R.step+=d;R.dir=d;R.panel=false;
  // Reaching the last page counts as read, even if you close it there.
  if(d>0&&R.step>=n-1&&!isDone(t)){S.done[t.id]=Date.now();save()}
  drawReader();
}
let tx=null,ty=0;
reader.addEventListener('touchstart',e=>{tx=e.touches.length===1?e.touches[0].clientX:null;ty=e.touches[0].clientY},{passive:true});
reader.addEventListener('touchend',e=>{if(tx===null)return;const x=e.changedTouches[0].clientX-tx,y=e.changedTouches[0].clientY-ty;tx=null;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.4)step(x<0?1:-1)},{passive:true});
addEventListener('keydown',e=>{if(!R)return;if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);if(e.key==='Escape')closeReader()});
addEventListener('popstate',e=>{
  const s=e.state||{};route=s.r||{name:'home'};
  if(s.t&&topicOf(s.t)){R={id:s.t,step:0,dir:1};drawReader();return}
  if(R){R=null;reader.hidden=true;document.body.classList.remove('locked')}
  if(todayId&&topicOf(todayId)&&isDone(topicOf(todayId)))pickNew();
  render();
});

/* ---------- sharing ---------- */
// Shares a topic, or one card of it (i), with a link that opens the topic.
// Topics you wrote yourself exist only on your devices, so they go out as full text instead of a link.
async function share(id,i){
  const t=topicOf(id);if(!t)return;
  const q=i===undefined?null:t.cards[+i], one=c=>[c.h,c.t].filter(Boolean).join('\n'), home=location.origin+location.pathname;
  const url=t.mine?'':home+'?t='+encodeURIComponent(t.id);
  const text=q?`${one(q)}\n\nFrom \u201c${t.title}\u201d on Bytewise`
    :t.mine?[t.title,t.hook,...t.cards.map(one),t.try_it&&'Try it today: '+t.try_it].filter(Boolean).join('\n\n')
    :[t.title,t.hook].filter(Boolean).join('\n');
  if(navigator.share){
    try{await navigator.share(url?{title:t.title,text,url}:{title:t.title,text});return}
    catch(e){if(e.name==='AbortError')return}
  }
  try{await navigator.clipboard.writeText(text+(url?'\n'+url:''));toast('Copied. Paste it into any chat.')}
  catch(e){toast('Sharing isn\u2019t available in this browser.')}
}

/* ---------- reminders ---------- */
const b64=s=>Uint8Array.from(atob((s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function register(sub){
  const j=sub.toJSON();
  await call('/rest/v1/rpc/bw_push_on',{p_key:KEY,p_endpoint:sub.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Riyadh'});
}
async function enablePush(){
  if(pushBusy)return;pushBusy=true;render();
  try{
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){toast(perm==='denied'?'Notifications are blocked. Allow them in your browser\u2019s site settings.':'The reminder is still off.');return}
    await navigator.serviceWorker.register('sw.js');
    const reg=await navigator.serviceWorker.ready,{key}=await call('/functions/v1/bytewise-push',{action:'vapid'});
    const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(key)});
    await register(sub);LS.set('push',true);
    const ok=await testPush(sub).catch(()=>false);
    toast(ok?'Reminder on. You should see a test notification now.':'Reminder on for 7:00 am.');
  }catch(e){toast('The reminder couldn\u2019t be turned on. Check your connection and try again.')}
  finally{pushBusy=false;render()}
}
const testPush=async sub=>(await call('/functions/v1/bytewise-push',{action:'test',key:KEY,endpoint:sub.endpoint})).ok;
const currentSub=async()=>(await navigator.serviceWorker.ready).pushManager.getSubscription();
async function disablePush(){
  pushBusy=true;render();
  try{const sub=await currentSub();if(sub){await call('/rest/v1/rpc/bw_push_off',{p_key:KEY,p_endpoint:sub.endpoint});await sub.unsubscribe()}LS.set('push',false);LS.set('noAsk',true);toast('Reminder off')}
  catch(e){toast('Couldn\u2019t turn it off. Check your connection and try again.')}
  finally{pushBusy=false;render()}
}

/* ---------- taps ---------- */
let toastT=0;function toast(m){const e=$('toast');e.textContent=m;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,3600)}
const newDraft=cat=>({id:null,category_id:cat||(allCats()[0]||{id:'+'}).id,title:'',hook:'',motif:'book',image:'',cards:[{h:'',t:''}],try_it:''});
const keepDraft=()=>LS.set('draft',draft);
const A={
  tab:d=>{confirmDel=null;if(route.name!==d.to)go({name:d.to});else scrollTo(0,0)},
  settings:()=>go({name:'settings'}),cat:d=>go({name:'cat',id:d.id}),back:()=>history.back(),
  another:()=>{pickNew();render()},
  retry:async()=>{await start(true)},
  read:d=>openReader(d.id,+d.step||0),close:closeReader,next:()=>step(1),prev:()=>step(-1),
  'read-next':()=>{pickNew();if(todayId)openReader(todayId,0,true);else closeReader()},
  unread:()=>{delete S.done[R.id];save();toast('Kept as unread');closeReader()},
  vote:d=>{const v=+d.v;if(S.votes[R.id]===v)delete S.votes[R.id];else S.votes[R.id]=v;save();R.dir=0;drawReader()},
  bookmark:()=>{const i=R.step-1,k=R.id+':'+i,j=S.saved.findIndex(x=>x.k===k);if(j<0)S.saved.push({k,t:R.id,i,at:Date.now()});else S.saved.splice(j,1);save();toast(j<0?'Saved':'Removed from saved');const b=rin.querySelector('[data-a="bookmark"]');b.setAttribute('aria-pressed',j<0);b.setAttribute('aria-label',j<0?'Remove bookmark':'Bookmark this card')},
  admin:()=>{admErr='';admDel=null;go({name:ADM?'admin':'signin'})},
  'adm-mode':()=>{admSetup=!admSetup;admErr='';render()},
  'show-pass':(d,b)=>{const i=$('a-pass'),on=i.type==='password';i.type=on?'text':'password';b.setAttribute('aria-checked',on)},
  'adm-retry':async()=>{await loadAdmin();render()},
  'adm-out':async()=>{const t=ADM;signedOut('Signed out');try{await call('/rest/v1/rpc/bw_admin_logout',{p_token:t})}catch(e){}},
  'adm-tab':d=>{admTab=d.v;admDel=null;render()},
  'adm-archive':d=>setLive(d.id,false),'adm-restore':d=>setLive(d.id,true),
  'adm-del':d=>{admDel=d.id;render()},'adm-del-no':()=>{admDel=null;render()},
  'adm-del-yes':async d=>{if(admBusy)return;admBusy=true;try{if(await admAct(d.id,'delete')){AD.archived=AD.archived.filter(t=>t.id!==d.id);delete AD.reviews[d.id];admDel=null;render();toast('Deleted')}}finally{admBusy=false}},
  'adm-next':()=>{const L=notReviewed().filter(t=>t.id!==R.id),n=L.find(t=>!admCat||t.category_id===admCat)||L[0];if(n)openReader(n.id,0,true);else closeReader()},
  panel:()=>{R.panel=!R.panel;R.dir=0;drawReader()},
  star:d=>{const v=rev(R.id),n=+d.v===v.stars?null:+d.v;R.dir=0;rate(R.id,n,n?v.reason:null)},
  why:d=>{const v=rev(R.id);R.dir=0;rate(R.id,v.stars,v.reason===d.v?null:d.v)},
  reviewed:()=>{const on=!rev(R.id).reviewed;R.dir=0;note(R.id,{reviewed:on},'reviewed',{on})},
  share:d=>share(d.id,d.i),
  unsave:d=>{S.saved=S.saved.filter(x=>x.k!==d.k);save();render()},
  'show-done':()=>{S.showCompleted=!S.showCompleted;save();render()},
  new:d=>{draft=newDraft(d.cat);errs=[];keepDraft();go({name:'create'})},
  edit:d=>{const t=S.customTopics.find(x=>x.id===d.id);draft=JSON.parse(JSON.stringify(t));errs=[];keepDraft();render();scrollTo(0,0)},
  cancel:()=>{draft=null;errs=[];keepDraft();render();scrollTo(0,0)},
  'add-card':()=>{draft.cards.push({h:'',t:''});keepDraft();render();$('c'+(draft.cards.length-1)+'h').focus()},
  'rm-card':d=>{draft.cards.splice(+d.i,1);keepDraft();render()},
  'no-img':()=>{draft.image='';keepDraft();render()},'save-topic':saveTopic,
  del:d=>{confirmDel=d.id;render()},'del-no':()=>{confirmDel=null;render()},
  'del-yes':d=>{S.customTopics=S.customTopics.filter(t=>t.id!==d.id);S.saved=S.saved.filter(x=>x.t!==d.id);S.customCats=S.customCats.filter(c=>S.customTopics.some(t=>t.category_id===c.id));confirmDel=null;save();if(todayId===d.id)pickNew();render()},
  'push-on':enablePush,'push-off':disablePush,'no-ask':()=>{LS.set('noAsk',true);render();toast('You can turn it on later in Settings')},
  'push-test':async()=>{try{const s=await currentSub();toast(s&&await testPush(s)?'Sent. Check your notifications.':'Couldn\u2019t send. Turn the reminder off and on again.')}catch(e){toast('Couldn\u2019t send. Turn the reminder off and on again.')}},
  theme:d=>{LS.set('themeName',d.v);try{if(d.v==='device')localStorage.removeItem('bw.theme');else localStorage.setItem('bw.theme',d.v)}catch(e){}if(d.v==='device')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=d.v;tint();render()},
  install:async()=>{const e=installEvt;installEvt=null;e.prompt();await e.userChoice.catch(()=>{});render()},
  'copy-code':async()=>{await sync();try{await navigator.clipboard.writeText(KEY);linkMsg='Copied. Paste it on the other device.'}catch(e){linkMsg='Your code: '+KEY}render()},
  'use-code':async()=>{const v=$('code').value.trim();if(!/^bw_[0-9a-f]{48}$/.test(v)){linkMsg='That isn\u2019t a Bytewise code. Copy it again from the other device.';return render()}
    if(v===KEY){linkMsg='This device already uses that code.';return render()}
    try{const s=await call('/rest/v1/rpc/bw_load',{p_key:v});if(!s){linkMsg='No list found for that code. On the other device, tap “Copy my code” again.';return render()}
      await syncing;KEY=v;LS.set('key',v);merge(s,0);LS.set('syncAt',0);save();if(pushOn()){const sub=await currentSub();if(sub)await register(sub)}linkMsg='Done. Both devices now share one list.';pickNew()}
    catch(e){linkMsg='Couldn\u2019t reach the server. Try again.'}render()},
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&A[b.dataset.a])A[b.dataset.a](b.dataset,b)});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='a-form')signIn()});
document.addEventListener('change',e=>{if(e.target.id==='a-cat'){admCat=e.target.value;e.target.blur();render()}});
document.addEventListener('input',e=>{const f=e.target.dataset.f;if(!f||!draft)return;const p=f.split('.');let o=draft;while(p.length>1)o=o[p.shift()];o[p[0]]=e.target.value;keepDraft();if(f==='category_id')render()});
document.addEventListener('change',e=>{
  if(e.target.id!=='f-img'||!draft)return;const file=e.target.files[0];if(!file)return;
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const k=Math.min(1,800/im.width,800/im.height),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);draft.image=c.toDataURL('image/jpeg',.72);keepDraft();render()};
  im.onerror=()=>{URL.revokeObjectURL(u);toast('That picture couldn\u2019t be opened. Try another one.')};im.src=u;
});

/* ---------- mobile feel ---------- */
['gesturestart','gesturechange','gestureend'].forEach(v=>document.addEventListener(v,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
const dark=matchMedia('(prefers-color-scheme:dark)');
function tint(){document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()}
dark.addEventListener('change',tint);tint();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(route.name==='settings')render()});
addEventListener('online',()=>{if(dirty)sync()});
let hiddenAt=0;
document.addEventListener('visibilitychange',async()=>{
  if(document.hidden){hiddenAt=Date.now();if(dirty)sync();return}
  if(Date.now()-hiddenAt<5*60e3)return;
  // Coming back after a while counts as opening the app: show something new.
  await Promise.all([loadTopics(),sync(),loadAdmin()]);if(!R&&route.name==='home'){pickNew();render()}
});

/* ---------- start ---------- */
if('serviceWorker'in navigator){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('message',async e=>{const id=e.data&&e.data.open;if(!id)return;if(!topicOf(id))await loadTopics();if(topicOf(id))openReader(id,0,!!R)});
}
async function start(again){
  const want=again?null:new URLSearchParams(location.search).get('t');
  if(!again)history.replaceState({r:route},'',location.pathname);
  if(topics.length&&!again){if(want&&topicOf(want)){pickNew();render();openReader(want)}else if(!want){pickNew();render()}}
  const had=topics.length>0;
  await Promise.all([loadTopics(),sync(),loadAdmin()]);
  if(!had||again||!todayId||!topicOf(todayId)||isDone(topicOf(todayId)))pickNew();
  if(!R){render();if(want&&topicOf(want))openReader(want)}
  if(pushOn())try{const s=await currentSub();if(s)await register(s);else{LS.set('push',false);refresh()}}catch(e){}
}
start();
