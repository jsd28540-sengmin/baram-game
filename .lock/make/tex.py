# 예정의 숲 3D: 땅·나무껍질·잎 그림을 코드로 직접 그림 (사진·외부 그림 없음)
import numpy as np, cairocffi as cairo, cv2, math, random, sys
from scipy.ndimage import gaussian_filter
OUT=sys.argv[1]; ONLY=sys.argv[2] if len(sys.argv)>2 else ''
rs=np.random.RandomState(5); rd=random.Random(5)
def spec(n,m,lo,hi,beta,seed,ax=1,ay=1):
    r=np.random.RandomState(seed); f=np.fft.fft2(r.randn(n,m)); fy=np.fft.fftfreq(n)[:,None]*n*ay; fx=np.fft.fftfreq(m)[None,:]*m*ax
    k=np.sqrt(fx*fx+fy*fy); a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**beta,0); g=np.real(np.fft.ifft2(f*a)); g=(g-g.mean())/(g.std()+1e-9); return g
def n01(g): return np.clip(g*0.22+0.5,0,1)
def surf(w,h):
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); return s,cairo.Context(s)
def arr(s): return np.frombuffer(s.get_data(),np.uint8).reshape(s.get_height(),s.get_width(),4).copy()
def mixc(a,b,t): t=t[...,None]; return a*(1-t)+b*t
C=lambda *v: np.array(v,float)
N=512
def wrap(ctxs,x,y,r,fn):
    for ox in (-N,0,N):
        for oy in (-N,0,N):
            if x+ox>-r and x+ox<N+r and y+oy>-r and y+oy<N+r:
                for c in ctxs: c.save(); c.translate(x+ox,y+oy)
                fn(*ctxs)
                for c in ctxs: c.restore()
def vor(n,cnt,seed):
    r=np.random.RandomState(seed); p=r.rand(cnt,2)*n; from scipy.spatial import cKDTree
    q=np.concatenate([p+[i*n,j*n] for i in(-1,0,1) for j in(-1,0,1)]); t=cKDTree(q); yy,xx=np.mgrid[0:n,0:n]; d,i=t.query(np.stack([xx.ravel(),yy.ravel()],1),k=2)
    return d[:,0].reshape(n,n),d[:,1].reshape(n,n),(i[:,0]%cnt).reshape(n,n),r.rand(cnt)
def leafshape(c,L,W,kind):
    c.new_path()
    if kind=='simple': c.move_to(0,0); c.curve_to(W,L*.25,W*.8,L*.75,0,L); c.curve_to(-W*.8,L*.75,-W,L*.25,0,0)
    elif kind=='oak':
        c.move_to(0,0)
        for s in (1,-1):
            ys=[.16,.34,.52,.7,.86]; pts=[(0,0)]
            seq=ys if s==1 else ys[::-1]
            for y in seq:
                w=W*(.62+.5*math.sin(y*3.0)); c.curve_to(s*w*.45,(y-.07*s)*L,s*w*1.25,(y-.06*s)*L,s*w,y*L); c.curve_to(s*w*.9,(y+.06*s)*L,s*w*.5,(y+.05*s)*L,s*w*.42,(y+.085*s)*L)
            if s==1: c.curve_to(W*.3,L*.98,W*.1,L,0,L); c.curve_to(-W*.1,L,-W*.3,L*.98,-W*.4,L*.93)
        c.close_path()
    elif kind=='maple':
        tips=[(0,1),(.52,.8),(.95,.62),(.55,.42),(.72,.12),(.2,.16)]
        P=[(0,0)]
        for a,b in tips[::-1]: P.append((a,b)); 
        c.move_to(0,0.02*L); inner=[(.12,.14),(.34,.26),(.5,.46),(.34,.6),(.16,.74)]
        r=[(.12,.1),(.72,.12),(.42,.3),(.98,.55),(.5,.56),(.56,.84),(.2,.72),(0,1)]
        for a,b in r: c.line_to(a*W*1.3,b*L)
        for a,b in r[-2::-1]: c.line_to(-a*W*1.3,b*L)
        c.close_path()
