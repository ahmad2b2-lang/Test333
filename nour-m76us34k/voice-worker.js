/* Nour's own voice, made on this device. Engine: Supertonic 3 (Supertone Inc., OpenRAIL-M), int8 weights.
   The model (about 105 MB) is fetched once and kept in the browser's storage. Text never leaves the phone here. */
importScripts('ort/ort.wasm.min.js');
ort.env.wasm.wasmPaths=new URL('ort/',self.location.href).href;
ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,Math.max(1,(navigator.hardwareConcurrency||2)-1)):1;
const BASE='https://huggingface.co/JayGBroMan/supertonic-3-w8-fp32/resolve/11155021e75922b4c1c0046c2b4c59ac207a0292/',STORE='nour-voice-1';
const FILES=['onnx/tts.json','onnx/unicode_indexer.json','voice_styles/F4.json','onnx/duration_predictor.onnx','onnx/text_encoder.onnx','onnx/vocoder.onnx','onnx/vector_estimator.onnx'],TOTAL=105.5e6;
const STEPS=6,SPEED=.76; /* slow here; the page plays it 1.35x faster, which makes it a small girl's voice */
let got=0,last=0,M;
const tell=n=>{got+=n;const p=Math.min(99,Math.floor(got/TOTAL*100));if(p!==last){last=p;postMessage({progress:p})}};
async function file(f){
 let c=null;try{c=await caches.open(STORE);const h=await c.match(BASE+f);if(h){const b=await h.arrayBuffer();tell(b.byteLength);return b}}catch{}
 const r=await fetch(BASE+f);if(!r.ok)throw Error('download '+r.status);
 const rd=r.body.getReader(),parts=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;tell(value.length)}
 const out=new Uint8Array(n);let o=0;for(const p of parts){out.set(p,o);o+=p.length}
 try{await c?.put(BASE+f,new Response(out.slice().buffer))}catch{}
 return out.buffer}
const json=async f=>JSON.parse(new TextDecoder().decode(await file(f)));
async function load(){
 const cfg=await json(FILES[0]),idx=await json(FILES[1]),st=await json(FILES[2]);
 const t=x=>new ort.Tensor('float32',Float32Array.from(x.data.flat(Infinity)),x.dims);
 const s={};for(const [k,f] of [['dp',3],['te',4],['vo',5],['ve',6]])s[k]=await ort.InferenceSession.create(new Uint8Array(await file(FILES[f])),{executionProviders:['wasm'],graphOptimizationLevel:'all'});
 M={cfg,idx,ttl:t(st.style_ttl),sdp:t(st.style_dp),...s}}
function clean(t){t=t.normalize('NFKD').replace(/[–—‑]/g,'-').replace(/[“”«»]/g,'"').replace(/\s+/g,' ').trim();if(!/[.!?؟;:,…]$/.test(t))t+='.';return `<ar>${t}</ar>`}
async function speak(text){
 const x=clean(text),L=x.length,F=(d,s)=>new ort.Tensor('float32',d,s);
 const ids=new ort.Tensor('int64',BigInt64Array.from([...Array(L)].map((_,i)=>{const c=x.charCodeAt(i);return BigInt(c<M.idx.length?M.idx[c]:-1)})),[1,L]),tm=F(new Float32Array(L).fill(1),[1,1,L]);
 const dur=(await M.dp.run({text_ids:ids,style_dp:M.sdp,text_mask:tm})).duration.data[0]/SPEED;
 const emb=(await M.te.run({text_ids:ids,style_ttl:M.ttl,text_mask:tm})).text_emb;
 const sr=M.cfg.ae.sample_rate,len=Math.floor(dur*sr),ch=M.cfg.ae.base_chunk_size*M.cfg.ttl.chunk_compress_factor,T=Math.ceil(len/ch),D=M.cfg.ttl.latent_dim*M.cfg.ttl.chunk_compress_factor;
 let z=new Float32Array(D*T);for(let i=0;i<z.length;i++)z[i]=Math.sqrt(-2*Math.log(Math.max(1e-4,Math.random())))*Math.cos(2*Math.PI*Math.random());
 const lm=F(new Float32Array(T).fill(1),[1,1,T]),tot=F(new Float32Array([STEPS]),[1]);let lat=F(z,[1,D,T]);
 for(let i=0;i<STEPS;i++)lat=(await M.ve.run({noisy_latent:lat,text_emb:emb,style_ttl:M.ttl,latent_mask:lm,text_mask:tm,current_step:F(new Float32Array([i]),[1]),total_step:tot})).denoised_latent;
 const w=(await M.vo.run({latent:lat})).wav_tts.data.slice(0,len);let m=0;for(const v of w)m=Math.max(m,Math.abs(v));if(m>0)for(let i=0;i<w.length;i++)w[i]*=.9/m;
 return {pcm:w,sr}}
let q=load().then(()=>postMessage({ready:true,threads:ort.env.wasm.numThreads}),e=>{postMessage({failed:String(e?.message||e)});throw e});
onmessage=e=>{const {id,text}=e.data;q=q.then(async()=>{try{const r=await speak(text);postMessage({id,...r},[r.pcm.buffer])}catch(x){postMessage({id,error:String(x?.message||x)})}},()=>{postMessage({id,error:'no voice'});throw 0});q.catch(()=>{})};
q.catch(()=>{});
