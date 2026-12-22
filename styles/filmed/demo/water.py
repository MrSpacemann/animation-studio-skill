# Puts the water in: haze by distance, sun shafts traced through the same waves that light the sand, kicked-up sand, then lens, grade and words.
import numpy as np, OpenEXR, math, os
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates
SUN=np.array([-.60,-.09,.79]); SUN/=np.linalg.norm(SUN)
import cam
FOV=math.radians(62); TXT=.50; LAND=4.1; REST=np.array([.10,0,1.5])
WORK=''; CAUS=6.0; GOZ=60.
BETA=np.array([.0220,.0093,.0083]); NODES=[3.,6.,12.,25.,50.,100.,230.]        # light lost per 10 cm: red goes first
def load(p):
    f=OpenEXR.File(p,separate_channels=True); ch={k:c for p_ in f.parts for k,c in p_.channels.items()}; ks=list(ch)
    get=lambda s:next(ch[k].pixels for k in ks if k.endswith(s))
    rgb=np.stack([get('Combined.'+c) for c in 'RGB'],-1).astype(np.float32); a=get('Combined.A').astype(np.float32); H=np.concatenate([np.stack([get('h1.'+c) for c in 'RGB'],-1),np.stack([get('h2.'+c) for c in 'RGB'],-1),next(ch[k].pixels for k in ks if '.h3' in k)[...,None]],-1).astype(np.float32); Tr=np.stack([get('tr.'+c) for c in 'RGB'],-1).astype(np.float32); z=get('Depth.Z' if any(k.endswith('Depth.Z') for k in ks) else 'Depth.V').astype(np.float32)
    return rgb,a,z,H,Tr
def noise3(seed=2,n=96):
    r=np.random.RandomState(seed); o=np.zeros((n,)*3,np.float32)
    for s,a in((9,1.),(4.5,.55),(2.2,.32),(1.1,.18)): q=gaussian_filter(r.randn(n,n,n).astype(np.float32),s,mode='wrap'); o+=a*q/q.std()
    return (o-o.mean())/o.std()
CAM=None; BAS=None
def setcam(t):
    global CAM,BAS
    p,y,pi,r,d=cam.camera(t); CAM=p.astype(np.float32); BAS=np.stack(cam.basis(y,pi,r)).astype(np.float32)
_nz=[]
def NZ():
    if not _nz: _nz.append(noise3())
    return _nz[0]
def rays(h,w):
    f=(h/2)/math.tan(FOV/2); y,x=np.mgrid[0:h,0:w].astype(np.float32); dx=(x+.5-w/2)/f; up=(h/2-y-.5)/f
    d=dx[...,None]*BAS[0]+up[...,None]*BAS[1]+BAS[2]; n=np.linalg.norm(d,axis=-1,keepdims=True); return d/n,n[...,0]
def tile(T,u,v):
    n=T.shape[0]; return map_coordinates(T,[(v*n)%n,(u*n)%n],order=1,mode='grid-wrap')
def water(t,h,w,per=12):
    """Light the water adds, cumulated from the lens out to each haze node, one picture per node."""
    d,_=rays(h,w); gob=np.load(WORK+'/gobo.npy'); big=gaussian_filter(np.clip(gob,0,5),16,mode='wrap'); big=np.clip(big/big.mean()-.70,0,None)**1.9; big/=big.mean()
    J=np.random.RandomState(1).rand(h,w).astype(np.float32); acc=np.zeros((h,w,3),np.float32); out=[]
    cosg=d@SUN; g=.55; ph=(1-g*g)/(1+g*g-2*g*cosg)**1.5; ph=.55+.45*ph; last=0.
    for node in NODES:
        for i in range(per):
            ds=(node-last)/per; s=last+(i+J)*ds; P=CAM+d*s[...,None]; k=(GOZ-P[...,2])/SUN[2]; u=P[...,0]+SUN[0]*k; v=P[...,1]+SUN[1]*k
            b=.65*tile(big,u/30,v/30)+.35*tile(big,u/13+.3,v/13+.1)
            deep=np.clip(.34+.021*np.clip(P[...,2],-5,70),.28,1.55)
            acc+=np.exp(-BETA*s[...,None])*((ds*(.13+1.10*b*ph)*deep)[...,None])
        out.append(gaussian_filter(acc*WCOL,(2.0*w/270+.4,2.0*w/270+.4,0))); last=node
    return out
