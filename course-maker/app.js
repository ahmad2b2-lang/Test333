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
let LANG=ls.get('cm-lang','ar');
let THEME=ls.get('cm-theme','auto');
function applyLook(){const r=document.documentElement;r.lang=LANG;r.dir=LANG==='ar'?'rtl':'ltr';if(THEME==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',THEME)}
const D={en:{
tag:'Make a course from your notes',yourname:'Your name',password:'Password',login:'Log in',create:'Create account',newhere:'New here? Create an account',have:'Have an account? Log in',
badname:'Use 3 to 30 letters, without @.',badpw:'The password needs 6 or more characters.',taken:'That name is taken. Try another.',wrong:'Wrong name or password.',noconn:'No connection. Check the internet.',wait:'One moment…',
courses:'Courses',settings:'Settings',mycourses:'My Courses',nocourses:'No courses yet',nocoursesd:"Let's make your first one.\nWe will guide you step by step.",firstc:'Make my first course',newc:'New course',
w1:'Add your lesson',w1d:'Show us what to teach',cam:'Take a photo',gal:'Choose from phone',photos:'Photos added',isall:'Is this everything?',next:'Next',nophoto:'Add at least one photo',maxp:'You can add up to 8 photos',
w3:'How should it feel?',w3d:'Tap one',w4:'Pick a look',w4d:'Swipe to see each one',pick:'Pick this one',
w5:'Name it',lang:'Language',mk:'Make my course',coursename:'Course name',nameph:'The AI names it if empty',
building:'Making your course…',about:'About 1 minute',b1:'Reading your photos',b2:'Finding the main ideas',b3:'Writing lessons',b4:'Adding questions',
ready:'Your course is ready!',start:'Start learning',fixit:'Check and fix the lessons',lessons:'lessons',
remove:'Remove',appname:'Course Maker',options:'Options',prev:'Previous',iam_t:'I am a teacher',iam_s:'I am a student',nostud:'Open the link your teacher sent you.',qtext:'Question text',delc2:'Delete this course',addpic:'Add a picture (optional)',delpic:'Remove the picture',editch:'Edit',addmore:'Add more',done:'Done',draft:'Draft',mine:'My courses',taking:'Courses I take',rv_title:'Check your course',rv_sub:'Read it first. Is it good?',rv_n:'items',looksgood:'It looks good',comments:'I have comments',editself:'Edit it myself',cm_ph:'What should change?',cm_go:'Send to the AI',cm_done:'Changed. Please read it again.',rightans:'Right answer',ready2:'Your course is ready',sharebtn:'Share with students',share:'Share',sharetitle:'Share this course',sharenote:'Students must log in or create an account to open it.',copy:'Copy link',copied:'Link copied',stopshare:'Stop sharing',openc:'Open the course',needlogin:'Log in or create an account to open this course.',badlink:'This link does not work. Ask the teacher for a new one.',editb:'Edit',later:'Back to my courses',e_limit:'You made many courses today. Please try again tomorrow.',e_unreadable:'We could not read the photos. Try clearer photos.',e_busy:'The AI is busy. Please try again in a minute.',e_api:'Something went wrong. Please try again.',e_signin:'Please log in again.',tryagain:'Try again',
story:'Story',storyd:'A journey to follow',flash:'Flash Cards',flashd:'Quick memory practice',steps:'Step by Step',stepsd:'Lessons and quizzes',
winding:'Winding Path',windingd:'Follow the path, stop by stop',space:'Space Journey',spaced:'Travel from planet to planet',metro:'Metro Line',metrod:'Each lesson is a station',mountain:'Mountain Climb',mountaind:'Climb camp by camp to the top',mind:'Mind Map',mindd:'All the ideas around one topic',planet:'3D Planet',planetd:'Explore the places of a planet',
flip:'Flip Cards',flipd:'Tap to flip, then say if you know it',swipek:'Swipe Cards',swiped:'Swipe right if you know it',smart:'Smart Review',smartd:'Missed cards come back sooner',match:'Match Game',matchd:'Match each word with its meaning',
list:'Chapter List',listd:'Simple and clear',path:'Learning Path',pathd:'A line of steps',
stop:'Stop',locked:'Finish the one before first',cont:'Continue',again:'Try again',correct:'Correct!',notq:'Not quite',complete:'Course complete!',chdone:'Chapter complete!',
tap:'Tap to flip',gotit:'I know it',notyet:'Show again',cardof:'Card',of:'of',alldone:'All done!',studyagain:'Study again',known:'You know',cards:'cards',
box1:'New',box2:'Learning',box3:'Almost',box4:'Known',tries:'Tries',pairs:'pairs matched',playagain:'Next round',
chapter:'Chapter',lesson:'Lesson',quiz:'Quiz',back:'Back',finish:'Finish',startquiz:'Start the quiz',score:'Score',nextch:'Next chapter',review:'Back to chapters',locked2:'Locked',qof:'Question',youarehere:'YOU ARE HERE',
edit:'Fix the lessons',editd:'Tap Edit to change one',aiask:'Ask the AI to fix something',aiph:'e.g. Make lesson 2 easier',aigo:'Ask',aiok:'Done! Check the lessons.',save:'Save',saved:'Saved',del:'Delete',cancel:'Cancel',delq:'Delete this?',delcourse:'Delete this course',delcq:'Delete the whole course?',coursetitle:'Course title',front:'Front',backs:'Back',ltitle:'Title',ltext:'Lesson text',lkey:'Remember',
setname:'Name',lang2:'Language',colors:'Colors',auto:'Auto',light:'Light',dark:'Dark',logout:'Log out',
},ar:{
tag:'اصنع دورة من ملاحظاتك',yourname:'اسمك',password:'كلمة المرور',login:'دخول',create:'إنشاء حساب',newhere:'جديد هنا؟ أنشئ حسابًا',have:'عندك حساب؟ ادخل',
badname:'الاسم من ٣ إلى ٣٠ حرفًا بدون @.',badpw:'كلمة المرور ٦ أحرف أو أكثر.',taken:'هذا الاسم مستخدم. جرّب غيره.',wrong:'الاسم أو كلمة المرور غير صحيحة.',noconn:'لا يوجد اتصال. تحقق من الإنترنت.',wait:'لحظة…',
courses:'الدورات',settings:'الإعدادات',mycourses:'دوراتي',nocourses:'لا توجد دورات بعد',nocoursesd:'لنصنع أول دورة.\nسنرشدك خطوة بخطوة.',firstc:'اصنع أول دورة',newc:'دورة جديدة',
w1:'أضف درسك',w1d:'أرنا ما تريد تدريسه',cam:'التقط صورة',gal:'اختر من الهاتف',photos:'الصور المضافة',isall:'هل هذا كل شيء؟',next:'التالي',nophoto:'أضف صورة واحدة على الأقل',maxp:'يمكنك إضافة ٨ صور كحد أقصى',
w3:'كيف تريدها؟',w3d:'اضغط على واحد',w4:'اختر الشكل',w4d:'اسحب لترى كل شكل',pick:'اختر هذا',
w5:'سمّها',lang:'اللغة',mk:'اصنع دورتي',coursename:'اسم الدورة',nameph:'اتركه فارغًا ليختار الذكاء الاصطناعي اسمًا',
building:'جارٍ صنع دورتك…',about:'حوالي دقيقة',b1:'قراءة الصور',b2:'إيجاد الأفكار الرئيسية',b3:'كتابة الدروس',b4:'إضافة الأسئلة',
ready:'دورتك جاهزة!',start:'ابدأ التعلم',fixit:'راجع الدروس وعدّلها',lessons:'دروس',
remove:'إزالة',appname:'صانع الدورات',options:'خيارات',prev:'السابق',iam_t:'أنا معلم',iam_s:'أنا طالب',nostud:'افتح الرابط الذي أرسله لك معلمك.',qtext:'نص السؤال',delc2:'حذف هذه الدورة',addpic:'أضف صورة (اختياري)',delpic:'إزالة الصورة',editch:'تعديل',addmore:'أضف المزيد',done:'تم',draft:'مسودة',mine:'دوراتي',taking:'دورات أدرسها',rv_title:'راجع دورتك',rv_sub:'اقرأها أولًا. هل هي جيدة؟',rv_n:'عناصر',looksgood:'تبدو جيدة',comments:'لدي ملاحظات',editself:'سأعدّلها بنفسي',cm_ph:'ماذا تريد أن يتغير؟',cm_go:'أرسل إلى الذكاء الاصطناعي',cm_done:'تم التغيير. اقرأها مرة أخرى.',rightans:'الإجابة الصحيحة',ready2:'دورتك جاهزة',sharebtn:'شارك مع الطلاب',share:'مشاركة',sharetitle:'شارك هذه الدورة',sharenote:'على الطلاب تسجيل الدخول أو إنشاء حساب لفتحها.',copy:'نسخ الرابط',copied:'تم نسخ الرابط',stopshare:'إيقاف المشاركة',openc:'افتح الدورة',needlogin:'سجّل الدخول أو أنشئ حسابًا لفتح هذه الدورة.',badlink:'هذا الرابط لا يعمل. اطلب رابطًا جديدًا من المعلم.',editb:'تعديل',later:'العودة إلى دوراتي',e_limit:'صنعت دورات كثيرة اليوم. حاول غدًا.',e_unreadable:'لم نستطع قراءة الصور. جرّب صورًا أوضح.',e_busy:'الذكاء الاصطناعي مشغول. حاول بعد دقيقة.',e_api:'حدث خطأ. حاول مرة أخرى.',e_signin:'سجّل الدخول من جديد.',tryagain:'حاول مرة أخرى',
story:'قصة',storyd:'رحلة تتبعها',flash:'بطاقات',flashd:'تدريب سريع للذاكرة',steps:'خطوة بخطوة',stepsd:'دروس واختبارات',
winding:'الطريق المتعرج',windingd:'اتبع الطريق محطة محطة',space:'رحلة فضائية',spaced:'سافر من كوكب إلى كوكب',metro:'خط المترو',metrod:'كل درس محطة',mountain:'تسلق الجبل',mountaind:'اصعد معسكرًا بعد معسكر',mind:'خريطة ذهنية',mindd:'كل الأفكار حول موضوع واحد',planet:'كوكب ثلاثي الأبعاد',planetd:'استكشف أماكن الكوكب',
flip:'بطاقات تقلب',flipd:'اضغط لتقلب ثم قل هل تعرفها',swipek:'بطاقات السحب',swiped:'اسحب يمينًا إن كنت تعرفها',smart:'مراجعة ذكية',smartd:'البطاقات الخاطئة تعود أسرع',match:'لعبة المطابقة',matchd:'طابق كل كلمة مع معناها',
list:'قائمة الفصول',listd:'بسيطة وواضحة',path:'مسار التعلم',pathd:'خط من الخطوات',
stop:'محطة',locked:'أنهِ التي قبلها أولًا',cont:'متابعة',again:'حاول مرة أخرى',correct:'صحيح!',notq:'ليس تمامًا',complete:'اكتملت الدورة!',chdone:'اكتمل الفصل!',
tap:'اضغط للقلب',gotit:'أعرفها',notyet:'أظهرها مرة أخرى',cardof:'بطاقة',of:'من',alldone:'انتهيت!',studyagain:'ادرس من جديد',known:'تعرف',cards:'بطاقات',
box1:'جديدة',box2:'تتعلم',box3:'تقريبًا',box4:'معروفة',tries:'المحاولات',pairs:'أزواج مطابقة',playagain:'الجولة التالية',
chapter:'الفصل',lesson:'الدرس',quiz:'اختبار',back:'رجوع',finish:'إنهاء',startquiz:'ابدأ الاختبار',score:'النتيجة',nextch:'الفصل التالي',review:'العودة للفصول',locked2:'مقفل',qof:'سؤال',youarehere:'أنت هنا',
edit:'عدّل الدروس',editd:'اضغط تعديل للتغيير',aiask:'اطلب من الذكاء الاصطناعي إصلاح شيء',aiph:'مثال: اجعل الدرس ٢ أسهل',aigo:'اطلب',aiok:'تم! راجع الدروس.',save:'حفظ',saved:'تم الحفظ',del:'حذف',cancel:'إلغاء',delq:'حذف هذا؟',delcourse:'حذف هذه الدورة',delcq:'حذف الدورة كلها؟',coursetitle:'اسم الدورة',front:'الوجه',backs:'الخلف',ltitle:'العنوان',ltext:'نص الدرس',lkey:'تذكّر',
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
const TYPES=[{id:'story'},{id:'flash'},{id:'steps'}];
const initial=s=>esc([...String(s||'?').trim()][0]||'?').toUpperCase();
const LOOKS={story:['winding','space','metro','mountain','mind','planet'],flash:['flip','swipek','smart','match'],steps:['list','path']};
const LOOKCLASS={swipek:'swipe'};
const TCOL={story:'#dbe8ff',flash:'#ffe3ef',steps:'#e2f7ea'};

/* ---------- state + router ---------- */
let USER=null, COURSES=[], WIZ={photos:[],type:null,look:null,name:'',lang:LANG}, CV=null, EDIT=null, BUSY=false;
let CUR={name:'splash'}, STACK=[];
const V={}, AF={}, A={};
function go(name,arg,o){if(!(o&&o.replace))STACK.push(CUR);CUR={name,arg};draw()}
function back(){CUR=STACK.pop()||{name:'home'};draw()}
function reset(name,arg){STACK=[];CUR={name,arg};draw()}
function draw(){const f=V[CUR.name];app.innerHTML='<section class="s">'+f(CUR.arg)+'</section>';const a=AF[CUR.name];if(a)a(CUR.arg)}
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const f=A[el.dataset.act];if(f)f(el,e)});
function toast(m){const d=document.createElement('div');d.className='toast';d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),1800)}
function sheet(html,dir){layer.innerHTML='<div class="ov"><div class="sheet"'+(dir?' dir="'+dir+'"':'')+'>'+html+'</div></div>'}
function closeSheet(){layer.innerHTML=''}
A.close=closeSheet;
function ask(msg,okLabel,danger){return new Promise(res=>{sheet(`<h3>${esc(msg)}</h3><div class="row"><button class="btn l sm" data-act="no">${t('cancel')}</button><button class="btn sm ${danger?'r':''}" data-act="yes">${esc(okLabel)}</button></div>`);A.yes=()=>{closeSheet();res(true)};A.no=()=>{closeSheet();res(false)}})}
const wh=(step,backAct)=>`<div class="wh"><button class="back" data-act="${backAct||'back'}"><span class="ar">‹</span></button><div class="dots">${[1,2,3,4,5].map(i=>`<i class="${i<=step?'on':''}"></i>`).join('')}</div><div class="stp">${num(step)} ${t('of')} ${num(5)}</div></div>`;

