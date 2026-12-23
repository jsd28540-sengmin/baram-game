// 여러 세계에서 이야기 장소·짐·착륙장까지 실제로 걸어갈 수 있는지 (1칸 A*)
const vm=require('vm'),fs=require('fs');let bad=0,n=0;const far=[];
for(let seed=+process.argv[2];seed<=+process.argv[3];seed++){const TO=[];const ctx={console:{log(){},warn(){},error(){}},Date,Math,setTimeout(){},setInterval(){},clearTimeout(){},Float32Array,Map,Set,JSON};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['fdata','fworld','fstory','fengine'])vm.runInContext(fs.readFileSync('/home/claude/baram-game/forest/'+f+'.js','utf8'),ctx);
const {FW:W,FENG:E,FSTORY:FS}=ctx,T=W.T;E.start({seed:seed*104729>>>0,w:3,players:{},B:[],dep:{},sid:1,tday:.08},{save(){}});
const S=E.G.st,[sx,sy]=W.spawnPoint(),P=[];for(const k in FS.SP){const q=E.ST.place(k);if(q)P.push([k,q.x,q.y]);else{console.log(seed,k,'자리 없음');bad++}}
for(let i=0;i<W.OCH;i++){const[x,y]=W.oldChest(i);P.push(['짐'+i,x*T,y*T])}const pd=E.ST.padAt();if(pd)P.push(['착륙장',...pd]);else{bad++;console.log(seed,'착륙장 없음')}const[bx,by]=W.busAt();P.push(['버스',bx*T,by*T]);
for(const[k,x,y]of P){n++;const g=[Math.round(sx/T),Math.round(sy/T)],s=[Math.round(x/T),Math.round(y/T)];// 목표에서 출발점으로
 const near=k==='버스'?5:2.5;const H=[[0,...s,0]],C=new Map([[s+'',0]]);let ok=0,it=0;const push=e=>{H.push(e);let i=H.length-1;while(i){const p=i-1>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let a=2*i+1;if(a>=H.length)break;if(a+1<H.length&&H[a+1][0]<H[a][0])a++;if(H[a][0]>=H[i][0])break;[H[a],H[i]]=[H[i],H[a]];i=a}}return r};
 while(H.length&&it++<60000){const[,cx,cy,c]=pop();if(Math.hypot(cx-g[0],cy-g[1])<3){ok=1;break}for(let a=0;a<8;a++){const dx=[1,-1,0,0,1,1,-1,-1][a],dy=[0,0,1,-1,1,-1,1,-1][a],nx=cx+dx,ny=cy+dy,nc=c+(a>3?1.41:1),kk=nx+','+ny;if(C.has(kk)&&C.get(kk)<=nc)continue;const inS=Math.hypot(nx-s[0],ny-s[1])<near;if(!inS){const r=W.moveSlide(cx*T,cy*T,dx*T,dy*T,true);if(Math.hypot(r[0]-nx*T,r[1]-ny*T)>T*.6)continue}C.set(kk,nc);push([nc*.7+Math.hypot(nx-g[0],ny-g[1])*1.3,nx,ny,nc])}}
 if(!ok){bad++;console.log(seed,k,Math.round(x/T),Math.round(y/T),'못 감',it)}else if(k==='민호')far.push(it)}}
console.log('확인',n,'문제',bad);
