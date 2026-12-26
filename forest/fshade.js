// 예정의 숲 3D: 빛·안개·바람·털·물 셰이더 (모두 직접 작성)
(function () {
const COMMON = `
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform float uPxA,uTime,uFogD,uFogH,uShOn,uWet,uShade; uniform vec3 uSunDir,uSunCol,uSky,uGnd,uFogCol,uFogSun,uCam; uniform vec4 uWind; uniform mat4 uShM; uniform vec4 uPL[5]; uniform vec3 uPLc[5];
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y);}
`;
const VWIND = `
vec3 windOff(vec3 wp,float w,float ph,float leaf){ if(w<=0.) return vec3(0.); float g=.55+.45*sin(uTime*.55+dot(wp.xz,vec2(.021,.017))); float s=sin(uTime*1.3+dot(wp.xz,vec2(.11,.13)))*.6+sin(uTime*2.7+dot(wp.xz,vec2(.31,.21)))*.3+.55; vec3 o=vec3(uWind.x,0.,uWind.y)*uWind.z*w*s*g*1.7; o+=leaf*vec3(sin(uTime*4.1+ph*37.),sin(uTime*5.3+ph*51.)*.7,cos(uTime*4.7+ph*29.))*.045*(.4+uWind.z); return o; }
`;
// 은은한 애니메이션 느낌(2026-12-26 MIN 선택 1안): 빛을 두 단계로 나누고 잔무늬를 덜어 냄. ANI = 세기
const FLIT = `
#define ANI .55
uniform sampler2DShadow uShT;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float shadowAt(vec3 wp,vec3 N){ if(uShOn<.5) return uShade; vec4 s=uShM*vec4(wp+N*.05,1.); vec3 c=s.xyz*.5+.5; vec2 e=abs(s.xy); float fd=smoothstep(.8,1.,max(e.x,e.y)); if(fd>=1.||c.z>1.) return uShade; c.z-=.0009; float t=0.; /* 점 무늬(자글거림) 없이 매끈한 그림자 가장자리 */ 
 vec2 q=c.xy*2048.+.5,b=floor(q),f=q-b; b=(b-.5)/2048.; vec2 w0=3.-2.*f,w1=1.+2.*f,o0=((2.-f)/w0-1.)/2048.,o1=(f/w1+1.)/2048.;
 t=w0.x*w0.y*texture(uShT,vec3(b+o0,c.z))+w1.x*w0.y*texture(uShT,vec3(b+vec2(o1.x,o0.y),c.z))+w0.x*w1.y*texture(uShT,vec3(b+vec2(o0.x,o1.y),c.z))+w1.x*w1.y*texture(uShT,vec3(b+o1,c.z)); return mix(t/16.,uShade,fd); }
vec3 lights(vec3 N,vec3 wp,float wrap){ vec3 r=vec3(0.); for(int i=0;i<5;i++){ float R=uPL[i].w; if(R<=0.) continue; vec3 L=uPL[i].xyz-wp; float d2=dot(L,L); if(d2>R*R) continue; float d=sqrt(d2); float a=1.-d/R; a=a*a/(.35+d2*.16); r+=uPLc[i]*a*clamp((dot(N,L/max(d,.001))+wrap)/(1.+wrap),0.,1.); } return r; }
vec3 shade(vec3 alb,vec3 N,vec3 wp,float ao,float tr,float sh){ float nl=dot(N,uSunDir); float l0=dot(alb,vec3(.3,.59,.11)); alb=max(mix(vec3(l0),alb,1.+.12*ANI),0.)*(1.+.08*ANI); float gy=clamp((min(alb.r,alb.g)-alb.b*1.4)/max(alb.g,.01),0.,1.)*step(alb.r,alb.g*1.12); alb*=mix(vec3(1.),vec3(.74,.97,1.35),gy*ANI);
 float x=(tr>0.?max(nl*.5+.5,0.):max(nl,0.))*sh,t1=smoothstep(.209,.391,x),t2=smoothstep(.569,.751,x); vec3 d=uSunCol*(t1*.52+t2*.26); d+=mix(uGnd,uSky,.35+.5*(N.y*.5+.5))*mix(ao,.8+.2*ao,ANI)+uSky*vec3(.16,.2,.34)*(1.-t1)*ANI; if(tr>0.){ vec3 V=normalize(uCam-wp); d+=uSunCol*vec3(.82,1.,.36)*tr*sh*pow(max(dot(-V,uSunDir),0.),6.)*.5; } d+=lights(N,wp,.35+tr)*(.5+.5*ao); return alb*d; }
float fogAmt(vec3 v){ float L=length(v); float k=uFogH*v.y; float h=abs(k)>.001?(1.-exp(-k))/k:1.; return 1.-exp(-L*(uFogD*exp(-uFogH*max(uCam.y-2.,-3.))*h+uFogD*.22)); }
vec3 fog(vec3 c,vec3 wp){ vec3 v=wp-uCam; float L=length(v); float s=pow(max(dot(v/max(L,.001),uSunDir),0.),7.); return mix(c,mix(uFogCol,uFogSun,s),clamp(fogAmt(v),0.,1.)); }
vec3 bump(vec3 N,vec3 wp,vec2 uv,vec2 n){ vec3 dp1=dFdx(wp),dp2=dFdy(wp); vec2 du1=dFdx(uv),du2=dFdy(uv); vec3 p2=cross(dp2,N),p1=cross(N,dp1); vec3 T=p2*du1.x+p1*du2.x,B=p2*du1.y+p1*du2.y; float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); return normalize(N+(T*n.x+B*n.y)*im); }
`;
// ── 땅 ──
const TERR_V = COMMON + `
in vec3 position; in vec4 normal; in vec4 aA,aB,aT; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vP,vN; out vec4 vA,vB,vT;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(normal.xyz); vA=aA; vB=aB; vT=aT; gl_Position=projectionMatrix*viewMatrix*w; }`;
const TERR_F = COMMON + FLIT + `
uniform sampler2DArray uGa,uGn; in vec3 vP,vN; in vec4 vA,vB,vT; out vec4 oC;
void main(){ float D=length(vP-uCam); vec2 uv=vP.xz*.34; vec2 dx=dFdx(uv),dy=dFdy(uv); float w[8]; w[0]=vA.x;w[1]=vA.y;w[2]=vA.z;w[3]=vA.w;w[4]=vB.x;w[5]=vB.y;w[6]=vB.z;w[7]=vB.w;
 vec3 N=normalize(vN); vec3 bl=pow(abs(N),vec3(5.)); bl/=bl.x+bl.y+bl.z; vec3 alb=vec3(0.); vec2 nm=vec2(0.); float tw=0.,hs=0.; float far=smoothstep(14.,60.,D);
 float wm=D>18.?.12:.05; bool nr=D<18.; float nk=1.-smoothstep(10.,18.,D); /* 멀면 올록볼록 그림은 읽지 않음 */ for(int i=0;i<8;i++){ if(w[i]<wm) continue; float l=float(i); vec4 a,n; if(i==3){ vec2 ux=vP.zy*.24,uz=vP.xy*.24,uy=vP.xz*.24; vec2 dxx=dFdx(ux),dxy=dFdy(ux),dzx=dFdx(uz),dzy=dFdy(uz); a=vec4(0.); n=vec4(0.); if(bl.x>.08){a+=bl.x*textureGrad(uGa,vec3(ux,l),dxx,dxy); n+=bl.x*textureGrad(uGn,vec3(ux,l),dxx,dxy);} if(bl.z>.08){a+=bl.z*textureGrad(uGa,vec3(uz,l),dzx,dzy); n+=bl.z*textureGrad(uGn,vec3(uz,l),dzx,dzy);} if(bl.y>.08){a+=bl.y*textureGrad(uGa,vec3(uy,l),dx*.7,dy*.7); n+=bl.y*textureGrad(uGn,vec3(uy,l),dx*.7,dy*.7);} float q=(bl.x>.08?bl.x:0.)+(bl.y>.08?bl.y:0.)+(bl.z>.08?bl.z:0.); a/=q; n/=q; float st=vn(vec2(vP.y*1.7+vn(vP.xz*.2)*3.,vP.x*.05)); a.rgb*=.78+.44*st; }
  else { a=textureGrad(uGa,vec3(uv,l),dx,dy); n=nr?mix(vec4(.5,.5,.6,1.),textureGrad(uGn,vec3(uv,l),dx,dy),nk):vec4(.5,.5,.6,1.); a.rgb=mix(a.rgb,textureLod(uGa,vec3(.5,.5,l),7.).rgb,ANI*.95); if(i==6) a.rgb*=.74; }
  float k=w[i]*(.25+n.b*1.3); k=k*k; alb+=a.rgb*k; nm+=(n.xy*2.-1.)*k; hs+=n.b*k; tw+=k; }
 tw=max(tw,1e-4); alb/=tw; nm/=tw; hs/=tw; nm*=1.-.9*ANI; hs=mix(hs,.7,ANI*.8); vec3 tint=vT.rgb*2.; alb*=tint; float macro=vn(vP.xz*.06)*.5+vn(vP.xz*.017)*.5; alb*=.8+.4*macro;
 N=normalize(N+vec3(nm.x,0.,nm.y)*(1.-.75*far)*1.15); float cv=vT.a; float ao=(1.-.42*cv)*(.62+.45*hs); float sh=shadowAt(vP,vec3(0.,1.,0.)); float wet=uWet*(1.-w[6]); float shore=1.-smoothstep(.05,.45,vP.y); wet=max(wet,shore*.8); alb*=1.-.42*wet; alb*=mix(vec3(1.),vec3(.52,.56,.62),clamp(w[6],0.,1.));
 vec3 c=shade(alb,N,vP,ao,0.,sh); vec3 V=normalize(uCam-vP),H=normalize(V+uSunDir); float sp=pow(max(dot(N,H),0.),mix(12.,90.,wet))*(.04+wet*.35)*sh; c+=uSunCol*sp*(.5+w[6]*.6); if(wet>.05){ float fr=pow(1.-max(dot(N,V),0.),4.); c+=uSky*fr*wet*.16; }
 if(vP.y<0.){ float dp=-vP.y; c*=exp(-vec3(.75,.32,.28)*dp*1.4); }
 oC=vec4(fog(c,vP),1.); }`;
// ── 나무·바위·시설·도구 공통 ──
const OBJ_V = COMMON + VWIND + `
in vec3 position; in vec4 normal; in vec2 uv; in vec4 aC; in vec4 aK; uniform mat4 viewMatrix,projectionMatrix;
#ifdef INST
in vec4 iA,iB;
#elif defined(PLACE)
in vec3 iO; in vec4 iR; uniform highp sampler2D uHm; uniform float uS,uDmax,uBd[10],uSc,uUp; 
float hf(ivec2 q){return texelFetch(uHm,ivec2((q.x%256+256)%256,(q.y%256+256)%256),0).x;}
float hAt(vec2 p){ vec2 f=floor(p),t=p-f; ivec2 i=ivec2(f); return mix(mix(hf(i),hf(i+ivec2(1,0)),t.x),mix(hf(i+ivec2(0,1)),hf(i+ivec2(1,1)),t.x),t.y);}
#else
uniform mat4 modelMatrix;
#endif
uniform float uSway; out vec3 vP,vN,vO; out vec2 vUv; out vec4 vC; flat out int vK; out float vL,vG;
void main(){ vK=int(aK.x+.5); vL=aK.w; float wd=aK.y/255.,ph=aK.z/255.; vec3 p=position,n=normal.xyz; vG=1.; vUv=uv; vC=aC; vec3 w;
#ifdef INST
 float s=iA.w; if(vK==7&&iB.z>.5) s*=.0001; vec3 q=p*s; q=vec3(q.x*iB.y+q.z*iB.x,q.y,-q.x*iB.x+q.z*iB.y); n=vec3(n.x*iB.y+n.z*iB.x,n.y,-n.x*iB.x+n.z*iB.y); w=q+iA.xyz; float tn=iB.w; vC.rgb*=(vK==2||vK==8)?mix(vec3(.82,.9,.78),vec3(1.16,1.1,1.0),tn):vec3(.88+.24*tn); w+=windOff(iA.xyz,wd*s,ph,(vK==2||vK==8)?1.:0.); vO=p*s;
#elif defined(PLACE)
 vec2 b=iO.xz+uS*floor((uCam.xz-iO.xz)/uS+.5); float d=distance(b,uCam.xz); ivec2 ti=ivec2(floor(b)); vec4 hm=texelFetch(uHm,ivec2((ti.x%256+256)%256,(ti.y%256+256)%256),0); int bi=int(hm.z+.5); float den=uBd[bi]*(bi==6?1.:max(hm.y,.25)); float fd=1.-smoothstep(uDmax*.7,uDmax,d); if(iO.y>den||fd<=0.||hm.x<.35){ gl_Position=vec4(3.,3.,3.,1.); return; } float s=uSc*(.65+.7*iR.z)*fd; float a=iR.x*6.2832; float cs=cos(a),sn=sin(a); vec3 q=p*s; q=vec3(q.x*cs+q.z*sn,q.y,-q.x*sn+q.z*cs); n=vec3(n.x*cs+n.z*sn,n.y,-n.x*sn+n.z*cs); float h=hAt(b+q.xz*(uUp>.5?0.:1.)); w=vec3(b.x+q.x,h+q.y,b.y+q.z); w+=windOff(w,wd*s,ph+iR.y,1.)*.8; vC.rgb*=.8+.45*iR.w; vO=p*s+iR.xyz*7.;
#else
 vec4 ww=modelMatrix*vec4(p,1.); w=ww.xyz; n=normalize(mat3(modelMatrix)*n); vO=p; if(uSway>0.) w+=windOff(w,wd,ph,1.)*uSway;
#endif
 vP=w; vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const OBJ_F = COMMON + FLIT + `
uniform sampler2DArray uGa,uGn,uBa,uBn; uniform sampler2D uLeaf; uniform float uFlash,uAlpha,uEm,uNr; uniform vec3 uFoc; in vec3 vP,vN,vO; in vec2 vUv; in vec4 vC; flat in int vK; in float vL,vG; out vec4 oC;
vec4 tri(sampler2DArray t,vec3 p,vec3 b,float l){ return texture(t,vec3(p.zy,l))*b.x+texture(t,vec3(p.xz,l))*b.y+texture(t,vec3(p.xy,l))*b.z; }
void main(){ vec3 N=normalize(vN); float D=length(vP-uCam); vec3 alb=vC.rgb; float ao=vC.a,tr=0.,al=1.,spec=.04,gl=14.; vec3 em=vec3(0.);
 if(uNr>0.&&D<uNr+1.&&(vK==2||vK==8||((vK==1||vK==9)&&(vL<3.5||vL==5.)))){ vec3 a=vP-uCam,b=uFoc-uCam; float L=max(length(b),.01),t=dot(a,b)/L,rr=length(a-b*(t/L)),k; if(vK==2||vK==8) k=smoothstep(L*.72,L+.5,D); else k=max(smoothstep(L-.35,L+.05,t),smoothstep(.75,1.05,rr))*smoothstep(.5,.8,D); if(k<ign(gl_FragCoord.xy)+.001) discard; }
 if(vK==2||vK==8){ vec4 t=texture(uLeaf,vUv); vec2 dd=fwidth(vUv)*2048.; float ml=max(0.,log2(max(dd.x,dd.y))); float a=t.a*(1.+ml*.22); al=clamp((a-.5)/max(fwidth(a),.0001)+.5,0.,1.); if(al<.12) discard; { vec4 m=textureLod(uLeaf,vUv,5.); t.rgb=mix(t.rgb,m.rgb/max(m.a,.25),.56*ANI); } alb=t.rgb*t.rgb*vC.rgb*.86; tr=.55; 
#ifdef PLACE
  N=normalize(N+vec3(0.,.8,0.));
#endif
  if(vK==8){ float k=smoothstep(.3,.8,N.y+(t.g-.3)*1.3+(vn(vO.xz*2.3+vO.y*3.)-.5)*.7); alb=mix(alb,vec3(.52,.57,.65),k*.92); tr*=1.-k*.7; } spec=.012; }
 else if(vK==1||vK==9){ vec3 u=vec3(vUv,vL); vec4 t=texture(uBa,u); if(vL==4.) t.rgb=mix(textureLod(uBa,u,7.).rgb,t.rgb,.55); t.rgb=mix(t.rgb,textureLod(uBa,u,6.).rgb,.7*ANI); alb=t.rgb*vC.rgb; if(D<14.){ vec4 n=texture(uBn,u); N=bump(N,vP,vUv,(n.xy*2.-1.)*1.3); ao*=.55+.55*n.b; } if(vK==9&&N.y>.25) alb=mix(alb,vec3(.54,.59,.66),smoothstep(.25,.6,N.y)); }
 else if(vK==3||vK==11){ vec3 b=pow(abs(N),vec3(4.)); b/=b.x+b.y+b.z; vec3 q=vO*.42; alb=mix(tri(uGa,q,b,vL).rgb,textureLod(uGa,vec3(.5,.5,vL),9.).rgb,.8*ANI)*vC.rgb; if(D<18.){ vec4 n=tri(uGn,q,b,vL); N=normalize(N+(n.xyz*vec3(2.,0.,2.)-vec3(1.,0.,1.)).xzy*.0+vec3(n.x*2.-1.,0.,n.y*2.-1.)*.7); ao*=.6+.5*n.b; } if(vL==3.){ float m=smoothstep(.42,.86,N.y+vn(vO.xz*2.3+vO.y)*.55-.22); vec3 mo=texture(uGa,vec3(vO.xz*.6,vK==11?6.:5.)).rgb*(vK==11?.6:1.); alb=mix(alb,mo,m*.88); } }
 else if(vK==4){ float wv=.86+.09*sin(vO.x*260.)*smoothstep(2.6,1.2,D)+.1*sin((vO.y+vO.z)*230.)*smoothstep(2.6,1.2,D)+.16*(vn(vO.xz*5.+vO.y*3.)-.5); alb=alb*alb*wv; tr=.18; }
 else if(vK==5){ float bz=vn(vec2(vO.y*22.,(vO.x+vO.z)*520.))*.6+vn(vec2(vO.y*7.,(vO.z-vO.x)*190.))*.4,pt=vn(vO.yz*34.+vO.x*20.); { float fz=1.-smoothstep(.15,.7,max(length(fwidth(vO))*34.,0.)); bz=mix(.5,bz,1.-smoothstep(2.,9.,D)); pt=mix(.5,pt,fz); } /* 멀리서 쇠 표면이 점점이 반짝거리지 않게 */ alb=alb*alb*(.20+.16*bz)*(.72+.45*pt); N=normalize(N+vec3(bz-.5,(pt-.5)*.5,bz-.5)*.16*smoothstep(7.,1.,D)); spec=.85; gl=52.; float r=smoothstep(.62,.8,vn(vO.xy*7.+vO.z*5.)); if(vL==1.) alb=mix(alb,vec3(.2,.08,.03),r*.8); }
 else if(vK==6){ alb=alb*alb; em=alb*(1.5+uEm)*(.88+.12*sin(uTime*3.+vO.x*9.)); }
 else if(vK==10){ alb=vC.rgb*vC.rgb; float r=length(vUv); vec2 q=vP.xz*2.; float wv=vn(q+uTime*.4)+vn(q*2.-uTime*.5); N=normalize(vec3(wv-1.,4.,vn(q.yx+uTime*.3)-.5)); spec=1.4; gl=120.; alb*=.7+.5*wv*.5; }
 else { alb=alb*alb; spec=.12; gl=24.; }
 if(uWet>.02&&N.y>-.2){ alb*=1.-.3*uWet; if(vK!=2&&vK!=8){ spec+=uWet*.4; gl=mix(gl,60.,uWet); } }
 float sh=shadowAt(vP,N); vec3 c=shade(alb,N,vP,ao,tr,sh); vec3 V=normalize(uCam-vP),H=normalize(V+uSunDir); c+=uSunCol*pow(max(dot(N,H),0.),gl)*spec*sh; if(vK==5||vK==10){ float fr=.25+.75*pow(1.-max(dot(N,V),0.),3.); vec3 R=reflect(-V,N); if(vK==5){ vec3 env=mix(uGnd*.45,uSky*1.25,smoothstep(-.12,.35,R.y)); env=mix(env,uSky*.30,smoothstep(.10,.0,abs(R.y-.04))*.7); c+=env*(alb*2.1+.02)*(.4+.6*fr); } else c+=mix(uGnd,uSky,R.y*.5+.5)*fr*.6; c+=lights(normalize(N+V*.3),vP,.0)*spec*.25; }
 c+=em; c=mix(c,vec3(1.2,.25,.15),uFlash); oC=vec4(fog(c,vP),al*uAlpha); }`;
const DEPTH_F = COMMON + `uniform sampler2D uLeaf; in vec2 vUv; flat in int vK; out vec4 oC; void main(){ if((vK==2||vK==8)&&texture(uLeaf,vUv).a<.42) discard; oC=vec4(1.); }`;
// 먼 나무 그림판 찍기 (색 / 방향)
const BAKE_F = COMMON + `uniform sampler2DArray uGa,uBa; uniform sampler2D uLeaf; uniform float uMode; in vec3 vP,vN,vO; in vec2 vUv; in vec4 vC; flat in int vK; in float vL,vG; out vec4 oC;
void main(){ vec3 a=vC.rgb; if(vK==2||vK==8){ vec4 t=texture(uLeaf,vUv); if(t.a<.45) discard; a=t.rgb*t.rgb*vC.rgb*.86; if(vK==8) a=mix(a,vec3(.52,.57,.65),smoothstep(.3,.8,vN.y+(t.g-.3)*1.3)*.85); } else if(vK==1||vK==9){ a=texture(uBa,vec3(vUv,vL)).rgb*vC.rgb; } else a=a*a; a*=.35+.75*vC.a; oC=uMode<.5?vec4(sqrt(a),1.):vec4(normalize(vN)*.5+.5,1.); }`;
const IMP_V = COMMON + `in vec3 position; in vec4 iA,iB,iC; uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uCell[48]; uniform vec4 uDim[48]; out vec3 vP; out vec2 vUv; out vec3 vR,vF; out float vT,vFd;
void main(){ int c=int(iB.z+.5); vec4 d=uDim[c]; vec3 to=uCam-iA.xyz; to.y=0.; vec3 f=normalize(to); vec3 r=vec3(f.z,0.,-f.x); float flip=iB.x>0.?1.:-1.; vec3 w=iA.xyz+(r*position.x*d.x*flip+vec3(0.,1.,0.)*(position.y*d.y-.3))*iA.w; w+=vec3(uWind.x,0.,uWind.y)*uWind.z*.25*position.y*position.y*sin(uTime*1.2+iA.x*.1); vP=w; vR=r*flip; vF=f; vUv=uCell[c].xy+uCell[c].zw*vec2(position.x+.5,position.y); vT=iB.w; vFd=iC.x; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const IMP_F = COMMON + FLIT + `uniform sampler2D uImA,uImN; in vec3 vP; in vec2 vUv; in vec3 vR,vF; in float vT,vFd; out vec4 oC;
void main(){ vec4 t=texture(uImA,vUv); if(t.a<.35) discard; vec3 n=texture(uImN,vUv).xyz*2.-1.; vec3 N=normalize(vR*n.x+vec3(0.,n.y,0.)+vF*n.z); vec3 a=t.rgb/max(t.a,.01); a=a*a*mix(vec3(.82,.9,.78),vec3(1.16,1.1,1.),vT); vec3 c=shade(a,N,vP,.8,.35,.62*uShade+.3); oC=vec4(fog(c,vP),clamp((t.a-.35)*4.,0.,1.)); }`;
// ── 풀 ──
const GRASS_V = COMMON + VWIND + `
in vec3 position; in vec4 aG; in vec2 iO; in vec4 iR; uniform mat4 viewMatrix,projectionMatrix; uniform highp sampler2D uHm; uniform float uS,uDmax; uniform vec3 uGc[10],uGt[10]; uniform float uGh[10]; uniform vec4 uPush[4]; out vec3 vC,vP,vN; out float vAo;
float hf(ivec2 q){return texelFetch(uHm,ivec2((q.x%256+256)%256,(q.y%256+256)%256),0).x;}
float hAt(vec2 p){ vec2 f=floor(p),t=p-f; ivec2 i=ivec2(f); return mix(mix(hf(i),hf(i+ivec2(1,0)),t.x),mix(hf(i+ivec2(0,1)),hf(i+ivec2(1,1)),t.x),t.y);}
void main(){ vec2 b=iO+uS*floor((uCam.xz-iO)/uS+.5); vec2 rel=b-uCam.xz; float d=length(rel); ivec2 ti=ivec2(floor(b)); vec4 hm=texelFetch(uHm,ivec2((ti.x%256+256)%256,(ti.y%256+256)%256),0); int bi=int(hm.z+.5); float patchy=vn(b*.35)*.75+vn(b*1.7)*.4; float den=hm.y*(.35+patchy); den*=1.-.55*smoothstep(uDmax*.4,uDmax,d); float fd=1.-smoothstep(uDmax*.78,uDmax,d);
 if(iR.w>den||fd<=0.||hm.y<.03){ gl_Position=vec4(3.,3.,3.,1.); return; }
 float a=iR.x*6.2832+aG.x*6.2832; vec2 dir=vec2(cos(a),sin(a)); float t=position.y; float H=uGh[bi]*(.55+.75*iR.y)*(.7+aG.y*.5)*(.65+.6*patchy)*fd; vec2 root=b+vec2(cos(aG.x*21.+iR.z*6.),sin(aG.x*17.+iR.z*9.))*aG.z*.17; float lean=(.25+aG.w*.55)*H; vec2 side=vec2(-dir.y,dir.x); float wd=max(.0105*(1.-t*t*.92)*(1.+d*.075)*(bi==5?1.5:1.),d*uPxA*.5*(1.-t*.7)); /* 화면 한 점보다 가늘면 반짝거리므로 굵기 유지 */ vec3 w=vec3(root.x,hAt(root),root.y); vec2 bend=dir*lean*t*t; vec3 wo=windOff(w,t*t*(.55+H),iR.x,0.)*.62; wo*=1./(1.+length(wo)*2.2/max(H,.1)*.6); bend+=wo.xz; for(int i=0;i<4;i++){ vec2 q=root-uPush[i].xz; float l=length(q); if(uPush[i].w>0.&&l<uPush[i].w) bend+=q/max(l,.05)*(uPush[i].w-l)*.75*t; }
 float bl=length(bend); w.xz+=bend; w.y+=H*t*sqrt(max(.12,1.-min(bl/max(H,.05),1.)*min(bl/max(H,.05),1.)*.75)); vec3 vd=normalize(uCam-w); vec2 sd=normalize(mix(side,vec2(vd.z,-vd.x),.45)); w.xz+=sd*position.x*wd; 
 vP=w; vN=normalize(vec3(dir.x*.35+sd.x*position.x*.3,1.,dir.y*.35+sd.y*position.x*.3)); vec3 c0=uGc[bi],c1=uGt[bi]; float v=vn(b*.09)*.6+vn(b*.6)*.4; vC=mix(c0,c1,t*t*.85+.1)*(.72+.56*v)*(.85+.3*iR.y); if(aG.y>.93) vC=mix(vC,vec3(.45,.4,.2),.6*t); vAo=(.35+.65*t)*(1.-.35*hm.w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const GRASS_F = COMMON + FLIT + `in vec3 vC,vP,vN; in float vAo; out vec4 oC; void main(){ float sh=shadowAt(vP,vec3(0.,1.,0.)); vec3 c=shade(vC*(1.-.2*uWet),normalize(vN),vP,vAo,.62*vAo,sh); oC=vec4(fog(c,vP),1.); }`;
// ── 동물·사람 (뼈대로 움직이고, 털은 얇은 껍질을 여러 겹) ──
const CRE_V = COMMON + `
in vec3 position; in vec4 normal,aI,aW; in float aR; in float iS; uniform vec3 uAt,uAs;
#ifdef TEX
in vec2 aU; out vec2 vU; uniform vec2 uLg; uniform vec4 uKn[2];
#else
in vec4 aC;
#endif
#ifdef WEAR
in vec2 aU; out vec2 vU;
#endif
#ifdef ARM
uniform float uSo;
#endif
 uniform mat4 viewMatrix,projectionMatrix,uB[20]; uniform float uFur,uHide; uniform vec3 uPal[10]; out vec3 vP,vN,vR; out vec4 vC; flat out int vG; out float vS;
void main(){ ivec4 I=ivec4(aI+.5); mat4 m=uB[I.x]*aW.x+uB[I.y]*aW.y+uB[I.z]*aW.z+uB[I.w]*aW.w; vG=int(aR+.5); vec3 n=normalize(mat3(m)*normal.xyz); vec3 p0=position*uAs+uAt; float f=0.; vS=iS;
#ifdef WEAR
 vU=aU;
#endif
#ifdef ARM
 if(int(aR+.5)==3) p0+=normal.xyz*uSo;
#endif
#ifdef TEX
 vU=aU; if(vG==10) p0+=normal.xyz*uLg.x; if(vG==11) p0+=normal.xyz*uLg.y; vC=vec4(1.,1.,1.,0.);
 if(I.x>16){ vec4 k=uKn[I.x-17]; if(k.w>.01){ float sd=I.x==17?-1.:1.,L=.085,q=max(k.y-p0.y,0.)/L,A=k.w*min(q,1.25),R=L/k.w; vec2 c=vec2(R*(1.-cos(A))*sd,-R*sin(A)),o=vec2(p0.x-k.x,0.); float ca=cos(A),sa=sin(A)*sd; p0.xy=k.xy+c+vec2(o.x*ca,o.x*sa)+vec2(0.,q>0.?0.:p0.y-k.y); } } /* 손가락을 둥글게 말아 쥠 */
#else
 f=uFur*aC.a*iS; vC=aC;
#endif
 vec4 w=m*vec4(p0,1.); w.xyz+=(n*f+vec3(0.,-.32,0.)*f*iS); vP=w.xyz; vN=n; vR=position; if(vG>0&&vG<8) vC.rgb*=uPal[vG]; vec4 q=projectionMatrix*viewMatrix*w; gl_Position=q; }`;
const CRE_F = COMMON + FLIT + `
uniform float uFur,uFd,uFlash,uAlpha,uMetal,uGlow,uGam,uHide; uniform int uTop,uPant;
#ifdef TEX
uniform sampler2D uTx; uniform vec4 uTi[6]; uniform float uL0[6],uZ; uniform vec2 uLg; in vec2 vU; uniform vec4 uHd; uniform float uNk;
#endif
#ifdef WEAR
uniform sampler2D uTx; uniform float uSp,uCut; in vec2 vU;
#endif
#ifdef ARM
uniform sampler2D uSl; uniform float uSo;
#endif
in vec3 vP,vN,vR; in vec4 vC; flat in int vG; in float vS; out vec4 oC;
void main(){ if(vG==2&&vR.y>uHide) discard; /* 모자 속 머리카락은 점이 아니라 화면에서 지움(삐죽 튀어나옴 방지) */ vec3 a=vC.rgb; vec3 N=normalize(vN); float ao=1.,sp=.05,gl=16.,tr=0.,al=1.; int G=vG;
#ifdef ARM
 if(vG==3&&uSo>0.){ float k=(vR.z-.125)/.275; vec2 ax=vec2(.048+.037*k,-.016-.059*k),q=vR.xy-ax; float an=atan(q.x,-q.y)/6.2832; vec2 sc=vec2(.46,-.23),t0=vec2(.25+.46*an,.985-.23*clamp(k+.06,0.,1.2)); vec2 gx=dFdx(vec2(q.x,k))*vec2(3.2*.46,-.23),gy=dFdy(vec2(q.x,k))*vec2(3.2*.46,-.23); vec4 tx=textureGrad(uSl,t0,gx,gy); vec3 px=dFdx(vP),py=dFdy(vP),r1=cross(py,N),r2=cross(N,px); float dt=dot(px,r1),hx=textureGrad(uSl,t0+gx,gx,gy).a-tx.a,hy=textureGrad(uSl,t0+gy,gx,gy).a-tx.a; vec3 g=sign(dt)*(hx*.006*r1+hy*.006*r2); N=normalize(max(abs(dt),1e-9)*N-g); a=tx.rgb; ao=.7+.3*smoothstep(.5,.8,tx.a); sp=.12; }
#endif
#ifdef WEAR
 { if(vR.y>uCut) discard; vec4 tx=texture(uTx,vU); float cd=length(vP-uCam); if(cd<16.){ vec2 ux=dFdx(vU),uy=dFdy(vU); vec3 px=dFdx(vP),py=dFdy(vP),r1=cross(py,N),r2=cross(N,px); float dt=dot(px,r1),hx=texture(uTx,vU+ux).a-tx.a,hy=texture(uTx,vU+uy).a-tx.a; float k=.0075*(1.-smoothstep(9.,16.,cd)); vec3 g=sign(dt)*(clamp(hx*k,-.004,.004)*r1+clamp(hy*k,-.004,.004)*r2); N=normalize(max(abs(dt),1e-9)*N-g); } a=tx.rgb*vC.rgb; ao=.72+.28*smoothstep(.5,.8,tx.a); sp=uSp; gl=20.+uSp*40.; if(uFur<=0.&&!gl_FrontFacing){ N=-N; a*=.32; ao=.5; } }
#endif
#ifdef TEX
 if((uHd.x>.5&&(vG==3||(vG==1&&vR.y<uNk&&vR.y>uNk*.58&&abs(vR.x)<.165)))||(uHd.y>.5&&vG==10)||(uHd.z>.5&&(vG==4||vG==11))||(uHd.w>0.&&vG==4&&vR.y>uHd.w)) discard; /* 옷 속에 가려진 몸 */
 { vec4 tx=texture(uTx,vU); if(vG==2){ al=clamp((tx.a-.36)/max(fwidth(tx.a),.0001)+.5,0.,1.); if(al<.2) discard; if(!gl_FrontFacing) N=-N; } a=tx.rgb; if(vG==10) G=uLg.x>0.?3:1; if(vG==11) G=uLg.y>0.?4:1; float l=dot(a*a,vec3(.2126,.7152,.0722)); if(G>1&&G<6&&uTi[G].a>0.){ float k=vG>9?.8+.3*vn(vR.xy*vec2(26.,40.)+vR.z*20.):clamp(l/uL0[G],.12,2.2); a=sqrt(uTi[G].rgb*k); } if(G==1){ sp=.10; gl=14.; tr=.10; a*=vec3(.93,.885,.85); }
  if(uZ>0.){ float d=vn(vR.xy*11.+vR.zx*8.),b=vn(vR.xy*5.3+vR.zx*6.1+uZ*7.),e=vn(vec2(vR.x*29.+vR.z*25.+vR.y*11.,vR.y*31.-vR.x*13.)); if((G==3||G==4||G==5)){ float t=smoothstep(.76,.79,vn(vec2(vR.x*7.+vR.z*5.,vR.y*8.)+uZ*3.)+e*.2-.1); a*=.55+.5*d; a=mix(a,vec3(.40,.44,.33)*(.6+.5*e),t); } if(G==1){ float q=sqrt(l); a=mix(a,vec3(q)*vec3(.86,1.,.74),.78)*(.62+.35*d); a=mix(a,vec3(.2,.17,.2),smoothstep(.55,.8,e)*.4); sp=.2; } if(G==2) a*=.45; a=mix(a,vec3(.27,.035,.025)*(.6+.7*e),smoothstep(.66,.8,b*.72+e*.28)*.8); } }
#endif
 if(uFur>0.&&vS>0.){ if(vC.a<.05) discard; vec3 q=vR*uFd; vec3 c=floor(q); float h=hash13(c); vec3 f=fract(q)-.5; f-=N*dot(f,N); if(h*1.05<vS||dot(f,f)>.3*(1.15-vS)*(1.15-vS)*1.3) discard; a*=.72+.5*h*vS+.25*vS; ao=.5+.5*vS; tr=.12; } else if(uFur>0.&&vC.a>.05) { a*=.62; ao=.6; }
 if(G==3){ if(uTop==1){ vec2 q=vec2(vR.x+vR.z*.6,vR.y)*26.; float g=step(.6,fract(q.x))*.5+step(.6,fract(q.y))*.5; a*=1.-.55*g; a+=step(.93,fract(q.x*.5+.2))*.12; } else if(uTop==2){ a*=.8+.35*vn(vR.xy*34.+vR.z*20.); sp=.25; gl=22.; } else if(uTop==3){ a*=.75+.4*vn(vR.xy*60.); } }
 if(G==4){ if(uPant==1)
#ifdef TEX
 a*=.86+.22*vn(vR.xy*vec2(90.,240.)+vR.z*70.);
#else
 a*=.86+.2*step(.5,fract((vR.x+vR.z+vR.y*1.6)*150.))*step(length(vP-uCam),6.);
#endif
 else if(uPant==2){ a*=.8+.35*vn(vR.xy*34.+vR.z*20.); sp=.25; } else if(uPant==3){ float b=fract(vR.y*8.); a*=.6+.5*smoothstep(0.,.18,b); sp=.9; gl=40.; } }
 a=pow(max(a,0.),vec3(uGam)); if(vG==8){ sp=1.6; gl=90.; } if(uMetal>.5||vG==7){ sp=.5; gl=38.; a*=.66; } float sh=shadowAt(vP,N); vec3 c=shade(a,N,vP,ao,tr,sh); vec3 V=normalize(uCam-vP),H=normalize(V+uSunDir); c+=uSunCol*pow(max(dot(N,H),0.),gl)*sp*sh; float rim=pow(1.-max(dot(N,V),0.),3.); c+=mix(uGnd,uSky,.7)*rim*(uFur>0.?.35*a+.05:.25*a+.03)*ao; if(uMetal>.5||vG==7) c+=a*mix(uGnd,uSky,reflect(-V,N).y*.5+.5)*.7;
 if(vG==9) c+=a*(1.4+uGlow*3.);
#ifdef TEX
 if(uZ>0.&&vG==8) c+=vec3(1.25,.62,.1)*(.35+uGlow*.8);
#endif
 c=mix(c,c*vec3(2.2,.55,.4)+vec3(.42,.05,.02)*(.35+rim),uFlash); oC=vec4(fog(c,vP),uAlpha*al); }`;
const CRE_D = COMMON + `out vec4 oC; void main(){oC=vec4(1.);}`;
// ── 물 ──
const WAT_V = COMMON + `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP; void main(){ vec3 w=vec3(position.x+uCam.x,0.,position.z+uCam.z); float d=length(position.xz); w.y=(sin(w.x*.7+uTime*1.1)+sin(w.z*.9-uTime*.9))*.018*smoothstep(90.,10.,d); vP=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const WAT_F = COMMON + FLIT + `uniform highp sampler2D uHm,uHf; uniform vec3 uZen,uHor; uniform float uRain,uRf; in vec3 vP; out vec4 oC;
float hn(ivec2 q){return texelFetch(uHm,ivec2((q.x%256+256)%256,(q.y%256+256)%256),0).x;} float hr(ivec2 q){return texelFetch(uHf,ivec2((q.x%256+256)%256,(q.y%256+256)%256),0).x;}
float gn(vec2 p){ return vn(p)*.6+vn(p*2.1+3.)*.3+vn(p*4.3+7.)*.15; }
void main(){ vec2 p=vP.xz; float D=length(vP-uCam); float h; vec2 q=p; if(max(abs(p.x-uCam.x),abs(p.y-uCam.z))<110.){ vec2 f=floor(q),t=q-f; ivec2 i=ivec2(f); h=mix(mix(hn(i),hn(i+ivec2(1,0)),t.x),mix(hn(i+ivec2(0,1)),hn(i+ivec2(1,1)),t.x),t.y); } else { q=p/4.; vec2 f=floor(q),t=q-f; ivec2 i=ivec2(f); h=mix(mix(hr(i),hr(i+ivec2(1,0)),t.x),mix(hr(i+ivec2(0,1)),hr(i+ivec2(1,1)),t.x),t.y); if(max(abs(p.x-uCam.x),abs(p.y-uCam.z))>490.) h=-2.; }
 float dep=max(-h,0.); float e=.12; vec2 s1=p*.55+vec2(uTime*.22,uTime*.13),s2=p*1.35-vec2(uTime*.19,-uTime*.27); float fa=1./(1.+D*.02); float n0=gn(s1)+gn(s2)*.5,nx=gn(s1+vec2(e,0.))+gn(s2+vec2(e*2.,0.))*.5,nz=gn(s1+vec2(0.,e))+gn(s2+vec2(0.,e*2.))*.5; vec3 N=normalize(vec3((n0-nx)*1.1*fa,1.,(n0-nz)*1.1*fa));
 if(uRain>.05&&D<30.){ vec2 c=floor(p*3.); vec2 f=fract(p*3.)-.5; float r=hash12(c+floor(uTime*2.+hash12(c)*9.)); float ph=fract(uTime*2.+hash12(c)*9.); float ri=sin((length(f)-ph*.5)*40.)*exp(-abs(length(f)-ph*.5)*22.)*(1.-ph)*step(r,uRain); N.xz+=normalize(f+.001)*ri*.5; N=normalize(N); }
 vec3 V=normalize(uCam-vP); bool un=uCam.y<0.; if(un) N=-N; float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); float up=max(R.y,0.); vec3 sky=mix(uHor,uZen,pow(up,.55)); float tl=smoothstep(.30,.04,up+(vn(vec2(atan(R.x,R.z)*26.,2.))-.5)*.16); sky=mix(sky,uFogCol*.42+vec3(.008,.02,.012),tl*.35);
 if(uRf>.5&&!un&&D<220.){ vec2 rd=normalize(R.xz+1e-4); float el=up/max(length(R.xz),.05),hit=0.,dd=0.; for(int i=1;i<=9;i++){ float s=3.*pow(1.62,float(i)); vec2 w=p+rd*s; bool nr=max(abs(w.x-uCam.x),abs(w.y-uCam.z))<110.; ivec2 g=ivec2(floor(nr?w:w/4.)); float hh=nr?hn(g):hr(g); if(hh>.15){ float th=hh+(6.+11.*vn(w*.16))*smoothstep(.2,1.4,hh); if(el*s<th){ hit=1.-smoothstep(.72,1.,el*s/th); dd=s; break; } } } if(hit>0.){ vec3 tc=(uSky*.55+uSunCol*.10)*mix(vec3(.030,.062,.020),vec3(.085,.135,.040),vn(vec2(atan(rd.x,rd.y)*60.,el*30.))); float fa2=1.-exp(-(D+dd)*(uFogD*1.6)); sky=mix(sky,mix(tc,uFogCol,fa2),hit*.9); } }
 float sh=shadowAt(vP,vec3(0.,1.,0.)); vec3 deep=vec3(.010,.036,.036)*(uSky*1.4+uSunCol*.18*sh),shal=vec3(.095,.155,.105)*(uSky+uSunCol*.3*sh); vec3 body=mix(shal,deep,1.-exp(-dep*1.1)); float al=1.-exp(-dep*2.1); vec3 H=normalize(V+uSunDir); vec3 c=mix(body,sky,fr)+uSunCol*pow(max(dot(N,H),0.),380.)*7.*sh; c+=lights(N,vP,.1)*vec3(.12,.16,.15);
 float fo=smoothstep(.26,.0,dep+(gn(p*3.+uTime*.3)-.5)*.16)*step(.0,dep)*.55; c=mix(c,(uSky+uSunCol*.35*sh)*.8,fo*.8); al=max(al,max(fr,fo*.8)); if(un){ c=mix(vec3(.05,.16,.16)*uSky*2.,uZen,.4); al=.75; } oC=vec4(fog(c,vP),clamp(al,0.,1.)); }`;
// ── 하늘 ──
const SKY_V = COMMON + `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`;
const SKY_F = COMMON + `uniform vec3 uZen,uHor,uMoonDir,uSunVis; uniform float uStar,uCloud,uBlood,uFlashL; in vec3 vD; out vec4 oC;
float fb(vec2 p){ float a=.5,r=0.; for(int i=0;i<5;i++){ r+=a*vn(p); p=p*2.03+vec2(17.,9.); a*=.5; } return r; }
void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(y,.48)); float s=max(dot(d,uSunVis),0.); vec3 sc=uFogSun; c+=sc*(pow(s,8.)*.28+pow(s,90.)*.6)*step(.001,length(uSunVis)); float disc=smoothstep(.99955,.9998,s); c+=sc*disc*22.*step(-.02,uSunVis.y);
 if(uStar>.01&&d.y>0.){ vec2 q=d.xz/(d.y+.35)*62.; vec2 i=floor(q); float h=hash12(i); vec2 f=fract(q)-.5-(vec2(hash12(i+7.),hash12(i+13.))-.5)*.7; float st=step(.9,h)*exp(-dot(f,f)*140.)*(.55+.45*sin(uTime*2.+h*90.)); float mw=fb(d.xz/(d.y+.3)*2.2+4.)*exp(-pow(abs(dot(d,normalize(vec3(.6,.1,-.75)))),1.)*5.); c+=(vec3(.85,.92,1.)*st*2.2+vec3(.13,.15,.24)*mw*.55)*uStar; vec3 md=normalize(uMoonDir); float m=dot(d,md); vec3 mc=mix(vec3(.9,.95,1.1),vec3(1.2,.22,.14),uBlood); vec3 mx=normalize(cross(md,vec3(0.,1.,0.))),my=cross(mx,md); vec2 mu=vec2(dot(d,mx),dot(d,my))*42.; float md2=smoothstep(.9988,.99905,m); c+=mc*(md2*(1.05-.5*fb(mu*1.7+3.))*1.9+pow(max(m,0.),260.)*.5+pow(max(m,0.),18.)*.07)*uStar; }
 if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.15+uTime*.006; float n=fb(p*1.6),n2=fb(p*1.6+normalize(uSunDir.xz+.001)*.16); float cv=smoothstep(1.02-uCloud*.78,1.22-uCloud*.6,n+.32); float li=clamp((n-n2)*3.2+.55,0.,1.); vec3 cc=mix(uHor*.62,mix(uHor,sc,.35)*1.2+uSunCol*.1,li); cc=mix(cc,uHor*.55,smoothstep(.7,1.,uCloud)*.55); c=mix(c,cc,cv*smoothstep(.015,.2,d.y)*.94); }
 float hz=exp(-y*9.); c=mix(c,mix(uFogCol,uFogSun,pow(s,7.)),hz*.9); c+=uFlashL*vec3(.7,.8,1.)*.8; { float g=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(g),c,1.25),0.); } oC=vec4(c,0.); }`;
// ── 입자·비·눈·반딧불 ──
const PAR_V = COMMON + `in vec3 position; in vec4 iP,iQ,iT; uniform mat4 viewMatrix,projectionMatrix; out vec2 vU; out vec4 vC; flat out int vT; out float vA; void main(){ vec4 v=viewMatrix*vec4(iP.xyz,1.); float a=iT.y; vec2 q=position.xy; q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)); v.xy+=q*iP.w*vec2(1.,iT.z); vU=position.xy; vC=iQ; vT=int(iT.x+.5); vA=iT.w; gl_Position=projectionMatrix*v; }`;
const PAR_F = COMMON + `in vec2 vU; in vec4 vC; flat in int vT; in float vA; out vec4 oC; void main(){ float r=length(vU); float a=0.; vec3 c=vC.rgb; if(vT==0){a=smoothstep(1.,.0,r);a*=a;} else if(vT==1){ a=smoothstep(1.,.2,r+(vn(vU*2.5+vA)-.5)*.9); c*=(uSky+uSunCol*.25)*1.1; } else if(vT==2){ vec2 q=vU; q.x+=(vn(vec2(q.y*2.2-uTime*3.2+vA*9.,vA*5.))-.5)*.75*(q.y+1.)*.5; float w=.62*(1.-smoothstep(-.7,1.,q.y))*smoothstep(-1.05,-.55,q.y)+.02; float n=vn(vec2(q.x*3.,q.y*2.-uTime*3.6+vA*7.)); a=smoothstep(w,w*.25,abs(q.x))*smoothstep(.15,.55,n+.62-(q.y+1.)*.32); c=mix(vec3(2.6,.55,.08),vec3(3.6,2.1,.65),smoothstep(.75,.1,abs(q.x)/max(w,.01)*.7+(q.y+1.)*.4)); } else if(vT==3){ vec2 q=abs(vU); a=smoothstep(.55,.4,q.x*1.3+q.y); c*=(uSky+uSunCol*.5); } else if(vT==4){ a=max(0.,1.-r)*.6+smoothstep(.16,.0,min(abs(vU.x),abs(vU.y)))*smoothstep(1.,.1,r); } else if(vT==6){ float e=r*1.15+(vn(vU*2.1+vA*5.)-.5)*.9; a=smoothstep(.86,.74,e); c*=(uSky+uSunCol*.35)*(.65+.55*vU.y+.6*vn(vU*5.+vA*9.)); } else { a=smoothstep(1.,.75,r); c*=(uSky+uSunCol*.4); } a*=vC.a; if(a<.004) discard; oC=vec4(c*a,vT==1||vT==3||vT>=5?a:a*.15); }`;
const RAIN_V = COMMON + `in vec3 position; in vec3 iO; in vec2 iR; uniform mat4 viewMatrix,projectionMatrix; uniform float uAmt,uSnow; out vec2 vU; out float vF; void main(){ if(iR.x>uAmt){gl_Position=vec4(3.,3.,3.,1.);return;} vec3 S=vec3(26.,18.,26.); float sp=mix(15.,1.3,uSnow)*(.8+iR.y*.4); vec3 o=iO*S; o.y-=uTime*sp; o.xz+=vec2(uWind.x,uWind.y)*uWind.z*uTime*mix(2.4,1.1,uSnow); if(uSnow>.5) o.xz+=vec2(sin(uTime*.9+iR.y*40.),cos(uTime*.7+iR.x*50.))*.5; vec3 b=o-S*floor((o-uCam)/S+.5); vec3 v=uCam-b; float d=length(v); vec3 up=uSnow>.5?vec3(0.,1.,0.):normalize(vec3(uWind.x*uWind.z*2.4,-sp,uWind.y*uWind.z*2.4)); vec3 r=normalize(cross(up,v)); if(uSnow>.5) up=normalize(cross(r,v)); vec2 sz=uSnow>.5?vec2(.028)*(.6+iR.y):vec2(.006+d*.0007,.34); vec3 w=b+r*position.x*sz.x+up*position.y*sz.y; vU=position.xy; vF=smoothstep(.4,2.,d)*(1.-smoothstep(9.,13.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const RAIN_F = COMMON + `uniform float uSnow; in vec2 vU; in float vF; out vec4 oC; void main(){ float a=uSnow>.5?smoothstep(1.,.2,length(vU))*.95:(1.-abs(vU.x))*(1.-vU.y*vU.y)*.34; a*=vF; vec3 c=uSnow>.5?(uSky+uSunCol*.25)*1.1:(uSky*1.3+uSunCol*.12); oC=vec4(c*a,a); }`;
const MOTE_V = COMMON + `in vec3 position; in vec3 iO; in vec2 iR; uniform mat4 viewMatrix,projectionMatrix; uniform float uFly,uPol; out vec2 vU; out float vF; flat out float vK; void main(){ float k=step(.5,iR.y); vK=k; if((k>.5&&iR.x>uFly)||(k<.5&&iR.x>uPol)){gl_Position=vec4(3.,3.,3.,1.);return;} vec3 S=k>.5?vec3(46.,5.,46.):vec3(16.,8.,16.); vec3 o=iO*S; float t=uTime*(k>.5?.55:.16); o+=vec3(sin(t+iR.x*60.),sin(t*1.3+iR.y*90.)*.6,cos(t*.9+iR.x*80.))*(k>.5?1.8:.9); o.xz+=uWind.xy*uWind.z*uTime*(k>.5?0.:.35); vec3 cc=uCam; vec3 b=o-S*floor((o-cc)/S+.5); if(k>.5) b.y=cc.y-1.+iO.y*2.4; float d=length(b-uCam); vec4 v=viewMatrix*vec4(b,1.); float bl=k>.5?pow(max(0.,sin(uTime*1.4+iR.x*200.)),3.):1.; v.xy+=position.xy*(k>.5?.085:.007); vU=position.xy; vF=bl*smoothstep(.5,1.5,d)*(1.-smoothstep(k>.5?17.:5.,k>.5?22.:8.,d)); gl_Position=projectionMatrix*v; }`;
const MOTE_F = COMMON + FLIT + `in vec2 vU; in float vF; flat in float vK; out vec4 oC; void main(){ float r=length(vU); float a=vK>.5?pow(max(0.,1.-r),2.2)*1.1+smoothstep(.22,.05,r)*2.:smoothstep(1.,.2,r)*.5; vec3 c=vK>.5?vec3(.75,1.25,.25):uSunCol*.5+uSky*.2; oC=vec4(c*a*vF,0.); }`;
// ── 마무리: 번짐·햇살·색 ──
const FS_V = `precision highp float; in vec3 position; out vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const DOWN_F = `precision highp float; uniform sampler2D uT; uniform vec2 uPx; in vec2 vU; out vec4 oC; void main(){ vec4 c=vec4(0.); for(int j=0;j<2;j++)for(int i=0;i<2;i++) c+=min(texture(uT,vU+(vec2(i,j)*2.-1.)*uPx),vec4(12.)); c*=.25; float l=max(c.r,max(c.g,c.b)); vec3 b=c.rgb*smoothstep(1.15,3.,l); oC=vec4(b,(1.-c.a)*min(l,3.)); }`;
const BLUR_F = `precision highp float; uniform sampler2D uT; uniform vec2 uD; in vec2 vU; out vec4 oC; void main(){ vec4 c=texture(uT,vU)*.227; c+=(texture(uT,vU+uD*1.385)+texture(uT,vU-uD*1.385))*.316; c+=(texture(uT,vU+uD*3.231)+texture(uT,vU-uD*3.231))*.0703; oC=c; }`;
const RAY_F = `precision highp float; uniform sampler2D uT; uniform vec3 uSun; in vec2 vU; out vec4 oC; void main(){ vec4 c=texture(uT,vU); float r=0.; vec2 d=(uSun.xy-vU)/26.*.92; vec2 p=vU+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058)))); float w=1.; for(int i=0;i<26;i++){ r+=texture(uT,p).a*w; p+=d; w*=.955; } oC=vec4(c.rgb,r/16.*uSun.z); }`;
const POST_F = `precision highp float; uniform sampler2D uT,uL,uL2,uAo; uniform float uAoK; uniform vec3 uRay,uGrade; uniform vec2 uPx; uniform float uHurt,uDark,uUnder,uTime,uVig,uExp,uSat,uCold; in vec2 vU; out vec4 oC;
// 작은 그림을 크게 옮길 때 흐려지지 않게(곡선 보간), 테두리가 번쩍이지 않게 둘레 색 안으로 제한
uniform vec2 uSz; vec3 big(vec2 u){ vec2 p=u*uSz,t1=floor(p-.5)+.5,f=p-t1; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2; vec2 a=(t1-1.)*uPx,b=(t1+w2/w)*uPx,d=(t1+2.)*uPx; vec3 m=texture(uT,b).rgb,l=texture(uT,vec2(a.x,b.y)).rgb,r=texture(uT,vec2(d.x,b.y)).rgb,x=texture(uT,vec2(b.x,a.y)).rgb,y=texture(uT,vec2(b.x,d.y)).rgb; float kl=w0.x*w.y,kr=w3.x*w.y,kx=w.x*w0.y,ky=w.x*w3.y,km=w.x*w.y; vec3 c=(m*km+l*kl+r*kr+x*kx+y*ky)/(km+kl+kr+kx+ky); c+=(c-(l+r+x+y)*.25)*.16; vec3 lo=min(m,min(min(l,r),min(x,y))),hi=max(m,max(max(l,r),max(x,y))); return clamp(c,lo,hi); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=vU; if(uUnder>0.) u+=vec2(sin(vU.y*16.+uTime*2.),cos(vU.x*14.+uTime*1.7))*.005*uUnder; vec3 c=big(u); if(uAoK>0.) c*=mix(1.,texture(uAo,u).r,uAoK*.7); vec4 l=texture(uL,u),l2=texture(uL2,u); c+=l.rgb*.2+l2.rgb*.24; c+=uRay*l2.a; c*=uExp; if(uUnder>0.) c=mix(c,c*vec3(.35,.85,.85)+vec3(.0,.03,.035),uUnder*.8); { float lu=dot(c,vec3(.25,.65,.1)); vec3 a1=aces(c),a2=c*(aces(vec3(lu)).x/max(lu,1e-4)); c=mix(a1,min(a2,1.),.2); } float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,uSat); c*=uGrade; c=pow(c,vec3(1./2.2)); { float l=dot(c,vec3(.3,.59,.11)),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)); c=mix(vec3(l),c,1.+.15*(1.-(mx-mn))); c=mix(c,c*c*(3.-2.*c),.2); c+=vec3(-.014,.003,.022)*(1.-l)*(1.-l)+vec3(.016,.007,-.014)*l*l; c=max(c,0.); } { float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.066); c=mix(c,pow(max(c,0.),vec3(.84)),.55); } /* 색 보정: 옅은 색만 진하게 · 대비 · 그늘은 푸르게 밝은 곳은 따뜻하게 */ vec2 q=vU-.5; float v=1.-dot(q,q)*uVig; c*=v; float e=smoothstep(.16,.62,dot(q,q)*1.6); c=mix(c,vec3(.55,.02,.0),e*uHurt); c=mix(c,vec3(.72,.86,1.),smoothstep(.22,.7,dot(q,q)*1.6+(fract(sin(dot(floor(vU*90.),vec2(12.9,78.2)))*43758.5)-.5)*.12)*uCold*.75); c*=1.-uDark; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; oC=vec4(c,1.); }`;
// 구석·물건 사이의 자연스러운 그늘 (화면 깊이로 계산, 반 크기)
const AO_F = `precision highp float; uniform highp sampler2D uD; uniform vec2 uPx,uTan; uniform float uNear,uFar; in vec2 vU; out vec4 oC;
float lz(vec2 u){ float z=textureLod(uD,u,0.).r*2.-1.; return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }
vec3 vp(vec2 u){ float z=lz(u); return vec3((u*2.-1.)*uTan*z,z); }
void main(){ vec3 p=vp(vU); if(p.z>70.){ oC=vec4(1.,1.,0.,1.); return; } vec3 r=vp(vU+vec2(uPx.x,0.)),l=vp(vU-vec2(uPx.x,0.)),t=vp(vU+vec2(0.,uPx.y)),b=vp(vU-vec2(0.,uPx.y)); vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b; vec3 N=normalize(cross(dx,dy)); if(N.z>0.) N=-N;
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; float R=clamp(.75/p.z,.012,.16); float o=0.; for(int i=0;i<AN;i++){ float f=(float(i)+.5)/float(AN),q=a+float(i)*2.39996; vec2 u=vU+vec2(cos(q),sin(q)*uTan.x/uTan.y)*R*f; vec3 v=vp(u)-p; float d2=dot(v,v); o+=max(0.,dot(v,N)-.02-.004*p.z)/(d2+.06)*smoothstep(2.6,.5,sqrt(d2)); } o=exp(-o*AK/float(AN)); oC=vec4(mix(o,1.,smoothstep(38.,70.,p.z)),p.z/80.,0.,1.); }`;
const AOB_F = `precision highp float; uniform sampler2D uT; uniform vec2 uPx; in vec2 vU; out vec4 oC; void main(){ vec2 c=texture(uT,vU).rg; float s=0.,w=0.; for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){ vec2 q=texture(uT,vU+(vec2(i,j)-.5)*uPx).rg; float k=exp(-abs(q.g-c.g)*160./(1.+c.g*8.)); s+=q.r*k; w+=k; } oC=vec4(s/w,c.g,0.,1.); }`;
window.FSH = { AO_F, AOB_F, TERR_V, TERR_F, OBJ_V, OBJ_F, DEPTH_F, BAKE_F, IMP_V, IMP_F, GRASS_V, GRASS_F, CRE_V, CRE_F, CRE_D, WAT_V, WAT_F, SKY_V, SKY_F, PAR_V, PAR_F, RAIN_V, RAIN_F, MOTE_V, MOTE_F, FS_V, DOWN_F, BLUR_F, RAY_F, POST_F };
})();