/* ---------- auth ---------- */
const unorm=u=>String(u).normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
async function emailFor(u){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(unorm(u)));return 'u'+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,40)+'@teachers.coursemaker.local'}
V.auth=mode=>`<div class="wc center"><h1 style="font-size:36px">${t('appname')}</h1><p class="sub">${t('tag')}</p>${PENDING?`<div class="fb ok" style="text-align:start">${t('needlogin')}</div>`:''}
<label class="fld"><b>${t('yourname')}</b><input id="au" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
<label class="fld"><b>${t('password')}</b><input id="ap" type="password" autocomplete="${mode==='up'?'new-password':'current-password'}"></label>${mode==='up'?`<div class="row" style="margin-bottom:10px"><button class="tg ${ROLE==='teacher'?'on':''}" style="font-size:16px;padding:12px 4px" data-act="role" data-r="teacher">${t('iam_t')}</button><button class="tg ${ROLE==='student'?'on':''}" style="font-size:16px;padding:12px 4px" data-act="role" data-r="student">${t('iam_s')}</button></div>`:''}<div class="err" id="ae"></div></div>
<div class="wf"><button class="btn" id="ago" data-act="doauth" data-mode="${mode}">${mode==='up'?t('create'):t('login')}</button><div class="lnk" data-act="authmode" data-mode="${mode==='up'?'in':'up'}">${mode==='up'?t('have'):t('newhere')}</div></div>`;
let ROLE='teacher';
A.authmode=el=>{ROLE=PENDING?'student':'teacher';reset('auth',el.dataset.mode)};
A.role=el=>{ROLE=el.dataset.r;document.querySelectorAll('[data-act=role]').forEach(b=>b.classList.toggle('on',b.dataset.r===ROLE))};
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
    USER={id:data.user.id,name:(data.user.user_metadata&&data.user.user_metadata.username)||u,role:(data.user.user_metadata&&data.user.user_metadata.role)||'teacher'};
    if(up){try{await sb.auth.updateUser({data:{role:ROLE}});USER.role=ROLE}catch(e){}}
    await afterLogin();
  }catch(e){fail(t('noconn'))}
};
V.splash=()=>'<div class="wc center"><h1 style="font-size:36px">'+t('appname')+'</h1></div>';