WCOL=np.array([.0024,.0060,.0070])
def puff(depth,t,h,w,steps=44):
    """Sand thrown up by the landing: a rolling ring of cloud, lit from the sun's side."""
    a=t-LAND
    if a<0: return np.zeros((h,w)),np.zeros((h,w,3))
    Nz=NZ(); n=Nz.shape[0]; d,_=rays(h,w); T=np.ones((h,w),np.float32); L=np.zeros((h,w,3),np.float32)
    rad=.92+.80*(1-math.exp(-8*a))+.55*(1-math.exp(-1.0*a)); hei=.12+.26*(1-math.exp(-8*a))+.46*(1-math.exp(-1.2*a)); dens=6.0*math.exp(-.30*a)*(1-math.exp(-45*a)); s0,s1=3.2,9.6; J=np.random.RandomState(4).rand(h,w)
    def rho(P):
        x=(P[...,0]-REST[0])/1.18; y=(P[...,1]+.05)/.86; z=P[...,2]-.02; r=np.hypot(x,y); an=np.arctan2(y,x)
        q=P*np.array([1,1,1.15])/3.3-np.array([0,0,a*.11]); q=q+(.05*np.sin(an*3+r*2))[...,None]
        f=map_coordinates(Nz,[(q[...,i]*n)%n for i in range(3)],order=1,mode='grid-wrap')
        f2=map_coordinates(Nz,[(q[...,i]*2.7*n+31)%n for i in range(3)],order=1,mode='grid-wrap')
        hh=hei*(1+.45*np.sin(an*2+1.1)+.30*np.sin(an*5+.3)); shell=(1-.22*np.sin(an))*np.exp(-((r-rad)/(.36+.20*a))**2)*np.exp(-(np.clip(z,0,None)/hh)**1.5)+.35*np.exp(-(r/rad)**4)*np.exp(-(np.clip(z,0,None)/(hh*.5))**2)
        return np.clip(shell*1.30+np.sqrt(np.clip(shell,0,1))*.52*(f+.6*f2)-.20,0,None)*(z>-.3)
    st=(s1-s0)/steps
    for i in range(steps):
        s=s0+(i+J)*st; P=CAM+d*s[...,None]; m=s<depth; q=rho(P)*m
        if not (q>0).any(): continue
        sh=rho(P+SUN*.22)*.22+rho(P+SUN*.55)*.40; lit=np.exp(-dens*.75*sh)
        k=np.exp(-dens*q*st); w_=T*(1-k); L+=w_[...,None]*(np.array([.62,.46,.29])*1.35*lit[...,None]**1.3+np.array([.105,.125,.110])*.8); T*=k
    return 1-T,L
def snow(img,depth,t,h,w,n=3600,L=15.):
    """Specks hanging in the water, fixed in the world: they stream upward past the lens while we sink. Nearer ones soften."""
    r=np.random.RandomState(9); f=(h/2)/math.tan(FOV/2); lay=np.zeros((h,w),np.float32); base=r.rand(n,3)*L; q=r.rand(n,3); foc=cam.camera(t)[4]-.4; S=h/1920
    out=[]
    for tt in(t-.5/24,t+.5/24):
        p,y,pi,ro,d=cam.camera(tt); B=np.stack(cam.basis(y,pi,ro)); X=base+np.c_[.12*np.sin(tt*.7+q[:,0]*6),.1*np.cos(tt*.6+q[:,1]*6),-.10*tt+.1*q[:,2]]; c0=cam.camera(t)[0]+np.array([0,L/2,0])
        X=(X-c0+L/2)%L+c0-L/2 if not out else out[0][3]+np.array([0,0,-.10/24]); v=(X-p)@B.T; out.append((v[:,0]/v[:,2]*f+w/2,h/2-v[:,1]/v[:,2]*f,v[:,2],X))
    (x0,y0,z0,_),(x1,y1,z1,_)=out
    for k in np.nonzero((z0>.9)&(z1>.9))[0]:
        s=(z0[k]+z1[k])/2; rad=(.0045+.006*q[k,0])*f/s; blur=abs(1/s-1/foc)*f*.045; sg=min(9*S,max(.6*S,math.hypot(rad,blur))); ln=math.hypot(x1[k]-x0[k],y1[k]-y0[k]); m=max(1,min(24,int(ln/max(sg,.5))+1)); amp=(.10+.5*q[k,1]**3)*min(1,(rad/sg)**2*2.4+.05)/max(1,(ln/(sg*2.5)))
        e=int(3.2*sg)+2
        for i in range(m):
            a=(i+.5)/m; px=x0[k]+(x1[k]-x0[k])*a; py=y0[k]+(y1[k]-y0[k])*a; xi,yi=int(px),int(py)
            if not(e<xi<w-e-1 and e<yi<h-e-1) or depth[yi,xi]<s: continue
            yy,xx=np.ogrid[-e:e+1,-e:e+1]; lay[yi-e:yi+e+1,xi-e:xi+e+1]+=np.exp(-((xx-(px-xi))**2+(yy-(py-yi))**2)/(2*sg*sg))*amp*max(1,ln/(sg*2.5))/m*(1 if ln<2.5*sg else 1/ (ln/(sg*2.5))*1.6)
    return img+lay[...,None]*np.array([.80,.90,.80])*.75
