// 텐트 드나들기 점검: 나온 자리(막힘·벽 너머·물·비탈), 잠자다 나가기, 겹쳐 누르기, 다시 접속, 가구로 문 막힘. node tent.js
const vm=require('vm'),fs=require('fs');let CLK=1.8e12,IV=[],TO=[],errs=[];class D2 extends Date{constructor(...a){a.length?super(...a):super(CLK)}static now(){return CLK}}
let rs=99;const rnd=()=>{rs=(rs+0x6D2B79F5)|0;let t=rs;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};const M=Object.create(Math);for(const k of Object.getOwnPropertyNames(Math))M[k]=Math[k];M.random=rnd;
const ctx={console:{log(){},warn(){},error:e=>errs.push(String(e&&e.stack||e).slice(0,300))},Date:D2,Math:M,setTimeout:(f,d)=>TO.push([CLK+(d||0),f]),setInterval:(f,d)=>IV.push([CLK+d,d,f]),clearTimeout(){},Float32Array,Map,Set,JSON};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['fdata','fworld','fstory','fengine'])vm.runInContext(fs.readFileSync((process.env.FD||__dirname+'/../../forest/')+f+'.js','utf8'),ctx);
const {FW:W,FD:D,FENG:E}=ctx;let SV=null;E.start({seed:20261,w:3,players:{},B:[],dep:{},sid:1,tday:.1},{save(k,v){SV=k}});const G=E.G,T=W.T;
const step=s=>{for(let i=0;i<s*10;i++){CLK+=100;TO=TO.filter(([t,f])=>t<=CLK?(f(),0):1);for(const v of IV)while(v[0]<=CLK){v[0]+=v[1];v[2]()}}};
const join=n=>{const c={got:[],send(m){this.got.push(typeof m==='string'?JSON.parse(m):m)}};E.connect(c);c.say=m=>c.onmsg(JSON.stringify(m));c.say({t:'login',n,key:'k'+n,g:'m'});Object.defineProperty(c,'p',{get:()=>Object.values(G.on).find(p=>p.n===n)});return c};
let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'✔':'✘ 문제',n,x)};
const A=join('가'),put=(t,x,y,r)=>{const b={sid:G.sid++,t,x,y,r,own:'가',furn:[],stash:[]};if(W.BUILD[t].h)b.h=W.baseH(t,x,y,r,G.B),b.hp=20;G.B.push(b);W.setBld(G.B);return b};
const wall=(x,y)=>{const [a,b,r]=W.snapH('hwall',x,y);if(!W.houseBad('hwall',a,b,r,G.B))put('hwall',a,b,r)};
// 두 점 사이를 벽(은신처)이 막고 있나
const cross=(b,x,y)=>{for(const w of G.B){if(W.BUILD[w.t].h!=='e')continue;const v=Math.abs(w.r)>.7,p0=v?b.x-w.x:b.y-w.y,p1=v?x-w.x:y-w.y;if(p0*p1<0){const k=p0/(p0-p1),q=v?b.y+(y-b.y)*k-w.y:b.x+(x-b.x)*k-w.x;if(Math.abs(q)<47)return true}}return false};
const S={open:{n:0,hit:0,far:0,steep:0,wall:0,back:0},tight:{n:0,hit:0,far:0,steep:0,wall:0,back:0}};
const KEEP=G.B.slice();
for(const md of ['open','tight'])for(let i=0,tr=0;i<150&&tr<30000;tr++){const a=rnd()*6.283,R=400+rnd()*24000,x=W.CM*T+Math.cos(a)*R,y=W.CM*T+Math.sin(a)*R,t='tent'+(1+i%3),r=rnd()*6.283;G.B=KEEP.slice();W.setBld(G.B);if(W.placeBad(t,x,y,G.B))continue;i++;const b=put(t,x,y,r),B=W.BUILD[t];
 if(md==='tight'){const n=2+Math.floor(rnd()*7),d=B.r+20+rnd()*30;for(let k=-n;k<=n;k++)wall(x+Math.sin(r+k*.35)*d,y+Math.cos(r+k*.35)*d)}
 const p=A.p;p.inT=null;p.dead=0;p.hp=100;p.x=x+Math.sin(r)*(B.r+20);p.y=y+Math.cos(r)*(B.r+20);A.say({t:'enter',sid:b.sid});if(p.inT!==b.sid)throw'enter';A.say({t:'exit'});const s=S[md];s.n++;const d=Math.hypot(p.x-x,p.y-y),ang=Math.abs(Math.atan2(Math.sin(Math.atan2(p.x-x,p.y-y)-r),Math.cos(Math.atan2(p.x-x,p.y-y)-r)));
 if(W.hitP(p.x,p.y))s.hit++;if(d>B.r+75)s.far++;if(W.slope(p.x/T,p.y/T)>1.3||W.hPx(p.x,p.y)<W.WADE)s.steep++;if(cross(b,p.x,p.y))s.wall++;if(md==='open'&&ang>1.2)s.back++}