/* ---------- courses data ---------- */
let JOINED=[],PENDING=ls.get('cm-pending','');
try{PENDING=sessionStorage.getItem('cm-pending')||''}catch(e){PENDING=''}
async function loadCourses(){const {data}=await sb.from('cm_courses').select('*').order('created_at',{ascending:false});COURSES=data||[];try{const r=await sb.rpc('cm_my_joined');JOINED=Array.isArray(r.data)?r.data:[]}catch(e){JOINED=[]}}
async function afterLogin(){await loadCourses();if(PENDING){const code=PENDING;PENDING='';try{sessionStorage.removeItem('cm-pending')}catch(e){}reset('home');await openShared(code)}else reset('home')}
async function openShared(code){
  try{const {data,error}=await sb.rpc('cm_open_shared',{p_code:code});if(error||!data){toast(t('badlink'));return}
    if(!data.owner){data.joined=true;if(!JOINED.find(x=>x.id===data.id))JOINED.unshift(data)}
    const c=data.owner?(COURSES.find(x=>x.id===data.id)||data):(JOINED.find(x=>x.id===data.id)||data);openCourse(c)}catch(e){toast(t('badlink'))}}
function pct(c){const p=c.progress||{},d=c.data||{};
  if(c.type==='story'){const n=(d.stops||[]).length||1;return Math.round(100*Math.min(p.done||0,n)/n)}
  if(c.type==='flash'){const n=(d.cards||[]).length||1;return Math.round(100*(c.look==='smart'?(p.boxes||[]).filter(b=>b>=3).length:(p.known||[]).length)/n)}
  const ch=d.chapters||[];return Math.round(100*ch.filter((x,i)=>p.ch&&p.ch[i]&&p.ch[i].q!==undefined).length/(ch.length||1))}
let saveT=null;
function saveProgress(c){clearTimeout(saveT);if(c.joined){saveT=setTimeout(()=>sb.rpc('cm_save_joined',{p_course:c.id,p_progress:c.progress}).then(()=>{},()=>{}),700);return}saveT=setTimeout(()=>sb.from('cm_courses').update({progress:c.progress,updated_at:new Date().toISOString()}).eq('id',c.id).then(()=>{},()=>{}),700)}

/* ---------- home ---------- */
const navbar=a=>`<div class="nav"><button class="${a==='h'?'a':''}" data-act="tohome">${t('courses')}</button><button class="${a==='s'?'a':''}" data-act="tosettings">${t('settings')}</button></div>`;
A.tohome=()=>reset('home');A.tosettings=()=>reset('settings');
const cardH=c=>`<button class="cc" data-act="open" data-id="${c.id}"><div class="ic" style="background:${TCOL[c.type]}">${initial(c.title)}</div><div class="tx"><b>${esc(c.title)}</b><span class="pill">${t(c.type)}</span>${c.status==='draft'?' <span class="pill" style="background:#fff0d6;color:#a86a00">'+t('draft')+'</span>':''}<div class="pb"><i style="width:${pct(c)}%"></i></div></div></button>`;
V.home=()=>{
  const stu=USER&&USER.role==='student',title=stu?t('courses'):t('mycourses'),head=`<div class="wh"><h1 style="font-size:26px;padding:6px 2px">${title}</h1></div>`;
  if(!COURSES.length&&!JOINED.length)return head+`<div class="wc center"><h2>${t('nocourses')}</h2><p class="sub">${stu?t('nostud'):nl(t('nocoursesd'))}</p></div>${stu?'':`<div class="wf"><button class="btn g" data-act="newc">${t('firstc')}</button></div>`}${navbar('h')}`;
  const both=COURSES.length&&JOINED.length;
  return head+`<div class="list">${COURSES.map(cardH).join('')}${JOINED.length?(both?`<div class="chh">${t('taking')}</div>`:'')+JOINED.map(cardH).join(''):''}</div>${stu?'':`<div class="wf"><button class="btn g" data-act="newc">${t('newc')}</button></div>`}${navbar('h')}`};
A.newc=()=>{WIZ={photos:[],type:null,look:null,name:'',lang:LANG};STACK=[{name:'home'}];CUR={name:'w1'};draw()};
A.open=el=>{const c=COURSES.find(x=>x.id===el.dataset.id)||JOINED.find(x=>x.id===el.dataset.id);if(!c)return;if(c.status==='draft'&&!c.joined)go('review',c);else openCourse(c)};

/* ---------- wizard ---------- */
V.w1=()=>`${wh(1,'wback')}<div class="wc"><h2>${t('w1')}</h2><p class="sub">${t('w1d')}</p><button class="big" data-act="cam"><div>${t('cam')}</div></button><button class="big" data-act="gal"><div>${t('gal')}</div></button></div>`;
A.wback=()=>{STACK=[];reset('home')};
A.cam=()=>{$('#cam').click()};A.gal=()=>{$('#gal').click()};
async function toJpeg(file,MAX=1400,Q=.78){
  let bmp;try{bmp=await createImageBitmap(file)}catch(e){bmp=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file)})}
  const w=bmp.width,h=bmp.height,k=Math.min(1,MAX/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return c.toDataURL('image/jpeg',Q)}
async function addFiles(files){
  const fl=[...files].filter(f=>f.type.startsWith('image/'));let skipped=false;
  for(const f of fl){if(WIZ.photos.length>=8){skipped=true;break}try{WIZ.photos.push(await toJpeg(f))}catch(e){}}
  if(skipped)toast(t('maxp'));
  if(WIZ.photos.length){if(CUR.name==='w2')draw();else go('w2')}
}
$('#cam').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
$('#gal').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
V.w2=()=>`${wh(2)}<div class="wc"><h2>${t('photos')}: ${num(WIZ.photos.length)}</h2><p class="sub">${t('isall')}</p><div class="ph">${WIZ.photos.map((p,i)=>`<div style="background-image:url(${p})"><u data-act="rmph" data-i="${i}">${t('remove')}</u></div>`).join('')}${WIZ.photos.length<8?`<div class="add" data-act="gal">${t('addmore')}</div>`:''}</div></div><div class="wf"><button class="btn" data-act="w2next" ${WIZ.photos.length?'':'disabled'}>${t('next')}</button></div>`;
A.rmph=el=>{WIZ.photos.splice(+el.dataset.i,1);if(!WIZ.photos.length){back()}else draw()};
A.w2next=()=>{if(!WIZ.photos.length)return toast(t('nophoto'));go('w3')};

