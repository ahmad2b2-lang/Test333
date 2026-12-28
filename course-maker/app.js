'use strict';
/* Course Maker - teachers photograph learning material, pick a style, and the AI builds a course. */
const SB_URL='https://bhfgwlkzkbwcwyoypwhy.supabase.co', SB_KEY='sb_publishable_9YylflVQca-62NHsBKSTeA_GY896nj3', SB_FN=SB_URL+'/functions/v1/';
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{storageKey:'coursemaker-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const $=s=>document.querySelector(s), app=$('#app'), layer=$('#layer');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k,d){try{return localStorage.getItem(k)||d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

/* ---------- mobile feel ---------- */
['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(!e.target.closest('input,textarea'))e.preventDefault()});

/* ---------- language + theme ---------- */
let LANG=ls.get('cm-lang',(navigator.language||'en').toLowerCase().startsWith('ar')?'ar':'en');
let THEME=ls.get('cm-theme','auto');
function applyLook(){const r=document.documentElement;r.lang=LANG;r.dir=LANG==='ar'?'rtl':'ltr';if(THEME==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',THEME)}
const D={en:{
tag:'Make a course from your notes',yourname:'Your name',password:'Password',login:'Log in',create:'Create account',newhere:'New here? Create an account',have:'Have an account? Log in',
badname:'Use 3 to 30 letters, without @.',badpw:'The password needs 6 or more characters.',taken:'That name is taken. Try another.',wrong:'Wrong name or password.',noconn:'No connection. Check the internet.',wait:'One moment…',
courses:'Courses',settings:'Settings',mycourses:'My Courses',nocourses:'No courses yet',nocoursesd:"Let's make your first one.\nWe will guide you step by step.",firstc:'＋ Make my first course',newc:'＋ New course',
w1:'Add your lesson',w1d:'Show us what to teach',cam:'Take a photo',gal:'Choose from phone',photos:'Photos added',isall:'Is this everything?',next:'Next',nophoto:'Add at least one photo',maxp:'You can add up to 8 photos',
w3:'How should it feel?',w3d:'Swipe to see each one',w4:'Pick a look',w4d:'Swipe to see each one',pick:'✓ Pick this one',swipe:'‹  swipe  ›',
w5:'Name it',lang:'Language',mk:'✨ Make my course',coursename:'Course name',nameph:'The AI names it if empty',
building:'Making your course…',about:'About 1 minute',b1:'Reading your photos',b2:'Finding the main ideas',b3:'Writing lessons',b4:'Adding questions',
ready:'Your course is ready!',start:'Start learning',fixit:'Check and fix the lessons',lessons:'lessons',
e_limit:'You made many courses today. Please try again tomorrow.',e_unreadable:'We could not read the photos. Try clearer photos.',e_busy:'The AI is busy. Please try again in a minute.',e_api:'Something went wrong. Please try again.',e_signin:'Please log in again.',tryagain:'Try again',
story:'Story',storyd:'A journey to follow',flash:'Flash Cards',flashd:'Quick memory practice',steps:'Step by Step',stepsd:'Lessons and quizzes',
winding:'Winding Path',windingd:'Follow the path, stop by stop',space:'Space Journey',spaced:'Travel from planet to planet',metro:'Metro Line',metrod:'Each lesson is a station',mountain:'Mountain Climb',mountaind:'Climb camp by camp to the top',mind:'Mind Map',mindd:'All the ideas around one topic',planet:'3D Planet',planetd:'Explore the places of a planet',
flip:'Flip Cards',flipd:'Tap to flip, then say if you know it',swipek:'Swipe Cards',swiped:'Swipe right if you know it',smart:'Smart Review',smartd:'Missed cards come back sooner',match:'Match Game',matchd:'Match each word with its meaning',
list:'Chapter List',listd:'Simple and clear',path:'Learning Path',pathd:'A line of steps',
stop:'Stop',locked:'Finish the one before first',cont:'Continue',again:'Try again',correct:'Correct! 🎉',notq:'Not quite',complete:'Course complete! 🎉',chdone:'Chapter complete! 🎉',
tap:'👆 Tap to flip',gotit:'✓ Got it',notyet:'✗ Again',cardof:'Card',of:'of',alldone:'All done!',studyagain:'Study again',known:'You know',cards:'cards',
box1:'New',box2:'Learning',box3:'Almost',box4:'Known',tries:'Tries',pairs:'pairs matched',playagain:'Next round',
chapter:'Chapter',lesson:'Lesson',quiz:'Quiz',back:'Back',finish:'Finish',startquiz:'Start the quiz',prevp:'Previous',aib:'Ask the AI',exm:'Example',tip:'Remember',qtime:'Test yourself',fl_go:"Let's go",fl_revt:'Review',fl_revh:'Quick review',fl_revd:'Three questions from your earlier lessons. Remembering gets stronger with a little spacing.',fl_revok:'Review complete',fl_revp:'Each time you recall something, it stays with you longer.',fl_look:'Have another look.',fl_goal:'In a few minutes you will be able to:',fl_idea:'The idea',fl_cmp:'Compare',fl_weak:'Hard to answer',fl_good:'Easy to answer',fl_turn:'Your turn',fl_think:'Think of your answer first. Then tap to compare.',fl_sample:'Show a sample answer',fl_have:'I have my answer',fl_check:'Quick check',fl_ok:'Correct',fl_no:'Not quite',fl_why:'Why',fl_mis:'Mission for today',fl_try:"I'll try it today",fl_rcp:'Lesson complete',fl_rem:'Remember',fl_fin:'Finish lesson',fl_close:'Close',fl_next:'Next',score:'Score',nextch:'Next chapter',review:'Back to chapters',locked2:'Locked',qof:'Question',youarehere:'YOU ARE HERE',
edit:'Fix the lessons',editd:'Tap ✏️ to change one',aiask:'Ask the AI to fix something',aiph:'e.g. Make lesson 2 easier',aigo:'Ask',aiok:'Done! Check the lessons.',save:'Save',saved:'Saved',del:'Delete',cancel:'Cancel',delq:'Delete this?',delcourse:'Delete this course',delcq:'Delete the whole course?',coursetitle:'Course title',front:'Front',backs:'Back',ltitle:'Title',ltext:'Lesson text',lkey:'Remember',
setname:'Name',lang2:'Language',colors:'Colors',auto:'Auto',light:'Light',dark:'Dark',logout:'Log out',
},ar:{
tag:'اصنع دورة من ملاحظاتك',yourname:'اسمك',password:'كلمة المرور',login:'دخول',create:'إنشاء حساب',newhere:'جديد هنا؟ أنشئ حسابًا',have:'عندك حساب؟ ادخل',
badname:'الاسم من ٣ إلى ٣٠ حرفًا بدون @.',badpw:'كلمة المرور ٦ أحرف أو أكثر.',taken:'هذا الاسم مستخدم. جرّب غيره.',wrong:'الاسم أو كلمة المرور غير صحيحة.',noconn:'لا يوجد اتصال. تحقق من الإنترنت.',wait:'لحظة…',
courses:'الدورات',settings:'الإعدادات',mycourses:'دوراتي',nocourses:'لا توجد دورات بعد',nocoursesd:'لنصنع أول دورة.\nسنرشدك خطوة بخطوة.',firstc:'＋ اصنع أول دورة',newc:'＋ دورة جديدة',
w1:'أضف درسك',w1d:'أرنا ما تريد تدريسه',cam:'التقط صورة',gal:'اختر من الهاتف',photos:'الصور المضافة',isall:'هل هذا كل شيء؟',next:'التالي',nophoto:'أضف صورة واحدة على الأقل',maxp:'يمكنك إضافة ٨ صور كحد أقصى',
w3:'كيف تريدها؟',w3d:'اسحب لترى كل نوع',w4:'اختر الشكل',w4d:'اسحب لترى كل شكل',pick:'✓ اختر هذا',swipe:'‹  اسحب  ›',
w5:'سمّها',lang:'اللغة',mk:'✨ اصنع دورتي',coursename:'اسم الدورة',nameph:'اتركه فارغًا ليختار الذكاء الاصطناعي اسمًا',
building:'جارٍ صنع دورتك…',about:'حوالي دقيقة',b1:'قراءة الصور',b2:'إيجاد الأفكار الرئيسية',b3:'كتابة الدروس',b4:'إضافة الأسئلة',
ready:'دورتك جاهزة!',start:'ابدأ التعلم',fixit:'راجع الدروس وعدّلها',lessons:'دروس',
e_limit:'صنعت دورات كثيرة اليوم. حاول غدًا.',e_unreadable:'لم نستطع قراءة الصور. جرّب صورًا أوضح.',e_busy:'الذكاء الاصطناعي مشغول. حاول بعد دقيقة.',e_api:'حدث خطأ. حاول مرة أخرى.',e_signin:'سجّل الدخول من جديد.',tryagain:'حاول مرة أخرى',
story:'قصة',storyd:'رحلة تتبعها',flash:'بطاقات',flashd:'تدريب سريع للذاكرة',steps:'خطوة بخطوة',stepsd:'دروس واختبارات',
winding:'الطريق المتعرج',windingd:'اتبع الطريق محطة محطة',space:'رحلة فضائية',spaced:'سافر من كوكب إلى كوكب',metro:'خط المترو',metrod:'كل درس محطة',mountain:'تسلق الجبل',mountaind:'اصعد معسكرًا بعد معسكر',mind:'خريطة ذهنية',mindd:'كل الأفكار حول موضوع واحد',planet:'كوكب ثلاثي الأبعاد',planetd:'استكشف أماكن الكوكب',
flip:'بطاقات تقلب',flipd:'اضغط لتقلب ثم قل هل تعرفها',swipek:'بطاقات السحب',swiped:'اسحب يمينًا إن كنت تعرفها',smart:'مراجعة ذكية',smartd:'البطاقات الخاطئة تعود أسرع',match:'لعبة المطابقة',matchd:'طابق كل كلمة مع معناها',
list:'قائمة الفصول',listd:'بسيطة وواضحة',path:'مسار التعلم',pathd:'خط من الخطوات',
stop:'محطة',locked:'أنهِ التي قبلها أولًا',cont:'متابعة',again:'حاول مرة أخرى',correct:'صحيح! 🎉',notq:'ليس تمامًا',complete:'اكتملت الدورة! 🎉',chdone:'اكتمل الفصل! 🎉',
tap:'👆 اضغط للقلب',gotit:'✓ عرفتها',notyet:'✗ مرة أخرى',cardof:'بطاقة',of:'من',alldone:'انتهيت!',studyagain:'ادرس من جديد',known:'تعرف',cards:'بطاقات',
box1:'جديدة',box2:'تتعلم',box3:'تقريبًا',box4:'معروفة',tries:'المحاولات',pairs:'أزواج مطابقة',playagain:'الجولة التالية',
chapter:'الفصل',lesson:'الدرس',quiz:'اختبار',back:'رجوع',finish:'إنهاء',startquiz:'ابدأ الاختبار',prevp:'السابق',aib:'اطلب من الذكاء',exm:'مثال',tip:'تذكّر',qtime:'اختبر نفسك',fl_go:'هيا بنا',fl_revt:'مراجعة',fl_revh:'مراجعة سريعة',fl_revd:'ثلاثة أسئلة من دروسك السابقة. التذكّر يقوى بقليل من التباعد.',fl_revok:'اكتملت المراجعة',fl_revp:'كلما استرجعت المعلومة بقيت معك أطول.',fl_look:'ألقِ نظرة أخرى.',fl_goal:'بعد دقائق ستكون قادرًا على:',fl_idea:'الفكرة',fl_cmp:'قارن',fl_weak:'صعب الإجابة',fl_good:'سهل الإجابة',fl_turn:'دورك',fl_think:'فكّر في إجابتك أولًا ثم اضغط للمقارنة.',fl_sample:'أرني إجابة نموذجية',fl_have:'عندي إجابتي',fl_check:'اختبار سريع',fl_ok:'صحيح',fl_no:'ليس تمامًا',fl_why:'السبب',fl_mis:'مهمة اليوم',fl_try:'سأجرّب اليوم',fl_rcp:'اكتمل الدرس',fl_rem:'تذكّر',fl_fin:'إنهاء الدرس',fl_close:'إغلاق',fl_next:'التالي',score:'النتيجة',nextch:'الفصل التالي',review:'العودة للفصول',locked2:'مقفل',qof:'سؤال',youarehere:'أنت هنا',
edit:'عدّل الدروس',editd:'اضغط ✏️ للتعديل',aiask:'اطلب من الذكاء الاصطناعي إصلاح شيء',aiph:'مثال: اجعل الدرس ٢ أسهل',aigo:'اطلب',aiok:'تم! راجع الدروس.',save:'حفظ',saved:'تم الحفظ',del:'حذف',cancel:'إلغاء',delq:'حذف هذا؟',delcourse:'حذف هذه الدورة',delcq:'حذف الدورة كلها؟',coursetitle:'اسم الدورة',front:'الوجه',backs:'الخلف',ltitle:'العنوان',ltext:'نص الدرس',lkey:'تذكّر',
setname:'الاسم',lang2:'اللغة',colors:'الألوان',auto:'تلقائي',light:'فاتح',dark:'داكن',logout:'تسجيل الخروج',
}};
const t=k=>(D[LANG][k]!=null?D[LANG][k]:D.en[k]!=null?D.en[k]:k);
const nl=s=>esc(s).replace(/\n/g,'<br>');
const num=n=>LANG==='ar'?String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]):String(n);

/* ---------- sample content for previews ---------- */
function sample(type){
  const ar=LANG==='ar';
  const q=ar?{q:'ما وظيفة النواة؟',o:['التحكم بالخلية','إنتاج الطاقة','حماية الخلية','تخزين الماء'],a:0,why:''}:{q:'What does the nucleus do?',o:['Controls the cell','Makes energy','Protects the cell','Stores water'],a:0,why:''};
  if(type==='story'){const T=ar?['ما هي الخلية؟','أجزاء الخلية','النواة','الغشاء','الميتوكوندريا','البلاستيدات','التكاثر','الخلاصة']:['What is a cell?','Parts of a cell','The nucleus','The membrane','Mitochondria','Chloroplasts','Cell division','Summary'];return {title:ar?'الأحياء':'Biology',intro:'',stops:T.map(x=>({title:x,text:'',q}))}}
  if(type==='flash'){const P=ar?[['النواة','مركز التحكم'],['الغشاء','حدود الخلية'],['الميتوكوندريا','تصنع الطاقة'],['الريبوسوم','يبني البروتين'],['السيتوبلازم','سائل الخلية'],['البلاستيدة','تمتص الضوء']]:[['Nucleus','Controls the cell'],['Membrane','Cell boundary'],['Mitochondria','Makes energy'],['Ribosome','Builds proteins'],['Cytoplasm','Jelly-like fluid'],['Chloroplast','Absorbs light']];return {title:ar?'مفردات الأحياء':'Biology Words',cards:P.map(p=>({f:p[0],b:p[1]}))}}
  const L=ar?[['ما هي الخلية؟'],['أجزاء الخلية'],['النواة'],['الغشاء']]:[['What is a cell?'],['Parts of a cell'],['The nucleus'],['The membrane']];
  const mk=(title,a,b)=>({title,lessons:L.slice(a,b).map(x=>({title:x[0],text:'',key:''})),quiz:[q]});
  return {title:ar?'الأحياء':'Biology',chapters:[mk(ar?'الخلايا':'Cells',0,3),mk(ar?'الوراثة':'DNA and Genes',1,4),mk(ar?'الطاقة':'Energy',0,2),mk(ar?'التطور':'Evolution',2,4)]};
}
function demoProg(type){return type==='story'?{done:2}:type==='flash'?{known:[],boxes:[3,2,1,0,0,0]}:{ch:{0:{l:3,q:100},1:{l:2}}}}

/* ---------- catalog ---------- */
const TYPES=[{id:'story',ic:'🗺️'},{id:'flash',ic:'🃏'},{id:'steps',ic:'📋'}];
const LOOKS={story:['winding','space','metro','mountain','mind','planet'],flash:['flip','swipek','smart','match'],steps:['list','path']};
const LOOKCLASS={swipek:'swipe'};
const TICON={story:'🧬',flash:'🃏',steps:'📐'},TCOL={story:'#dbe8ff',flash:'#ffe3ef',steps:'#e2f7ea'};

/* ---------- state + router ---------- */
let USER=null, COURSES=[], WIZ={photos:[],type:null,look:null,name:'',lang:'en'}, CV=null, EDIT=null, BUSY=false;
let CUR={name:'splash'}, STACK=[];
const V={}, AF={}, A={};
function go(name,arg,o){if(!(o&&o.replace))STACK.push(CUR);CUR={name,arg};draw()}
function back(){CUR=STACK.pop()||{name:'home'};draw()}
function reset(name,arg){STACK=[];CUR={name,arg};draw()}
function draw(){const f=V[CUR.name];app.innerHTML='<section class="s">'+f(CUR.arg)+'</section>';fitLists();const a=AF[CUR.name];if(a)a(CUR.arg)}
/* Long lists are cut into pages that fit the screen, with Previous / Next buttons, so nobody has to scroll. */
const PGI={};
function fitLists(){
  document.querySelectorAll('#app .list,#app .tl').forEach(box=>{
    if(box.closest('.frame,.scr,.pager'))return;
    box.style.overflowY='hidden';
    const kids=[...box.children];kids.forEach(k=>k.style.display='');
    if(box.scrollHeight<=box.clientHeight+1)return;
    const key=CUR.name+(CV&&CV.c?CV.c.id:'')+(EDIT&&EDIT.c?EDIT.c.id:'')+(CV&&CV.st&&CV.st.mode||'');
    const bar=document.createElement('div');bar.className='pgr';bar.innerHTML=`<button class="btn l sm" data-act="pgp">${t('prevp')}</button><span></span><button class="btn l sm" data-act="pgn">${t('next')}</button>`;
    box.after(bar);
    const units=[];for(let i=0;i<kids.length;i++){if(kids[i].classList.contains('chh')&&kids[i+1]){units.push([kids[i],kids[i+1]]);i++}else units.push([kids[i]])}
    const pages=[];let cur=[];kids.forEach(k=>k.style.display='none');
    units.forEach(u=>{u.forEach(k=>k.style.display='');if(box.scrollHeight>box.clientHeight+1&&cur.length){pages.push(cur);cur.forEach(v=>v.forEach(k=>k.style.display='none'));cur=[u]}else cur.push(u)});
    if(cur.length)pages.push(cur);
    const ix=Math.max(0,Math.min((PGI[key]||0),pages.length-1));PGI[key]=ix;
    kids.forEach(k=>k.style.display='none');pages[ix].forEach(u=>u.forEach(k=>k.style.display=''));
    bar.querySelector('span').textContent=num(ix+1)+' / '+num(pages.length);
    bar.dataset.k=key;bar.dataset.n=pages.length;
    const [pb,nb]=bar.querySelectorAll('button');pb.disabled=ix===0;nb.disabled=ix===pages.length-1;
  })}
A.pgp=el=>{const k=el.parentNode.dataset.k;PGI[k]=Math.max(0,(PGI[k]||0)-1);draw()};
A.pgn=el=>{const k=el.parentNode.dataset.k;PGI[k]=(PGI[k]||0)+1;draw()};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const f=A[el.dataset.act];if(f)f(el,e)});
function toast(m){const d=document.createElement('div');d.className='toast';d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),1800)}
function sheet(html,cls){layer.innerHTML='<div class="ov"><div class="sheet '+(cls||'')+'">'+html+'</div></div>'}
function closeSheet(){layer.innerHTML=''}
A.close=closeSheet;
function ask(msg,okLabel,danger){return new Promise(res=>{sheet(`<h3>${esc(msg)}</h3><div class="row"><button class="btn l sm" data-act="no">${t('cancel')}</button><button class="btn sm ${danger?'r':''}" data-act="yes">${esc(okLabel)}</button></div>`);A.yes=()=>{closeSheet();res(true)};A.no=()=>{closeSheet();res(false)}})}
const wh=(step,backAct)=>`<div class="wh"><button class="back" data-act="${backAct||'back'}"><span class="ar">‹</span></button><div class="dots">${[1,2,3,4,5].map(i=>`<i class="${i<=step?'on':''}"></i>`).join('')}</div><div class="stp">${num(step)} ${t('of')} ${num(5)}</div></div>`;

