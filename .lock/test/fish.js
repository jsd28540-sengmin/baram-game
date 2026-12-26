// 낚시 점검: 인터넷 지연이 있어도 잡히는지, 기다리다 눌러도 실패하지 않는지, 초희귀 장비가 낚시에서만 나오는지. node fish.js
const vm=require('vm'),fs=require('fs');let CLK=1.8e12,IV=[],TO=[],errs=[];class D2 extends Date{constructor(...a){a.length?super(...a):super(CLK)}static now(){return CLK}}
let rs=7;const rnd=()=>{rs=(rs+0x6D2B79F5)|0;let t=rs;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};const M=Object.create(Math);for(const k of Object.getOwnPropertyNames(Math))M[k]=Math[k];M.random=rnd;
const ctx={console:{log(){},warn(){},error:e=>errs.push(String(e&&e.stack||e).slice(0,300))},Date:D2,Math:M,setTimeout:(f,d)=>TO.push([CLK+(d||0),f]),setInterval:(f,d)=>IV.push([CLK+d,d,f]),clearTimeout(){},Float32Array,Map,Set,JSON};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['fdata','fworld','fstory','fengine'])vm.runInContext(fs.readFileSync((process.env.FD||__dirname+'/../../forest/')+f+'.js','utf8'),ctx);
const {FW:W,FD:D,FENG:E}=ctx;E.start({seed:20261,w:3,players:{},B:[],dep:{},sid:1,tday:.1},{save(){}});const G=E.G,T=W.T,OLD=!!process.env.OLD;
const step=ms=>{for(let i=0;i<ms/20;i++){CLK+=20;TO=TO.filter(([t,f])=>t<=CLK?(f(),0):1);for(const v of IV)while(v[0]<=CLK){v[0]+=v[1];v[2]()}}};
let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'✔':'✘ 문제',n,x)};
const c={got:[],send(m){this.got.push([CLK,typeof m==='string'?JSON.parse(m):m])}};E.connect(c);c.say=m=>c.onmsg(JSON.stringify(m));c.say({t:'login',n:'가',key:'k',g:'m'});const p=Object.values(G.on)[0];
// 물가 찾기
let sp=null;for(let i=0;i<400000&&!sp;i++){const a=rnd()*6.283,R=500+rnd()*40000,x=W.CM*T+Math.cos(a)*R,y=W.CM*T+Math.sin(a)*R;if(W.hit(x,y)||W.hPx(x,y)<.2)continue;for(let k=0;k<8;k++){const r=k*.785;if(W.nearWater(x,y,7,r)&&W.hPx(x-Math.sin(r)*120,y-Math.cos(r)*120)<-.3){sp=[x,y,r];break}}}if(!sp)throw'물 없음';
const reset=(rod='rod1')=>{p.dead=0;p.hp=100;p.en=100;p.safe=1e15;p.sw=0;p.inT=null;p.x=sp[0];p.y=sp[1];p.r=sp[2];p.eq.rod=rod;p.act=null;p.sleep=null;p.inv=[['worm',50]];G.Z.length=0;G.A.length=0};
const worms=()=>p.inv.filter(q=>q[0]==='worm').reduce((a,q)=>a+q[1],0);
// 지연 L(편도), 반응 시간 R 로 한 번 낚기
const once=(L,R,o={})=>{reset(o.rod);c.got.length=0;const say=m=>TO.push([CLK+L,()=>c.say(m)]);if(o.walk)p.y=sp[1]+45,p.x=sp[0]+20;say({t:'cast',px:sp[0],py:sp[1],r:sp[2]});if(o.walk)TO.push([CLK+L+60,()=>c.say({t:'mv',x:sp[0],y:sp[1],r:sp[2],a:'i'})]);let hit=0,t0=CLK;
 while(CLK-t0<22000){step(20);const b=c.got.find(q=>q[1].t==='bite');if(b&&!hit){if(CLK>=b[0]+L+R){hit=1;say({t:'hook',rt:R})}}const e=c.got.find(q=>q[1].t==='fishend');if(e)return e[1].got||null}return null};