/* pager with real full-screen previews */
function pagerView(step,title,desc,items){
  return `${wh(step)}<div class="wc" style="padding:0 20px 0;flex:none"><h2 style="font-size:22px;margin:0">${title}</h2></div>
<div class="pager" id="pager">${items.map((it,i)=>`<div class="pg"><div class="frame" data-i="${i}"><div class="scr">${previewScreen(it)}</div></div></div>`).join('')}</div>
<div class="pbar"><div class="pname" id="pname"></div><div class="pdesc" id="pdesc"></div><div class="pnav"><button class="lnk2" data-act="pgmove" data-d="-1">${t('prev')}</button><div class="pdots">${items.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div><button class="lnk2" data-act="pgmove" data-d="1">${t('next')}</button></div><button class="btn g" data-act="pick">${t('pick')}</button></div>`}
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
V.w3=()=>`${wh(3)}<div class="wc" style="justify-content:center"><h2>${t('w3')}</h2><p class="sub">${t('w3d')}</p>${TYPES.map(x=>`<button class="big" style="min-height:104px;font-size:24px" data-act="ptype" data-t="${x.id}"><div>${t(x.id)}<small>${t(x.id+'d')}</small></div></button>`).join('')}</div>`;
A.ptype=el=>{WIZ.type=el.dataset.t;WIZ.look=null;go('w4')};
V.w4=()=>pagerView(4,t('w4'),'',lookItems());
const lookItems=()=>LOOKS[WIZ.type].map(l=>({name:l,type:WIZ.type,look:l}));
AF.w4=()=>setupPager('look',lookItems());
A.pgmove=el=>{const pg=$('#pager');if(!pg)return;const i=Math.max(0,Math.min(PG.items.length-1,PG.i+(+el.dataset.d))),rtl=document.documentElement.dir==='rtl';pg.scrollTo({left:(rtl?-1:1)*i*pg.clientWidth,behavior:'smooth'})};
A.pick=()=>{const it=PG.items[PG.i];WIZ.look=it.look;go('w5')};
V.w5=()=>`${wh(5)}<div class="wc"><h2>${t('w5')}</h2><label class="fld" style="margin-top:12px"><b>${t('coursename')}</b><input id="cn" value="${esc(WIZ.name)}" maxlength="60" autocomplete="off" placeholder="${esc(t('nameph'))}"></label><div class="lbl">${t('lang')}</div><div class="row"><button class="tg ${WIZ.lang==='ar'?'on':''}" data-act="clang" data-l="ar">العربية</button><button class="tg ${WIZ.lang==='en'?'on':''}" data-act="clang" data-l="en">English</button></div></div><div class="wf"><button class="btn g" data-act="make">${t('mk')}</button></div>`;
A.clang=el=>{WIZ.name=$('#cn').value;WIZ.lang=el.dataset.l;draw()};

/* ---------- build ---------- */
function itemList(type,d){
  if(type==='story')return (d.stops||[]).map((o,i)=>[String(i),o]);
  if(type==='flash')return (d.cards||[]).map((o,i)=>[String(i),o]);
  return (d.chapters||[]).flatMap((c,ci)=>(c.lessons||[]).map((o,li)=>[ci+'.'+li,o]))}
async function editWithAI(type,lang,data,instruction){
  const imgs=itemList(type,data).filter(x=>x[1].img).map(x=>[x[0],x[1].img]);
  const clean=JSON.parse(JSON.stringify(data,(k,v)=>k==='img'?undefined:v));
  const out=await callBuild({mode:'edit',type,lang,data:clean,instruction});
  const m=new Map(itemList(type,out));imgs.forEach(([k,img])=>{const o=m.get(k);if(o)o.img=img});return out}