def col(c,rgb,a=1): c.set_source_rgba(*[min(1,max(0,v)) for v in rgb],a)
SAT=.8
def finish(alb,h,ns=2.0,ao=0.5):
    h=np.asarray(h,float); hb=sum(np.roll(np.roll(h,i,0),j,1) for i,j in[(0,0)]); 
    def G(a,s): return gaussian_filter(a,s,mode='wrap')
    a=np.clip(1+(h-G(h,7))*ao*2.2,0.45,1.35); alb=np.clip(alb*a[...,None],0,1); lu=(alb@np.array([.3,.59,.11]))[...,None]; alb=np.clip(lu+(alb-lu)*SAT,0,1)
    hs=G(h,0.7); gx=(np.roll(hs,-1,1)-np.roll(hs,1,1))*ns*6; gy=(np.roll(hs,-1,0)-np.roll(hs,1,0))*ns*6
    l=np.sqrt(gx*gx+gy*gy+1); nm=np.stack([-gx/l*.5+.5,-gy/l*.5+.5,np.clip(h,0,1)],2)
    return (alb*255).astype(np.uint8),(nm*255).astype(np.uint8)
layers=[]
# 0 풀밭
base=n01(spec(N,N,2,40,1.0,1)); s1,c1=surf(N,N); s2,c2=surf(N,N)
col(c1,(.16,.2,.07)); c1.paint(); col(c2,(.1,.1,.1)); c2.paint()
for i in range(15000):
    x,y=rd.random()*N,rd.random()*N; a=rd.random()*6.283; L=rd.uniform(10,26); w=rd.uniform(1.1,2.3); t=i/15000; b=base[int(y)%N,int(x)%N]
    g=(.19+.15*t+.12*b+rd.uniform(-.03,.05),.25+.16*t+.07*b+rd.uniform(-.03,.05),.09+.05*t+rd.uniform(-.02,.02))
    if rd.random()<.05: g=(.5,.46,.22)
    def f(p,q):
        for c_,k in((p,g),(q,(.15+.8*t,)*3)):
            c_.rotate(a); c_.move_to(-w/2,0); c_.curve_to(-w/2,L*.5,L*.12,L*.8,L*.2,L); c_.curve_to(L*.12,L*.75,w/2,L*.5,w/2,0); col(c_,k); c_.fill(); c_.rotate(-a)
    wrap((c1,c2),x,y,30,f)
A=arr(s1)[...,2::-1]/255.; H=arr(s2)[...,0]/255.
layers.append(finish(A*(0.85+.3*base[...,None]),H,1.3,.5))
# 1 낙엽·솔잎 바닥
s1,c1=surf(N,N); s2,c2=surf(N,N); col(c1,(.17,.115,.07)); c1.paint(); col(c2,(.08,)*3); c2.paint()
for i in range(9000):
    x,y=rd.random()*N,rd.random()*N; a=rd.random()*6.283; L=rd.uniform(14,34); t=i/9000; g=rd.choice([(.36,.23,.12),(.3,.18,.09),(.42,.27,.13)]); k=.7+.4*t
    def f(p,q):
        p.rotate(a); p.move_to(0,0); p.line_to(L,rd.uniform(-2,2)); p.set_line_width(1.1); col(p,[v*k for v in g]); p.stroke(); q.rotate(a); q.move_to(0,0); q.line_to(L,0); q.set_line_width(1.2); col(q,(.1+.4*t,)*3); q.stroke()
    wrap((c1,c2),x,y,40,f)
for i in range(430):
    x,y=rd.random()*N,rd.random()*N; a=rd.random()*6.283; L=rd.uniform(24,44); kd=rd.choice(['oak','simple','simple','maple']); W=L*(.3 if kd!='maple' else .5); t=i/430
    g=rd.choice([(.45,.27,.12),(.36,.2,.1),(.52,.35,.16),(.42,.2,.08),(.3,.22,.12),(.24,.27,.1)]); k=rd.uniform(.7,1.1)
    def f(p,q):
        p.rotate(a); q.rotate(a); p.save(); p.translate(2,3); leafshape(p,L,W,kd); p.restore(); col(p,(0,0,0),.35); p.fill()
        leafshape(p,L,W,kd); gr=cairo.LinearGradient(-W,0,W,0); gr.add_color_stop_rgba(0,*[v*k*1.12 for v in g],1); gr.add_color_stop_rgba(.5,*[v*k*.8 for v in g],1); gr.add_color_stop_rgba(1,*[v*k for v in g],1); p.set_source(gr); p.fill()
        col(p,[v*k*.6 for v in g]); p.set_line_width(1); p.move_to(0,0); p.line_to(0,L); p.stroke()
        for u in(.25,.45,.65): 
            for s in(1,-1): p.move_to(0,u*L); p.line_to(s*W*.6,(u+.16)*L); p.set_line_width(.6); p.stroke()
        leafshape(q,L,W,kd); gr=cairo.LinearGradient(-W,0,W,0); v=.45+.5*t
        gr.add_color_stop_rgb(0,v,v,v); gr.add_color_stop_rgb(.5,v-.2,v-.2,v-.2); gr.add_color_stop_rgb(1,v,v,v); q.set_source(gr); q.fill()
    wrap((c1,c2),x,y,50,f)
