"use strict";
/* CCNA Simulator: a small pretend Cisco command line and the labs.
   It knows only the commands that the labs need. The state of a lab is plain JSON, so it can be saved. */
const IP={
  n:s=>s.split('.').reduce((a,b)=>a*256+ +b,0),
  s:n=>[24,16,8,0].map(k=>Math.floor(n/2**k)%256).join('.'),
  ok:s=>/^\d{1,3}(\.\d{1,3}){3}$/.test(s)&&s.split('.').every(x=>+x<256),
  mask:p=>IP.s(p?2**32-2**(32-p):0),
  plen:m=>{ const b=IP.n(m).toString(2).padStart(32,'0'); return /^1*0*$/.test(b)?b.replace(/0/g,'').length:-1; },
  net:(ip,p)=>Math.floor(IP.n(ip)/2**(32-p))*2**(32-p),
  wild:(ip,a,w)=>{ const x=ip.split('.'),y=a.split('.'),z=w.split('.'); return x.every((v,i)=>((+v|+z[i])===(+y[i]|+z[i]))); }
};
const LONG=n=>n.replace(/^Gi/,'GigabitEthernet').replace(/^Lo/,'Loopback').replace(/^Vl/,'Vlan');
const pad=(s,n)=>String(s).padEnd(n);