async function callBuild(body){
  const {data:{session}}=await sb.auth.getSession();if(!session)throw new Error('signin');
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),170000);
  try{const r=await fetch(SB_FN+'cm-build',{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',apikey:SB_KEY,authorization:'Bearer '+session.access_token},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error(j.e||'api');return j.data}
  finally{clearTimeout(to)}}
A.make=()=>{WIZ.name=($('#cn').value||'').trim();go('build')};
V.build=()=>`<div class="wc center" id="bw"><div class="ring"></div><h2 style="text-align:center">${t('building')}</h2><p class="sub" style="text-align:center">${t('about')}</p><div class="stps" style="text-align:start" id="bsteps">${[1,2,3,4].map(i=>`<div class="${i===1?'n':'w'}"><b>${num(i)}</b>${t('b'+i)}</div>`).join('')}</div></div>`;
AF.build=async()=>{
  if(BUSY)return;BUSY=true;let k=0;
  const tick=setInterval(()=>{k=Math.min(k+1,3);const st=$('#bsteps');if(!st)return;[...st.children].forEach((d,i)=>{d.className=i<k?'':i===k?'n':'w';d.firstChild.textContent=num(i+1)})},9000);
  try{
    const data=await callBuild({mode:'new',type:WIZ.type,lang:WIZ.lang,title:WIZ.name,images:WIZ.photos});
    const title=(WIZ.name||data.title||'Course').slice(0,120);
    const {data:row,error}=await sb.from('cm_courses').insert({title,type:WIZ.type,look:WIZ.look,lang:WIZ.lang,data,progress:{},status:'draft'}).select().single();
    if(error)throw new Error('api');
    COURSES.unshift(row);if(CUR.name!=='build'){toast(t('rv_title'));return}WIZ.done=row;STACK=[{name:'home'}];CUR={name:'review',arg:row};draw();
  }catch(e){const m=t('e_'+(['limit','unreadable','busy','signin'].includes(e.message)?e.message:'api'));
    if(CUR.name!=='build'){toast(m);return}
    const bw=$('#bw');if(bw)bw.innerHTML=`<h2 style="text-align:center">${esc(m)}</h2>`;
    const wf=document.createElement('div');wf.className='wf';wf.innerHTML=`<button class="btn" data-act="retry">${t('tryagain')}</button><div class="lnk" data-act="wback">${t('courses')}</div>`;if(app.firstChild)app.firstChild.appendChild(wf)}
  finally{clearInterval(tick);BUSY=false}};
A.retry=()=>{STACK.pop();CUR={name:'build'};draw()};
/* ----- review before a course is final, then share ----- */
function rvRows(c){
  const d=c.data,out=[];
  if(c.type==='story')d.stops.forEach((x,i)=>out.push({n:i+1,t:x.title,b:x.text,k:['stops',i]}));
  else if(c.type==='flash')d.cards.forEach((x,i)=>out.push({n:i+1,t:x.f,b:x.b,k:['cards',i]}));
  else d.chapters.forEach((ch,ci)=>{out.push({h:ch.title});ch.lessons.forEach((l,li)=>out.push({n:li+1,t:l.title,b:l.text,k:['chapters',ci,'lessons',li]}));out.push({n:0,t:t('quiz'),b:num(ch.quiz.length)+' '+t('qof'),k:['chapters',ci,'quiz']})});
  return out}
V.review=c=>{
  const rows=rvRows(c),cnt=rows.filter(r=>r.n).length;
  return `<div class="wh"><button class="back" data-act="wback"><span class="ar">‹</span></button><h1 style="font-size:22px;flex:1">${t('rv_title')}</h1></div><div class="wc" style="padding-bottom:0"><p class="sub" style="margin:0 0 4px">${t('rv_sub')}</p><div class="cc" style="cursor:default;padding:10px 14px"><div class="tx"><b>${esc(c.title)}</b><span class="pill">${t(c.type)}</span> <span class="pill">${t(c.look)}</span> <span class="pill">${num(cnt)} ${t('rv_n')}</span></div></div><div class="list" style="padding:4px 0">${rows.map((r,i)=>r.h!=null?`<div class="chh">${t('chapter')}: ${esc(r.h)}</div>`:`<button class="cc" style="padding:12px 14px;margin-bottom:8px" data-act="rvopen" data-i="${i}"><div class="ic" style="width:40px;height:40px;font-size:16px;background:var(--soft)">${r.n?num(r.n):'?'}</div><div class="tx"><b style="font-size:16px;margin-bottom:2px">${esc(r.t)}</b><span style="font-size:13px;color:var(--mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(r.b)}</span></div></button>`).join('')}</div></div>
<div class="wf"><button class="btn g" data-act="approve" data-id="${c.id}">${t('looksgood')}</button><div class="row" style="margin-top:10px"><button class="btn l sm" data-act="rvcomment" data-id="${c.id}">${t('comments')}</button><button class="btn l sm" data-act="editc" data-id="${c.id}">${t('editself')}</button></div><div class="lnk" style="color:var(--bad);margin-top:4px;padding:4px" data-act="cdel" data-id="${c.id}">${t('delc2')}</div></div>`};
A.rvopen=el=>{
  const c=CUR.arg,r=rvRows(c)[+el.dataset.i],o=at(c.data,r.k);let h;
  if(c.type==='flash')h=`<h3>${esc(o.f)}</h3>${o.img?`<img class="pimg" src="${o.img}">`:''}<p>${nl(o.b)}</p>`;
  else if(Array.isArray(o))h=`<h3>${t('quiz')}</h3>`+o.map((q,i)=>`<div class="chh" style="margin-top:6px">${num(i+1)}. ${esc(q.q)}</div><p style="margin:0 0 8px">${t('rightans')}: <b>${esc(q.o[q.a])}</b></p>`).join('');
  else{h=`<h3>${esc(o.title)}</h3>${o.img?`<img class="pimg" src="${o.img}">`:''}<p>${nl(o.text)}</p>`+(o.key?`<div class="key">${esc(o.key)}</div>`:'');if(o.q)h+=`<div class="chh">${esc(o.q.q)}</div><p>${t('rightans')}: <b>${esc(o.q.o[o.q.a])}</b></p>`}
  sheet(h+`<button class="btn l sm" data-act="close">${t('cancel')}</button>`)};
A.rvcomment=el=>{sheet(`<h3>${t('comments')}</h3><label class="fld"><b>${t('cm_ph')}</b><textarea id="cmt" rows="4"></textarea></label><div class="row"><button class="btn l sm" data-act="close">${t('cancel')}</button><button class="btn sm" id="cmgo" data-act="rvsend" data-id="${el.dataset.id}">${t('cm_go')}</button></div>`)};
A.rvsend=async el=>{
  const ins=($('#cmt').value||'').trim();if(!ins||BUSY)return;BUSY=true;const b=$('#cmgo');b.disabled=true;b.textContent=t('wait');
  const c=COURSES.find(x=>x.id===el.dataset.id);
  try{const data=await editWithAI(c.type,c.lang,c.data,ins);
    const {error}=await sb.from('cm_courses').update({data,updated_at:new Date().toISOString()}).eq('id',c.id);if(error)throw new Error('api');
    c.data=data;closeSheet();CUR={name:'review',arg:c};draw();toast(t('cm_done'))}
  catch(e){toast(t('e_'+(['limit','busy','signin'].includes(e.message)?e.message:'api')));b.disabled=false;b.textContent=t('cm_go')}
  finally{BUSY=false}};
A.approve=async el=>{
  const c=COURSES.find(x=>x.id===el.dataset.id),{error}=await sb.from('cm_courses').update({status:'ready',updated_at:new Date().toISOString()}).eq('id',c.id);
  if(error)return toast(t('e_api'));c.status='ready';STACK=[{name:'home'}];CUR={name:'ready',arg:c};draw()};
V.ready=c=>`<div class="wc center"><h1>${t('ready2')}</h1><div class="cc" style="margin-top:22px;cursor:default;text-align:start"><div class="ic" style="background:${TCOL[c.type]}">${initial(c.title)}</div><div class="tx"><b>${esc(c.title)}</b><span class="pill">${t(c.type)}</span> <span class="pill">${t(c.look)}</span></div></div></div><div class="wf"><button class="btn g" data-act="share" data-id="${c.id}">${t('sharebtn')}</button><button class="btn l" style="margin-top:12px" data-act="open" data-id="${c.id}">${t('openc')}</button><div class="lnk" data-act="wback">${t('later')}</div></div>`;
const shareUrl=c=>location.origin+location.pathname+'#c='+c.share_code;
A.share=async el=>{
  const c=COURSES.find(x=>x.id===el.dataset.id);if(!c)return;
  if(!c.shared){const {error}=await sb.from('cm_courses').update({shared:true}).eq('id',c.id);if(error)return toast(t('e_api'));c.shared=true}
  const url=shareUrl(c);
  sheet(`<h3>${t('sharetitle')}</h3><p style="font-size:15px">${t('sharenote')}</p><label class="fld"><b>${t('copy')}</b><input id="shu" readonly value="${esc(url)}" dir="ltr"></label><button class="btn g sm" data-act="shgo" data-id="${c.id}">${t('share')}</button><button class="btn l sm" style="margin-top:10px" data-act="shcopy" data-id="${c.id}">${t('copy')}</button><div class="lnk" style="color:var(--bad)" data-act="shstop" data-id="${c.id}">${t('stopshare')}</div>`)};
A.shgo=async el=>{const c=COURSES.find(x=>x.id===el.dataset.id),url=shareUrl(c);if(navigator.share){try{await navigator.share({title:c.title,url});return}catch(e){if(e&&e.name==='AbortError')return}}A.shcopy(el)};
A.shcopy=async el=>{const c=COURSES.find(x=>x.id===el.dataset.id),url=shareUrl(c);try{await navigator.clipboard.writeText(url)}catch(e){const i=$('#shu');if(i){i.select();document.execCommand('copy')}}toast(t('copied'))};
A.shstop=async el=>{const c=COURSES.find(x=>x.id===el.dataset.id);await sb.from('cm_courses').update({shared:false}).eq('id',c.id);c.shared=false;closeSheet();toast(t('stopshare'))};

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
const hdr=(c,pv)=>{const own=!c.joined&&c.status!=='draft';return `<div class="wh"><button class="back" ${pv?'':'data-act="cback"'}><span class="ar">‹</span></button><div class="ttl">${esc(c.title||c.data.title)}</div>${own?`<button class="hb" ${pv?'':'data-act="copts" data-id="'+c.id+'"'}>${t('options')}</button>`:''}</div>`};
A.copts=el=>{const id=el.dataset.id;sheet(`<h3>${t('options')}</h3><button class="btn g sm" data-act="share" data-id="${id}">${t('sharebtn')}</button><button class="btn l sm" style="margin-top:10px" data-act="editc" data-id="${id}">${t('editself')}</button><div class="lnk" style="color:var(--bad)" data-act="cdel" data-id="${id}">${t('delc2')}</div><div class="lnk" data-act="close">${t('cancel')}</div>`)};
A.cdel=async el=>{closeSheet();const id=el.dataset.id;if(await ask(t('delcq'),t('del'),true)){const {error}=await sb.from('cm_courses').delete().eq('id',id);if(error)return toast(t('e_api'));COURSES=COURSES.filter(x=>x.id!==id);CV=null;reset('home')}};
A.cback=()=>{if(CV.c.type==='steps'&&CV.st.mode!=='out'){CV.st.mode='out';draw()}else{reset('home')}};
function courseHTML(c,st,pv){
  const k='k-'+(LOOKCLASS[c.look]||c.look);
  let body;
  if(c.type==='story')body=storyBody(c,st,pv);else if(c.type==='flash')body=flashBody(c,st,pv);else body=stepsBody(c,st,pv);
  return `<div class="cv ${k}" dir="${c.lang==='ar'?'rtl':'ltr'}">${body}</div>`}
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
      <div class="mn c" style="left:50%;top:50%">${esc(c.data.title)}</div>${S.map((s,i)=>`<button class="mn s${sOf(i)}" style="--c:${COL[i%10]};left:${pts[i][0]}%;top:${pts[i][1]}%;border-color:${COL[i%10]}" data-act="stop" data-i="${i}">${esc(s.title)}</button>`).join('')}</div>`}
  else if(look==='planet'){
    const pts=S.map((s,i)=>{const a=i*2.4+.6,r=.12+.34*Math.sqrt((i+.5)/n);return [50+r*100*Math.cos(a),(50+r*100*Math.sin(a))]});
    const cs=S[cur];
    map=`<div class="map" style="flex:none;height:62%"><div class="sph"></div>${S.map((s,i)=>`<button class="pin s${sOf(i)}" style="left:${pts[i][0]}%;top:${pts[i][1]*.78+8}%" data-act="stop" data-i="${i}"><b><i>${num(i+1)}</i></b>${esc(s.title.length>12?s.title.slice(0,11)+'…':s.title)}</button>`).join('')}</div>
      <div style="flex:1"></div><div class="pcard"><b>${esc(cs.title)}</b><span>${t('stop')} ${num(cur+1)} ${t('of')} ${num(n)}</span><button class="btn sm" data-act="stop" data-i="${cur}" style="background:#7b6cff;border-bottom-color:#4f43c0">${done>=n?t('cont'):t('start')}</button></div>`}
  else{
    const pts=S.map((s,i)=>[ZIG[i%4],(i+.5)/n*100]);
    const chr=look==='space'||look==='mountain'?t('youarehere'):'';
    map=`<div class="map" style="--nd:${n>8?50:58}px">${look==='mountain'?'<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="z-index:0"><polygon points="0,100 0,62 22,48 36,56 62,30 82,44 100,36 100,100" fill="#9fb3c8"/><polygon points="10,100 50,8 92,100" fill="#6f8bad" opacity=".85"/><polygon points="50,8 41,26 48,23 50,30 54,23 59,26" fill="#fff"/></svg>':''}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pts.map(p=>p[0]+','+p[1]).join(' ')}"/></svg>
      ${S.map((s,i)=>`<button class="nd s${sOf(i)}" style="left:${pts[i][0]}%;top:${pts[i][1]}%" data-act="stop" data-i="${i}"><div class="c">${num(i+1)}</div><small>${esc(s.title.length>22?s.title.slice(0,21)+'…':s.title)}</small></button>`).join('')}
      ${chr&&done<n?`<div class="chr" style="left:${pts[cur][0]>55?pts[cur][0]-30:pts[cur][0]+30}%;top:${pts[cur][1]}%">${chr}</div>`:''}</div>`}
  const card=look==='winding'?`<div class="card2"><span>${t('stop')} ${num(Math.min(done+1,n))} ${t('of')} ${num(n)}</span><b>${esc(S[cur].title)}</b><div class="bar"><i style="width:${Math.round(100*done/n)}%"></i></div></div>`:'';
  return head+card+(look==='winding'?'':sub)+map}
A.stop=el=>{
  const i=+el.dataset.i,done=CV.st.done,S=CV.c.data.stops;
  if(i>done)return toast(t('locked'));
  openStopSheet(i,S[i],null)};
function openStopSheet(i,s,pick){
  const q=s.q,ans=pick!=null,ok=ans&&pick===q.a;
  sheet(`<h3>${esc(s.title)}</h3>${s.img?`<img class="pimg" src="${s.img}">`:''}<p>${nl(s.text)}</p><div class="chh" style="margin-top:0">${esc(q.q)}</div>${q.o.map((o,j)=>`<button class="opt ${ans?(j===q.a?'ok':j===pick?'no':'dim'):''}" ${ans?'':`data-act="sans" data-i="${i}" data-j="${j}"`}>${esc(o)}</button>`).join('')}${ans?`<div class="fb ${ok?'ok':'no'}"><b>${ok?t('correct'):t('notq')}</b>${q.why?'<br>'+esc(q.why):''}</div><button class="btn ${ok?'g':''}" data-act="${ok?'sdone':'sretry'}" data-i="${i}">${ok?t('cont'):t('again')}</button>`:''}`,CV.c.lang==='ar'?'rtl':'ltr')}
A.sans=el=>{const i=+el.dataset.i;openStopSheet(i,CV.c.data.stops[i],+el.dataset.j)};
A.sretry=el=>{const i=+el.dataset.i;openStopSheet(i,CV.c.data.stops[i],null)};
A.sdone=el=>{const i=+el.dataset.i;closeSheet();if(i===CV.st.done){CV.st.done++;CV.c.progress=Object.assign({},CV.c.progress,{done:CV.st.done});saveProgress(CV.c);draw()}};

/* ----- flash ----- */
const shuffle=(a,seed)=>{a=a.slice();let s=seed*9301+49297;for(let i=a.length-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function buildRound(c,st){const C=c.data.cards,n=C.length,m=Math.min(6,n),start=(st.round*6)%n,idx=[];for(let i=0;i<m;i++)idx.push((start+i)%n);
  st.tiles=shuffle(idx.flatMap(k=>[{k,txt:C[k].f},{k,txt:C[k].b}]),st.round+3).map(x=>({k:x.k,txt:x.txt.length>46?x.txt.slice(0,45)+'…':x.txt,m:false}));st.sel=null;st.bad=[];st.m=0;st.tries=0}
function flashBody(c,st,pv){
  const C=c.data.cards,n=C.length,look=c.look,head=hdr(c,pv);
  if(look==='match'){
    const total=st.tiles.length/2;
    if(st.m>=total)return head+`<div class="res"><h2>${t('alldone')}</h2><p class="sub">${t('tries')}: ${num(st.tries)}</p><button class="btn g" data-act="mnext">${t('playagain')}</button></div>`;
    return head+`<div class="fp"><div class="fcount"><span>${t('tries')}: ${num(st.tries)}</span><span>${num(st.m)} ${t('of')} ${num(total)} ${t('pairs')}</span></div><div class="tiles">${st.tiles.map((x,i)=>`<button class="tile ${x.m?'m':''} ${st.sel===i?'sel':''} ${st.bad.includes(i)?'x':''}" data-act="tile" data-i="${i}">${esc(x.txt)}</button>`).join('')}</div></div>`}
  if(!st.q.length)return head+`<div class="res"><h2>${t('alldone')}</h2><p class="sub">${t('known')} ${num(n)} ${t('cards')}</p><button class="btn g" data-act="fagain">${t('studyagain')}</button></div>`;
  const i=st.q[0],card=C[i],known=n-st.q.length;
  let boxes='';
  if(look==='smart'){const b=c.progress.boxes,cnt=[0,1,2,3].map(x=>b.filter(y=>y===x).length),COL=['#ff6b6b','#ffb02e','#4da3ff','#2fe6a6'];boxes=`<div class="boxes">${cnt.map((x,j)=>`<div style="--c:${COL[j]}"><b>${num(x)}</b>${t('box'+(j+1))}</div>`).join('')}</div>`}
  const count=`<div class="fcount"><span>${t('cardof')} ${num(known+1)} ${t('of')} ${num(n)}</span><span></span></div>`;
  const btns=`<div class="acts"><button class="btn r" data-act="fnot">${t('notyet')}</button><button class="btn g" data-act="fgot">${t('gotit')}</button></div>`;
  if(look==='swipek'){
    const b1=st.q.length>1,b2=st.q.length>2;
    return head+`<div class="fp">${count}<div class="stk" id="stk">${b2?'<div class="sc b2"></div>':''}${b1?'<div class="sc b1"></div>':''}<div class="sc t" id="topc" data-act="fflip"><span class="tag k" id="tk">${t('gotit')}</span><span class="tag a" id="ta">${t('notyet')}</span><small>${st.fl?t('backs').toUpperCase():t('front').toUpperCase()}</small>${!st.fl&&card.img?`<img class="fimg" src="${card.img}">`:''}<b>${esc(st.fl?card.b:card.f)}</b>${st.fl?'':`<span style="margin-top:12px;color:#9a6a8a;font-size:14px">${t('tap')}</span>`}</div></div>${btns}</div>`}
  return head+`<div class="fp">${boxes}${count}<div class="fcard ${st.fl?'fl':''}" data-act="fflip"><div class="fin"><div class="ff"><small>${t('front').toUpperCase()}</small>${card.img?`<img class="fimg" src="${card.img}">`:''}<b>${esc(card.f)}</b><span>${t('tap')}</span></div><div class="fb2"><small>${t('backs').toUpperCase()}</small><b>${esc(card.b)}</b></div></div></div>${btns}</div>`}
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
AF.course=()=>{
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
        x.lessons.forEach((l,li)=>{const d=chDone(c,ci)||li<lv,n=!lk&&!d&&li===lv;items.push(`<button class="it ${d?'d':''} ${n?'n':''} ${lk?'lk':''}" data-act="schap" data-ci="${ci}" data-li="${li}"><b>${esc(l.title)}</b><span>${esc(x.title)}${n?' · '+t('youarehere'):''}</span></button>`)});
        items.push(`<button class="it q ${lk?'lk':''}" data-act="schap" data-ci="${ci}" data-li="${x.lessons.length}"><b>${t('quiz')}: ${esc(x.title)}</b><span>${chDone(c,ci)?num(P[ci].q)+'%':num(x.quiz.length)+' '+t('qof')}</span></button>`)});
      return head+`<div class="tl">${items.join('')}</div>`}
    return head+`<div class="list" style="padding:4px 0">${ch.map((x,ci)=>{const lk=!chOpen(c,ci),dn=chDone(c,ci),lv=(P[ci]&&P[ci].l)||0;
      return `<button class="chp ${dn?'dn':''} ${lk?'lk':''} ${ci===cur?'cu':''}" data-act="schap" data-ci="${ci}" data-li="${Math.min(lv,x.lessons.length)}"><div class="hd"><div class="nb">${num(ci+1)}</div><div><b>${esc(x.title)}</b><span>${num(x.lessons.length)} ${t('lessons')} · ${t('quiz')}${dn?' · '+t('done'):lk?' · '+t('locked2'):''}</span></div></div>${ci===cur&&!pv||ci===cur?`<div class="ls">${x.lessons.map((l,li)=>`<div class="${li<lv?'d':''}">${esc(l.title)}</div>`).join('')}<div class="q">${t('quiz')}</div></div>`:''}</button>`}).join('')}</div>`}
  const x=ch[st.ci],tot=x.lessons.length;
  if(st.mode==='lesson'){const l=x.lessons[st.li];
    return `<div class="wh"><button class="back" data-act="cback"><span class="ar">‹</span></button><div class="ttl">${esc(x.title)}</div></div><div class="lp"><div class="segs">${[...Array(tot+1).keys()].map(i=>`<i class="${i<=st.li?'on':''}"></i>`).join('')}</div><div class="tag2">${t('lesson').toUpperCase()} ${num(st.li+1)} ${t('of')} ${num(tot)}</div><h2>${esc(l.title)}</h2><div class="lbody">${l.img?`<img class="pimg" src="${l.img}">`:''}<p>${nl(l.text)}</p>${l.key?`<div class="key">${esc(l.key)}</div>`:''}</div></div><div class="wf row"><button class="btn l" style="flex:1" data-act="slprev" ${st.li?'':'disabled'}>${t('back')}</button><button class="btn" style="flex:2" data-act="slnext">${st.li<tot-1?t('next'):t('startquiz')}</button></div>`}
  if(st.mode==='quiz'){const q=x.quiz[st.qi],ans=st.pick!=null,ok=ans&&st.pick===q.a;
    return `<div class="wh"><button class="back" data-act="cback"><span class="ar">‹</span></button><div class="ttl">${t('quiz')} · ${esc(x.title)}</div></div><div class="lp"><div class="segs">${x.quiz.map((_,i)=>`<i class="${i<=st.qi?'on':''}"></i>`).join('')}</div><div class="tag2" style="color:#e08a1e">${t('qof').toUpperCase()} ${num(st.qi+1)} ${t('of')} ${num(x.quiz.length)}</div><h2 style="font-size:23px">${esc(q.q)}</h2><div class="lbody">${q.o.map((o,j)=>`<button class="opt ${ans?(j===q.a?'ok':j===st.pick?'no':'dim'):''}" ${ans?'':`data-act="sq" data-j="${j}"`}>${esc(o)}</button>`).join('')}${ans?`<div class="fb ${ok?'ok':'no'}"><b>${ok?t('correct'):t('notq')}</b>${q.why?'<br>'+esc(q.why):''}</div>`:''}</div></div>${ans?`<div class="wf"><button class="btn g" data-act="sqnext">${t('cont')}</button></div>`:''}`}
  const p=Math.round(100*st.score/x.quiz.length);
  return `<div class="wh"><button class="back" data-act="cback"><span class="ar">‹</span></button><div class="ttl">${esc(x.title)}</div></div><div class="res"><h2>${t('chdone')}</h2><div class="sc2">${num(p)}%</div><p class="sub">${num(st.score)} ${t('of')} ${num(x.quiz.length)}</p></div><div class="wf"><button class="btn g" data-act="sdone2">${st.ci<ch.length-1?t('nextch'):t('review')}</button></div>`}
