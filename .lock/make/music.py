# 예정의 숲 배경음악: 전부 여기서 직접 작곡·합성 (외부 음원 없음 → 저작권 문제 없음)
# 쓰는 법: python3 music.py ../../forest/bgm
import numpy as np, sys, subprocess, os
from scipy.signal import fftconvolve, butter, sosfilt
SR=44100; OUT=sys.argv[1]; rs=np.random.RandomState
def f(m): return 440*2**((m-69)/12)
def lp(x,c,o=2): return sosfilt(butter(o,c/(SR/2),output='sos'),x,axis=0)
def hp(x,c,o=1): return sosfilt(butter(o,c/(SR/2),'high',output='sos'),x,axis=0)
class Mix:
    def __init__(s,L): s.L=int(L*SR); s.d=np.zeros((s.L,2)); s.w=np.zeros((s.L,2))
    def add(s,x,t,g=1,pan=0,wet=.4):
        i=int(t*SR)%s.L; a=(pan+1)*np.pi/4; y=np.stack([x*np.cos(a),x*np.sin(a)],1)*g if x.ndim==1 else x*g
        ix=(i+np.arange(len(y)))%s.L; np.add.at(s.d,ix,y*(1-wet*.45)); np.add.at(s.w,ix,y*wet)   # 끝 여운은 처음으로 이어 붙임(끊김 없는 반복)
    def out(s,rt=4.2,seed=3,bright=3800):
        n=int(rt*SR);t=np.arange(n)/SR;R=rs(seed);ir=R.randn(n,2)*np.exp(-t*6.9/rt)[:,None]*np.minimum(1,t/.03)[:,None]; ir=lp(ir,bright,1); ir=hp(ir,180); ir/=np.sqrt((ir**2).sum(0))
        w=np.stack([fftconvolve(np.tile(s.w[:,c],1),ir[:,c]) for c in (0,1)],1); y=s.d.copy(); m=np.zeros_like(y); idx=np.arange(len(w))%s.L; np.add.at(m,idx,w); return y+m*.75
def piano(m,v=.6,dur=5): # 천을 덧댄 부드러운 피아노
    F=f(m);n=int(dur*SR);t=np.arange(n)/SR;x=np.zeros(n);B=.00035;R=rs(m)
    for k in range(1,11):
        fk=F*k*np.sqrt(1+B*k*k); 
        if fk>7000:break
        a=(1/k**(1.75-.5*v))*(1 if k>1 else .95)*np.exp(-k*.12); d=(.45+.24*k)*(F/262)**.55
        x+=a*(np.sin(2*np.pi*fk*t+R.rand()*6)*np.exp(-t*d)*.72+np.sin(2*np.pi*fk*1.0007*t+R.rand()*6)*np.exp(-t*d*.45)*.28)
    h=lp(R.randn(n)*np.exp(-t*85),900)*.35; x=x*np.minimum(1,t/.007)+h*v; return x*np.minimum(1,(dur-t)/.4)*v*.5
def pluck(m,v=.5,dur=4,wood=0): # 칼림바·하프
    F=f(m);n=int(dur*SR);t=np.arange(n)/SR; x=np.sin(2*np.pi*F*t)*np.exp(-t*(1.5+F/900))+.32*np.sin(2*np.pi*F*(2 if not wood else 2.76)*t)*np.exp(-t*(4+F/400))+.1*np.sin(2*np.pi*F*(3 if not wood else 5.4)*t)*np.exp(-t*12); return x*np.minimum(1,t/.004)*v*.45
def pad(ms,dur,v=.3,cut=900,seed=1,att=2.6,rel=3.4): # 따뜻한 현·바람 같은 화음
    n=int((dur+rel)*SR);t=np.arange(n)/SR;o=np.zeros((n,2));R=rs(seed)
    for m in ms:
        F=f(m)
        for c in (0,1):
            for dt in (-.0022,.0003,.0026):
                ph=R.rand()*6; lf=.0009*np.sin(2*np.pi*(.17+R.rand()*.12)*t+ph)
                w=2*np.pi*np.cumsum(F*(1+dt+lf*.6))/SR+R.rand()*6
                for k in range(1,9): o[:,c]+=np.sin(w*k)*(1/k**1.25)/(1+(F*k/cut)**2.6)/3
    e=np.minimum(1,t/att);e=e*e*(3-2*e);r=np.clip((dur+rel-t)/rel,0,1);r=r*r*(3-2*r); sw=1+.12*np.sin(2*np.pi*t/7.3+seed); return o*(e*r*sw)[:,None]*v/np.sqrt(len(ms))*.42