const rate=(L,R,n=60,o)=>{let k=0;for(let i=0;i<n;i++)if(once(L,R+rnd()*250-125,o))k++;return Math.round(k/n*100)};
for(const [L,R,min] of [[20,500,95],[250,700,95],[500,900,95],[900,1200,95]])ok(`지연 ${L}ms · 반응 ${R}ms 성공률`,rate(L,R)>=min,rate(L,R)+'%');
ok('걷다가 바로 던져도 안 끊김',rate(200,700,40,{walk:1})>=95,rate(200,700,40,{walk:1})+'%');
ok('너무 늦으면 놓침',rate(50,4200,20)===0);
if(!OLD){
reset();c.say({t:'cast',px:sp[0],py:sp[1],r:sp[2]});step(100);c.say({t:'hook',rt:0});step(60);ok('기다리는 중에 눌러도 실패하지 않음',p.act&&p.act.k==='fishwait');c.say({t:'fishstop'});ok('그만두면 지렁이를 돌려받음',!p.act&&worms()===50,worms());
once(50,9000);ok('놓쳐도 지렁이를 돌려받음',worms()===50,worms());once(50,400);ok('잡으면 지렁이 하나 씀',worms()===49,worms());
reset();c.say({t:'cast',px:sp[0],py:sp[1],r:sp[2]});c.say({t:'cast',px:sp[0],py:sp[1],r:sp[2]});ok('두 번 던져도 지렁이 하나',worms()===49,worms());
// 초희귀 장비
const DR=D.DRAGON.map(q=>q);const src={CHEST:D.CHEST,SHOP:D.SHOP,ZGEAR:D.ZGEAR.map(q=>[q]),WCH:[].concat(...Object.values(D.WCH)),JUNK:D.JUNK,TRADE:D.TRADE.map(q=>q[1]),LOST:D.LOST,OLDC:[].concat(...D.OLDC),R:D.R.map(q=>[q.out]),FISH:D.FISH};
ok('초희귀 7종은 상자·상점·좀비·거래·제작 어디에도 없음',DR.length===7&&Object.values(src).every(L=>!L.some(q=>DR.includes(q[0]))));
ok('초희귀가 다른 모든 장비보다 강함',DR.every(k=>{const d=D.I[k],o=Object.values(D.I).filter(q=>q.k===d.k&&!q.dr&&(!d.rng||d.rng<400||q.rng>400));const v=q=>q.atk||q.def||q.slot||q.lv||0;return o.every(q=>v(q)<v(d))}));
const catchN=(rod,n)=>{let k=0;reset(rod);for(let i=0;i<n;i++){p.fl=0;p.inv=[['worm',5]];p.act={k:'fishwait',bitten:CLK,bite:CLK,wx:sp[0],wy:sp[1],px:p.x,py:p.y};c.got.length=0;c.say({t:'hook',rt:300});if(c.got.some(q=>q[1].t==='got'&&q[1].src==='dragon'))k++}return +(k/n*100).toFixed(2)};
const r1=catchN('rod1',6000),r4=catchN('rod4',6000),r5=catchN('rod5',6000);ok('확률: 낚싯대가 좋을수록 높음',r1>.3&&r1<1&&r4>1.8&&r4<3.4&&r5>r4,`대나무 ${r1}% · 황금 ${r4}% · 용왕 ${r5}%`);
reset('rod1');p.fl=0;p.jn.f=[];const seen=new Set();let n=0,mx=0;while(seen.size<7&&n<700){n++;mx++;p.act={k:'fishwait',bitten:CLK,bite:CLK,wx:sp[0],wy:sp[1],px:p.x,py:p.y};c.got.length=0;p.inv=p.inv.filter(q=>D.I[q[0]].dr);c.say({t:'hook',rt:300});const g=c.got.find(q=>q[1].t==='got'&&q[1].src==='dragon');if(g){seen.add(g[1].g[0][0]);if(mx>D.DRPITY)bad++,console.log('✘ 바닥 보장 넘김',mx);mx=0}}
ok(`가장 나쁜 낚싯대로도 ${D.DRPITY}번 안에 하나씩, 겹치지 않고 7종 모두`,seen.size===7,n+'번');
reset('rod5');p.inv=[];while(p.inv.length<300)p.inv.push(['h_straw',1]);p.fl=999;p.act={k:'fishwait',bitten:CLK,bite:CLK,wx:sp[0],wy:sp[1],px:p.x,py:p.y};c.say({t:'hook',rt:300});ok('가방이 꽉 차도 초희귀는 받음',p.inv.some(q=>D.I[q[0]].dr));
p.eq={hat:'dr_hat',top:'dr_top',pants:'dr_pants'};ok('용왕 세트',D.setOf(p.eq)&&D.setOf(p.eq).k==='dragon');
}
ok('오류 없음',!errs.length,errs.slice(0,2));console.log(bad?'문제 '+bad:'모두 통과');process.exit(bad?1:0);