A.schap=el=>{const ci=+el.dataset.ci,li=+el.dataset.li,c=CV.c,x=c.data.chapters[ci];if(!chOpen(c,ci))return toast(t('locked'));
  Object.assign(CV.st,{ci,pick:null,score:0,qi:0});if(li>=x.lessons.length){CV.st.mode='quiz'}else{CV.st.mode='lesson';CV.st.li=li}draw()};
A.slprev=()=>{CV.st.li--;draw()};
A.slnext=()=>{const c=CV.c,st=CV.st,x=c.data.chapters[st.ci],P=Object.assign({},stp(c)),cur=Object.assign({},P[st.ci]);cur.l=Math.max(cur.l||0,st.li+1);P[st.ci]=cur;c.progress=Object.assign({},c.progress,{ch:P});saveProgress(c);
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
  const out=[];d.chapters.forEach((c,ci)=>{out.push({h:c.title,ci});c.lessons.forEach((l,li)=>out.push({t:l.title,p:['chapters',ci,'lessons',li]}));out.push({t:t('quiz')+' ('+num(c.quiz.length)+')',p:['chapters',ci,'quiz'],noDel:true})});return out}
const at=(o,p)=>p.reduce((a,k)=>a[k],o);
V.edit=()=>{const e=EDIT;return `<div class="wh"><button class="back" data-act="ebackbtn"><span class="ar">‹</span></button><h1 style="font-size:22px;flex:1">${t('edit')}</h1></div><div class="list">
<label class="fld"><b>${t('coursetitle')}</b><input id="et" value="${esc(e.title)}" maxlength="120"></label><p class="sub" style="margin:0 0 6px;font-size:14px">${t('editd')}</p>
${items(e.c.type,e.data).map((x,i)=>x.h!=null?`<div class="chh" style="display:flex;align-items:center;gap:8px"><span style="flex:1">${t('chapter')} ${num(x.ci+1)}: ${esc(x.h)}</span><button class="hb" style="background:var(--soft);color:var(--pri)" data-act="eitem" data-p="chapters.${x.ci}">${t('editch')}</button></div>`:`<div class="lsn"><div class="t">${esc(x.t)}</div><div class="e"><button data-act="eitem" data-p="${x.p.join('.')}">${t('editb')}</button>${x.noDel?'':`<button data-act="edel" data-p="${x.p.join('.')}" style="color:var(--bad)">${t('del')}</button>`}</div></div>`).join('')}
<label class="fld" style="border-color:var(--pri);margin-top:14px"><b>${t('aiask')}</b><textarea id="ai" rows="2" placeholder="${esc(t('aiph'))}"></textarea></label><button class="btn l sm" id="aigo" data-act="eai">${t('aigo')}</button>
<div class="lnk" style="color:var(--bad);margin-bottom:10px" data-act="edelc">${t('delcourse')}</div></div><div class="wf"><button class="btn g" data-act="esave">${t('save')}</button></div>`};
A.editc=el=>{closeSheet();const c=COURSES.find(x=>x.id===el.dataset.id)||CV&&CV.c;EDIT={c,title:c.title,data:JSON.parse(JSON.stringify(c.data))};go('edit')};
A.ebackbtn=()=>{EDIT=null;back()};
const P=s=>s.split('.').map(x=>/^\d+$/.test(x)?+x:x);
const imgBlock=img=>img?`<img class="pimg" src="${img}"><button class="btn l sm" style="margin-bottom:12px" data-act="imgdel">${t('delpic')}</button>`:`<button class="btn l sm" style="margin-bottom:12px" data-act="imgadd">${t('addpic')}</button>`;
const qBlock=(q,i)=>`<div class="qb" data-qi="${i}"><div class="chh" style="margin-top:8px">${t('qof')} ${num(i+1)}</div><label class="fld"><b>${t('qtext')}</b><textarea data-qf="q" rows="2">${esc(q.q)}</textarea></label>${q.o.map((o,j)=>`<label class="fld" style="padding:8px 14px"><b>${num(j+1)}</b><input data-qf="o${j}" value="${esc(o)}"></label>`).join('')}<div class="chh" style="margin-top:2px">${t('rightans')}</div><div class="seg">${q.o.map((o,j)=>`<button type="button" class="${q.a===j?'on':''}" data-act="qra" data-j="${j}">${num(j+1)}</button>`).join('')}</div><input type="hidden" data-qf="a" value="${q.a}"></div>`;
A.qra=el=>{const b=el.closest('.qb');b.querySelector('[data-qf=a]').value=el.dataset.j;b.querySelectorAll('[data-act=qra]').forEach(x=>x.classList.toggle('on',x===el))};
function readQ(b,q){const g=k=>b.querySelector('[data-qf='+k+']');const v=g('q').value.trim();if(v)q.q=v;q.o=q.o.map((o,j)=>g('o'+j).value.trim()||o);const a=+g('a').value;if(a>=0&&a<=3)q.a=a}
A.eitem=el=>{
  const p=P(el.dataset.p),o=at(EDIT.data,p),ty=EDIT.c.type;EDIT.pimg=undefined;EDIT.cur=o;
  const isQ=Array.isArray(o),isCh=!isQ&&Array.isArray(o.lessons);
  const fields=isQ?[]:isCh?[['title',t('ltitle'),o.title]]:ty==='flash'?[['f',t('front'),o.f],['b',t('backs'),o.b]]:[['title',t('ltitle'),o.title],['text',t('ltext'),o.text]].concat(ty==='steps'?[['key',t('lkey'),o.key||'']]:[]);
  const qs=isQ?o.map(qBlock).join(''):(ty==='story'&&o.q?qBlock(o.q,0):'');
  sheet(`<h3>${t('editb')}</h3>${fields.map(f=>`<label class="fld"><b>${f[1]}</b><textarea data-f="${f[0]}" rows="${f[0]==='text'?5:2}">${esc(f[2])}</textarea></label>`).join('')}${isCh||isQ?'':`<div id="pwrap">${imgBlock(o.img)}</div>`}${qs}<div class="row" style="margin-top:8px"><button class="btn l sm" data-act="close">${t('cancel')}</button><button class="btn sm" data-act="eitemok" data-p="${el.dataset.p}">${t('save')}</button></div>`,EDIT.c.lang==='ar'?'rtl':'ltr')};