layers.append(finish(arr(s1)[...,2::-1]/255.*(0.8+.4*n01(spec(N,N,1,9,1,2)))[...,None],arr(s2)[...,0]/255.,1.2,.55))
# 2 흙길
g=n01(spec(N,N,2,200,1.15,3)); f=n01(spec(N,N,30,250,.5,4)); d1,d2,ix,rv=vor(N,420,8); d1=d1+spec(N,N,20,90,.6,77)*1.6; peb=np.clip(1-d1/(1.5+rv[ix]**3*11),0,1)*(rv[ix]>.4); peb=np.sqrt(peb)
A=mixc(C(.3,.21,.13),C(.5,.38,.25),g*.7+f*.3); A=mixc(A,(.3+.2*((rv[ix]*7)%1))[...,None]*C(1,.9,.78),np.clip(peb*3,0,1)*.8)
layers.append(finish(A,g*.45+f*.12+peb*.4,1.6,.5))
# 3 바위
w=spec(N,N,2,30,1.2,9)*6; d1,d2,ix,rv=vor(N,46,10); yy,xx=np.mgrid[0:N,0:N]; e=(d2-d1); e=cv2.remap(np.tile(e,(3,3)).astype(np.float32),(xx+N+w).astype(np.float32),(yy+N+np.roll(w,77,1)).astype(np.float32),1)
cr=np.exp(-e/3.5); r=1-np.abs(np.clip(spec(N,N,2,40,1.7,11)*.45,-1,1)); f=n01(spec(N,N,10,250,1.1,12)); hh=np.clip(r*.6+f*.3-cr*.55+rv[ix]*.12,0,1)
A=mixc(C(.3,.29,.27),C(.56,.54,.5),np.clip(r*.6+f*.45-.2,0,1)); li=n01(spec(N,N,3,40,.9,13)); A=mixc(A,C(.47,.5,.36),np.clip((li-.62)*5,0,.6)); A=mixc(A,C(.62,.56,.4),np.clip((n01(spec(N,N,4,60,.8,14))-.72)*6,0,.5)); A*=(1-cr*.45)[...,None]
layers.append(finish(A,hh,3.2,.7))
# 4 모래·자갈
g=n01(spec(N,N,2,80,1,15)); f=n01(spec(N,N,60,256,.2,16)); d1,d2,ix,rv=vor(N,900,17); peb=np.sqrt(np.clip(1-d1/(3+rv[ix]*7),0,1))*(rv[ix]>.35); hue=np.random.RandomState(3).rand(900)[ix]
A=mixc(C(.5,.43,.32),C(.68,.6,.46),g*.6+f*.4); A=mixc(A,mixc(C(.42,.4,.38),C(.7,.62,.52),hue),np.clip(peb*3,0,1)); layers.append(finish(A,g*.3+f*.1+peb*.6,2,.6))
# 5 이끼
g=n01(spec(N,N,3,30,.8,18)); f=n01(spec(N,N,40,256,.15,19)); d1,d2,ix,rv=vor(N,700,20); cl=np.clip(1-d1/13,0,1)**.7; h=cl*.55+f*.3+g*.25
A=mixc(C(.09,.13,.045),C(.33,.38,.13),np.clip(h*1.1-.1+f*.2,0,1)); A=mixc(A,C(.5,.5,.18),np.clip((rv[ix]-.86)*6,0,1)*cl*.5); layers.append(finish(A,h,2,.65))
# 6 눈
g=n01(spec(N,N,1,26,1.4,21)); f=n01(spec(N,N,60,256,.1,22)); A=mixc(C(.78,.84,.94),C(.97,.98,1),g*.7+f*.3); layers.append(finish(A,g*.7+f*.12,1.2,.16))
# 7 진흙·재
g=n01(spec(N,N,2,60,1.2,23)); f=n01(spec(N,N,30,256,.4,24)); s1,c1=surf(N,N); s2,c2=surf(N,N)
for i in range(240):
    x,y=rd.random()*N,rd.random()*N; a=rd.random()*6.283; L=rd.uniform(20,70); t=rd.uniform(.5,1)
    def ff(p,q):
        for c_,k in((p,(.3*t,.26*t,.22*t)),(q,(t,)*3)): c_.rotate(a); c_.move_to(0,0); c_.curve_to(L*.3,L*.12,L*.6,-L*.1,L,0); c_.set_line_width(2.4*t); c_.set_line_cap(cairo.LINE_CAP_ROUND); col(c_,k); c_.stroke()
    wrap((c1,c2),x,y,80,ff)