const CLI=(()=>{
  const HELP={access:'Set access mode characteristics',address:'Set the IP address',area:'Set the OSPF area',auto:'Wait for the other side to ask for a trunk',brief:'Brief summary',clear:'Reset functions',configure:'Enter configuration mode',copy:'Copy from one file to another','dead-interval':'Time after which a neighbor is declared dead',default:'Suppress updates on all interfaces',description:'Interface specific description',desirable:'Ask the other side for a trunk',disable:'Turn off privileged commands',do:'Run exec commands in config mode',dynamic:'Negotiate the trunk',enable:'Turn on privileged commands',end:'Exit from configure mode',exit:'Exit from the current mode','hello-interval':'Time between hello packets',hostname:'Set the name of the device',interface:'Select an interface to configure',interfaces:'Interface status and configuration',ip:'IP commands',memory:'Write to the memory',mode:'Set the trunking mode',name:'Name of the VLAN',neighbor:'Neighbor list',network:'Enable routing on an IP network',no:'Negate a command or set its defaults',ospf:'OSPF information or settings','passive-interface':'Suppress hellos on an interface',ping:'Send echo messages',portfast:'Go to forwarding at once',priority:'Router priority',process:'Reset the OSPF process',protocols:'IP routing protocol status',range:'Several interfaces',route:'Routes',router:'Enable a routing process','router-id':'Router ID for this OSPF process','running-config':'Current configuration','startup-config':'Saved configuration',show:'Show running system information',shutdown:'Shut down the interface',source:'Source of the ping','spanning-tree':'Spanning tree settings',static:'Static routes',status:'Status of the interfaces',switchport:'Set switching mode characteristics',terminal:'Configure from the terminal',trunk:'Trunk information or mode',vlan:'VLAN commands',voice:'Voice VLAN',write:'Write the running configuration to memory'};
  const PH={NUM:a=>`<${a}>`,IP:()=>'A.B.C.D',MASK:()=>'A.B.C.D',IF:()=>'GigabitEthernet',RANGE:()=>'WORD',WORD:()=>'WORD',LINE:()=>'LINE'};
  const isIf=t=>/^(g|gi|gig\w*|lo|loo\w*|vl|vla|vlan)$/i.test(t);
  const ifName=t=>{ const m=t.match(/^([a-z]+)\s*([\d/]+)$/i); if(!m) return null; const k=m[1].toLowerCase(); return (('gigabitethernet'.startsWith(k)?'Gi':'loopback'.startsWith(k)?'Lo':'vlan'.startsWith(k)?'Vl':null)||'?')+m[2]; };
  const take={
    NUM:(t,i,a)=>{ const [lo,hi]=a.split('-').map(Number); return /^\d+$/.test(t[i])&&+t[i]>=lo&&+t[i]<=hi?[+t[i],1]:null; },
    IP:(t,i)=>IP.ok(t[i])?[t[i],1]:null, MASK:(t,i)=>IP.ok(t[i])?[t[i],1]:null,
    IF:(t,i)=>{ if(isIf(t[i])) return t[i+1]&&/^[\d/]+$/.test(t[i+1])?[ifName(t[i]+t[i+1]),2]:t[i+1]?null:['',1,true]; const n=ifName(t[i]); return n&&n[0]!=='?'?[n,1]:null; },
    RANGE:(t,i)=>{ const m=t.slice(i).join('').match(/^([a-z]+)(\d+\/(?:\d+\/)?)(\d+)-(?:[a-z]*(?:\d+\/)*)?(\d+)$/i); if(!m) return null; const o=[]; for(let k=+m[3];k<=+m[4]&&o.length<48;k++){ const n=ifName(m[1]+m[2]+k); if(!n||n[0]==='?') return null; o.push(n); } return o.length?[o,t.length-i]:null; },
    WORD:(t,i)=>[t[i],1], LINE:(t,i)=>[t.slice(i).join(' '),t.length-i]
  };
  function build(list){
    const root={k:{},p:[]};
    for(const [spec,fn] of list){ let n=root;
      for(const w of spec.split(' ')){ const m=w.match(/^\{(\w+):?([^:}]*):?([^}]*)\}$/);
        if(m){ let q=n.p.find(x=>x.t===m[1]&&x.a===m[2]); if(!q) n.p.push(q={t:m[1],a:m[2],h:m[3].replace(/_/g,' '),n:{k:{},p:[]}}); n=q.n; }
        else n=n.k[w]=n.k[w]||{k:{},p:[]}; }
      n.fn=fn; }
    return root;
  }
  function parse(root,toks){
    let n=root,i=0; const args=[],path=[];
    while(i<toks.length){ const t=toks[i].toLowerCase(), ks=Object.keys(n.k); let hit=ks.includes(t)?[t]:ks.filter(k=>k.startsWith(t));
      if(hit.length===1){ path.push(hit[0]); n=n.k[hit[0]]; i++; continue; }
      if(hit.length>1) return {err:'amb',at:i,n};
      let ok=false; for(const q of n.p){ const r=take[q.t](toks,i,q.a); if(r){ if(r[2]) return {err:'inc',at:i,n}; args.push(r[0]); n=q.n; i+=r[1]; ok=true; break; } }
      if(!ok) return {err:'inv',at:i,n};
    }
    return n.fn?{fn:n.fn,args,n,path}:{err:'inc',at:i,n};
  }

  /* ---------- router maths ---------- */
  const up=f=>f&&!f.down&&f.link!==false;
  const ospfArea=(S,n)=>{ const o=S.ospf,f=S.ifs[n]; if(!o||!f||!f.ip) return null; if(f.oa!=null) return f.oa; const m=o.nets.filter(x=>IP.wild(f.ip,x.a,x.w)); return m.length?m.sort((a,b)=>IP.n(a.w)-IP.n(b.w))[0].area:null; };
  const passive=(S,n)=>{ const o=S.ospf; return !!o&&(o.pdef?!o.npas.includes(n):o.pas.includes(n)); };
  const hello=f=>f.hello||10, dead=f=>f.dead||hello(f)*4;
  const adj=S=>{ const b=S.nbr; if(!b||!S.ospf) return false; const f=S.ifs[b.i]; return !!up(f)&&ospfArea(S,b.i)===b.area&&!passive(S,b.i)&&hello(f)===b.hello&&dead(f)===b.dead&&S.ospf.rid!==b.rid; };
  const autoRid=S=>{ const a=Object.entries(S.ifs).filter(([,f])=>up(f)&&f.ip), l=a.filter(([n])=>n.startsWith('Lo')); const u=(l.length?l:a).map(([,f])=>f.ip).sort((x,y)=>IP.n(y)-IP.n(x)); return u[0]||null; };
  function rib(S){
    const all=[];
    for(const [n,f] of Object.entries(S.ifs)) if(up(f)&&f.ip){ const p=IP.plen(f.mask); all.push({c:'C',net:IP.net(f.ip,p),p,i:n,ad:0,m:0}); all.push({c:'L',net:IP.n(f.ip),p:32,i:n,ad:0,m:0}); }
    const conn=all.filter(r=>r.c==='C'), via=nh=>conn.find(c=>IP.net(nh,c.p)===c.net);
    for(const r of S.routes||[]){ const v=via(r.nh); if(v) all.push({c:'S',net:IP.n(r.net),p:IP.plen(r.mask),nh:r.nh,ad:r.ad,m:0,i:v.i}); }
    if(adj(S)) for(const r of S.nbr.routes) all.push({c:'O',net:IP.n(r[0]),p:r[1],nh:S.nbr.ip,ad:110,m:r[2],i:S.nbr.i});
    const by={}; all.forEach(r=>{ const k=r.net+'/'+r.p; (by[k]=by[k]||[]).push(r); });
    return Object.values(by).flatMap(g=>{ const a=Math.min(...g.map(r=>r.ad)); return g.filter(r=>r.ad===a); }).sort((a,b)=>a.net-b.net||a.p-b.p);
  }
  const look=(S,ip)=>rib(S).filter(r=>IP.net(ip,r.p)===r.net).sort((a,b)=>b.p-a.p)[0];

  /* ---------- show commands ---------- */
  const T=rows=>rows.map(r=>r.trimEnd()).join('\n');
  function showRoute(S,f){
    const R=rib(S), d=R.find(r=>r.p===0), out=[];
    if(!f) out.push('Codes: L - local, C - connected, S - static','       O - OSPF, * - candidate default','',d?`Gateway of last resort is ${d.nh} to network 0.0.0.0`:'Gateway of last resort is not set','');
    R.filter(r=>!f||r.c===f).forEach(r=>out.push(`${pad(r.c+(r.p===0?'*':''),6)}${IP.s(r.net)}/${r.p}`+(r.nh?` [${r.ad}/${r.m}] via ${r.nh}`+(r.c==='O'?`, ${r.i}`:''):` is directly connected, ${r.i}`)));
    return T(out);
  }
  function showBrief(S){
    const rows=[pad('Interface',21)+pad('IP-Address',15)+pad('Status',22)+'Protocol'];
    if(S.kind==='switch'){ rows.push(pad('Vlan1',21)+pad('unassigned',15)+pad('up',22)+'up'); for(const [n,p] of Object.entries(S.ports)) rows.push(pad(LONG(n),21)+pad('unassigned',15)+pad(p.down?'administratively down':'up',22)+(p.down?'down':'up')); }
    else for(const [n,f] of Object.entries(S.ifs)) rows.push(pad(LONG(n),21)+pad(f.ip||'unassigned',15)+pad(f.down?'administratively down':up(f)?'up':'down',22)+(up(f)?'up':'down'));
    return T(rows);
  }
  function showVlan(S){
    const rows=['VLAN Name             Status    Ports','---- ---------------- --------- ----------------'];
    for(const id of Object.keys(S.vlans).map(Number).sort((a,b)=>a-b)){ const ps=Object.entries(S.ports).filter(([,p])=>p.mode!=='trunk'&&p.av===id).map(([n])=>n), g=[]; for(let i=0;i<ps.length;i+=2) g.push(ps.slice(i,i+2).join(', '));
      rows.push(pad(id,5)+pad(S.vlans[id].slice(0,16),17)+pad('active',10)+(g[0]||'')); g.slice(1).forEach(x=>rows.push(' '.repeat(32)+x)); }
    return T(rows);
  }
  function runIf(S,n){
    const o=['interface '+LONG(n)];
    if(S.kind==='switch'){ const p=S.ports[n]; if(p.desc) o.push(' description '+p.desc); if(p.av!==1) o.push(' switchport access vlan '+p.av); if(p.mode!=='auto') o.push(' switchport mode '+(p.mode==='desirable'?'dynamic desirable':p.mode)); if(p.voice) o.push(' switchport voice vlan '+p.voice); if(p.down) o.push(' shutdown'); if(p.pf) o.push(' spanning-tree portfast'); }
    else{ const f=S.ifs[n]; if(f.desc) o.push(' description '+f.desc); o.push(f.ip?` ip address ${f.ip} ${f.mask}`:' no ip address'); if(f.hello) o.push(' ip ospf hello-interval '+f.hello); if(f.dead) o.push(' ip ospf dead-interval '+f.dead); if(f.pri!=null) o.push(' ip ospf priority '+f.pri); if(f.oa!=null) o.push(` ip ospf ${f.op} area ${f.oa}`); if(f.down) o.push(' shutdown'); }
    return o;
  }
  function showRun(S){
    const o=['Building configuration...','','Current configuration:','!','hostname '+S.host,'!'];
    if(S.kind==='switch'){ for(const id of Object.keys(S.vlans)) if(+id!==1){ o.push('vlan '+id); if(S.vlans[id]!==defName(id)) o.push(' name '+S.vlans[id]); o.push('!'); } Object.keys(S.ports).forEach(n=>o.push(...runIf(S,n),'!')); }
    else{ Object.keys(S.ifs).forEach(n=>o.push(...runIf(S,n),'!'));
      if(S.ospf){ o.push('router ospf '+S.ospf.pid); if(S.ospf.want) o.push(' router-id '+S.ospf.want); if(S.ospf.pdef) o.push(' passive-interface default'); S.ospf.pas.forEach(n=>o.push(' passive-interface '+LONG(n))); S.ospf.npas.forEach(n=>o.push(' no passive-interface '+LONG(n))); S.ospf.nets.forEach(x=>o.push(` network ${x.a} ${x.w} area ${x.area}`)); o.push('!'); }
      (S.routes||[]).forEach(r=>o.push(`ip route ${r.net} ${r.mask} ${r.nh}${r.ad===1?'':' '+r.ad}`)); if((S.routes||[]).length) o.push('!'); }
    o.push('end'); return T(o);
  }
  const defName=id=>'VLAN'+String(id).padStart(4,'0');
  const ospfIfs=S=>Object.keys(S.ifs).filter(n=>ospfArea(S,n)!=null);
  function showOspfIf(S,n){
    if(!S.ifs[n]) return bad; if(ospfArea(S,n)==null) return `%OSPF: OSPF not enabled on ${LONG(n)}`;
    const f=S.ifs[n], full=n===(S.nbr||{}).i&&adj(S);
    return T([`${LONG(n)} is ${up(f)?'up':'down'}, line protocol is ${up(f)?'up':'down'}`,`  Internet Address ${f.ip}/${IP.plen(f.mask)}, Area ${ospfArea(S,n)}`,`  Process ID ${S.ospf.pid}, Router ID ${S.ospf.rid}`,'  Network Type BROADCAST, Cost: 1',`  Priority ${f.pri==null?1:f.pri}`,`  Timer intervals configured,`,`    Hello ${hello(f)}, Dead ${dead(f)}, Wait ${dead(f)}, Retransmit 5`,passive(S,n)?'    No Hellos (Passive interface)':'    Hello due in 00:00:0'+(1+n.length%4),`  Neighbor Count is ${full?1:0}, Adjacent neighbor count is ${full?1:0}`]);
  }
  const bad='bad';

  /* ---------- what each command does ---------- */
  function commands(S,out){
    const conf=(m,ctx)=>{ S.mode=m; S.ctx=ctx||null; };
    const down=v=>()=>{ S.ctx.forEach(n=>{ const p=S.kind==='switch'?S.ports[n]:S.ifs[n]; if(!!p.down===v) return; p.down=v; if(v) delete p.none; out(v?`%LINK-5-CHANGED: Interface ${LONG(n)}, changed state to administratively down`:`%LINK-3-UPDOWN: Interface ${LONG(n)}, changed state to up`); }); };
    const pick=ns=>{ const tb=S.kind==='switch'?S.ports:S.ifs; if(ns.some(n=>!tb[n])) return bad; conf('if',ns); };
    const each=fn=>(...a)=>{ S.ctx.forEach(n=>fn(S.kind==='switch'?S.ports[n]:S.ifs[n],...a)); };
    const save=()=>{ S.saved=true; out('Building configuration...\n[OK]'); };
    const ping=(ip,src)=>{
      if(src!==undefined&&(!S.ifs[src]||!S.ifs[src].ip)) return out('% Invalid source interface');
      const own=Object.values(S.ifs).some(f=>f.ip===ip&&up(f)), r=look(S,ip);
      const ok=own||(!!r&&(r.nh?S.world.some(w=>w[1]===r.nh&&IP.net(ip,IP.plen(w[2]))===IP.n(w[0])):S.near.includes(ip)));
      out(`Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${ip}, timeout is 2 seconds:\n${ok?'!!!!!':'.....'}\nSuccess rate is ${ok?'100 percent (5/5), round-trip min/avg/max = 1/2/4 ms':'0 percent (0/5)'}`);
    };
    const same=[
      ['exit',()=>{ if(S.mode==='conf') conf('priv'); else if(['if','vlan','router'].includes(S.mode)) conf('conf'); else conf('user'); }],
    ];
    const confAll=[['end',()=>conf('priv')],['do {LINE::Exec_command}',l=>{ const r=run(S,l,true); r.out.forEach(x=>out(x)); }]];
    const brief=['show ip interface brief',()=>out(showBrief(S))];
    const sw=S.kind==='switch';
    const user=[...same,['enable',()=>conf('priv')],brief];
    const priv=[...same,brief,['enable',()=>{}],['disable',()=>conf('user')],['configure terminal',()=>{ conf('conf'); out('Enter configuration commands, one per line.  End with CNTL/Z.'); }],
      ['show running-config',()=>out(showRun(S))],['show running-config interface {IF::Interface}',n=>{ if(!(sw?S.ports:S.ifs)[n]) return bad; out(T(['Building configuration...','',...runIf(S,n),'end'])); }],
      ['copy running-config startup-config',save],['write',save],['write memory',save]];
    const cfg=[...same,...confAll,['hostname {WORD::Name_of_the_device}',w=>{ S.host=w; }],['interface {IF::Interface}',n=>pick([n])],['interface range {RANGE::For_example_gi1/0/3-4}',pick]];
    const ifc=[...same,...confAll,['shutdown',down(true)],['no shutdown',down(false)],['description {LINE::Text}',each((p,l)=>{ p.desc=l; })],['no description',each(p=>{ delete p.desc; })]];
    if(sw){
      const mkVlan=id=>{ if(!S.vlans[id]) S.vlans[id]=defName(id); };
      priv.push(['show vlan',()=>out(showVlan(S))],['show vlan brief',()=>out(showVlan(S))],
        ['show interfaces status',()=>out(T([pad('Port',10)+pad('Status',12)+pad('Vlan',7)+'Duplex  Speed',...Object.entries(S.ports).map(([n,p])=>pad(n,10)+pad(p.down?'disabled':'connected',12)+pad(p.mode==='trunk'?'trunk':p.av,7)+'a-full  a-1000')]))],
        ['show interfaces trunk',()=>{ const t=Object.entries(S.ports).filter(([,p])=>p.mode==='trunk'); if(t.length) out(T([pad('Port',10)+pad('Mode',8)+pad('Status',12)+'Native vlan',...t.map(([n])=>pad(n,10)+pad('on',8)+pad('trunking',12)+'1')])); }],
        ['show interfaces {IF::Interface} switchport',n=>{ const p=S.ports[n]; if(!p) return bad; out(T(['Name: '+n,'Switchport: Enabled','Administrative Mode: '+({access:'static access',trunk:'trunk',auto:'dynamic auto',desirable:'dynamic desirable'})[p.mode],'Operational Mode: '+(p.down?'down':p.mode==='trunk'?'trunk':'static access'),`Access Mode VLAN: ${p.av} (${S.vlans[p.av]})`,'Trunking Native Mode VLAN: 1 (default)'])); }]);
      user.push(['show vlan brief',()=>out(showVlan(S))]);
      cfg.push(['vlan {NUM:1-4094:VLAN_number}',id=>{ mkVlan(id); conf('vlan',id); }],['no vlan {NUM:1-4094:VLAN_number}',id=>{ if(id===1) return out('%Default VLAN 1 may not be deleted.'); delete S.vlans[id]; }]);
      ifc.push(['switchport mode access',each(p=>{ p.mode='access'; })],['switchport mode trunk',each(p=>{ p.mode='trunk'; })],['switchport mode dynamic auto',each(p=>{ p.mode='auto'; })],['switchport mode dynamic desirable',each(p=>{ p.mode='desirable'; })],['no switchport mode',each(p=>{ p.mode='auto'; })],
        ['switchport access vlan {NUM:1-4094:VLAN_number}',id=>{ if(!S.vlans[id]){ out(`% Access VLAN does not exist. Creating vlan ${id}`); mkVlan(id); } S.ctx.forEach(n=>{ S.ports[n].av=id; }); }],['no switchport access vlan',each(p=>{ p.av=1; })],
        ['switchport voice vlan {NUM:1-4094:VLAN_number}',each((p,id)=>{ p.voice=id; })],['no switchport voice vlan',each(p=>{ delete p.voice; })],
        ['spanning-tree portfast',()=>{ S.ctx.forEach(n=>{ S.ports[n].pf=true; }); out('%Warning: portfast should only be enabled on ports connected to a single host.'); }],['no spanning-tree portfast',each(p=>{ delete p.pf; })]);
    }else{
      const addRoute=(net,mask,nh,ad=1)=>{ const p=IP.plen(mask); if(p<0||IP.net(net,p)!==IP.n(net)) return out('%Inconsistent address and mask'); if(Object.values(S.ifs).some(f=>f.ip===nh)) return out("%Invalid next hop address (it's this router)"); S.routes=S.routes.filter(r=>!(r.net===net&&r.mask===mask&&r.nh===nh)); S.routes.push({net,mask,nh,ad}); };
      const delRoute=(net,mask,nh)=>{ const k=S.routes.length; S.routes=S.routes.filter(r=>!(r.net===net&&r.mask===mask&&(!nh||r.nh===nh))); if(S.routes.length===k) out('%No matching route to delete'); };
      const R4='{IP::Target_network} {MASK::Subnet_mask} {IP::Next_hop}';
      priv.push(['show ip route',()=>out(showRoute(S))],['show ip route static',()=>out(showRoute(S,'S'))],['show ip route ospf',()=>out(showRoute(S,'O'))],['ping {IP::Target_address}',ip=>ping(ip)],['ping {IP::Target_address} source {IF::Interface}',ping],
        ['show ip ospf neighbor',()=>{ if(adj(S)){ const b=S.nbr; out(T([pad('Neighbor ID',13)+pad('Pri',5)+pad('State',10)+pad('Dead Time',11)+'Address',pad(b.rid,13)+pad('1',5)+pad('FULL/DR',10)+pad('00:00:36',11)+b.ip])); } }],
        ['show ip ospf interface',()=>{ if(S.ospf) ospfIfs(S).forEach(n=>out(showOspfIf(S,n))); }],['show ip ospf interface {IF::Interface}',n=>{ const r=showOspfIf(S,n); if(r===bad) return bad; out(r); }],
        ['show ip ospf interface brief',()=>{ if(S.ospf) out(T([pad('Interface',11)+pad('PID',5)+pad('Area',6)+pad('IP Address/Mask',19)+'Nbrs F/C',...ospfIfs(S).map(n=>pad(n,11)+pad(S.ospf.pid,5)+pad(ospfArea(S,n),6)+pad(S.ifs[n].ip+'/'+IP.plen(S.ifs[n].mask),19)+(n===(S.nbr||{}).i&&adj(S)?'1/1':'0/0'))])); }],
        ['show ip protocols',()=>out(S.ospf?T([`Routing Protocol is "ospf ${S.ospf.pid}"`,`  Router ID ${S.ospf.rid}`,'  Routing for Networks:',...S.ospf.nets.map(x=>`    ${x.a} ${x.w} area ${x.area}`),...(ospfIfs(S).some(n=>passive(S,n))?['  Passive Interface(s):',...ospfIfs(S).filter(n=>passive(S,n)).map(n=>'    '+LONG(n))]:[]),'  Distance: (default is 110)']):'*** IP Routing is NSF aware ***')],
        ['clear ip ospf process',()=>{ if(S.ospf){ S.ask='ospf'; out('Reset ALL OSPF processes? [no]: '); } }]);
      user.push(['ping {IP::Target_address}',ip=>ping(ip)]);
      cfg.push([`ip route ${R4}`,(a,b,c)=>addRoute(a,b,c)],[`ip route ${R4} {NUM:1-255:Distance}`,addRoute],[`no ip route ${R4}`,delRoute],[`no ip route ${R4} {NUM:1-255:Distance}`,delRoute],['no ip route {IP::Target_network} {MASK::Subnet_mask}',delRoute],
        ['router ospf {NUM:1-65535:Process_number}',pid=>{ if(S.ospf&&S.ospf.pid!==pid) return out(`% This lab uses one OSPF process, and process ${S.ospf.pid} is already there. Remove it with: no router ospf ${S.ospf.pid}`); if(!S.ospf) S.ospf={pid,rid:autoRid(S),want:null,nets:[],pas:[],npas:[],pdef:false}; conf('router'); }],
        ['no router ospf {NUM:1-65535:Process_number}',pid=>{ if(S.ospf&&S.ospf.pid===pid){ S.ospf=null; if(S.mode==='router') conf('conf'); Object.values(S.ifs).forEach(f=>{ delete f.oa; delete f.op; }); } }]);
      ifc.push(['ip address {IP::IP_address} {MASK::Subnet_mask}',(ip,m)=>{ const p=IP.plen(m); if(p<1||p>31) return out(`Bad mask ${m} for address ${ip}`); S.ctx.forEach(n=>{ S.ifs[n].ip=ip; S.ifs[n].mask=m; }); }],['no ip address',each(f=>{ delete f.ip; delete f.mask; })],
        ['ip ospf hello-interval {NUM:1-65535:Seconds}',each((f,n)=>{ if(n===10) delete f.hello; else f.hello=n; })],['no ip ospf hello-interval',each(f=>{ delete f.hello; })],['ip ospf dead-interval {NUM:1-65535:Seconds}',each((f,n)=>{ f.dead=n; })],['no ip ospf dead-interval',each(f=>{ delete f.dead; })],
        ['ip ospf priority {NUM:0-255:Priority}',each((f,n)=>{ f.pri=n; })],['no ip ospf priority',each(f=>{ delete f.pri; })],
        ['ip ospf {NUM:1-65535:Process_number} area {NUM:0-4294967295:Area_number}',(pid,a)=>{ if(!S.ospf) S.ospf={pid,rid:autoRid(S),want:null,nets:[],pas:[],npas:[],pdef:false}; if(S.ospf.pid!==pid) return out(`% Process ${S.ospf.pid} is already used in this lab`); S.ctx.forEach(n=>{ S.ifs[n].oa=a; S.ifs[n].op=pid; }); }],
        ['no ip ospf {NUM:1-65535:Process_number} area {NUM:0-4294967295:Area_number}',each(f=>{ delete f.oa; delete f.op; })]);
    }
    const o=S.ospf||{nets:[],pas:[],npas:[]};
    const rt=[...same,...confAll,
      ['router-id {IP::Router_ID}',id=>{ if(S.nbr&&id===S.nbr.rid) out(`%OSPF-4-DUP_RTRID_NBR: OSPF detected duplicate router-id ${id} from ${S.nbr.ip}`); const busy=adj(S); o.want=id; if(busy&&o.rid!==id) out('% OSPF: Reload or use "clear ip ospf process" command, for this to take effect'); else o.rid=id; }],
      ['no router-id',()=>{ o.want=null; if(!adj(S)) o.rid=autoRid(S); }],
      ['network {IP::Network} {MASK::Wildcard_mask} area {NUM:0-4294967295:Area_number}',(a,w,area)=>{ if(IP.plen(w)>0&&w!=='255.255.255.255') w=IP.s(2**32-1-IP.n(w)); const x=a.split('.').map((v,i)=>v&(255-w.split('.')[i])).join('.'); const h=o.nets.find(n=>n.a===x&&n.w===w); if(h) h.area=area; else o.nets.push({a:x,w,area}); }],
      ['no network {IP::Network} {MASK::Wildcard_mask} area {NUM:0-4294967295:Area_number}',(a,w,area)=>{ o.nets=o.nets.filter(n=>!(n.w===w&&n.area===area&&IP.wild(a,n.a,w))); }],
      ['passive-interface default',()=>{ o.pdef=true; o.pas=[]; o.npas=[]; }],['no passive-interface default',()=>{ o.pdef=false; o.pas=[]; o.npas=[]; }],
      ['passive-interface {IF::Interface}',n=>{ if(!S.ifs[n]) return bad; if(o.pdef) o.npas=o.npas.filter(x=>x!==n); else if(!o.pas.includes(n)) o.pas.push(n); }],
      ['no passive-interface {IF::Interface}',n=>{ if(!S.ifs[n]) return bad; if(o.pdef){ if(!o.npas.includes(n)) o.npas.push(n); } else o.pas=o.pas.filter(x=>x!==n); }]];
    const vl=[...same,...confAll,['name {WORD::Name_of_the_VLAN}',w=>{ S.vlans[S.ctx]=w.slice(0,32); }],['no name',()=>{ S.vlans[S.ctx]=defName(S.ctx); }]];
    return {user:build(user),priv:build(priv),conf:build(cfg),if:build(ifc),router:build(rt),vlan:build(vl)};
  }

  const prompt=S=>S.host+({user:'>',priv:'#',conf:'(config)#',if:S.ctx&&S.ctx.length>1?'(config-if-range)#':'(config-if)#',vlan:'(config-vlan)#',router:'(config-router)#'})[S.mode];

  /* run one line. exec = true: the line came after "do" */
  function run(S,line,exec){
    const o=[], out=x=>o.push(x), was=S.kind==='router'&&adj(S); let tip='';
    if(S.ask){ const y=/^y(es)?$/i.test(line.trim()); if(S.ask==='ospf'&&y){ S.ospf.rid=S.ospf.want||autoRid(S); if(was) out(`%OSPF-5-ADJCHG: Process ${S.ospf.pid}, Nbr ${S.nbr.rid} on ${LONG(S.nbr.i)} from FULL to DOWN, Neighbor Down: Interface down or detached`); if(adj(S)) out(`%OSPF-5-ADJCHG: Process ${S.ospf.pid}, Nbr ${S.nbr.rid} on ${LONG(S.nbr.i)} from LOADING to FULL, Loading Done`); } S.ask=null; return {out:o}; }
    const toks=line.trim().split(/\s+/).filter(Boolean); if(!toks.length||toks[0][0]==='!') return {out:o};
    const C=commands(S,out), mode=exec?'priv':S.mode; let r=parse(C[mode],toks), sub=['if','vlan','router'].includes(mode);
    if(sub&&r.err==='inv'){ const g=parse(C.conf,toks); if(g.fn||g.at>r.at||(r.at===0&&g.err!=='inv')) r=g; }
    if(r.fn){ const keep=[S.mode,S.ctx]; if(r.fn(...r.args)===bad) r={err:'inv',at:toks.length-1}; else if(exec){ [S.mode,S.ctx]=keep; } }
    if(r.err==='amb') out(`% Ambiguous command:  "${line.trim()}"`);
    else if(r.err==='inc') out('% Incomplete command.');
    else if(r.err==='inv'){ let p=0,l=line.trim(); for(let i=0;i<r.at;i++){ p+=l.slice(p).match(/^\S+\s*/)[0].length; } out(' '.repeat((exec?0:prompt(S).length+1)+p)+"^\n% Invalid input detected at '^' marker.");
      if(!exec&&/^(sh|sho|show|ping|pin|cop|copy|wr|write)$/i.test(toks[0])&&mode!=='priv'&&mode!=='user') tip='Show and ping work in the "#" mode. Type `end` first, or put `do` in front.';
      else if(mode==='user') tip='You are in user mode (>). Type `enable` first.';
      else if(mode==='priv'&&parse(C.conf,toks).fn) tip='This is a configuration command. Type `conf t` first.'; }
    if(S.kind==='router'&&!exec){ const now=adj(S); if(now!==was) out(`%OSPF-5-ADJCHG: Process ${S.ospf?S.ospf.pid:1}, Nbr ${S.nbr.rid} on ${LONG(S.nbr.i)} from ${now?'LOADING to FULL, Loading Done':'FULL to DOWN, Neighbor Down: Interface down or detached'}`); }
    return {out:o,tip};
  }
  /* the ? help: returns the lines to show */
  function help(S,text){
    const C=commands(S,()=>{}), part=/\S$/.test(text); let toks=text.trim().split(/\s+/).filter(Boolean), last=part?toks.pop():''; let mode=S.mode;
    if(toks[0]&&/^do$/i.test(toks[0])&&mode!=='priv'&&mode!=='user'){ toks.shift(); mode='priv'; }
    let root=C[mode], n=root; if(toks.length){ let r=parse(root,toks); if((r.err==='inv')&&['if','vlan','router'].includes(mode)) r=parse(C.conf,toks); if(r.err==='amb') return [`% Ambiguous command:  "${text.trim()}"`]; if(r.err==='inv'||(r.err==='inc'&&r.at<toks.length)) return ['% Unrecognized command']; n=r.n; }
    const ks=Object.keys(n.k).filter(k=>k.startsWith(last.toLowerCase())).sort();
    if(part) return [ks.length?ks.join('  '):n.p.length?n.p.map(q=>PH[q.t](q.a)).join('  '):'% Unrecognized command'];
    const rows=[...ks.map(k=>[k,HELP[k]||'']),...n.p.map(q=>[PH[q.t](q.a),q.h])]; if(n.fn) rows.push(['<cr>','']);
    const w=Math.max(...rows.map(r=>r[0].length))+2; return [rows.map(r=>('  '+pad(r[0],w)+r[1]).trimEnd()).join('\n')];
  }
  function tab(S,text){
    if(!/\S$/.test(text)) return text; const C=commands(S,()=>{}), m=text.match(/^(.*?)(\S+)$/), toks=m[1].trim().split(/\s+/).filter(Boolean); let mode=S.mode; if(toks[0]&&/^do$/i.test(toks[0])&&mode!=='priv'&&mode!=='user'){ toks.shift(); mode='priv'; }
    const at=root=>{ if(!toks.length) return root; const r=parse(root,toks); return r.err==='inv'||r.err==='amb'||(r.err==='inc'&&r.at<toks.length)?null:r.n; };
    for(const root of [C[mode],...(['if','vlan','router'].includes(mode)?[C.conf]:[])]){ const n=at(root); if(!n) continue; const ks=Object.keys(n.k).filter(k=>k.startsWith(m[2].toLowerCase())); if(ks.length===1) return m[1]+ks[0]+' '; }
    return text;
  }
  return {run,help,tab,prompt,rib,look,adj,ospfArea,passive};
})();