/* ---------- auth ---------- */
const unorm=u=>String(u).normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
async function emailFor(u){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(unorm(u)));return 'u'+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,40)+'@teachers.coursemaker.local'}
V.auth=mode=>`<div class="wc center"><div class="logo">🎓</div><h1>Course Maker</h1><p class="sub">${t('tag')}</p>
<label class="fld"><b>${t('yourname')}</b><input id="au" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
<label class="fld"><b>${t('password')}</b><input id="ap" type="password" autocomplete="${mode==='up'?'new-password':'current-password'}"></label><div class="err" id="ae"></div></div>
<div class="wf"><button class="btn" id="ago" data-act="doauth" data-mode="${mode}">${mode==='up'?t('create'):t('login')}</button><div class="lnk" data-act="authmode" data-mode="${mode==='up'?'in':'up'}">${mode==='up'?t('have'):t('newhere')}</div></div>`;
A.authmode=el=>reset('auth',el.dataset.mode);
A.doauth=async el=>{
  const up=el.dataset.mode==='up',u=unorm($('#au').value),p=$('#ap').value,ae=$('#ae'),go_=$('#ago');
  const fail=m=>{ae.textContent=m;go_.disabled=false;go_.textContent=up?t('create'):t('login')};
  ae.textContent='';
  if([...u].length<3||[...u].length>30||u.includes('@'))return fail(t('badname'));
  if(p.length<6)return fail(t('badpw'));
  go_.disabled=true;go_.textContent=t('wait');
  try{
    if(up){const r=await fetch(SB_FN+'cm-signup',{method:'POST',headers:{'content-type':'application/json',apikey:SB_KEY},body:JSON.stringify({username:u,password:p})});const j=await r.json().catch(()=>({}));
      if(!r.ok)return fail(j.error==='username_taken'?t('taken'):j.error==='bad_password'?t('badpw'):j.error==='bad_username'?t('badname'):t('e_api'))}
    const {data,error}=await sb.auth.signInWithPassword({email:await emailFor(u),password:p});
    if(error||!data.user)return fail(error&&/invalid/i.test(error.message)?t('wrong'):t('noconn'));
    USER={id:data.user.id,name:(data.user.user_metadata&&data.user.user_metadata.username)||u};
    await loadCourses();reset('home');
  }catch(e){fail(t('noconn'))}
};
V.splash=()=>'<div class="wc center"><div class="logo">🎓</div></div>';