A.imgadd=()=>$('#imgin').click();
A.imgdel=()=>{EDIT.pimg='';const w=$('#pwrap');if(w)w.innerHTML=imgBlock('')};
$('#imgin').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!EDIT)return;try{EDIT.pimg=await toJpeg(f,800,.7);const w=$('#pwrap');if(w)w.innerHTML=imgBlock(EDIT.pimg)}catch(err){toast(t('e_api'))}});
A.eitemok=el=>{const o=at(EDIT.data,P(el.dataset.p));layer.querySelectorAll('[data-f]').forEach(f=>{const v=f.value.trim();if(v||f.dataset.f==='key')o[f.dataset.f]=v});const qa=Array.isArray(o)?o:o.q?[o.q]:[];layer.querySelectorAll('.qb').forEach(b=>{const q=qa[+b.dataset.qi];if(q)readQ(b,q)});if(!Array.isArray(o)&&EDIT.pimg!==undefined){if(EDIT.pimg)o.img=EDIT.pimg;else delete o.img;EDIT.pimg=undefined}closeSheet();draw()};
A.edel=async el=>{
  const p=P(el.dataset.p),ty=EDIT.c.type,arr=at(EDIT.data,p.slice(0,-1)),min=ty==='story'?3:ty==='flash'?4:1;
  if(arr.length<=min)return toast(t('locked2'));
  if(await ask(t('delq'),t('del'),true)){arr.splice(p[p.length-1],1);draw()}};
