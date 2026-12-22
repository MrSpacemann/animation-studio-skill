# One camera path, read by the renderer and by the water. The camera sinks with the box, stops a breath early and lets it land.
import math, numpy as np
LAND=4.1; ZREST=1.50; VF=5.2
def ss(t,a,b):
    x=min(1,max(0,(t-a)/(b-a))); return x*x*x*(x*(6*x-15)+10)
def boxz(t): return ZREST+VF*max(0,LAND-t)
def softz(t,s=.20):
    k=np.linspace(-3,3,61); w=np.exp(-k*k/2); return float((w*np.array([boxz(t+q*s) for q in k])).sum()/w.sum())
def wob(t,seed,f): return math.sin(t*f*1.0+seed)*.6+math.sin(t*f*2.17+seed*2.3)*.3+math.sin(t*f*3.9+seed*.7)*.12
def camera(t):
    """position, yaw, pitch, roll (radians), distance to the box"""
    k=ss(t,.7,4.0); lead=.16; push=ss(t,4.2,7.9)
    d=4.75+(6.75-4.75)*k-.85*push; az=math.radians(-27*(1-ss(t,.2,3.9)))          # starts off to the left, swings round to face the dial
    cx=.10; x=cx+math.sin(az)*d-.10*k; y=-math.cos(az)*d
    z=softz(t+lead)+VF*lead*(1-ss(t,3.3,4.15))*1.0*(1-0)-.95*(1-k)-.05*k-.50*ss(t,1.0,2.5)*(1-ss(t,2.9,3.95))
    pitch=math.radians(-4.3*(1-k)-7.5*k); yaw=math.atan2(x-cx,-y)*(1-ss(t,2.6,4.05))
    roll=math.radians(3.2)*(1-k)
    a=t-LAND; hit=-math.exp(-8*a)*math.cos(30*a)*(1-math.exp(-55*a)) if a>0 else 0
    z+=.030*hit; pitch+=.0035*hit; roll+=.004*hit*.6
    h=.35+.65*(1-k); x+=.035*wob(t,1.,1.3)*h; z+=.03*wob(t,4.,1.1)*h; yaw+=.004*wob(t,2.,1.2)*h; pitch+=.003*wob(t,7.,1.4)*h
    return np.array([x,y,z]),yaw,pitch,roll,d
def basis(yaw,pitch,roll):
    f=np.array([-math.sin(yaw)*math.cos(pitch),math.cos(yaw)*math.cos(pitch),math.sin(pitch)]); r=np.array([math.cos(yaw),math.sin(yaw),0.]); u=np.cross(r,f)
    c,s=math.cos(roll),math.sin(roll); return r*c+u*s, u*c-r*s, f       # right, up, forward
if __name__=='__main__':
    for t in np.arange(0,6.4,.4):
        p,y,pi,r,d=camera(t); R,U,F=basis(y,pi,r); b=np.array([.1,0,boxz(t)]); f=1598
        pr=lambda q:(540+f*np.dot(q-p,R)/np.dot(q-p,F),960-f*np.dot(q-p,U)/np.dot(q-p,F))
        print('%.1f'%t,np.round(p,2),np.round(np.degrees([y,pi,r]),1),'centre %d %d'%pr(b),'top %d bottom %d'%(pr(b+[0,-.4,1.7])[1],pr(b-[0,.4,1.6])[1]))