/* ---------- courses data ---------- */
async function loadCourses(){const {data}=await sb.from('cm_courses').select('*').order('created_at',{ascending:false});COURSES=data||[]}
function pct(c){const p=c.progress||{},d=c.data||{};
  if(c.type==='story'){const n=(d.stops||[]).length||1;return Math.round(100*Math.min(p.done||0,n)/n)}
  if(c.type==='flash'){const n=(d.cards||[]).length||1;return Math.round(100*(c.look==='smart'?(p.boxes||[]).filter(b=>b>=3).length:(p.known||[]).length)/n)}
  const ch=d.chapters||[];return Math.round(100*ch.filter((x,i)=>p.ch&&p.ch[i]&&p.ch[i].q!==undefined).length/(ch.length||1))}
let saveT=null;
function saveProgress(c){clearTimeout(saveT);saveT=setTimeout(()=>sb.from('cm_courses').update({progress:c.progress,updated_at:new Date().toISOString()}).eq('id',c.id).then(()=>{},()=>{}),700)}

/* ---------- home ---------- */
const navbar=a=>`<div class="nav"><button class="${a==='h'?'a':''}" data-act="tohome"><span>📚</span>${t('courses')}</button><button class="${a==='s'?'a':''}" data-act="tosettings"><span>⚙️</span>${t('settings')}</button></div>`;
A.tohome=()=>reset('home');A.tosettings=()=>reset('settings');
V.home=()=>{
  if(!COURSES.length)return `<div class="wh"><h1 style="font-size:26px;padding:6px 2px">${t('mycourses')}</h1></div><div class="wc center"><div class="logo" style="font-size:90px">📚</div><h2>${t('nocourses')}</h2><p class="sub">${nl(t('nocoursesd'))}</p></div><div class="wf"><button class="btn g" data-act="newc">${t('firstc')}</button></div>${navbar('h')}`;
  return `<div class="wh"><h1 style="font-size:26px;padding:6px 2px">${t('mycourses')}</h1></div><div class="list">${COURSES.map(c=>`<button class="cc" data-act="open" data-id="${c.id}"><div class="ic" style="background:${TCOL[c.type]}">${TICON[c.type]}</div><div class="tx"><b>${esc(c.title)}</b><span class="pill">${t(c.type)}</span><div class="pb"><i style="width:${pct(c)}%"></i></div></div></button>`).join('')}</div><div class="wf"><button class="btn g" data-act="newc">${t('newc')}</button></div>${navbar('h')}`};
A.newc=()=>{WIZ={photos:[],type:null,look:null,name:'',lang:'en'};STACK=[{name:'home'}];CUR={name:'w1'};draw()};
A.open=el=>{const c=COURSES.find(x=>x.id===el.dataset.id);if(c)openCourse(c)};

/* ---------- wizard ---------- */
V.w1=()=>`${wh(1,'wback')}<div class="wc"><h2>${t('w1')}</h2><p class="sub">${t('w1d')}</p><button class="big" data-act="cam"><div class="ic">📷</div><div>${t('cam')}</div></button><button class="big" data-act="gal"><div class="ic">🖼️</div><div>${t('gal')}</div></button></div>`;
A.wback=()=>{STACK=[];reset('home')};
A.cam=()=>{$('#cam').click()};A.gal=()=>{$('#gal').click()};
async function toJpeg(file){
  let bmp;try{bmp=await createImageBitmap(file)}catch(e){bmp=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file)})}
  const w=bmp.width,h=bmp.height,k=Math.min(1,1400/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.78)}
async function addFiles(files){
  const fl=[...files].filter(f=>f.type.startsWith('image/'));let skipped=false;
  for(const f of fl){if(WIZ.photos.length>=8){skipped=true;break}try{WIZ.photos.push(await toJpeg(f))}catch(e){}}
  if(skipped)toast(t('maxp'));
  if(WIZ.photos.length){if(CUR.name==='w2')draw();else go('w2')}
}
$('#cam').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
$('#gal').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
V.w2=()=>`${wh(2)}<div class="wc"><h2>${t('photos')}: ${num(WIZ.photos.length)}</h2><p class="sub">${t('isall')}</p><div class="ph">${WIZ.photos.map((p,i)=>`<div style="background-image:url(${p})"><u data-act="rmph" data-i="${i}">✕</u></div>`).join('')}${WIZ.photos.length<8?'<div class="add" data-act="gal">＋</div>':''}</div></div><div class="wf"><button class="btn" data-act="w2next" ${WIZ.photos.length?'':'disabled'}>${t('next')}</button></div>`;
A.rmph=el=>{WIZ.photos.splice(+el.dataset.i,1);if(!WIZ.photos.length){back()}else draw()};
A.w2next=()=>{if(!WIZ.photos.length)return toast(t('nophoto'));go('w3')};

/* pager with real full-screen previews */
function pagerView(step,title,desc,items){
  return `${wh(step)}<div class="wc" style="padding:0 20px 0;flex:none"><h2 style="font-size:22px;margin:0">${title}</h2></div>
<div class="pager" id="pager">${items.map((it,i)=>`<div class="pg"><div class="frame" data-i="${i}"><div class="scr">${previewScreen(it)}</div></div></div>`).join('')}</div>
<div class="pbar"><div class="pname" id="pname"></div><div class="pdesc" id="pdesc"></div><div class="pdots">${items.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div><button class="btn g" data-act="pick">${t('pick')}</button></div>`}
let PG={items:[],i:0,kind:''};
function setupPager(kind,items){
  PG={items,i:0,kind};const pg=$('#pager');if(!pg)return;
  const fit=()=>{const h=pg.clientHeight-28,w=pg.clientWidth-28,k=Math.min((h-12)/844,(w-12)/390);document.querySelectorAll('.frame').forEach(f=>{f.style.width=Math.floor(390*k)+12+'px';f.style.height=Math.floor(844*k)+12+'px';f.firstChild.style.transform='scale('+k+')'})};
  const info=()=>{const it=items[PG.i];$('#pname').textContent=t(it.name);$('#pdesc').textContent=t(it.name+'d');document.querySelectorAll('.pdots i').forEach((d,i)=>d.classList.toggle('on',i===PG.i))};
  info();fit();setTimeout(fit,250);addEventListener('resize',fit);
  pg.addEventListener('scroll',()=>{const i=Math.round(Math.abs(pg.scrollLeft)/pg.clientWidth);if(i!==PG.i&&i<items.length){PG.i=i;info()}},{passive:true});
}
function previewScreen(it){
  const c={type:it.type,look:it.look,lang:LANG,data:sample(it.type),progress:demoProg(it.type),title:''};
  return courseHTML(c,initState(c),true)}
