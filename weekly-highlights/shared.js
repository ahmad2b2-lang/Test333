'use strict';
/* Weekly Highlights — shared by the app (index.html) and the development page (dev.html).
   DEVELOPMENT STAGE: data lives in Supabase through the "weekly-highlights" server function.
   When moving to SharePoint, replace only the Store block below with SharePoint list calls;
   the screens call Store and nothing else. */

const API = 'https://bhfgwlkzkbwcwyoypwhy.supabase.co/functions/v1/weekly-highlights';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = {
  get:(k,d=null)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch{return d}},
  set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},
  del:k=>{try{localStorage.removeItem(k)}catch{}}
};

// Block pinch zoom (iPhone ignores user-scalable=no)
['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});

/* ---------- week (weeks start on Sunday) ---------- */
const pad2 = n => String(n).padStart(2,'0');
const ymd = d => d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
function weekStart(offset){
  const d = new Date(); d.setHours(12,0,0,0);
  d.setDate(d.getDate() - d.getDay() + 7*(offset||0));
  return ymd(d);
}
const weekOffset = () => LS.get('wh_week_offset', 0);
const currentWeek = () => weekStart(weekOffset());
function weekLabel(w){
  const d = new Date(w+'T12:00:00'), e = new Date(d); e.setDate(e.getDate()+6);
  const o = {day:'numeric',month:'short'};
  return d.toLocaleDateString('en-GB',o)+' – '+e.toLocaleDateString('en-GB',{...o,year:'numeric'});
}

/* ---------- role (development: chosen here; later: from the signed-in SharePoint user) ---------- */
const ROLES = {
  contributor:{label:'Contributor',icon:'✍️',desc:'Writes highlights for the week'},
  secretary:{label:'Secretary',icon:'🗂️',desc:'Collects the week and runs the AI review'},
  approver:{label:'Approver',icon:'✅',desc:'Picks the final highlights'},
  it:{label:'IT Admin',icon:'⚙️',desc:'Everything, plus Settings'}
};
const role = () => { const r = LS.get('wh_role','it'); return ROLES[r] ? r : 'it'; };

/* ---------- server calls ---------- */
let TOKEN = LS.get('wh_token');
async function api(action, data={}, quiet){
  try{
    const r = await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action,token:TOKEN,role:role(),...data})});
    const j = await r.json().catch(()=>({ok:false,error:'server'}));
    if(j.error==='auth'){TOKEN=null;LS.del('wh_token');showPin();}
    else if(!j.ok && !quiet) toast(errText(j.error));
    return j;
  }catch(e){ if(!quiet) toast("Can't reach the server. Check your internet."); return {ok:false,error:'offline'}; }
}
function errText(e){
  return ({week_locked:'This week was sent to the AI, so entries are locked. Ask the secretary to reopen it.',
    what_required:'"What happened" is required.',ai_limit:'Daily AI limit reached. Try again tomorrow.',
    ai_key:'The AI key is missing on the server.',ai_down:'The AI did not answer. Try again in a moment.',
    no_entries:'No entries this week yet.',empty:'Paste the AI reply first.',name_required:'Name is required.',
    wrong_pin:'Wrong PIN.',server:'Server error. Try again.'})[e] || ('Something went wrong ('+e+').');
}

/* ===== Store: every load and save goes through here ===== */
const Store = {
  boot:            week => api('boot',{week}),
  saveHighlight:   (week,h) => api('save_highlight',{week,h}),
  deleteHighlight: id => api('delete_highlight',{id}),
  coach:           h => api('coach',{h},true),
  exportText:      (week,opts={}) => api('export_text',{week,...opts}),
  setWeekStatus:   (week,status) => api('week_status',{week,status}),
  pasteReply:      (week,reply) => api('paste_reply',{week,reply}),
  saveReview:      (id,patch) => api('save_review',{id,...patch}),
  savePerson:      p => api('save_person',{p}),
  saveProject:     p => api('save_project',{p}),
  saveCriteria:    (criteria,reset) => api('save_criteria',{criteria,reset}),
  changePin:       (old_pin,new_pin) => api('change_pin',{old_pin,new_pin}),
  // development page only
  devSamples:      week => api('dev_samples',{week}),
  devClear:        lists => api('dev_clear',{lists}),
  devLog:          () => api('dev_log'),
  devSimulate:     week => api('dev_simulate',{week}),
};