/* ---------- the labs ---------- */
const LABS=[
{id:'vlan',n:'VLANs',tp:'2.2',min:5,dev:'Switch SW1',
 q:'The sales team moves into the office. Two of its PCs are connected to Gi1/0/3 and Gi1/0/4 of SW1, and they must be in their own VLAN.',
 tasks:['Create VLAN 20 with the name SALES','Make Gi1/0/3 an access port in VLAN 20','Make Gi1/0/4 an access port in VLAN 20'],
 keys:['show','conf t','vlan','int','no','exit','end'],
 init:()=>({kind:'switch',host:'SW1',mode:'user',vlans:{1:'default'},ports:{'Gi1/0/1':{mode:'auto',av:1},'Gi1/0/2':{mode:'auto',av:1},'Gi1/0/3':{mode:'auto',av:1},'Gi1/0/4':{mode:'auto',av:1}}}),
 check:S=>{ const port=n=>{ const p=S.ports[n]; return p.av!==20?[false,`${n} is in VLAN ${p.av}.`]:p.mode!=='access'?[false,`${n} has the right VLAN, but its mode is not "access" yet.`]:p.down?[false,`${n} is shut down.`]:[true]; };
   return [!S.vlans[20]?[false,'VLAN 20 does not exist yet.']:S.vlans[20]!=='SALES'?[false,`The name of VLAN 20 is ${S.vlans[20]}. It must be SALES, in capital letters.`]:[true],port('Gi1/0/3'),port('Gi1/0/4')]; },
 sol:['enable','configure terminal','vlan 20','name SALES','interface range gi1/0/3-4','switchport mode access','switchport access vlan 20','end','show vlan brief']},
{id:'static',n:'Static routes',tp:'3.2',min:6,dev:'Router R1',
 q:'R1 must reach the servers in 10.20.0.0/16. The main way is through R2. If this link fails, R3 must take over. The internet is behind R2.',
 tasks:['Add a route to 10.20.0.0/16 through R2 (10.0.12.2)','Add a backup for the same network through R3 (10.0.13.2) with the distance 200','Add a default route through R2'],
 keys:['show','ip route','conf t','int','ping','no','exit','end'],
 init:()=>({kind:'router',host:'R1',mode:'user',routes:[],ospf:null,nbr:null,ifs:{'Gi0/0':{ip:'10.0.12.1',mask:'255.255.255.252',desc:'To R2'},'Gi0/1':{ip:'10.0.13.1',mask:'255.255.255.252',desc:'To R3'},'Gi0/2':{ip:'192.168.10.1',mask:'255.255.255.0',desc:'Office'}},
   near:['10.0.12.2','10.0.13.2','192.168.10.50'],world:[['10.20.0.0','10.0.12.2','255.255.0.0'],['10.20.0.0','10.0.13.2','255.255.0.0'],['0.0.0.0','10.0.12.2','0.0.0.0']]}),
 check:S=>{ const of=(net,mask)=>S.routes.filter(r=>r.net===net&&r.mask===mask), hq=of('10.20.0.0','255.255.0.0'), a=hq.find(r=>r.nh==='10.0.12.2'), b=hq.find(r=>r.nh==='10.0.13.2'), d=of('0.0.0.0','0.0.0.0'), off=Object.keys(S.ifs).find(n=>S.ifs[n].down);
   const one=!a?[false,hq.length?'The network is right, but there is no route through 10.0.12.2.':'There is no route to 10.20.0.0 with the mask 255.255.0.0.']:b&&b.ad<=a.ad?[false,'The route through R3 has the same or a better distance, so R2 is not the main way.']:off?[false,`${off} is still shut down. Turn it on again.`]:[true];
   return [one,!b?[false,'There is no backup route through 10.0.13.2.']:b.ad!==200?[false,`The backup route has the distance ${b.ad}, not 200.`]:[true],!d.length?[false,'There is no default route (0.0.0.0 0.0.0.0).']:!d.some(r=>r.nh==='10.0.12.2')||d.length>1?[false,'The default route must go only through 10.0.12.2.']:[true]]; },
 more:'Try it out: shut down Gi0/0, look at `show ip route`, and see how the backup route appears. Then turn Gi0/0 on again.',
 sol:['enable','configure terminal','ip route 10.20.0.0 255.255.0.0 10.0.12.2','ip route 10.20.0.0 255.255.0.0 10.0.13.2 200','ip route 0.0.0.0 0.0.0.0 10.0.12.2','end','show ip route','ping 10.20.0.10']},
{id:'ospf',n:'OSPF',tp:'3.3',min:7,dev:'Router R1',
 q:'R2 already runs OSPF in area 0 with the normal timers. Turn on OSPF on R1. One old setting on Gi0/0 stops the two routers from becoming neighbors. Find it and correct it.',
 tasks:['Start OSPF process 1 with the router ID 1.1.1.1','Put both networks of R1 in area 0','Stop the hellos toward the office on Gi0/1','R2 is a neighbor in the state FULL'],
 keys:['show','ip ospf','conf t','router','int','no','exit','end'],
 init:()=>({kind:'router',host:'R1',mode:'user',routes:[],ospf:null,ifs:{'Gi0/0':{ip:'10.0.12.1',mask:'255.255.255.252',desc:'To R2',hello:5},'Gi0/1':{ip:'192.168.10.1',mask:'255.255.255.0',desc:'Office'}},
   nbr:{i:'Gi0/0',ip:'10.0.12.2',rid:'2.2.2.2',area:0,hello:10,dead:40,routes:[['10.20.0.0',16,2]]},near:['10.0.12.2','192.168.10.50'],world:[['10.20.0.0','10.0.12.2','255.255.0.0']]}),
 check:S=>{ const o=S.ospf, A=n=>CLI.ospfArea(S,n), f=S.ifs['Gi0/0'], h=f.hello||10, d=f.dead||h*4;
   const t1=!o?[false,'OSPF does not run yet.']:o.pid!==1?[false,`The process number is ${o.pid}, not 1.`]:o.rid!=='1.1.1.1'?[false,o.want==='1.1.1.1'?'The new router ID needs `clear ip ospf process`.':`The router ID is ${o.rid||'not set'}.`]:[true];
   const miss=['Gi0/0','Gi0/1'].filter(n=>A(n)!==0);
   const t3=!CLI.passive(S,'Gi0/1')?[false,'Gi0/1 still sends hellos.']:[true];
   const t4=CLI.adj(S)?[true]:f.down?[false,'Gi0/0 is shut down.']:A('Gi0/0')!==0?[false,'Gi0/0 is not in area 0 yet.']:CLI.passive(S,'Gi0/0')?[false,'Gi0/0 is passive, so it sends no hellos to R2.']:h!==10||d!==40?[false,'The timers on Gi0/0 are different from R2. Look at `show ip ospf interface gi0/0`.']:[false,'The router ID is the same as on R2.'];
   return [t1,miss.length?[false,`${miss.join(' and ')} ${miss.length>1?'are':'is'} not in area 0 yet.`]:[true],t3,t4]; },
 more:'Look at `show ip route`. The network 10.20.0.0/16 is now there with the letter O.',
 sol:['enable','configure terminal','interface gi0/0','no ip ospf hello-interval','router ospf 1','router-id 1.1.1.1','network 10.0.12.0 0.0.0.3 area 0','network 192.168.10.0 0.0.0.255 area 0','passive-interface gi0/1','end','show ip ospf neighbor']}
];