V.w3=()=>pagerView(3,t('w3'),'',TYPES.map(x=>({name:x.id,type:x.id,look:LOOKS[x.id][0]})));
AF.w3=()=>setupPager('type',TYPES.map(x=>({name:x.id,type:x.id,look:LOOKS[x.id][0]})));
V.w4=()=>pagerView(4,t('w4'),'',lookItems());
const lookItems=()=>LOOKS[WIZ.type].map(l=>({name:l,type:WIZ.type,look:l}));
AF.w4=()=>setupPager('look',lookItems());
A.pick=()=>{const it=PG.items[PG.i];if(PG.kind==='type'){WIZ.type=it.type;WIZ.look=null;go('w4')}else{WIZ.look=it.look;go('w5')}};
V.w5=()=>`${wh(5)}<div class="wc"><h2>${t('w5')}</h2><label class="fld" style="margin-top:12px"><b>${t('coursename')}</b><input id="cn" value="${esc(WIZ.name)}" maxlength="60" autocomplete="off" placeholder="${esc(t('nameph'))}"></label><div class="lbl">${t('lang')}</div><div class="row"><button class="tg ${WIZ.lang==='en'?'on':''}" data-act="clang" data-l="en">English</button><button class="tg ${WIZ.lang==='ar'?'on':''}" data-act="clang" data-l="ar">العربية</button></div></div><div class="wf"><button class="btn g" data-act="make">${t('mk')}</button></div>`;
A.clang=el=>{WIZ.name=$('#cn').value;WIZ.lang=el.dataset.l;draw()};