/* ---------- toast & dialogs (no alert/confirm) ---------- */
let toastT;
function toast(msg, ms=3200){
  $('toast')?.remove(); clearTimeout(toastT);
  const t=document.createElement('div'); t.id='toast'; t.textContent=msg;
  document.body.appendChild(t); toastT=setTimeout(()=>t.remove(),ms);
}
function closeDlg(){ $('dlg')?.remove(); }
function dialog(html, onMount){
  closeDlg();
  const d=document.createElement('div'); d.id='dlg';
  d.innerHTML='<div class="box">'+html+'</div>';
  d.addEventListener('click',e=>{ if(e.target===d) closeDlg(); });
  document.body.appendChild(d); onMount && onMount(d);
  return d;
}
function confirmDlg(title, text, okLabel, danger){
  return new Promise(res=>{
    dialog('<h2>'+esc(title)+'</h2><p class="hint">'+esc(text)+'</p><div class="btns"><button class="btn ghost" id="dNo">Cancel</button><button class="btn '+(danger?'danger':'')+'" id="dYes">'+esc(okLabel)+'</button></div>',
      d=>{ $('dNo').onclick=()=>{closeDlg();res(false)}; $('dYes').onclick=()=>{closeDlg();res(true)}; });
  });
}

/* ---------- copy to clipboard (with a fallback box) ---------- */
async function copyText(text, what){
  try{ await navigator.clipboard.writeText(text); toast((what||'Text')+' copied'); return true; }
  catch{
    const ta=document.createElement('textarea'); ta.value=text; ta.setAttribute('readonly','');
    ta.style.cssText='position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0,text.length);
    let ok=false; try{ ok=document.execCommand('copy'); }catch{}
    ta.remove();
    if(ok){ toast((what||'Text')+' copied'); return true; }
    dialog('<h2>Copy this text</h2><p class="hint">Your browser blocked automatic copying. Select all and copy.</p><textarea class="field" style="min-height:260px" readonly>'+esc(text)+'</textarea><div class="btns"><button class="btn block" onclick="closeDlg()">Done</button></div>');
    return false;
  }
}

/* ---------- PIN ---------- */
let pinBuf='', pinMode='login', pinFirst='', onUnlock=null;
async function showPin(){
  if(!$('pin')){
    const p=document.createElement('div'); p.id='pin';
    p.innerHTML='<h1>Weekly Highlights</h1><p id="pinTxt">Enter your PIN</p><div class="dots4"><i></i><i></i><i></i><i></i></div>'+
      '<div class="pad">'+[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k=>k===''?'<span></span>':'<button data-k="'+k+'">'+k+'</button>').join('')+'</div><div class="msg" id="pinMsg"></div>';
    document.body.appendChild(p);
    p.querySelectorAll('.pad button').forEach(b=>b.onclick=()=>pinKey(b.dataset.k));
  }
  pinBuf=''; drawPin();
  const s=await api('status',{},true);
  pinMode = s.ok && !s.has_pin ? 'create' : 'login';
  $('pinTxt').textContent = pinMode==='create' ? 'Create a 4-digit PIN for this app' : 'Enter your PIN';
}
function drawPin(){ document.querySelectorAll('#pin .dots4 i').forEach((d,i)=>d.classList.toggle('f',i<pinBuf.length)); }
async function pinKey(k){
  if(k==='⌫'){ pinBuf=pinBuf.slice(0,-1); drawPin(); return; }
  if(pinBuf.length>=4) return;
  pinBuf+=k; drawPin(); $('pinMsg').textContent='';
  if(pinBuf.length<4) return;
  const pin=pinBuf;
  if(pinMode==='create'){
    if(!pinFirst){ pinFirst=pin; pinBuf=''; drawPin(); $('pinTxt').textContent='Enter the same PIN again'; return; }
    if(pin!==pinFirst){ pinFirst=''; pinBuf=''; drawPin(); $('pinTxt').textContent='Create a 4-digit PIN for this app'; $('pinMsg').textContent="PINs didn't match. Try again."; return; }
    const r=await api('set_pin',{pin},true); pinFirst='';
    if(r.ok) return unlocked(r.token);
    pinBuf=''; drawPin(); $('pinMsg').textContent='Could not set the PIN.'; return;
  }
  const r=await api('login',{pin},true);
  if(r.ok) return unlocked(r.token);
  pinBuf=''; drawPin();
  $('pinMsg').textContent = r.error==='locked' ? 'Too many tries. Locked for 15 minutes.' : r.error==='offline' ? "Can't reach the server." : 'Wrong PIN';
}
function unlocked(token){ TOKEN=token; LS.set('wh_token',token); $('pin')?.remove(); onUnlock && onUnlock(); }
function startApp(fn){ onUnlock=fn; if(TOKEN) fn(); else showPin(); }
