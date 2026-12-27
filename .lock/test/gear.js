// 장비 점검: 조합법·강화 이어짐·무기와 옷의 힘·없어진 음식 바꾸기. node gear.js
const vm=require('vm'),fs=require('fs');let CLK=1.8e12,IV=[],TO=[],errs=[];class D2 extends Date{constructor(...a){a.length?super(...a):super(CLK)}static now(){return CLK}}
let rs=7;const rnd=()=>{rs=(rs+0x6D2B79F5)|0;let t=rs;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};const M=Object.create(Math);for(const k of Object.getOwnPropertyNames(Math))M[k]=Math[k];M.random=rnd;
const ctx={console:{log(){},warn(){},error:e=>errs.push(String(e&&e.stack||e).slice(0,300))},Date:D2,Math:M,setTimeout:(f,d)=>TO.push([CLK+(d||0),f]),setInterval:(f,d)=>IV.push([CLK+d,d,f]),clearTimeout(){},Float32Array,Map,Set,JSON};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['fdata','fworld','fstory','fengine'])vm.runInContext(fs.readFileSync((process.env.FD||__dirname+'/../../forest/')+f+'.js','utf8'),ctx);
const {FW:W,FD:D,FENG:E}=ctx;E.start({seed:20261,w:3,players:{'옛':{g:'m',key:'o',x:0,y:0,hp:90,en:50,inv:[['jam',3],['roastmeat',2],['blueberry',5],['corn',2],['pf_fish',1],['sword',1]],eq:{top:'t_shirt'}}},B:[{sid:5,t:'stbox',x:100,y:100,r:0,own:'옛',furn:[],stash:[['pinenut',4],['acorn',2],['smores',1]]}],dep:{},sid:1,tday:.1},{save(){}});const G=E.G,T=W.T,OLD=!!process.env.OLD;
const step=ms=>{for(let i=0;i<ms/20;i++){CLK+=20;TO=TO.filter(([t,f])=>t<=CLK?(f(),0):1);for(const v of IV)while(v[0]<=CLK){v[0]+=v[1];v[2]()}}};
let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'✔':'✘ 문제',n,x)};
const c={got:[],send(m){this.got.push([CLK,typeof m==='string'?JSON.parse(m):m])}};E.connect(c);c.say=m=>c.onmsg(JSON.stringify(m));c.say({t:'login',n:'가',key:'k',g:'m'});const p=Object.values(G.on)[0];