def grade(x,expo=1.0):
    x=np.clip(x*expo,0,None)
    # film curve per channel with a little cross-talk, so hot bronze goes pale instead of orange
    m=x.mean(-1,keepdims=True); x=x*.94+m*.06
    a,b,c,d,e=2.51,.03,2.43,.59,.14; y=x*.66; y=np.clip((y*(a*y+b))/(y*(c*y+d)+e),0,1)
    y=y**(1/2.2); y=y+.16*y*(1-y)*(2*y-1)*2; l=(y@np.array([.2126,.7152,.0722]))[...,None]
    y=l+(y-l)*1.14
    y=y+np.array([-.010,.002,.012])*(1-l)*.9+np.array([.022,.002,-.020])*l        # cool shade, warm light
    return np.clip(y,0,1)
FONT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../lib/fonts/Newsreader-Variable.ttf')
def font(sz,wg=600):
    f=ImageFont.truetype(FONT,sz)
    try: 
        ax=f.get_variation_axes(); f.set_variation_by_axes([wg if b'eight' in (a.get('name') or b'') else a['maximum'] if 0 else (wg if a['maximum']>=700 and a['minimum']<=300 else min(72,a['maximum'])) for a in ax])
    except Exception as e: print('font',e)
    return f
def words(im,S,y0=.647):
    W,H=im.size; f=font(int(56*S)); fc=font(int(30*S),700); lay=Image.new('RGBA',im.size,(0,0,0,0)); sh=Image.new('L',im.size,0); d=ImageDraw.Draw(lay); ds=ImageDraw.Draw(sh)
    ink=(255,250,238,255); acc=(255,196,92,255)
    def line(y,parts):
        w=sum(f.getlength(p) for p,_ in parts); x=(W-w)/2
        for p,c in parts: ds.text((x,y),p,font=f,fill=255,anchor='ls'); d.text((x,y),p,font=f,fill=c,anchor='ls'); x+=f.getlength(p)
    y=y0*H; chip='REAL  ·  c. 70 BC'; cw=fc.getlength(chip)+42*S; cy=y-78*S
    ds.rectangle([(W-cw)/2,cy-25*S,(W+cw)/2,cy+25*S],fill=150); d.rectangle([(W-cw)/2,cy-25*S,(W+cw)/2,cy+25*S],fill=(255,250,238,255)); d.text((W/2,cy+1*S),chip,font=fc,fill=(38,28,18,255),anchor='mm')
    line(y+18*S,[('A geared ',ink),('computer',acc),(' sank off Greece.',ink)]); line(y+88*S,[('Nothing like it for 1,400 years.',ink)])
    a=np.asarray(sh).astype(np.float32)/255; soft=np.clip(gaussian_filter(a,26*S)*.75+gaussian_filter(a,3.5*S)*.75,0,.62)
    x=np.asarray(im).astype(np.float32)*(1-soft[...,None]*np.array([.80,.76,.74])); im=Image.fromarray(np.clip(x,0,255).astype(np.uint8)).convert('RGBA'); im.alpha_composite(lay); return im.convert('RGB')
def compose(p,t,out,text=True):
    setcam(t); rgb,a,z,H,Tr=load(p); h,w,_=rgb.shape; S=w/1080; dist=np.where((a>.01)&(z<1e4),z,230.); a=np.clip(a,0,1)
    h2,w2=h//2,w//2; dm=dist[::2,::2][:h2,:w2]; W=water(t,h//4,w//4)
    up=lambda q:np.stack([np.asarray(Image.fromarray(q[...,i].astype(np.float32)).resize((w,h),Image.BICUBIC)) for i in range(q.shape[-1])],-1)
    sH=H.sum(-1); H=H*np.minimum(1,a/np.maximum(sH,1e-4))[...,None]; img=rgb*np.minimum(1,Tr/np.maximum(a,1e-3)[...,None])
    for i in range(7): img=img+up(W[i])*(H[...,i]+(1-a if i==6 else 0))[...,None]
    pa,pl=puff(dm,t,h2,w2); pa=up(gaussian_filter(pa,1.1)[...,None]); pl=up(gaussian_filter(pl,(1.1,1.1,0))); tf=np.exp(-BETA*6)
    img=img*(1-pa)+pl*tf+pa*0.02
    img=snow(img,dist,t,h,w)
    yy=(np.arange(h)/h)[:,None,None]; img=img*(1-TXT*np.exp(-(np.abs(yy-.655)/.075)**3)*(.45+.55*a[...,None]))      # the sand under the words lies in shade
    hot=np.clip(img-1.1,0,6); img=img+.10*gaussian_filter(hot,(9*S,9*S,0))+.05*gaussian_filter(hot,(34*S,34*S,0))        # what a lens does to a glint
    y=grade(img); r=np.random.RandomState(int(t*24)); g=gaussian_filter(r.randn(h,w),.6*S+.1); y=np.clip(y+(g/g.std()*.007)[...,None],0,1)
    im=Image.fromarray((y*255+.5).astype(np.uint8)); im.save(out.replace('.png','_clean.png'))
    if text: im=words(im,S)
    im.save(out)