A.eai=async()=>{
  const ins=$('#ai').value.trim();if(!ins||BUSY)return;BUSY=true;const b=$('#aigo');b.disabled=true;b.textContent=t('wait');EDIT.title=$('#et').value;
  try{EDIT.data=await editWithAI(EDIT.c.type,EDIT.c.lang,EDIT.data,ins);draw();toast(t('aiok'))}
  catch(e){toast(t('e_'+(['limit','busy','signin'].includes(e.message)?e.message:'api')));b.disabled=false;b.textContent=t('aigo')}
  finally{BUSY=false}};
A.esave=async()=>{
  const title=($('#et').value||'').trim()||EDIT.c.title,c=EDIT.c;
  const {error}=await sb.from('cm_courses').update({title,data:EDIT.data,updated_at:new Date().toISOString()}).eq('id',c.id);
  if(error)return toast(t('e_api'));
  c.title=title;c.data=EDIT.data;if(CV&&CV.c.id===c.id){CV.c=c;CV.st=initState(c)}toast(t('saved'));EDIT=null;
  if(c.status==='draft'){STACK=[{name:'home'}];CUR={name:'review',arg:c};draw()}else if(STACK.length&&STACK[STACK.length-1].name==='course'){back()}else reset('home')};
A.edelc=async()=>{if(await ask(t('delcq'),t('del'),true)){const id=EDIT.c.id;const {error}=await sb.from('cm_courses').delete().eq('id',id);if(error)return toast(t('e_api'));COURSES=COURSES.filter(x=>x.id!==id);EDIT=null;CV=null;reset('home')}};

/* ---------- settings ---------- */
V.settings=()=>`<div class="wh"><h1 style="font-size:26px;padding:6px 2px">${t('settings')}</h1></div><div class="wc"><div class="cc" style="cursor:default"><div class="ic" style="background:#dbe8ff">${initial(USER&&USER.name)}</div><div class="tx"><b>${esc(USER&&USER.name)}</b></div></div>
<div class="lbl">${t('lang2')}</div><div class="seg"><button class="${LANG==='en'?'on':''}" data-act="ulang" data-l="en">English</button><button class="${LANG==='ar'?'on':''}" data-act="ulang" data-l="ar">العربية</button></div>
<div class="lbl">${t('colors')}</div><div class="seg">${['auto','light','dark'].map(x=>`<button class="${THEME===x?'on':''}" data-act="utheme" data-v="${x}">${t(x)}</button>`).join('')}</div>
<button class="btn l" style="margin-top:30px;color:var(--bad)" data-act="logout">${t('logout')}</button></div>${navbar('s')}`;
A.ulang=el=>{LANG=el.dataset.l;ls.set('cm-lang',LANG);applyLook();draw()};
A.utheme=el=>{THEME=el.dataset.v;ls.set('cm-theme',THEME);applyLook();draw()};
A.logout=async()=>{try{await sb.auth.signOut()}catch(e){}USER=null;COURSES=[];CV=null;reset('auth','in')};

/* ---------- start ---------- */
(async function init(){
  applyLook();draw();
  const m=/[#&]c=([A-Za-z0-9]{6,32})/.exec(location.hash);if(m){PENDING=m[1];try{sessionStorage.setItem('cm-pending',PENDING)}catch(e){}history.replaceState(null,'',location.pathname)}
  try{
    const {data}=await sb.auth.getSession();
    if(data.session){const u=data.session.user;USER={id:u.id,name:(u.user_metadata&&u.user_metadata.username)||'',role:(u.user_metadata&&u.user_metadata.role)||'teacher'};await afterLogin()}else reset('auth','in');
  }catch(e){reset('auth','in')}
  sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_OUT'&&USER){USER=null;reset('auth','in')}});
})();