/* ---------- living pictures: they show what the commands did. live = false in the exam ---------- */
{ const l=LABS[0];
  l.pic=S=>`<div class="art draw p2"><svg viewBox="0 0 340 118" role="img" aria-label="SW1 with four PCs">${Object.entries(S.ports).map(([n,p],i)=>{ const x=50+i*80, v=p.av, c=p.down?'r dash':v===1?'':'c', pc=v===1?'':v===20?' style="--pc:var(--c4)"':' style="--pc:var(--c3)"';
    return `<g${pc}>${ln(`M${x} 30V78`,c)}${dv('pc',x,24,'','',.8)}${pill(x,58,p.down?'Off':p.mode==='trunk'?'Trunk':'VLAN '+v,p.down?'lr':v===1?'f3':'fp',62)}</g>`; }).join('')}<path d="M14 74l8-6h296l8 6z" class="f3"/><rect x="14" y="74" width="312" height="22" rx="3" class="f1"/>${Object.entries(S.ports).map(([n,p],i)=>`<rect x="${43+i*80}" y="78" width="14" height="13" rx="2" class="f2"/><circle cx="${66+i*80}" cy="85" r="3" class="${p.down?'lr':'lg'}"/>`).join('')}${tx(170,89,S.host,'w b')}${Object.keys(S.ports).map((n,i)=>tx(50+i*80,111,n,'d')).join('')}</svg></div>`; }
{ const l=LABS[1];
  l.pic=(S,live)=>{ const best=ip=>CLI.look(S,ip), hq=live&&best('10.20.0.10'), net=live&&best('8.8.8.8'), off=n=>S.ifs[n].down, viaR2=hq&&hq.nh==='10.0.12.2', viaR3=hq&&hq.nh==='10.0.13.2', web=net&&net.nh==='10.0.12.2';
    const A='M44 62L156 30L292 96', B='M44 62L156 110L292 96', C='M44 62L156 30L292 28';
    return `<div class="art draw p3"><svg viewBox="0 0 340 152" role="img" aria-label="R1 with two ways to the servers">${ln(A)}${ln(B,'dash')}${ln('M156 30L292 28')}${web?ln(C,'c')+mv(C,3,.05,.9,envl('fp')):''}${viaR2?ln(A,'g')+mv(A,2.600,.05,.9,envl('lg')):viaR3?ln(B,'g')+mv(B,2.600,.05,.9,envl('lg')):''}${off('Gi0/0')?cross(98,47):''}${off('Gi0/1')?cross(98,86):''}${dv('router',44,62,'R1')}${dv('router',156,30)}${dv('router',156,110)}${tx(156,62,'R2, 10.0.12.2','b')}${tx(156,142,'R3, 10.0.13.2','b')}${dv('cloud',294,28,'','',.85)}${tx(294,54,'Internet','b')}${dv('server',294,92,'10.20.0.0/16','',.85)}${tx(84,30,'Gi0/0','d')}${tx(82,104,'Gi0/1','d')}</svg></div>`; }; }
{ const l=LABS[2];
  l.pic=(S,live)=>{ const run=live&&S.ospf, a0=run&&CLI.ospfArea(S,'Gi0/0')===0&&!CLI.passive(S,'Gi0/0')&&!S.ifs['Gi0/0'].down, a1=run&&CLI.ospfArea(S,'Gi0/1')===0&&!CLI.passive(S,'Gi0/1')&&!S.ifs['Gi0/1'].down, full=live&&CLI.adj(S), dot=c=>`<circle r="6" class="${c}"/>`;
    return `<div class="art draw p3"><svg viewBox="0 0 340 118" role="img" aria-label="R1 between the office and R2">${ln('M50 54H140')}${ln('M140 54H222',full?'g':'')}${ln('M222 54H298',full?'g':'')}${live?mv('M210 54H152',3,.05,.4,dot('fy')):''}${a0?mv('M152 54H210',3,.5,.85,dot('c3')):''}${a1?mv('M128 54H72',3,.5,.9,dot('c3')):''}${full?mv('M50 38H298',4,.05,.9,envl('lg')):''}${S.ifs['Gi0/0'].down?cross(181,54):''}${dv('bld',48,48,'Office','192.168.10.0/24',.85)}${dv('router',140,54,'R1')}${dv('router',222,54,'R2')}${live&&S.ospf&&S.ospf.rid?tx(106,33,S.ospf.rid,'d'):''}${tx(256,33,'2.2.2.2','d')}${dv('server',298,50,'Servers','10.20.0.0/16',.9)}${live?pill(181,13,full?'Neighbors: FULL':'No neighbor yet',full?'lg':'f3',full?116:112):''}</svg></div>`; }; }