a1=arr(s1)/255.; A=mixc(C(.13,.115,.1),C(.3,.27,.23),g*.7+f*.3); A=A*(1-a1[...,3:4])+a1[...,2::-1]; layers.append(finish(A,g*.45+f*.12+arr(s2)[...,0]/255.*.4,1.8,.5))
cv2.imwrite(OUT+'/ground_a.webp',np.concatenate([l[0] for l in layers])[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
cv2.imwrite(OUT+'/ground_n.webp',np.concatenate([l[1] for l in layers])[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
# ── 나무껍질 256×512 ×6: 참나무 소나무 자작 삼나무 죽은나무 단풍(매끈)
B=[]; w,h=256,512
def fin2(alb,hh,ns=3,ao=.6): return finish(alb,hh,ns,ao)
def ridges(seed,ax,ay,lo,hi,beta=1.0): return 1-np.abs(np.clip((spec(h,w,lo,hi,beta,seed,ax,ay)+.35*spec(h,w,hi,hi*3,.8,seed+100,ax,ay))*.6,-1,1))
r=ridges(31,1,3.2,4,22,1.0); f=n01(spec(h,w,10,120,.6,32,1,2.5)); hh=np.clip(1-(1-r)**.7*.2-r**3*.7+f*.25-.1,0,1); hh=1-np.clip(r**4,0,1)*.8+f*.2-.15
A=mixc(C(.16,.125,.1),C(.42,.35,.28),np.clip(hh,0,1)); A=mixc(A,C(.3,.36,.16),np.clip((n01(spec(h,w,2,20,1,33))-.6)*4,0,.55)); B.append(fin2(A,np.clip(hh,0,1),3.4))
def vor2(cnt,seed,sx):
    r=np.random.RandomState(seed); p=r.rand(cnt,2)*[w,h]; from scipy.spatial import cKDTree
    q=np.concatenate([p+[i*w,j*h] for i in(-1,0,1) for j in(-1,0,1)])*[sx,1]; t=cKDTree(q); yy,xx=np.mgrid[0:h,0:w]; ww=spec(h,w,3,30,1,seed+1)*5; d,i=t.query(np.stack([(xx+ww).ravel()*sx,(yy+np.roll(ww,50,0)).ravel()],1),k=2); return d[:,0].reshape(h,w),d[:,1].reshape(h,w),(i[:,0]%cnt).reshape(h,w),r.rand(cnt)
d1,d2,ix,rv=vor2(75,34,2.1); e=np.clip((d2-d1)/16,0,1)**.6; f=n01(spec(h,w,8,120,.7,36,1.6,.5)); hh=e*.75+f*.25
A=mixc(C(.15,.09,.06),mixc(C(.45,.27,.17),C(.55,.38,.27),rv[ix]),np.clip(hh,0,1)); B.append(fin2(A,hh,3))
g=n01(spec(h,w,2,40,1,37)); hh=.6+g*.1; A=mixc(C(.8,.78,.72),C(.94,.93,.89),g); s1,c1=surf(w,h)
for i in range(130):
    x,y=rd.random()*w,rd.random()*h; L=rd.uniform(6,60) if rd.random()<.8 else rd.uniform(60,120); t=rd.uniform(1,3.5)+L*.02
    for ox in(-w,0,w):
        for oy in(-h,0,h): c1.save(); c1.translate(x+ox,y+oy); c1.scale(L/2,t); c1.arc(0,0,1,0,6.3); c1.restore(); col(c1,(.13,.11,.1),rd.uniform(.5,.95)); c1.fill()
for i in range(5):
    x,y=rd.random()*w,rd.random()*h
    for ox in(-w,0,w):
        for oy in(-h,0,h): 
            for k in range(3): c1.save(); c1.translate(x+ox,y+oy); c1.scale(26-k*6,20-k*6); c1.arc(0,0,1,0,6.3); c1.restore(); col(c1,(.1,.08,.07),.4); c1.fill()
a1=arr(s1)/255.; al=a1[...,3]; A=A*(1-al[...,None])+a1[...,2::-1]; B.append(fin2(A,hh-al*.35,1.6,.3))
r=ridges(38,1,11,4,22,.9); f=n01(spec(h,w,12,128,.4,39,1,8)); hh=1-np.clip(r**3,0,1)*.75+f*.25-.15; A=mixc(C(.2,.09,.05),C(.52,.29,.18),np.clip(hh,0,1)); A=mixc(A,C(.34,.36,.17),np.clip((n01(spec(h,w,1,12,1,40))-.64)*4,0,.5)); B.append(fin2(A,np.clip(hh,0,1),3.6))
r=ridges(41,1,8,4,26,.9); f=n01(spec(h,w,16,128,.4,42,1,7)); hh=1-np.clip(r**5,0,1)*.8+f*.2-.15; A=mixc(C(.17,.155,.14),C(.5,.47,.43),np.clip(hh,0,1)); B.append(fin2(A,np.clip(hh,0,1),2.6))
g=n01(spec(h,w,2,60,1.1,43)); f=n01(spec(h,w,8,120,.6,44,1.6,.5)); hh=g*.5+f*.5; A=mixc(C(.24,.21,.18),C(.46,.42,.37),hh); A=mixc(A,C(.4,.44,.3),np.clip((n01(spec(h,w,2,14,1,45))-.6)*4,0,.6)); B.append(fin2(A,hh,1.6))
cv2.imwrite(OUT+'/bark_a.webp',np.concatenate([l[0] for l in B])[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite(OUT+'/bark_n.webp',np.concatenate([l[1] for l in B])[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
# ── 잎 그림판 2048×2048 (4×4칸) ──
S=512; cells=[]
def cell(fn):
    s,c=surf(S,S); fn(c); cells.append(arr(s))
def leaf(c,x,y,a,L,W,kd,g,k=1,vein=1,edge=.75):
    c.save(); c.translate(x,y); c.rotate(a); leafshape(c,L,W,kd); gr=cairo.LinearGradient(-W,0,W,0); q=[v*k for v in g]
    gr.add_color_stop_rgb(0,*[min(1,v*1.1) for v in q]); gr.add_color_stop_rgb(.48,*[min(1,v*1.0) for v in q]); gr.add_color_stop_rgb(.52,*[v*.8 for v in q]); gr.add_color_stop_rgb(1,*[min(1,v*.92) for v in q]); c.set_source(gr); c.fill_preserve(); c.set_line_width(max(.7,L*.02)); col(c,[v*edge for v in q]); c.stroke()
    if vein:
        c.set_line_width(max(.7,L*.022)); col(c,[min(1,v*1.28) for v in q]); c.move_to(0,0); c.line_to(0,L*.95); c.stroke(); c.set_line_width(max(.5,L*.011))
        for u in(.2,.36,.52,.68):
            for s in(1,-1): c.move_to(0,u*L); c.line_to(s*W*.62,(u+.17)*L); c.stroke()
    c.restore()
def twig(c,pts,w0,g): 
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    for i in range(len(pts)-1): c.set_line_width(max(1.2,w0*(1-i/len(pts)))); col(c,g); c.move_to(*pts[i]); c.line_to(*pts[i+1]); c.stroke()
def cluster(kd,g0,n,Ls,wr,spread=.86,var=.12):
    def f(c):
        cx,cy=S/2,S/2
        for b in range(9):
            a=b/9*6.283+rd.uniform(-.3,.3); r=S*.36; twig(c,[(cx,cy),(cx+math.cos(a)*r*.5,cy+math.sin(a)*r*.5),(cx+math.cos(a+.15)*r,cy+math.sin(a+.15)*r)],6,(.24,.17,.1))
        for i in range(n):
            t=i/n; a=rd.random()*6.283; r=S*.5*spread*(rd.random()**(.5+.75*t))*(1-.12*t); L=rd.uniform(*Ls); x=cx+math.cos(a)*r*.82; y=cy+math.sin(a)*r*.82; k=.5+.55*t+rd.uniform(-var,var); g=[v*(1+rd.uniform(-.12,.12)) for v in g0]
            la=a-1.5708+rd.uniform(-1,1); 
            ex=x-math.sin(la)*L; ey=y+math.cos(la)*L
            if not(8<ex<S-8 and 8<ey<S-8): continue
            leaf(c,x,y,la,L,L*wr,kd,g,k)
    return f
def sprig(kd,g0,nb,Ls,wr,gap=1.,var=.14,tw=(.25,.18,.11)):
    # 진짜 나뭇가지처럼: 가운데에서 갈라지는 잔가지를 따라 작은 잎이 달림 (사이사이 하늘이 보임)
    def f(c):
        cx,cy=S/2,S/2; B=[]
        def grow(x,y,a,L,w,d):
            n=5; pts=[(x,y)]
            for i in range(n): a+=rd.uniform(-.2,.2); x+=math.cos(a)*L/n; y+=math.sin(a)*L/n; pts.append((x,y))
            B.append((pts,w,d))
            if d<2:
                for i in range(1,n+1):
                    for s_ in(1,-1):
                        if rd.random()<(.62 if d==0 else .34): grow(*pts[i],a+s_*rd.uniform(.5,1.1),L*rd.uniform(.4,.66),w*.55,d+1)
        for b in range(nb): grow(cx,cy,b/nb*6.283+rd.uniform(-.35,.35),S*rd.uniform(.2,.33),5,0)
        rd.shuffle(B); LV=[]
        for pts,w,d in B:
            for i in range(1,len(pts)):
                x,y=pts[i]; aa=math.atan2(y-pts[i-1][1],x-pts[i-1][0])
                for s_ in(1,-1): LV.append((x,y,aa+s_*rd.uniform(.35,1.25)))
                if i==len(pts)-1: LV.append((x,y,aa+rd.uniform(-.3,.3)))
        rd.shuffle(LV); LV=LV[:int(len(LV)*gap)]; n=len(LV)
        def put(L_,lo,hi,sh):
            m=len(L_)
            for i,(x,y,la) in enumerate(L_):
                L=rd.uniform(*Ls)*sh; ex,ey=x+math.cos(la)*L,y+math.sin(la)*L
                if max(math.hypot(ex-cx,ey-cy),math.hypot(x-cx,y-cy))>S*rd.uniform(.41,.49): continue
                k=lo+(hi-lo)*i/m+rd.uniform(-var,var); g=[v*(1+rd.uniform(-.14,.14)) for v in g0]
                if rd.random()<.035: g=[g0[0]*1.5,g0[1]*1.02,g0[2]*.8]
                leaf(c,x,y,la-1.5708,L,L*wr*rd.uniform(.72,1.05),kd,g,k)
        put([q for q in LV[:n*2//5] if math.hypot(q[0]-cx,q[1]-cy)<S*.33],.42,.7,.95)
        for pts,w,d in B: twig(c,pts,w,tw)
        put(LV[n*2//5:],.7,1.18,.95)
    return f
cell(sprig('oak',(.29,.41,.13),6,(40,62),.38,.26))            #0 참나무
cell(sprig('maple',(.74,.27,.08),6,(38,58),.46,.25))          #1 단풍
cell(sprig('simple',(.41,.5,.16),6,(26,42),.46,.34))         #2 자작
def fir(g0):
    def f(c):
        def spray(x,y,a,L,dep,k):
            ex,ey=x+math.cos(a)*L,y+math.sin(a)*L; n=int(L/3.6)
            c.set_line_width(3.2 if dep==0 else 1.8); col(c,(.27,.19,.11)); c.move_to(x,y); c.line_to(ex,ey); c.stroke()
            for i in range(n):
                t=i/n; px,py=x+(ex-x)*t,y+(ey-y)*t; nl=rd.uniform(17,24)*(1-.45*t)*(1 if dep else .9)
                for s in(1,-1): 
                    b=a+s*rd.uniform(.75,1.05); kk=k*rd.uniform(.75,1.2); c.set_line_width(2.3); col(c,[v*kk for v in g0]); c.move_to(px,py); c.line_to(px+math.cos(b)*nl,py+math.sin(b)*nl); c.stroke()
        x0,y0=S/2,S-6
        for i in range(12):
            t=.05+i/12*.9; y=y0-t*(S-40); L=(S*.47)*(1-t)**.75+26
            for s in(1,-1): spray(x0,y,-1.5708+s*(1.0-.25*t),min(L,S*.46/max(.3,abs(math.cos(-1.5708+s*(1.0-.25*t))))),1,.72+.35*t)
        spray(x0,y0,-1.5708,S-30,0,1.05)
    return f
cell(fir((.17,.3,.12)))                                       #3 전나무 가지
def pine(c):
    for tt in range(7):
        a0=tt/7*6.283; bx,by=S/2+math.cos(a0)*S*.2*(tt>0),S/2+math.sin(a0)*S*.2*(tt>0)
        twig(c,[(S/2,S/2),(bx,by)],7,(.3,.2,.12))
        for i in range(230):
            a=rd.random()*6.283; L=rd.uniform(80,150)*(.8 if tt else 1); k=.55+.55*i/230+rd.uniform(-.1,.1); c.set_line_width(2.1); col(c,(.25*k,.38*k,.16*k)); c.move_to(bx,by); ex,ey=bx+math.cos(a)*L,by+math.sin(a)*L; ex=min(S-5,max(5,ex)); ey=min(S-5,max(5,ey)); c.curve_to(bx+math.cos(a)*L*.4,by+math.sin(a)*L*.4,ex,ey-6,ex,ey); c.stroke()
cell(pine)                                                    #4 소나무
cell(sprig('simple',(.25,.38,.13),7,(32,50),.46,.36))           #5 덤불
def fern(c):
    x0,y0=S/2,S-4; n=30
    c.set_line_width(5); col(c,(.3,.36,.12)); c.move_to(x0,y0); c.line_to(x0,14); c.stroke()
    for i in range(n):
        t=i/n; y=y0-30-t*(S-50); L=S*.44*math.sin(min(1,(t+.12)*1.25)*1.5708*1.0)*(1-t)**.7*1.25+6
        for s in(1,-1):
            a=-1.5708+s*(1.25-.35*t); m=int(L/7); 
            for j in range(m):
                u=j/m; px,py=x0+math.cos(a)*L*u,y+math.sin(a)*L*u; l2=20*(1-u)**.8*(.5+.5*(1-t))+4; k=.75+.35*t+rd.uniform(-.1,.1)
                for q in(1,-1): leaf(c,px,py,a-1.5708+q*.95,l2,l2*.3,'simple',(.3,.47,.13),k,0)
            c.set_line_width(1.8); col(c,(.36,.44,.16)); c.move_to(x0,y); c.line_to(x0+math.cos(a)*L,y+math.sin(a)*L); c.stroke()
cell(fern)                                                    #6 고사리
def bam(c):
    for i in range(46):
        x=S/2+rd.uniform(-.12,.12)*S; y=S*.5+rd.uniform(-.14,.14)*S; a=rd.random()*6.283; L=rd.uniform(130,215); leaf(c,x,y,a,L,L*.075,'simple',(.42,.56,.18),.6+.5*i/46,1)
cell(bam)                                                     #7 대나무 잎
def will(c):
    for i in range(20):
        x=S*(.08+.84*rd.random()); L=S*rd.uniform(.7,.97); w_=rd.uniform(6,20); ph=rd.random()*6; pts=[(x+math.sin(ph+t*3)*w_,8+L*t) for t in np.linspace(0,1,34)]
        c.set_line_width(1.8); col(c,(.4,.4,.16)); c.move_to(*pts[0]); [c.line_to(*p) for p in pts]; c.stroke()
        for j,p in enumerate(pts[1:]):
            for s in(1,-1): leaf(c,p[0],p[1],s*rd.uniform(-.9,-.3),rd.uniform(26,40),4.2,'simple',(.42,.54,.18),.65+.45*i/20,0)
cell(will)                                                    #8 버들
def berry(cl):
    base=sprig('simple',(.26,.39,.13),7,(32,50),.46,.36)
    def f(c):
        base(c)
        for k in range(17):
            a=rd.random()*6.283; r=S*.36*math.sqrt(rd.random()); x0,y0=S/2+math.cos(a)*r,S/2+math.sin(a)*r
            for m in range(rd.randint(3,5)):
                x,y=x0+rd.uniform(-17,17),y0+rd.uniform(-15,15); R=rd.uniform(9,12.5); g=cairo.RadialGradient(x-R*.35,y-R*.4,1,x,y,R); g.add_color_stop_rgb(0,*[min(1,v+.45) for v in cl]); g.add_color_stop_rgb(.35,*cl); g.add_color_stop_rgb(1,*[v*.45 for v in cl]); c.arc(x,y,R,0,6.3); c.set_source(g); c.fill()
    return f
cell(berry((.82,.07,.07))); cell(berry((.2,.24,.62)))         #9 산딸기 10 블루베리
def broad(c):
    for i in range(15):
        a=-1.5708+rd.uniform(-1.35,1.35); L=rd.uniform(150,235); leaf(c,S/2,S-10,a-1.5708,L,L*.24,'simple',(.26,.42,.14),.62+.45*i/15)
cell(broad)                                                   #11 넓은 잎
def flower(c):
    kinds=[((.96,.94,.9),(.95,.75,.15),9,.2),((.98,.78,.12),(.7,.42,.05),6,.3),((.62,.42,.86),(.95,.85,.3),5,.34),((.93,.36,.5),(.98,.85,.4),5,.4)]
    for i,(p,m,n,w_) in enumerate(kinds):
        ox,oy=(i%2)*256+128,(i//2)*256+128
        for ly in(0,1):
            for k in range(n): leaf(c,ox,oy,k/n*6.283+ly*3.14/n,104-ly*22,104*w_,'simple',p,.84+.16*ly,0,.86)
        g=cairo.RadialGradient(ox-6,oy-6,2,ox,oy,25); g.add_color_stop_rgb(0,*[min(1,v*1.2) for v in m]); g.add_color_stop_rgb(1,*[v*.62 for v in m]); c.arc(ox,oy,24,0,6.3); c.set_source(g); c.fill()
cell(flower)                                                  #12 꽃 4종
def reed(c):
    for i in range(26):
        x=S/2+rd.uniform(-.32,.32)*S; lean=rd.uniform(-.2,.2)*S; L=rd.uniform(.55,.95)*S; k=.6+.5*i/26; w_=rd.uniform(5,9); c.move_to(x-w_/2,S); c.curve_to(x-w_/2,S-L*.5,x+lean*.5,S-L*.8,x+lean,S-L); c.curve_to(x+lean*.5+w_,S-L*.75,x+w_/2,S-L*.5,x+w_/2,S); col(c,(.46*k,.52*k,.22*k)); c.fill()
    for i in range(6):
        x=S*(.24+.1*i)+rd.uniform(-9,9); y=S*rd.uniform(.05,.16); c.set_line_width(4); col(c,(.45,.45,.2)); c.move_to(x,y); c.line_to(x*.7+S*.15,S); c.stroke()
        c.save(); c.translate(x,y+44); c.scale(11,46); c.arc(0,0,1,0,6.3); c.restore(); g=cairo.LinearGradient(x-11,0,x+11,0); g.add_color_stop_rgb(0,.5,.3,.14); g.add_color_stop_rgb(1,.24,.13,.06); c.set_source(g); c.fill()
cell(reed)                                                    #13 부들
def lily(c):
    for (x,y,R,a) in((180,190,150,.4),(390,370,105,2.2),(140,410,78,4)):
        g=cairo.RadialGradient(x,y,5,x,y,R); g.add_color_stop_rgb(0,.42,.55,.22); g.add_color_stop_rgb(1,.17,.33,.12); c.move_to(x,y); c.arc(x,y,R,a,a+5.95); c.close_path(); c.set_source(g); c.fill(); col(c,(.5,.6,.3)); c.set_line_width(2)
        for k in range(12): b=a+.2+k/12*5.6; c.move_to(x,y); c.line_to(x+math.cos(b)*R*.9,y+math.sin(b)*R*.9); c.stroke()
    for ly in range(3):
        for k in range(10): leaf(c,380,150,k/10*6.283+ly*.3,86-ly*20,22,'simple',(.97,.8+ly*.05,.88),.86+.07*ly,0,.85)
    c.arc(380,150,16,0,6.3); col(c,(.98,.8,.25)); c.fill()
cell(lily)                                                    #14 연잎
def ivy(c):
    for i in range(15):
        x=S*(.07+.86*rd.random()); ln=rd.uniform(.35,.97)*(1-.5*abs(x/S-.5)**1.3*2**1.3*.6); ph=rd.random()*6; am=rd.uniform(10,30); pts=[(min(S-34,max(34,x+math.sin(ph+t*5)*am)),12+S*.94*ln*t) for t in np.linspace(0,1,22)]; twig(c,pts,3.5,(.27,.2,.12)); kk=rd.uniform(.62,1.05)
        for j,p in enumerate(pts):
            for s_ in(1,-1):
                if rd.random()<.82-.35*j/22: L=rd.uniform(20,38)*(1-.35*j/22); leaf(c,p[0],p[1],s_*rd.uniform(.5,1.5),L,L*.46,'maple',(.2+rd.uniform(-.03,.05),.33,.13),kk*rd.uniform(.75,1.2))
cell(ivy)                                                     #15 덩굴
A=np.zeros((2048,2048,4),np.uint8)
for i,cimg in enumerate(cells):
    a=cimg[...,3].astype(float)/255; rgb=cimg[...,:3].astype(float); m=a>0.004; un=np.where(m[...,None],rgb/np.maximum(a,.004)[...,None],0)
    # 가장자리 검은 테 방지: 잎 색을 투명한 곳까지 번지게
    w_=a.copy(); acc=un*w_[...,None]
    fillc=np.zeros_like(un); fw=np.zeros_like(a)
    for sg in(2,6,18,60):
        ww=gaussian_filter(w_,sg)+1e-7; ff=np.stack([gaussian_filter(acc[...,k],sg) for k in range(3)],2)/ww[...,None]; t=np.clip(ww*8,0,1)*(1-fw); fillc+=ff*t[...,None]; fw+=t
    fillc/=np.maximum(fw,1e-4)[...,None]; al=a[...,None]; rgb2=un*al+fillc*(1-al)
    lu=(rgb2@np.array([.11,.59,.3]))[...,None]; rgb2=lu+(rgb2-lu)*(.8 if i not in(12,14,9,10) else .95); o=np.dstack([np.clip(rgb2,0,255),a*255]).astype(np.uint8); y,x=(i//4)*S,(i%4)*S; A[y:y+S,x:x+S]=o
cv2.imwrite('/tmp/leaf.png',A); 
from PIL import Image; Image.fromarray(A[...,[2,1,0,3]]).save(OUT+'/leaf.webp',quality=84,alpha_quality=90,exact=True,method=6)