def flute(m,dur,v=.3,seed=0,gl=0):
    n=int((dur+.5)*SR);t=np.arange(n)/SR;R=rs(seed+m); vib=np.clip((t-.45)/.8,0,1)*.0042*np.sin(2*np.pi*4.7*t); F=f(m)*(1+vib)*2**(gl*np.exp(-t*16)/12); w=2*np.pi*np.cumsum(F)/SR
    x=np.sin(w)+.16*np.sin(2*w+.6)+.05*np.sin(3*w); br=sosfilt(butter(2,[f(m)*.8/(SR/2),min(.95,f(m)*2.4/(SR/2))],'band',output='sos'),R.randn(n))*.11
    e=np.minimum(1,t/.16)**1.3*np.clip((dur+.5-t)/.5,0,1)**1.4; return (x+br)*e*v*.36*(1-.1*np.exp(-t*3))
def master(y,pk=.62):
    y=hp(y,34); y=y-y.mean(0); y=np.tanh(y/np.abs(y).max()*1.25); return y/np.abs(y).max()*pk
def save(name,y,L):
    n=int(L*SR);p=int(.5*SR);z=np.concatenate([y[-p:],y[:n],y[:p]]) # 앞뒤로 반 초씩 겹쳐 두고 그 사이를 반복
    q=(np.clip(z,-1,1)*32767).astype('<i2'); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','112k',os.path.join(OUT,name+'.mp3')],input=q.tobytes(),check=True); rms=np.sqrt((y**2).mean()); print(name,round(L,2),'초','rms %.3f'%rms, os.path.getsize(os.path.join(OUT,name+'.mp3'))//1024,'KB'); print('LEN',name,n/SR)
H=lambda R,a=.018:R.randn()*a
# ── 낮의 숲: 느린 피아노 분산화음 + 현 + 가끔 피리 ──
def day(name,full=1):
    bt=60/63;bar=4*bt;R=rs(11 if full else 5)
    P=[([38,45,54,57,64],[62,66,69,73,76]),([35,42,54,57,61],[59,62,66,69,73]),([43,50,54,59,62],[62,66,67,71,74]),([45,52,55,59,62],[61,64,66,69,71]),
       ([38,45,54,57,64],[62,66,69,73,76]),([42,49,57,61,64],[61,64,66,69,73]),([43,50,54,57,59],[59,62,66,69,71]),([45,50,55,57,64],[62,64,67,69,74])]
    A=[(0,1.5,78),(1.5,.5,76),(2,2,73),(4,3,69),(8,1.5,71),(9.5,.5,73),(10,2,74),(12,3.4,69),(16,1.5,78),(17.5,.5,81),(18,2,76),(20,3,73),(24,1.5,74),(25.5,.5,73),(26,1.2,71),(27.2,.8,69),(28,3.6,69)]
    rep=4 if full else 2; L=len(P)*rep*bar; M=Mix(L)
    for r in range(rep):
        for b,(c,ch) in enumerate(P):
            t=(r*8+b)*bar; M.add(pad([c[0]+12]+c[2:],bar+.4,.62 if r%2 else .5,800+r*120,seed=r*9+b),t,1,0,.55); M.add(pad([c[0]],bar+.2,.42,320,seed=b+50,att=1.2),t,1,0,.2)
            sp=r==0 or r==rep-1
            pat=[0,2,4,1,3,2] if R.rand()<.5 else [0,1,3,4,2,3]
            for i,k in enumerate(pat):
                if sp and i in (3,5) and R.rand()<.75: continue
                tt=[0,.75,1.5,2,2.75,3.25][i]*bt; M.add(piano(ch[k],.42+.12*(i==0)+H(R,.05),5.5),t+tt+H(R),.62,-.25+.1*k,.42)
            M.add(piano(c[0]+12 if c[0]<40 else c[0],.42,6.5),t+H(R),.6,-.1,.35)
            if R.rand()<.45: M.add(pluck(ch[R.randint(2,5)]+12,.24),t+(2.5+R.randint(0,3)*.5)*bt,.55,.5,.7)
        if (r%2==1) or not full:
            for (s,d,m) in A: M.add(flute(m,d*bt*.96,.30 if full else .26,seed=r,gl=-.35 if d>=1.5 else 0),r*8*bar+s*bt+H(R,.03),.62,.22,.72)
        elif r:
            for (s,d,m) in A[::2]: M.add(piano(m+0,.5,5),r*8*bar+s*bt+H(R),.6,.15,.55)
    save(name,master(M.out(4.4)),L)