/* ---------- build ---------- */
async function callBuild(body){
  const {data:{session}}=await sb.auth.getSession();if(!session)throw new Error('signin');
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),170000);
  try{const r=await fetch(SB_FN+'cm-build',{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',apikey:SB_KEY,authorization:'Bearer '+session.access_token},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error(j.e||'api');return j.data}
  finally{clearTimeout(to)}}
A.make=()=>{WIZ.name=($('#cn').value||'').trim();go('build')};
V.build=()=>`<div class="wc center" id="bw"><div class="spin">🪄</div><h2 style="text-align:center">${t('building')}</h2><p class="sub" style="text-align:center">${t('about')}</p><div class="stps" style="text-align:start" id="bsteps">${[1,2,3,4].map(i=>`<div class="${i===1?'n':'w'}"><b>${num(i)}</b>${t('b'+i)}</div>`).join('')}</div></div>`;
AF.build=async()=>{
  if(BUSY)return;BUSY=true;let k=0;
  const tick=setInterval(()=>{k=Math.min(k+1,3);const st=$('#bsteps');if(!st)return;[...st.children].forEach((d,i)=>{d.className=i<k?'':i===k?'n':'w';d.firstChild.textContent=i<k?'✓':num(i+1)})},9000);
  try{
    const data=await callBuild({mode:'new',type:WIZ.type,lang:WIZ.lang,title:WIZ.name,images:WIZ.photos});
    const title=(WIZ.name||data.title||'Course').slice(0,120);
    const {data:row,error}=await sb.from('cm_courses').insert({title,type:WIZ.type,look:WIZ.look,lang:WIZ.lang,data,progress:{}}).select().single();
    if(error)throw new Error('api');
    COURSES.unshift(row);WIZ.done=row;STACK=[{name:'home'}];CUR={name:'done',arg:row};draw();
  }catch(e){const m=t('e_'+(['limit','unreadable','busy','signin'].includes(e.message)?e.message:'api'));
    const bw=$('#bw');if(bw)bw.innerHTML=`<div class="logo">😕</div><h2 style="text-align:center">${esc(m)}</h2>`;
    const wf=document.createElement('div');wf.className='wf';wf.innerHTML=`<button class="btn" data-act="retry">${t('tryagain')}</button><div class="lnk" data-act="wback">${t('courses')}</div>`;if(app.firstChild)app.firstChild.appendChild(wf)}
  finally{clearInterval(tick);BUSY=false}};
A.retry=()=>{STACK.pop();CUR={name:'build'};draw()};
V.done=c=>`<div class="wc center"><div class="logo" style="font-size:88px">🎉</div><h1>${t('ready')}</h1><div class="cc" style="margin-top:22px;cursor:default"><div class="ic" style="background:${TCOL[c.type]}">${TICON[c.type]}</div><div class="tx"><b>${esc(c.title)}</b><span class="pill">${t(c.type)}</span> <span class="pill">${t(c.look)}</span></div></div></div><div class="wf"><button class="btn g" data-act="open" data-id="${c.id}">${t('start')}</button><div class="lnk" data-act="editc" data-id="${c.id}">${t('fixit')}</div></div>`;

/* ---------- course engine ---------- */
function initState(c){
  const p=c.progress||{},d=c.data;
  if(c.type==='story')return {done:p.done||0};
  if(c.type==='flash'){
    const n=d.cards.length,st={fl:false,sel:null,bad:[],round:0,tries:0,m:0};
    if(c.look==='smart'){const b=(p.boxes&&p.boxes.length===n)?p.boxes.slice():Array(n).fill(0);c.progress=Object.assign({},p,{boxes:b});st.q=[...b.keys()].filter(i=>b[i]<3).sort((x,y)=>b[x]-b[y])}
    else{const known=new Set(p.known||[]);st.q=[...Array(n).keys()].filter(i=>!known.has(i))}
    if(c.look==='match')buildRound(c,st);return st}
  return {mode:'out',ci:0,li:0,qi:0,score:0,pick:null};
}
function openCourse(c){CV={c,st:initState(c)};go('course')}
V.course=()=>courseHTML(CV.c,CV.st,false);
const hdr=(c,pv,bk)=>`<div class="wh"><button class="back" ${pv?'':'data-act="cback"'}><span class="ar">‹</span></button><div class="ttl">${esc(c.title||c.data.title)}</div><button class="back" ${pv?'':'data-act="editc" data-id="'+c.id+'"'}>✏️</button></div>`;
A.cback=()=>{if(CV.c.type==='steps'&&CV.st.mode!=='out'){CV.st.mode='out';draw()}else{reset('home')}};
function courseHTML(c,st,pv){
  const k='k-'+(LOOKCLASS[c.look]||c.look);
  let body;
  if(c.type==='story')body=storyBody(c,st,pv);else if(c.type==='flash')body=flashBody(c,st,pv);else body=stepsBody(c,st,pv);
  return `<div class="cv ${k}">${body}</div>`}
const NAME=(c)=>c.title||c.data.title;

/* ----- story ----- */
const ZIG=[50,72,50,28];
function storyBody(c,st,pv){
  const S=c.data.stops,n=S.length,done=Math.min(st.done,n),look=c.look,cur=Math.min(done,n-1);
  const sOf=i=>i<done?0:i===done?1:2;
  const head=hdr(c,pv);
  const sub=`<div class="msub">${done>=n?t('complete'):t('stop')+' '+num(done+1)+' '+t('of')+' '+num(n)}</div>`;
  let map='';
  if(look==='metro'){
    map=`<div class="metro"><div class="ln" style="height:calc(${n>1?done/(n-1)*100:0}% - ${n>1?done/(n-1)*56:0}px)"></div>${S.map((s,i)=>`<button class="st s${sOf(i)}" data-act="stop" data-i="${i}"><div class="dt"></div><div class="lb"><b>${esc(s.title)}</b><span>${t('stop')} ${num(i+1)}${i===done&&done<n?' · '+t('youarehere'):''}</span></div></button>`).join('')}</div>`}
  else if(look==='mind'){
    const COL=['#2fe6a6','#4da3ff','#ffb02e','#c26bff','#ff5fa2','#5ee0ff','#ffd24d','#7dff8a','#ff8a5f','#a6b4ff'];
    const pts=S.map((s,i)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [50+31*Math.cos(a),50+40*Math.sin(a)]});
    map=`<div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${pts.map((p,i)=>`<line x1="50" y1="50" x2="${p[0]}" y2="${p[1]}" style="stroke:${COL[i%10]};color:${COL[i%10]};opacity:${sOf(i)===2?.3:1}"/>`).join('')}</svg>
      <div class="mn c" style="left:50%;top:50%">🧬 ${esc(c.data.title)}</div>${S.map((s,i)=>`<button class="mn s${sOf(i)}" style="--c:${COL[i%10]};left:${pts[i][0]}%;top:${pts[i][1]}%;border-color:${COL[i%10]}" data-act="stop" data-i="${i}">${sOf(i)===0?'✓ ':sOf(i)===2?'🔒 ':''}${esc(s.title)}</button>`).join('')}</div>`}
  else if(look==='planet'){
    const pts=S.map((s,i)=>{const a=i*2.4+.6,r=.12+.34*Math.sqrt((i+.5)/n);return [50+r*100*Math.cos(a),(50+r*100*Math.sin(a))]});
    const cs=S[cur];
    map=`<div class="map" style="flex:none;height:62%"><div class="sph"></div>${S.map((s,i)=>`<button class="pin s${sOf(i)}" style="left:${pts[i][0]}%;top:${pts[i][1]*.78+8}%" data-act="stop" data-i="${i}"><b><i>${sOf(i)===0?'✓':sOf(i)===2?'🔒':'🧬'}</i></b>${esc(s.title.length>12?s.title.slice(0,11)+'…':s.title)}</button>`).join('')}</div>
      <div style="flex:1"></div><div class="pcard"><b>📍 ${esc(cs.title)}</b><span>${t('stop')} ${num(cur+1)} ${t('of')} ${num(n)}</span><button class="btn sm" data-act="stop" data-i="${cur}" style="background:#7b6cff;border-bottom-color:#4f43c0">${done>=n?t('cont'):t('start')}</button></div>`}
  else{
    const pts=S.map((s,i)=>[ZIG[i%4],(i+.5)/n*100]);
    const ic=i=>look==='space'?['🌍','🌙','🪐','☄️','🌟','🔴','🟠','🚀','🛰️','🌌'][i%10]:(look==='mountain'?(i===n-1?'🚩':(i<done?'⛺':'🪵')):null);
    const chr=look==='space'?'🧑‍🚀':look==='mountain'?'🧗':'';
    map=`<div class="map" style="--nd:${n>8?50:58}px">${look==='mountain'?'<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="z-index:0"><polygon points="0,100 0,62 22,48 36,56 62,30 82,44 100,36 100,100" fill="#9fb3c8"/><polygon points="10,100 50,8 92,100" fill="#6f8bad" opacity=".85"/><polygon points="50,8 41,26 48,23 50,30 54,23 59,26" fill="#fff"/></svg>':''}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pts.map(p=>p[0]+','+p[1]).join(' ')}"/></svg>
      ${S.map((s,i)=>`<button class="nd s${sOf(i)}" style="left:${pts[i][0]}%;top:${pts[i][1]}%" data-act="stop" data-i="${i}"><div class="c">${look==='winding'?(sOf(i)===0?'✓':num(i+1)):look==='space'?ic(i):(ic(i)||'')}</div><small>${esc(s.title.length>22?s.title.slice(0,21)+'…':s.title)}</small></button>`).join('')}
      ${chr&&done<n?`<div class="chr" style="left:${Math.min(pts[cur][0]+16,88)}%;top:${pts[cur][1]}%">${chr}</div>`:''}</div>`}
  const card=look==='winding'?`<div class="card2"><span>${t('stop')} ${num(Math.min(done+1,n))} ${t('of')} ${num(n)}</span><b>${esc(S[cur].title)}</b><div class="bar"><i style="width:${Math.round(100*done/n)}%"></i></div></div>`:'';
  return head+card+(look==='winding'?'':sub)+map}
A.stop=el=>{
  const i=+el.dataset.i,done=CV.st.done,S=CV.c.data.stops;
  if(i>done)return toast(t('locked'));
  if(!CV.rvSkip&&dueReview())return;
  if(Array.isArray(S[i].flow)&&S[i].flow.length)return openFlow(i,0,{});
  openStopSheet(i,S[i],null,0)};
const paras=x=>String(x||'').split(/\n\s*\n/).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('');
function stopPages(s){return Array.isArray(s.pages)&&s.pages.length?s.pages:[{text:s.text,ex:s.ex,key:s.key}]}
/* A lesson is cut into slides that each fit the phone screen, so nobody has to scroll. */
const blockHTML=b=>b.k==='p'?'<p>'+esc(b.v).replace(/\n/g,'<br>')+'</p>':b.k==='ex'?`<div class="exm"><small>${t('exm')}</small>${paras(b.v)}</div>`:`<div class="key">💡 ${esc(b.v)}</div>`;
function slideHTML(title,blocks,idx,total,i,withBtns){
  return `<div class="segs sg">${Array.from({length:total},(_,k)=>`<i class="${k<=idx?'on':''}"></i>`).join('')}</div><h3>${esc(title)}</h3><div class="rd">${blocks.map(blockHTML).join('')}</div>${withBtns?`<div class="row">${idx?`<button class="btn l" style="flex:1" data-act="spg" data-i="${i}" data-pg="${idx-1}">${t('back')}</button>`:''}<button class="btn" style="flex:2" data-act="spg" data-i="${i}" data-pg="${idx+1}">${idx===total-1?t('qtime'):t('next')}</button></div>`:''}`}
function overflows(html){layer.innerHTML='<div class="ov" style="visibility:hidden"><div class="sheet">'+html+'</div></div>';const e=layer.querySelector('.sheet'),r=e.scrollHeight>e.clientHeight+1;layer.innerHTML='';return r}
function splitSentences(txt){const m=txt.match(/[^.؟!?]+[.؟!?]*\s*/g)||[txt];if(m.length<2)return null;const h=Math.ceil(m.length/2);return [m.slice(0,h).join('').trim(),m.slice(h).join('').trim()]}
function buildSlides(s){
  const out=[];
  stopPages(s).forEach(p=>{
    const title=p.title||s.title;
    let q=String(p.text||'').split(/\n\s*\n/).filter(x=>x.trim()).map(v=>({k:'p',v}));
    if(p.ex)q.push({k:'ex',v:p.ex});
    if(p.key)q.push({k:'key',v:p.key});
    let cur=[];
    const fits=bl=>!overflows(slideHTML(title,bl,0,9,0,true));
    while(q.length){
      const b=q.shift(),test=cur.concat([b]);
      if(fits(test)){cur=test;continue}
      if(cur.length){out.push({title,blocks:cur});cur=[];q.unshift(b);continue}
      const sp=b.k==='p'&&splitSentences(b.v);
      if(sp){q.unshift({k:'p',v:sp[0]},{k:'p',v:sp[1]});continue}
      out.push({title,blocks:[b]})
    }
    if(cur.length)out.push({title,blocks:cur})
  });
  return out}
function openStopSheet(i,s,pick,pg){
  const q=s.q;
  if(pg!=null){CV.sl=CV.sl||{};const sl=CV.sl[i]||(CV.sl[i]=buildSlides(s));
    if(pg<sl.length){const x=sl[pg];return sheet(slideHTML(x.title,x.blocks,pg,sl.length,i,true))}}
  const ans=pick!=null,ok=ans&&pick===q.a;
  if(ans)return sheet(`<h3 class="rs ${ok?'ok':'no'}">${ok?t('correct'):t('notq')}</h3><button class="opt ${ok?'ok':'no'}" disabled>${esc(q.o[pick])}</button>${ok?'':`<div class="opt ok" style="margin-top:-2px">${esc(q.o[q.a])}</div>`}${q.why?`<div class="fb ${ok?'ok':'no'}">${esc(q.why)}</div>`:''}<button class="btn ${ok?'g':''}" data-act="${ok?'sdone':'sretry'}" data-i="${i}">${ok?t('cont'):t('again')}</button>`);
  const body=tight=>`<h3>${t('qtime')}</h3>${q.sc?`<div class="exm">${paras(q.sc)}</div>`:''}<div class="chh" style="margin-top:0">${esc(q.q)}</div>${q.o.map((o,j)=>`<button class="opt" data-act="sans" data-i="${i}" data-j="${j}">${esc(o)}</button>`).join('')}`;
  sheet(body());const sh=layer.querySelector('.sheet');if(sh.scrollHeight>sh.clientHeight+1)sh.classList.add('tight')}

/* ----- new lesson flow: situation, ideas, compare, recall, 1-3 quick checks, mission, recap. One idea per screen, never scrolls. ----- */
function flowHTML(i,k,x,S){
  const F=S[i].flow,n=F.length,sl=F[k],pct=Math.round((k+1)/n*100),last=k===n-1;
  const top=`<div class="ftop"><div class="fbar"><i style="width:${pct}%"></i></div><button class="fx" data-act="${CV.rv&&i===S.length-1?'rvclose':'close'}">${t('fl_close')}</button></div>`;
  const lab=l=>`<div class="flab">${esc(l)}</div>`;
  const nx=(l,c)=>`<button class="btn" data-act="flnext" data-i="${i}" data-k="${k}">${esc(l||t('fl_next'))}</button>`;
  let b='',btn=nx();
  const ty=sl.t;
  if(ty==='sit'){b=lab(S[i].title)+`<h2>${esc(sl.title)}</h2><div class="fbig">${esc(sl.text)}</div>`+(sl.goal?`<div class="fsp"></div><div class="fbox"><b>${t('fl_goal')}</b><br>${esc(sl.goal)}</div>`:'<div class="fsp"></div>');btn=nx(t('fl_go'))}
  else if(ty==='idea'){b=lab(t('fl_idea'))+`<h2>${esc(sl.title)}</h2><div class="fbig">${esc(sl.text)}</div>`+(sl.say?`<div class="fsay">${esc(sl.say)}</div>`:'')+'<div class="fsp"></div>'}
  else if(ty==='cmp'){b=lab(t('fl_cmp'))+`<h2>${esc(sl.title)}</h2><div class="fsay weak"><small>${t('fl_weak')}</small>${esc(sl.weak)}</div><div class="fsay"><small>${t('fl_good')}</small>${esc(sl.good)}</div>`+(sl.note?`<div class="fmid">${esc(sl.note)}</div>`:'')+'<div class="fsp"></div>'}
  else if(ty==='rec'){b=lab(t('fl_turn'))+`<h2>${esc(sl.title||sl.q)}</h2>`+(sl.title&&sl.q?`<div class="fbig">${esc(sl.q)}</div>`:'')+`<div class="fmid">${t('fl_think')}</div>`+(x.rev?`<div class="fsay" style="margin-top:14px">${esc(sl.sample)}</div>`:'')+'<div class="fsp"></div>';
    btn=x.rev?nx():`<button class="btn l" data-act="flrev" data-i="${i}" data-k="${k}" style="margin-bottom:8px">${t('fl_sample')}</button>`+nx(t('fl_have'))}
  else if(ty==='quiz'){
    if(x.pick!=null){const ok=x.pick===sl.a;
      b=`<div class="flab ${ok?'ok':'no'}">${ok?t('fl_ok'):t('fl_no')}</div><h2>${ok?esc(sl.o[x.pick]):t('fl_look')}</h2>`+(sl.why?`<div class="fbox"><b>${t('fl_why')}</b><br>${esc(sl.why)}</div>`:'')+'<div class="fsp"></div>';
      btn=ok?nx():`<button class="btn" data-act="flretry" data-i="${i}" data-k="${k}">${t('again')}</button>`}
    else{b=lab(t('fl_check'))+(sl.sc?`<div class="fmid" style="margin-bottom:10px">${esc(sl.sc)}</div>`:'')+`<div class="fq">${esc(sl.q)}</div>`+sl.o.map((o,j)=>`<button class="fopt" data-act="flans" data-i="${i}" data-k="${k}" data-j="${j}">${esc(o)}</button>`).join('')+'<div class="fsp"></div>';btn=''}}
  else if(ty==='mis'){b=lab(t('fl_mis'))+`<h2>${esc(sl.title)}</h2><div class="fbig">${esc(sl.text)}</div>`+(sl.note?`<div class="fbox">${esc(sl.note)}</div>`:'')+'<div class="fsp"></div>';btn=nx(t('fl_try'))}
  else{b=lab(t('fl_rcp'))+`<h2>${esc(sl.title)}</h2><div class="fbox">${(sl.points||[]).map((p,j)=>`<div class="fpt"><span>${num(j+1)}</span>${esc(p)}</div>`).join('')}</div><div class="fsp"></div>`;btn=`<button class="btn g" data-act="sdone" data-i="${i}">${t('fl_fin')}</button>`}
  if(last&&ty!=='rcp')btn=btn.replace('flnext','flnext');
  return top+'<div class="fbody">'+b+'</div>'+btn}
function openFlow(i,k,x){
  const S=CV.c.data.stops.slice();if(CV.rv)S[S.length]=CV.rv;CV.fl={i,k,x};
  sheet(flowHTML(i,k,x,S),'fl');
  const sh=layer.querySelector('.sheet');if(sh.scrollHeight>sh.clientHeight+1)sh.classList.add('tight');
  if(sh.scrollHeight>sh.clientHeight+1)sh.classList.add('tighter')}
A.flnext=el=>openFlow(+el.dataset.i,+el.dataset.k+1,{});
A.flrev=el=>openFlow(+el.dataset.i,+el.dataset.k,{rev:1});
A.flans=el=>openFlow(+el.dataset.i,+el.dataset.k,{pick:+el.dataset.j});
A.flretry=el=>openFlow(+el.dataset.i,+el.dataset.k,{});
/* Next-day review: 3 quick questions from lessons finished at least a day ago. */
function dueReview(){
  const pr=CV.c.progress||{},lt=pr.lt||{},S=CV.c.data.stops,now=Date.now(),qs=[];
  Object.keys(lt).forEach(k=>{if(lt[k]>(pr.rv||0)&&now-lt[k]>20*36e5&&S[k]&&Array.isArray(S[k].flow)){const q=S[k].flow.filter(x=>x.t==='quiz');if(q.length)qs.push(q[(Date.now()+(+k))%q.length])}});
  if(!qs.length)return false;
  const pick=qs.slice(0,3);
  CV.rv={title:t('fl_revt'),flow:[{t:'sit',title:t('fl_revh'),text:t('fl_revd')}].concat(pick,[{t:'rcp',title:t('fl_revok'),points:[t('fl_revp')]}])};
  openFlow(S.length,0,{});return true}
A.rvclose=()=>{CV.rvSkip=1;CV.rv=null;closeSheet()};
A.spg=el=>{const i=+el.dataset.i;openStopSheet(i,CV.c.data.stops[i],null,+el.dataset.pg)};
A.sans=el=>{const i=+el.dataset.i;openStopSheet(i,CV.c.data.stops[i],+el.dataset.j)};
A.sretry=el=>{const i=+el.dataset.i;openStopSheet(i,CV.c.data.stops[i],null)};
A.sdone=el=>{const i=+el.dataset.i;closeSheet();
  if(CV.rv&&i===CV.c.data.stops.length){CV.rv=null;CV.c.progress=Object.assign({},CV.c.progress,{rv:Date.now()});saveProgress(CV.c);return draw()}
  if(Array.isArray(CV.c.data.stops[i].flow)){const lt=Object.assign({},CV.c.progress.lt);if(!lt[i])lt[i]=Date.now();CV.c.progress=Object.assign({},CV.c.progress,{lt})}
if(i===CV.st.done){CV.st.done++;CV.c.progress=Object.assign({},CV.c.progress,{done:CV.st.done});saveProgress(CV.c);draw()}};

/* ----- flash ----- */
const shuffle=(a,seed)=>{a=a.slice();let s=seed*9301+49297;for(let i=a.length-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function buildRound(c,st){const C=c.data.cards,n=C.length,m=Math.min(6,n),start=(st.round*6)%n,idx=[];for(let i=0;i<m;i++)idx.push((start+i)%n);
  st.tiles=shuffle(idx.flatMap(k=>[{k,txt:C[k].f},{k,txt:C[k].b}]),st.round+3).map(x=>({k:x.k,txt:x.txt.length>46?x.txt.slice(0,45)+'…':x.txt,m:false}));st.sel=null;st.bad=[];st.m=0;st.tries=0}
function flashBody(c,st,pv){
  const C=c.data.cards,n=C.length,look=c.look,head=hdr(c,pv);
  if(look==='match'){
    const total=st.tiles.length/2;
    if(st.m>=total)return head+`<div class="res"><div class="stars">🧩</div><h2>${t('alldone')}</h2><p class="sub">${t('tries')}: ${num(st.tries)}</p><button class="btn g" data-act="mnext">${t('playagain')}</button></div>`;
    return head+`<div class="fp"><div class="fcount"><span>${t('tries')}: ${num(st.tries)}</span><span>✓ ${num(st.m)} ${t('of')} ${num(total)} ${t('pairs')}</span></div><div class="tiles">${st.tiles.map((x,i)=>`<button class="tile ${x.m?'m':''} ${st.sel===i?'sel':''} ${st.bad.includes(i)?'x':''}" data-act="tile" data-i="${i}">${esc(x.txt)}</button>`).join('')}</div></div>`}
  if(!st.q.length)return head+`<div class="res"><div class="stars">🎉</div><h2>${t('alldone')}</h2><p class="sub">${t('known')} ${num(n)} ${t('cards')}</p><button class="btn g" data-act="fagain">${t('studyagain')}</button></div>`;
  const i=st.q[0],card=C[i],known=n-st.q.length;
  let boxes='';
  if(look==='smart'){const b=c.progress.boxes,cnt=[0,1,2,3].map(x=>b.filter(y=>y===x).length),COL=['#ff6b6b','#ffb02e','#4da3ff','#2fe6a6'];boxes=`<div class="boxes">${cnt.map((x,j)=>`<div style="--c:${COL[j]}"><b>${num(x)}</b>${t('box'+(j+1))}</div>`).join('')}</div>`}
  const count=`<div class="fcount"><span>${t('cardof')} ${num(known+1)} ${t('of')} ${num(n)}</span><span></span></div>`;
  const btns=`<div class="acts"><button class="btn r" data-act="fnot">${t('notyet')}</button><button class="btn g" data-act="fgot">${t('gotit')}</button></div>`;
  if(look==='swipek'){
    const b1=st.q.length>1,b2=st.q.length>2;
    return head+`<div class="fp">${count}<div class="stk" id="stk">${b2?'<div class="sc b2"></div>':''}${b1?'<div class="sc b1"></div>':''}<div class="sc t" id="topc" data-act="fflip"><span class="tag k" id="tk">${t('gotit')}</span><span class="tag a" id="ta">${t('notyet')}</span><small>${st.fl?t('backs').toUpperCase():t('front').toUpperCase()}</small><b>${esc(st.fl?card.b:card.f)}</b>${st.fl?'':`<span style="margin-top:12px;color:#9a6a8a;font-size:14px">${t('tap')}</span>`}</div></div>${btns}</div>`}
  return head+`<div class="fp">${boxes}${count}<div class="fcard ${st.fl?'fl':''}" data-act="fflip"><div class="fin"><div class="ff"><small>${t('front').toUpperCase()}</small><b>${esc(card.f)}</b><span>${t('tap')}</span></div><div class="fb2"><small>${t('backs').toUpperCase()}</small><b>${esc(card.b)}</b></div></div></div>${btns}</div>`}
A.fflip=()=>{if(CV.st.swiped){CV.st.swiped=false;return}CV.st.fl=!CV.st.fl;draw()};
function fAdvance(got){
  const c=CV.c,st=CV.st,i=st.q[0];st.fl=false;
  if(c.look==='smart'){const b=c.progress.boxes;b[i]=got?Math.min(3,b[i]+1):0;st.q.shift();if(b[i]<3)st.q.push(i);c.progress=Object.assign({},c.progress,{boxes:b.slice()})}
  else{st.q.shift();if(got){const k=new Set(c.progress.known||[]);k.add(i);c.progress=Object.assign({},c.progress,{known:[...k]})}else st.q.push(i)}
  saveProgress(c);draw()}
A.fgot=()=>fAdvance(true);A.fnot=()=>fAdvance(false);
A.fagain=()=>{CV.c.progress={};saveProgress(CV.c);CV.st=initState(CV.c);draw()};
A.tile=el=>{
  const st=CV.st,i=+el.dataset.i,T=st.tiles;if(T[i].m||st.bad.length)return;
  if(st.sel==null||st.sel===i){st.sel=st.sel===i?null:i;return draw()}
  const a=T[st.sel],b=T[i];st.tries++;
  if(a.k===b.k){a.m=b.m=true;st.m++;st.sel=null;draw()}
  else{st.bad=[st.sel,i];st.sel=null;draw();setTimeout(()=>{st.bad=[];if(CUR.name==='course')draw()},450)}};
A.mnext=()=>{CV.st.round++;buildRound(CV.c,CV.st);draw()};
function measureLesson(){
  const st=CV.st,x=CV.c.data.chapters[st.ci],l=x.lessons[st.li],key=st.ci+'.'+st.li;CV.chunks=CV.chunks||{};
  if(key in CV.chunks)return;
  const lb=document.querySelector('.lbody'),p=lb&&lb.querySelector('p');if(!p)return;
  const over=()=>lb.scrollHeight>lb.clientHeight+1;
  if(!over()){CV.chunks[key]=null;return}
  const sents=String(l.text).match(/[^.؟!?\n]+[.؟!?]*\s*/g)||[l.text],chunks=[];let cur='',kb=lb.querySelector('.key');
  if(kb)kb.style.display='none';
  for(const sn of sents){const test=cur+sn;p.innerHTML=nl(test.trim());if(over()&&cur){chunks.push(cur.trim());cur=sn}else cur=test}
  if(cur.trim())chunks.push(cur.trim());
  if(kb){kb.style.display='';p.innerHTML=nl(chunks[chunks.length-1]);if(over()){chunks.push(' ')}}
  CV.chunks[key]=chunks.length>1?chunks:null;
  if(chunks.length>1){st.sub=st.sub<0?chunks.length-1:0;draw()}}
AF.course=()=>{
  if(CV&&CV.c.type==='steps'&&CV.st.mode==='lesson')measureLesson();
  if(!CV||CV.c.type!=='flash'||CV.c.look!=='swipek')return;
  const el=$('#topc');if(!el)return;let x0=0,dx=0,drag=false;
  el.addEventListener('pointerdown',e=>{drag=true;x0=e.clientX;dx=0;el.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(!drag)return;dx=e.clientX-x0;el.style.transform=`translateX(${dx}px) rotate(${dx/18}deg)`;$('#tk').style.opacity=Math.max(0,Math.min(1,dx/90));$('#ta').style.opacity=Math.max(0,Math.min(1,-dx/90))});
  const end=()=>{if(!drag)return;drag=false;
    if(Math.abs(dx)>90){el.style.transition='transform .2s';el.style.transform=`translateX(${dx>0?600:-600}px) rotate(${dx>0?25:-25}deg)`;setTimeout(()=>fAdvance(dx>0),180)}
    else{if(Math.abs(dx)>8)CV.st.swiped=true;el.style.transform='';$('#tk').style.opacity=0;$('#ta').style.opacity=0}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)};

/* ----- steps ----- */
const stp=(c)=>c.progress&&c.progress.ch||{};
const chDone=(c,i)=>stp(c)[i]&&stp(c)[i].q!==undefined;
const chOpen=(c,i)=>i===0||chDone(c,i-1);
function stepsBody(c,st,pv){
  const ch=c.data.chapters,head=hdr(c,pv),P=stp(c);
  if(st.mode==='out'){
    const cur=ch.findIndex((x,i)=>!chDone(c,i));
    if(c.look==='path'){
      const items=[];
      ch.forEach((x,ci)=>{
        const lk=!chOpen(c,ci),lv=(P[ci]&&P[ci].l)||0;
        x.lessons.forEach((l,li)=>{const d=chDone(c,ci)||li<lv,n=!lk&&!d&&li===lv;items.push(`<button class="it ${d?'d':''} ${n?'n':''} ${lk?'lk':''}" data-act="schap" data-ci="${ci}" data-li="${li}"><b>${esc(l.title)}</b><span>${esc(x.title)}${n?' · ▶ '+t('youarehere'):''}</span></button>`)});
        items.push(`<button class="it q ${lk?'lk':''}" data-act="schap" data-ci="${ci}" data-li="${x.lessons.length}"><b>★ ${t('quiz')}: ${esc(x.title)}</b><span>${chDone(c,ci)?num(P[ci].q)+'%':num(x.quiz.length)+' '+t('qof')}</span></button>`)});
      return head+`<div class="tl">${items.join('')}</div>`}
    return head+`<div class="list" style="padding:4px 0">${ch.map((x,ci)=>{const lk=!chOpen(c,ci),dn=chDone(c,ci),lv=(P[ci]&&P[ci].l)||0;
      return `<button class="chp ${dn?'dn':''} ${lk?'lk':''} ${ci===cur?'cu':''}" data-act="schap" data-ci="${ci}" data-li="${Math.min(lv,x.lessons.length)}"><div class="hd"><div class="nb">${dn?'✓':lk?'🔒':num(ci+1)}</div><div><b>${esc(x.title)}</b><span>${num(x.lessons.length)} ${t('lessons')} · ${t('quiz')}</span></div></div>${ci===cur&&!pv||ci===cur?`<div class="ls">${x.lessons.map((l,li)=>`<div class="${li<lv?'d':''}">${li<lv?'✓':'○'} ${esc(l.title)}</div>`).join('')}<div class="q">★ ${t('quiz')}</div></div>`:''}</button>`}).join('')}</div>`}
  const x=ch[st.ci],tot=x.lessons.length;
  if(st.mode==='lesson'){const l=x.lessons[st.li],ck=lessonChunks(st),sub=ck?(st.sub<0?ck.length-1:st.sub||0):0,body=ck?ck[sub]:l.text,showKey=!ck||sub===ck.length-1;
    return `<div class="wh"><button class="back" data-act="cback"><span class="ar">‹</span></button><div class="ttl">${esc(x.title)}</div></div><div class="lp"><div class="segs">${[...Array(tot+1).keys()].map(i=>`<i class="${i<=st.li?'on':''}"></i>`).join('')}</div><div class="tag2">${t('lesson').toUpperCase()} ${num(st.li+1)} ${t('of')} ${num(tot)}</div><h2>${esc(l.title)}</h2><div class="lbody"><p>${nl(body)}</p>${l.key&&showKey?`<div class="key">💡 ${esc(l.key)}</div>`:''}</div></div><div class="wf row"><button class="btn l" style="flex:1" data-act="slprev" ${st.li||sub?'':'disabled'}>${t('back')}</button><button class="btn" style="flex:2" data-act="slnext">${ck&&sub<ck.length-1?t('next'):st.li<tot-1?t('next'):t('startquiz')}</button></div>`}
  if(st.mode==='quiz'){const q=x.quiz[st.qi],ans=st.pick!=null,ok=ans&&st.pick===q.a;
    return `<div class="wh"><button class="back" data-act="cback"><span class="ar">‹</span></button><div class="ttl">${t('quiz')} · ${esc(x.title)}</div></div><div class="lp"><div class="segs">${x.quiz.map((_,i)=>`<i class="${i<=st.qi?'on':''}"></i>`).join('')}</div><div class="tag2" style="color:#e08a1e">${t('qof').toUpperCase()} ${num(st.qi+1)} ${t('of')} ${num(x.quiz.length)}</div><h2 style="font-size:23px">${esc(q.q)}</h2><div class="lbody">${q.o.map((o,j)=>`<button class="opt ${ans?(j===q.a?'ok':j===st.pick?'no':'dim'):''}" ${ans?'':`data-act="sq" data-j="${j}"`}>${esc(o)}</button>`).join('')}${ans?`<div class="fb ${ok?'ok':'no'}"><b>${ok?t('correct'):t('notq')}</b>${q.why?'<br>'+esc(q.why):''}</div>`:''}</div></div>${ans?`<div class="wf"><button class="btn g" data-act="sqnext">${t('cont')}</button></div>`:''}`}
  const p=Math.round(100*st.score/x.quiz.length),stars=p>=90?3:p>=60?2:1;
  return `<div class="wh"><button class="back" data-act="cback"><span class="ar">‹</span></button><div class="ttl">${esc(x.title)}</div></div><div class="res"><div class="stars">${'⭐'.repeat(stars)}</div><h2>${t('chdone')}</h2><div class="sc2">${num(p)}%</div><p class="sub">${num(st.score)} ${t('of')} ${num(x.quiz.length)}</p></div><div class="wf"><button class="btn g" data-act="sdone2">${st.ci<ch.length-1?t('nextch'):t('review')}</button></div>`}
A.schap=el=>{const ci=+el.dataset.ci,li=+el.dataset.li,c=CV.c,x=c.data.chapters[ci];if(!chOpen(c,ci))return toast(t('locked'));
  Object.assign(CV.st,{ci,pick:null,score:0,qi:0,sub:0});if(li>=x.lessons.length){CV.st.mode='quiz'}else{CV.st.mode='lesson';CV.st.li=li}draw()};
const lessonChunks=st=>(CV.chunks||{})[st.ci+'.'+st.li]||null;
A.slprev=()=>{const st=CV.st,ck=lessonChunks(st),sub=ck?(st.sub<0?ck.length-1:st.sub||0):0;if(ck&&sub>0){st.sub=sub-1}else{st.li--;st.sub=-1}draw()};
A.slnext=()=>{const c=CV.c,st=CV.st,x=c.data.chapters[st.ci],ck=lessonChunks(st);if(ck){const sub=st.sub<0?ck.length-1:st.sub||0;if(sub<ck.length-1){st.sub=sub+1;return draw()}}st.sub=0;P=Object.assign({},stp(c)),cur=Object.assign({},P[st.ci]);cur.l=Math.max(cur.l||0,st.li+1);P[st.ci]=cur;c.progress=Object.assign({},c.progress,{ch:P});saveProgress(c);
  if(st.li<x.lessons.length-1)st.li++;else{st.mode='quiz';st.qi=0;st.score=0;st.pick=null}draw()};
A.sq=el=>{const st=CV.st,q=CV.c.data.chapters[st.ci].quiz[st.qi];st.pick=+el.dataset.j;if(st.pick===q.a)st.score++;draw()};
A.sqnext=()=>{const c=CV.c,st=CV.st,x=c.data.chapters[st.ci];st.pick=null;
  if(st.qi<x.quiz.length-1){st.qi++;return draw()}
  const P=Object.assign({},stp(c)),cur=Object.assign({},P[st.ci]);cur.q=Math.round(100*st.score/x.quiz.length);P[st.ci]=cur;c.progress=Object.assign({},c.progress,{ch:P});saveProgress(c);st.mode='res';draw()};
A.sdone2=()=>{const st=CV.st;st.mode='out';draw()};

/* ---------- edit ---------- */
function items(type,d){
  if(type==='story')return d.stops.map((s,i)=>({t:s.title,p:['stops',i]}));
  if(type==='flash')return d.cards.map((s,i)=>({t:s.f,p:['cards',i]}));
  const out=[];d.chapters.forEach((c,ci)=>{out.push({h:c.title,ci});c.lessons.forEach((l,li)=>out.push({t:l.title,p:['chapters',ci,'lessons',li]}))});return out}
const at=(o,p)=>p.reduce((a,k)=>a[k],o);
V.edit=()=>{const e=EDIT;return `<div class="wh"><button class="back" data-act="ebackbtn"><span class="ar">‹</span></button><h1 style="font-size:22px;flex:1">${t('edit')}</h1></div><div class="list">
${items(e.c.type,e.data).map((x,i)=>x.h!=null?`<div class="chh">${t('chapter')} ${num(x.ci+1)}: ${esc(x.h)}</div>`:`<div class="lsn"><div class="t">${esc(x.t)}</div><div class="e"><button data-act="eitem" data-p="${x.p.join('.')}">✏️</button><button data-act="edel" data-p="${x.p.join('.')}">🗑️</button></div></div>`).join('')}</div><div class="wf"><div class="row" style="margin-bottom:8px"><button class="btn l sm" style="flex:1" data-act="etitle">${t('coursetitle')}</button><button class="btn l sm" style="flex:1" data-act="eaisheet">${t('aib')}</button></div><button class="btn g" data-act="esave">${t('save')}</button></div>`};
A.etitle=()=>sheet(`<label class="fld"><b>${t('coursetitle')}</b><input id="et" value="${esc(EDIT.title)}" maxlength="120"></label><div class="row"><button class="btn l sm" data-act="close">${t('cancel')}</button><button class="btn sm" data-act="etitleok">${t('save')}</button></div><div class="lnk" style="color:var(--bad);margin-top:12px" data-act="edelc">${t('delcourse')}</div>`);
A.etitleok=()=>{EDIT.title=($('#et').value||'').trim()||EDIT.title;closeSheet()};
A.eaisheet=()=>sheet(`<label class="fld" style="border-color:var(--pri)"><b>${t('aiask')}</b><textarea id="ai" rows="3" placeholder="${esc(t('aiph'))}"></textarea></label><div class="row"><button class="btn l sm" data-act="close">${t('cancel')}</button><button class="btn sm" id="aigo" data-act="eai">${t('aigo')}</button></div>`);
A.editc=el=>{const c=COURSES.find(x=>x.id===el.dataset.id)||CV&&CV.c;EDIT={c,title:c.title,data:JSON.parse(JSON.stringify(c.data))};go('edit')};
A.ebackbtn=()=>{EDIT=null;back()};
const P=s=>s.split('.').map(x=>/^\d+$/.test(x)?+x:x);
A.eitem=el=>{
  const p=P(el.dataset.p),o=at(EDIT.data,p),ty=EDIT.c.type;
  const fields=o.flow?[['title',t('ltitle'),o.title]]:ty==='flash'?[['f',t('front'),o.f],['b',t('backs'),o.b]]:(o.pages&&o.pages.length?[['title',t('ltitle'),o.title]].concat(...o.pages.map((pg,k)=>[['pages.'+k+'.text',t('ltext')+' '+num(k+1),pg.text]].concat(pg.ex?[['pages.'+k+'.ex',t('exm'),pg.ex]]:[]).concat(pg.key?[['pages.'+k+'.key',t('tip'),pg.key]]:[]))):[['title',t('ltitle'),o.title],['text',t('ltext'),o.text]].concat(ty==='steps'?[['key',t('lkey'),o.key||'']]:[]));
  sheet(`<h3>✏️</h3>${fields.map(f=>`<label class="fld"><b>${f[1]}</b><textarea data-f="${f[0]}" rows="${f[0]==='text'?5:2}">${esc(f[2])}</textarea></label>`).join('')}<div class="row"><button class="btn l sm" data-act="close">${t('cancel')}</button><button class="btn sm" data-act="eitemok" data-p="${el.dataset.p}">${t('save')}</button></div>`)};
A.eitemok=el=>{const o=at(EDIT.data,P(el.dataset.p));layer.querySelectorAll('[data-f]').forEach(f=>{const v=f.value.trim(),pp=P(f.dataset.f),last=pp.pop(),tgt=at(o,pp);if(v||last==='key')tgt[last]=v});closeSheet();draw()};
A.edel=async el=>{
  const p=P(el.dataset.p),ty=EDIT.c.type,arr=at(EDIT.data,p.slice(0,-1)),min=ty==='story'?3:ty==='flash'?4:1;
  if(arr.length<=min)return toast(t('locked2'));
  if(await ask(t('delq'),t('del'),true)){arr.splice(p[p.length-1],1);draw()}};
A.eai=async()=>{
  const ins=$('#ai').value.trim();if(!ins||BUSY)return;BUSY=true;const b=$('#aigo');b.disabled=true;b.textContent=t('wait');
  try{EDIT.data=await callBuild({mode:'edit',type:EDIT.c.type,lang:EDIT.c.lang,data:EDIT.data,instruction:ins});closeSheet();draw();toast(t('aiok'))}
  catch(e){toast(t('e_'+(['limit','busy','signin'].includes(e.message)?e.message:'api')));b.disabled=false;b.textContent=t('aigo')}
  finally{BUSY=false}};
A.esave=async()=>{
  const title=EDIT.title||EDIT.c.title,c=EDIT.c;
  const {error}=await sb.from('cm_courses').update({title,data:EDIT.data,updated_at:new Date().toISOString()}).eq('id',c.id);
  if(error)return toast(t('e_api'));
  c.title=title;c.data=EDIT.data;if(CV&&CV.c.id===c.id){CV.c=c;CV.st=initState(c)}toast(t('saved'));EDIT=null;
  if(STACK.length&&STACK[STACK.length-1].name==='course'){back()}else reset('home')};
A.edelc=async()=>{if(await ask(t('delcq'),t('del'),true)){const id=EDIT.c.id;const {error}=await sb.from('cm_courses').delete().eq('id',id);if(error)return toast(t('e_api'));COURSES=COURSES.filter(x=>x.id!==id);EDIT=null;CV=null;reset('home')}};

/* ---------- settings ---------- */
V.settings=()=>`<div class="wh"><h1 style="font-size:26px;padding:6px 2px">${t('settings')}</h1></div><div class="wc"><div class="cc" style="cursor:default"><div class="ic" style="background:#dbe8ff">👩‍🏫</div><div class="tx"><b>${esc(USER&&USER.name)}</b></div></div>
<div class="lbl">${t('lang2')}</div><div class="seg"><button class="${LANG==='en'?'on':''}" data-act="ulang" data-l="en">English</button><button class="${LANG==='ar'?'on':''}" data-act="ulang" data-l="ar">العربية</button></div>
<div class="lbl">${t('colors')}</div><div class="seg">${['auto','light','dark'].map(x=>`<button class="${THEME===x?'on':''}" data-act="utheme" data-v="${x}">${t(x)}</button>`).join('')}</div>
<button class="btn l" style="margin-top:30px;color:var(--bad)" data-act="logout">${t('logout')}</button></div>${navbar('s')}`;
A.ulang=el=>{LANG=el.dataset.l;ls.set('cm-lang',LANG);applyLook();draw()};
A.utheme=el=>{THEME=el.dataset.v;ls.set('cm-theme',THEME);applyLook();draw()};
A.logout=async()=>{try{await sb.auth.signOut()}catch(e){}USER=null;COURSES=[];CV=null;reset('auth','in')};

/* ---------- start ---------- */
(async function init(){
  applyLook();draw();
  try{
    const {data}=await sb.auth.getSession();
    if(data.session){const u=data.session.user;USER={id:u.id,name:(u.user_metadata&&u.user_metadata.username)||''};await loadCourses();reset('home')}else reset('auth','in');
  }catch(e){reset('auth','in')}
  sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_OUT'&&USER){USER=null;reset('auth','in')}});
})();