for(const k in S)ok(k==='open'?'빈터 150곳에서 나오기':'문 앞을 벽으로 막은 150곳에서 나오기',S[k].hit+S[k].wall+S[k].steep+S[k].far===0,JSON.stringify(S[k]));
G.B=KEEP.slice();W.setBld(G.B);let b;for(;;){const x=W.CM*T+(rnd()-.5)*9000,y=W.CM*T+(rnd()-.5)*9000;if(!W.placeBad('tent1',x,y,G.B)){b=put('tent1',x,y,0);break}}
const near=c=>{const p=c.p;p.inT=null;p.dead=0;p.sleep=null;p.hp=100;p.x=b.x;p.y=b.y+95};
// 겹쳐 누르기
near(A);A.say({t:'enter',sid:b.sid});A.say({t:'ipos',x:200,y:150,r:1,a:'w'});A.got.length=0;A.say({t:'enter',sid:b.sid});ok('들어가기를 두 번 눌러도 방 안 자리가 튀지 않음',A.p.ix===200&&A.p.iy===150,[A.p.ix,A.p.iy]);
A.say({t:'exit'});const x0=A.p.x;A.say({t:'exit'});ok('나가기 두 번',A.p.x===x0&&!A.p.inT);
// 나왔을 때 바라보는 방향
A.got.length=0;near(A);A.say({t:'enter',sid:b.sid});A.got.length=0;A.say({t:'exit'});const po=A.got.find(m=>m.t==='pos');ok('나오면 텐트를 등지고 바깥을 봄',po&&po.r!=null&&Math.cos(po.r-Math.atan2(-(A.p.x-b.x),-(A.p.y-b.y)))>.95,po&&po.r);
// 자다가 나가기 / 밖에서 자다가 들어가기
G.t0=CLK-1200000*.7;b.furn=[['bed',120,90,0]];near(A);A.say({t:'enter',sid:b.sid});A.say({t:'ipos',x:150,y:120,r:0,a:'i'});const Z=join('나');A.say({t:'sleep'});A.p.sleep||console.log(A.got.filter(m=>m.t==='msg').slice(-2));ok('침대에서 잠듦',!!A.p.sleep);A.got.length=0;A.say({t:'exit'});{const me=A.got.filter(m=>m.t==='me').pop();ok('자다가 나가면 깬 상태로 나감',!A.p.sleep&&me&&!me.sleep)}
A.p.sleep={x:A.p.x,y:A.p.y,out:1};near(A);A.p.sleep={x:A.p.x,y:A.p.y,out:1};A.say({t:'enter',sid:b.sid});ok('밖에서 자다가 들어가면 깸',!A.p.sleep);
// 거래 중 드나들기
A.say({t:'exit'});near(A);near(Z);A.say({t:'treq',to:Z.p.id});Z.say({t:'tacc',from:A.p.id});const tr=!!G.trades[A.p.id];A.say({t:'enter',sid:b.sid});ok('거래 중 텐트에 들어가면 거래가 닫힘',!G.trades[A.p.id],tr?'(거래 열림 확인)':'(거래를 못 열어 봄)');
// 접속이 끊겼다 다시 이어짐
A.say({t:'ipos',x:210,y:140,r:0,a:'i'});A.onclose();step(1);const A2=join('가');ok('텐트 안에서 끊기면 다시 이어질 때 텐트 안',A2.p.inT===b.sid&&A2.got.some(m=>m.t==='tent'),A2.p.inT);
A2.onclose();G.B=G.B.filter(q=>q!==b);const A3=join('가');ok('그사이 텐트가 없어졌으면 밖에서 시작',!A3.p.inT&&!W.hitP(A3.p.x,A3.p.y));G.B.push(b);W.setBld(G.B);
// 안에서 쓰러짐
near(A3);A3.say({t:'enter',sid:b.sid});A3.p.hp=0;A3.p.psn=0;A3.p.home=null;step(1);if(!A3.p.dead){A3.p.hp=1}step(8);
// 사람이 있으면 못 거둠
near(A3);near(Z);Z.say({t:'enter',sid:b.sid});A3.say({t:'unbuild',sid:b.sid});ok('안에 사람이 있으면 거둘 수 없음',G.B.includes(b));
A3.say({t:'enter',sid:b.sid});step(1);{const s=A3.got.filter(m=>m.t==='s').pop();ok('안에서 서로 보임',s&&s.P.length===2,s&&s.P.length)}A3.say({t:'exit'});step(1);{const s=A3.got.filter(m=>m.t==='s').pop();ok('나오면 안의 사람은 안 보임',s&&s.P.length===1)}
// 가구를 가득 채워도 문까지 길이 있음 (문 앞 자리에서 나갈 수 있나)
{let worst=0;const fs2=Object.keys(D.I).filter(k=>D.I[k].k==='furn');for(let q=0;q<300;q++){const tn=1+q%3,[rw,rh]=D.ROOM[tn],w=rw*72,h=rh*72,L=[];for(let i=0;i<400&&L.length<40;i++){const it=fs2[Math.floor(rnd()*fs2.length)],r=Math.floor(rnd()*4),x=Math.round(rnd()*w),y=Math.round(rnd()*h);if(D.furnOk(L,tn,it,x,y,r,-1))L.push([it,x,y,r])}
 const blk=(x,y)=>x<26||x>w-26||y<26||y>h-20||L.some(f=>{if(D.I[f[0]].flat)return false;const [a,b]=D.fbox(f[0],f[3]);return Math.abs(f[1]-x)<a+13&&Math.abs(f[2]-y)<b+13});if(blk(w/2,h-40)||blk(w/2,h-30))worst++}
 ok('가구로 문 앞이 막히는 방',worst===0,worst+'/300')}
ok('오류 없음',!errs.length,errs[0]||'');console.log(bad?`문제 ${bad}개`:'모두 통과');process.exit(bad?1:0);