# ── 밤: 칼림바와 낮은 바람, 별 같은 종소리 ──
def night():
    bt=60/54;bar=4*bt;R=rs(21);P=[([45,52,55,60],[69,72,76,79]),([41,48,57,60],[69,72,76,77]),([38,50,57,60],[69,74,77,81]),([40,47,55,62],[67,71,74,79]),([45,52,59,60],[71,72,76,81]),([36,48,55,59],[67,71,74,76]),([41,53,57,64],[69,72,76,84]),([40,52,57,59],[69,71,76,80 if 0 else 79])]
    L=len(P)*3*bar;M=Mix(L)
    for r in range(3):
        for b,(c,ch) in enumerate(P):
            t=(r*8+b)*bar; M.add(pad(c[1:],bar+1,.66,560+140*(r==1),seed=r*8+b,att=3.4,rel=4.4),t,1,0,.6); M.add(pad([c[0]],bar+.6,.5,260,seed=b+70,att=2),t,1,0,.2)
            n=[2,3,4,3][b%4]-(r==0)
            for i in range(max(1,n)):
                k=ch[(i*2+b+r)%4]; M.add(pluck(k-(12 if R.rand()<.3 else 0),.5,5,1),t+(i*1.25+.5*(b%2))*bt+H(R,.03),.72,R.rand()*1.2-.6,.68)
            if b%2==1: M.add(piano(c[3]+12,.36,6.5),t+2*bt,.62,-.3,.6)
            if R.rand()<.4: M.add(pluck(ch[3]+12,.14,5),t+3.1*bt,.6,.7,.9)
        if r==1:
            for (s,d,m) in [(0,3,76),(3,1,74),(4,3.6,72),(8,2.5,69),(10.5,1.5,72),(12,3.6,71),(16,3,76),(19,1,79),(20,3.6,74),(24,2.5,72),(26.5,1.5,69),(28,3.6,71)]: M.add(flute(m-0,d*bt*.95,.2,seed=9,gl=-.5),r*8*bar+s*bt,.6,-.2,.85)
    save('night',master(M.out(5.2,8,3000)),L)
# ── 텐트 안: 오르골 자장가(3박자) ──
def tent():
    bt=60/76;bar=3*bt;R=rs(31);P=[([43,50,59],[67,71,74]),([40,47,55],[67,71,76]),([36,48,52],[67,72,76]),([38,50,54],[66,69,74]),([43,50,59],[67,71,74]),([47,54,62],[66,71,74]),([36,48,55],[64,67,72]),([38,50,57],[66,69,72])]
    A=[(0,2,83),(2,1,81),(3,2,79),(5,1,76),(6,2,79),(8,1,81),(9,3,78),(12,2,83),(14,1,86),(15,2,83),(17,1,81),(18,2,79),(20,1,76),(21,3,74)]
    B=[(0,1.5,86),(1.5,1.5,83),(3,3,79),(6,1.5,84),(7.5,1.5,83),(9,3,81),(12,1.5,83),(13.5,1.5,81),(15,3,78),(18,1,76),(19,1,79),(20,1,81),(21,3,79)]
    L=8*4*bar;M=Mix(L)
    for r in range(4):
        for b,(c,ch) in enumerate(P):
            t=(r*8+b)*bar; M.add(pad([x+12 if x<45 else x for x in c],bar+.8,.5,640,seed=r*8+b,att=1.6,rel=2.6),t,1,0,.5); M.add(piano(c[0],.4,4.5),t+H(R),.6,-.2,.35)
            for i in (1,2): 
                if r or R.rand()<.6: M.add(piano(ch[i-1]-0,.3,3.6),t+i*bt+H(R),.55,-.05,.4); M.add(piano(ch[i]-12,.26,3.6),t+i*bt+H(R)+.02,.5,.05,.4)
        for (s,d,m) in ([A,B,A,B][r]): M.add(pluck(m,.42 if r else .34,3.6),r*8*bar+s*bt+H(R,.012),.62,.25,.6); (r>1) and M.add(flute(m-12,d*bt*.95,.15,seed=4),r*8*bar+s*bt,.6,-.2,.7)
    save('tent',master(M.out(2.8,5,3600),.6),L)
# ── 위험(우두머리·좀비 왕): 낮은 숨소리와 심장 박동, 시끄럽지 않게 ──
def danger():
    bt=60/72;bar=4*bt;R=rs(41);P=[[38,50,53,57],[38,50,53,58],[36,48,53,56],[37,49,52,57]]*2;L=len(P)*2*bar;M=Mix(L)
    def drum(F,v,d=.6): n=int(d*SR);t=np.arange(n)/SR;w=2*np.pi*np.cumsum(F*(1+1.4*np.exp(-t*38)))/SR;return np.sin(w)*np.exp(-t*7)*v
    for r in range(2):
        for b,c in enumerate(P):
            t=(r*8+b)*bar; M.add(pad(c[1:],bar+.6,.62,520+260*r,seed=b+r*9,att=1.4,rel=2),t,1,0,.5); M.add(pad([c[0],c[0]+.12],bar+.3,.7,300,seed=b+90,att=.6),t,1,0,.2)
            for s in (0,.38,2,2.38): M.add(drum(46,.75 if s%1==0 else .5),t+s*bt,.8,0,.25)
            for i in range(8): M.add(piano([c[1],c[2],c[3],c[2]][i%4]+(12 if r else 0),.34+.1*(i%4==0),1.6),t+i*.5*bt+H(R,.008),.45,(-1)**i*.35,.35)
            if b%2: M.add(piano(c[3]+13,.3,5),t+3*bt,.5,.5,.8)
    save('danger',master(M.out(3.4,6,2600),.6),L)
day('day');day('title',0);night();tent();danger()
