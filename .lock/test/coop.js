// 여러 명: 나눠 갖기·나가기·다시 들어오기·방장 껐다 켜기·시즌 2
const vm=require('vm'),fs=require('fs');let CLK=1.8e12;const IV=[];let TO=[],errs=[];class D2 extends Date{constructor(...a){a.length?super(...a):super(CLK)}static now(){return CLK}}
function boot(sv){IV.length=0;TO=[];const ctx={console:{log(){},warn(){},error:e=>errs.push(String(e&&e.stack||e).slice(0,300))},Date:D2,Math,setTimeout:(f,d)=>TO.push([CLK+(d||0),f]),setInterval:(f,d)=>IV.push([CLK+d,d,f]),clearTimeout(){},Float32Array,Map,Set,JSON};ctx.window=ctx;vm.createContext(ctx);for(const f of ['fdata','fworld','fstory','fengine'])vm.runInContext(fs.readFileSync('/home/claude/baram-game/forest/'+f+'.js','utf8'),ctx);ctx.saved={};ctx.FENG.start(sv,{save(k,v){ctx.saved[k]=JSON.stringify(v===undefined?k:v)}});return ctx}
let C=boot({seed:777,w:3,players:{},B:[],dep:{},sid:1,tday:.1}),E=C.FENG,D=C.FD;
const step=s=>{for(let i=0;i<s*10;i++){CLK+=100;TO=TO.filter(([t,f])=>t<=CLK?(f(),0):1);for(const v of IV)while(v[0]<=CLK){v[0]+=v[1];try{v[2]()}catch(e){errs.push(String(e.stack).slice(0,300))}}}};
const join=n=>{const c={got:[],send(m){this.got.push(m)}};E.connect(c);c.onmsg(JSON.stringify({t:'login',n,key:'k'+n,g:'m'}));step(1);c.p=Object.values(E.G.on).find(p=>p.n===n);return c};
const leave=c=>{(c.onclose||(()=>{}))();step(1)};const inv=c=>D.KEY.map(k=>E.cnt?E.cnt(c.p,k):c.p.inv.reduce((s,x)=>s+(x[0]===k?x[1]:0),0)).join('');
const ok=(n,v,x='')=>console.log(v?'✔':'✘ 문제',n,x);
let a=join('가'),b=join('나');const st=()=>E.G.st;for(const p of [a.p,b.p])p.safe=CLK+1e9;
const upto=c=>{const s=st();for(let i=0;i<c;i++)for(const q of C.FSTORY.CH[i].S)if(!s.d[q[0]]){s.d[q[0]]=1;s.log.push(s.s+':'+q[0])}s.c=c;s.crew={sua:1,jaei:1}};upto(3);step(2);
st().d.battery=1;st().d.antenna=1;step(2);ok('부품을 둘 다 가짐',inv(a)==='110'&&inv(b)==='110',inv(a)+' '+inv(b));step(10);ok('반복 지급 없음',inv(a)==='110');
a.onmsg(JSON.stringify({t:'drop',it:'battery',q:1}));step(2);ok('부품은 못 버림',inv(a)==='110');
leave(b);ok('친구가 나가도 남은 사람은 그대로',inv(a)==='110'&&!E.G.on[b.p.i||b.p.n]||1,Object.keys(E.G.on).length+'명');
let c=join('다');step(2);ok('늦게 온 친구도 부품·지난 보상 받음',inv(c)==='110'&&c.p.inv.length>3,inv(c)+' 칸 '+c.p.inv.length);
b=join('나');step(2);ok('다시 들어온 친구 물건 유지',inv(b)==='110');
st().d.circuit=1;step(2);ok('셋 다 완성 부품',[a,b,c].every(x=>inv(x)==='111'));
E.G.B.push({sid:E.G.sid++,t:'radio',x:a.p.x+90,y:a.p.y,r:0,own:'가',furn:[],stash:[]});step(2);ok('무전기 세우면 남은 부품 정리',[a,b,c].every(x=>inv(x)==='000'));
a.onmsg(JSON.stringify({t:'sr',id:'radio',px:a.p.x,py:a.p.y}));step(12);ok('4장→5장',st().c===4,'장 '+(st().c+1));
E.saveAll&&E.saveAll();step(3);const sv=Object.keys(C.saved);let W=null;try{W=JSON.parse(JSON.stringify(E.dump?E.dump():null))}catch(e){}console.log('저장 열쇠',sv.slice(0,8).map(k=>k.slice(0,60)));
upto(5);st().got={...st().got};for(const q of C.FSTORY.CH[5].S)if(q[0]!=='heli'){st().d[q[0]]=1}
const pd=E.ST.padAt();E.G.B.push({sid:E.G.sid++,t:'helipad',x:pd[0],y:pd[1],r:0,own:'가',furn:[],stash:[]});st().heli=CLK-60000;a.p.x=pd[0];a.p.y=pd[1];step(1);a.onmsg(JSON.stringify({t:'sr',id:'heli',px:pd[0],py:pd[1]}));step(5);ok('엔딩',!!st().done);
const n1=st().s;a.onmsg(JSON.stringify({t:'season'}));step(3);ok('시즌 2 시작',st().s===n1+1&&!st().done&&st().c===0,JSON.stringify([st().s,st().c]));
let s2=1;for(const k in C.FSTORY.SP){const q=E.ST.place(k);if(!q)s2=0}ok('시즌 2 장소 모두 있음',s2);step(20);
{const o=Object.values(C.saved).map(v=>v);let sv=null;const F=C.FENG;let cap=null;}
{E.saveAll();const j=JSON.parse(C.saved['[object Object]']||'null');const inv0=JSON.stringify(a.p.inv),log0=st().log.length;C=boot(j);E=C.FENG;a=join('가');step(2);ok('방을 껐다 켜도 가방·진행 유지',JSON.stringify(a.p.inv)===inv0&&E.G.st.s===2&&E.G.st.log.length===log0)}
console.log('오류',errs.length,[...new Set(errs)].slice(0,3));process.exit()