const inv=q=>p.inv.filter(x=>x[0]===q).reduce((a,x)=>a+x[1],0),near=(t)=>{if(!G.B.some(b=>b.t===t))G.B.push({sid:900+G.B.length,t,x:p.x+60,y:p.y,r:0,own:'가',furn:[],stash:[]})};
// 예전 저장 바꾸기
{const o=G.players['옛'].inv;ok('없어진 음식이 비슷한 음식으로 바뀜',JSON.stringify(o)===JSON.stringify([['herbtea',3],['meatstew',2],['berry',5],['potato',2],['pf_jerky',1],['sword',1]]),JSON.stringify(o));const b=G.B.find(b=>b.sid===5);ok('보관함도 바뀌고 합쳐짐',JSON.stringify(b.stash)==='[["acorn",6],["honeycake",1]]',JSON.stringify(b.stash))}
const clean=()=>{p.dead=0;p.hp=100;p.en=100;p.tp=100;p.safe=1e15;p.inT=null;p.act=null;p.inv=[];p.eq={};p.enc={};p.bf={};G.Z.length=0;G.A.length=0};clean();for(const t of ['workbench','furnace','campfire'])near(t);
// 모든 조합법
{let n=0,f=[];for(const r of D.R){clean();for(const k in r.inp){let q=r.inp[k];const st=D.I[k].st;while(q>0){p.inv.push([k,Math.min(st,q)]);q-=st}}c.say({t:'craft',out:r.out,inp:JSON.stringify(r.inp),q:1});if(inv(r.out)<r.q||Object.keys(r.inp).some(k=>k!==r.out&&inv(k)))f.push(r.out);n++}ok(`조합법 ${n}가지 모두 만들어짐`,!f.length,f)}
const EQ=Object.values(D.I).filter(d=>D.EQK.includes(d.k)),FO=Object.values(D.I).filter(d=>['food','pfood','forage','veg','raw'].includes(d.k));ok(`장착 아이템 ${EQ.length}종 · 음식과 먹을거리 ${FO.length}종`,EQ.length>=90&&FO.length<=34);
ok('용왕의 보물 말고는 모두 만들 수 있음',EQ.every(d=>d.dr||D.R.some(r=>r.out===d.id)));ok('조합 재료로 쓰이는 장비',1,EQ.filter(d=>D.R.some(r=>r.inp[d.id])).length+'종');
// 모두 차고 벗기
{let f=[];for(const d of EQ){clean();p.inv=[[d.id,1]];c.say({t:'equip',it:d.id});if(p.eq[d.k]!==d.id)f.push(d.id);c.say({t:'unequip',s:d.k});if(p.eq[d.k]||inv(d.id)!==1)f.push('벗기 '+d.id)}ok('모두 차고 벗어짐',!f.length,f)}
// 강화 이어짐 · 차고 있던 장비로 조합
clean();p.eq.wpn='sword';p.enc={sword:6};p.inv=[['coal',6],['crystal',2],['candle',2]];c.say({t:'craft',out:'fsword',inp:JSON.stringify(D.R.find(r=>r.out==='fsword').inp),q:1});ok('찬 검으로 조합하면 새 검을 바로 차고 +6 이어짐',p.eq.wpn==='fsword'&&p.enc.fsword===6&&!p.enc.sword,JSON.stringify([p.eq,p.enc]));
// 무기의 힘
const foe=(z='z1',dx=0)=>{const e={id:'t'+Math.random(),z,x:p.x-Math.sin(p.r)*70+dx,y:p.y-Math.cos(p.r)*70,hp:5000,hpM:5000,r:0,wt:1e15,born:CLK,dz:1,sun:1e15};G.Z.push(e);return e};
const hit=(w,n=1)=>{p.eq.wpn=w;for(let i=0;i<n;i++){step(500);p.r=0;c.say({t:'atk',r:0,p:0})}};G.t0=CLK-1.2e6*.75;
const pit=(e)=>{const h=W.hPx(e.x,e.y)-W.hPx(p.x,p.y);return h};
{let sp0=null;for(let i=0;i<4000&&!sp0;i++){const a=rnd()*6.28,R=200+rnd()*4000,x=W.CM*T+Math.cos(a)*R,y=W.CM*T+Math.sin(a)*R;if(!W.hit(x,y)&&!W.hit(x,y-70)&&W.slope(x/T,y/T)<.08&&W.hPx(x,y)>.6)sp0=[x,y]}p.x=sp0[0];p.y=sp0[1];p.r=0;G.B.length=0}
const T1=(w,f,n=1)=>{clean();const e=foe();e.x=p.x;e.y=p.y-70;e.hold=1e15;const h0=e.hp;hit(w,n);return f(e,h0)};
ok('불꽃 검: 3초 불탐',T1('fsword',(e,h)=>{const a=e.hp;step(4200);return a<h&&a-e.hp>=9&&!e.dot}));ok('독니 단검: 6초 독',T1('vdagger',(e,h)=>{const a=e.hp;step(7200);return a-e.hp>=12}));ok('서리 창: 느려짐',T1('ispear',e=>e.slw>CLK));
ok('전쟁 망치: 가끔 기절',T1('whammer',e=>e.stn>0,30));clean();{const e=foe();e.x=p.x;e.y=p.y-70;e.hold=1e15;p.hp=50;const b=p.hp;hit('scythe',3);ok('달빛 낫: 체력을 되찾음',p.hp>b+9,Math.round(p.hp))}
{clean();const e=foe(),o=foe();e.x=p.x;e.y=p.y-70;o.x=p.x+110;o.y=p.y-130;e.hold=o.hold=1e15;hit('tspear',40);ok('천둥 창: 옆의 적까지',o.hp<o.hpM,o.hpM-o.hp)}
{const dps=w=>{clean();const e=foe();e.x=p.x;e.y=p.y-300;e.hold=1e15;p.eq.wpn=w;const h=e.hp;for(let i=0;i<20;i++){step(260);c.say({t:'atk',r:0,p:Math.atan2(W.hPx(e.x,e.y)+1-W.hPx(p.x,p.y)-1.6,7.5)})}step(900);return h-e.hp};const a=dps('crossbow'),b=dps('rcross');ok('연발 석궁이 더 빨리 쏨',b>a*1.4,`${a} → ${b}`)}
// 옷의 힘
const me=()=>{c.got.length=0;p.dirty=1;step(1100);return c.got.filter(q=>q[1].t==='me').pop()[1]};
clean();p.eq={};let m0=me();p.eq={hat:'h_royal',top:'t_royal',pants:'p_royal',shoes:'s_steel',acc:'a_hero',wpn:'gblade'};let m1=me();ok('방어·최대 체력·공격이 오름',m1.def===31&&m1.hpM===100+31*4+70+30&&m1.atk>=55,JSON.stringify([m1.def,m1.hpM,m1.atk]));ok('왕의 기사 세트',D.setOf(p.eq).k==='royal');
for(const k of ['miner','wolf','bone','shadow','royal'])ok('세트 '+k,(D.setOf({hat:'h_'+k,top:'t_'+k,pants:'p_'+k})||{}).k===k);
const bitten=eq=>{clean();p.eq=eq;p.safe=0;p.hp=9e3;const e=foe();e.x=p.x;e.y=p.y-40;e.tg=p;G.day=9;p.och=new Set([1,2,3,4,5]);let s=0;for(let i=0;i<6;i++){p.hp=100;step(1300);s+=100-p.hp}return s};const d0=bitten({}),d1=bitten({acc:'a_guard'});ok('수호의 목걸이: 좀비에게 덜 아픔',d1<d0,`${d0.toFixed(1)} → ${d1.toFixed(1)}`);
const see=eq=>{clean();p.eq=eq;p.safe=1e15;const e=foe();e.x=p.x;e.y=p.y-600;e.hold=0;step(600);return !!e.tg};ok('그림자 세트: 좀비가 늦게 알아챔',see({})&&!see({hat:'h_shadow',top:'t_shadow',pants:'p_shadow'}));
ok('빠른 신발',D.fxSum({shoes:'s_wind',acc:'a_hero'},'spd')>.2);
clean();c.say({t:'use',it:'x'});p.inv=[['a_hero',1]];near('workbench');c.say({t:'dis',it:'a_hero'});ok('장신구 분해',inv('estone')>0,JSON.stringify(p.inv));
ok('오류 없음',!errs.length,errs.slice(0,2));console.log(bad?'문제 '+bad:'모두 통과');process.exit(bad?1:0);
