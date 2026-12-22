# The geared computer comes to rest on the seabed. 1 unit = 10 cm. Every object is built here from numbers; t is seconds.
import bpy, numpy as np, math, os, cam
from blend3d import *
R=np.random.RandomState(7); WORK=''      # WORK: this process's folder, set by film.py
HERE=os.path.dirname(os.path.abspath(__file__))
LAND=4.1; REST=Vector((0.10,0,1.50))
SUN=Vector((-.60,-.09,.79)).normalized()     # towards the sun, bent steep by the water surface
TB=[.0165,.0070,.0062]                       # light lost on the way to the lens, per 10 cm: red goes first

def materials():
    M={}
    def bronze(name,base,dark,rough,dial=False,green=.22):
        n=N(name); big=n.noise(3.1,6,.62); fine=n.noise(26,6,.65)
        col=n.mix(n.ramp(big,(.36,0),(.68,1)),base,dark)
        occ=n.ramp(n.ao(.07),(.35,1),(.85,0))                        # grime and first green in the corners
        spots=n.ramp(n.noise(9,7,.7),(.56,0),(.66,1))
        g=n.math('MULTIPLY',n.math('MAXIMUM',occ,n.math('MULTIPLY',spots,.55)),green)
        met=n.math('SUBTRACT',1.,n.math('MULTIPLY',g,.85))
        col=n.mix(g,col,(.10,.075,.045))
        rg=n.math('ADD',rough,n.math('MULTIPLY',n.ramp(fine,(.3,0),(.75,1)),.22)); rg=n.math('ADD',rg,n.math('MULTIPLY',g,.3))
        scr=n.noise(1,3,.6,vec=(9,160,9)); scr2=n.noise(1,3,.6,vec=(140,7,9))
        nb=n.bump(n.math('ADD',scr,scr2),.10,.004); nb=n.bump(fine,.10,.01,nb); nb=n.bump(big,.18,.06,nb)
        if dial:
            t=n('TexImage',image=img(WORK+'/dial.png'),interpolation='Cubic')
            n.set(t.inputs[0],n.map(n.co,(1/1.80,1/3.1597,1),(.5,.5,0)))
            nb=n.bump(t.outputs[0],1.,.012,nb); k=n.ramp(t.outputs[0],(.25,1),(.8,0))
            col=n.mix(k,col,(.012,.010,.008)); met=n.math('MULTIPLY',met,n.math('SUBTRACT',1.,k)); rg=n.mix(k,rg,(.8,.8,.8))
        M[name]=n.done(Base_Color=col,Metallic=met,Roughness=rg,Normal=nb)
    bronze('bronze',(.97,.56,.225),(.60,.28,.095),.33)
    bronze('dial',(.98,.60,.265),(.72,.37,.14),.25,dial=True,green=.12)
    bronze('gear',(1.,.63,.27),(.74,.38,.13),.18,green=.09)
    bronze('dark',(.62,.33,.14),(.30,.15,.06),.40,green=.35)
    bronze('gold',(1.,.72,.26),(.95,.60,.18),.25,green=.10)
    bronze('silver',(.80,.79,.74),(.42,.41,.38),.26,green=.25)
    n=N('coin'); t=n('TexImage',image=img(WORK+'/coin.png'),interpolation='Cubic'); n.set(t.inputs[0],n.map(n.co,(1/.150,1/.150,1),(.5,.5,0))); f_=n.noise(30,5)
    k=n.ramp(t.outputs[0],(.2,1),(.5,0)); c=n.mix(n.math('MULTIPLY',k,.75),n.mix(n.ramp(n.noise(9,5),(.4,0),(.7,1)),(.82,.80,.74),(.45,.43,.38)),(.05,.045,.035))
    M['coin']=n.done(Base_Color=c,Metallic=.95,Roughness=n.math('ADD',.24,n.math('MULTIPLY',f_,.25)),Normal=n.bump(f_,.15,.01,n.bump(t.outputs[0],1.,.022)))
    n=N('black'); M['black']=n.done(Base_Color=(.012,.012,.014),Roughness=.35)
    # oiled wet oak
    def wood(name,a,b,axis):
        n=N(name); st=[22,22,22]; st[axis]=1.1
        g=n.noise(1,7,.62,vec=tuple(st),dist=.5); big=n.noise(1.4,3)
        st2=[90,90,90]; st2[axis]=3; pores=n.noise(1,2,.5,vec=tuple(st2))
        c=n.mix(n.ramp(g,(.32,0),(.70,1)),a,b); c=n.mix(n.ramp(pores,(.36,1),(.44,0)),c,(.018,.009,.005)); c=n.mix(n.ramp(big,(.4,0),(.75,.55)),c,(.03,.016,.008))
        nb=n.bump(g,.35,.02); nb=n.bump(pores,.35,.01,nb)
        M[name]=n.done(Base_Color=c,Roughness=n.math('ADD',.30,n.math('MULTIPLY',g,.25)),Normal=nb)
    for i,ax in enumerate('xyz'): wood('oak_'+ax,(.225,.098,.036),(.082,.034,.013),i)
    wood('hull',(.045,.025,.014),(.016,.010,.006),0)
    # terracotta
    def clay(name,a,b):
        n=N(name); big=n.noise(.9,6,.6); fine=n.noise(14,6,.7); w=n.noise(1,3,.5,vec=(.4,.4,9))
        c=n.mix(n.ramp(big,(.3,0),(.7,1)),a,b); c=n.mix(n.math('MULTIPLY',n.ramp(fine,(.52,0),(.70,1)),.28),c,(.60,.42,.28))
        c=n.mix(n.ramp(n.ao(.5),(.4,.55),(.9,0)),c,(.09,.06,.035))
        nb=n.bump(w,.5,.05); nb=n.bump(fine,.35,.03,nb); M[name]=n.done(Base_Color=c,Roughness=.82,Normal=nb)
    clay('clay1',(.60,.215,.085),(.42,.13,.05)); clay('clay2',(.64,.33,.155),(.48,.22,.095))
    n=N('marble'); v=n.noise(1.2,8,.65,dist=1.6); M['marble']=n.done(Base_Color=n.mix(n.ramp(v,(.44,0),(.52,1)),(.74,.71,.64),(.55,.52,.46)),Roughness=.5,Normal=n.bump(n.noise(20,5),.15,.02))
    # sand: shell grit, darker damp grains, ripples come from the mesh
    n=N('sand'); g1=n.noise(38,3,.7); g2=n.noise(120,2,.6); big=n.noise(.35,5); mid=n.noise(3.2,6,.65)
    c=n.mix(n.ramp(big,(.35,0),(.68,1)),(.43,.335,.225),(.30,.225,.145)); c=n.mix(n.math('MULTIPLY',n.ramp(mid,(.40,1),(.60,0)),.35),c,(.23,.16,.092))
    c=n.mix(n.ramp(g1,(.60,0),(.66,.85)),c,(.70,.62,.50)); c=n.mix(n.ramp(g2,(.34,.8),(.42,0)),c,(.13,.09,.055))
    c=n.mix(n.ramp(n.ao(.6),(.3,.5),(.9,0)),c,(.15,.105,.065))
    nb=n.bump(mid,.35,.08); nb=n.bump(g1,.7,.03,nb); nb=n.bump(g2,.6,.012,nb); M['sand']=n.done(Base_Color=c,Roughness=.92,Normal=nb)
    n=N('pebble'); r=n('ObjectInfo').outputs['Random']; at=n('Attribute',attribute_name='tint').outputs[0]
    M['pebble']=n.done(Base_Color=n.mix(n.math('MULTIPLY',n.ramp(n.noise(5,6),(.4,0),(.65,1)),.5),at,(.20,.17,.13)),Roughness=.7,Normal=n.bump(n.noise(9,5),.4,.03))
    n=N('rock'); big=n.noise(.35,8,.65); c=n.mix(n.ramp(big,(.38,0),(.62,1)),(.17,.145,.105),(.34,.29,.21)); c=n.mix(n.ramp(n.noise(1.3,7,.7),(.50,0),(.60,.8)),c,(.17,.055,.05)); c=n.mix(n.ramp(n.noise(.9,6,co=n.map(n.co,(1,1,1),(9,3,1))),(.50,0),(.62,.8)),c,(.09,.11,.035))
    M['rock']=n.done(Base_Color=c,Roughness=.9,Normal=n.bump(n.noise(2.6,9,.7),.9,.35))
    n=N('grass'); at=n('Attribute',attribute_name='tint').outputs[0]
    M['grass']=n.done(Base_Color=at,Roughness=.45,Subsurface_Weight=0.); 
    n=N('fish'); z=n('SeparateXYZ'); n.set(z.inputs[0],n('Attribute',attribute_name='tint').outputs[0])
    c=n.ramp(z.outputs[2],(0.,(.80,.82,.78)),(.50,(.72,.74,.70)),(.60,(.75,.52,.08)),(.70,(.30,.34,.33)),(1.,(.05,.09,.10)))
    M['fish']=n.done(Base_Color=c,Metallic=.65,Roughness=.28)
    n=N('glass'); v=n.noise(3,5,.6); n.done(Base_Color=n.mix(n.ramp(v,(.35,0),(.7,1)),(.50,.80,.62),(.66,.84,.58)),Roughness=.10,Transmission_Weight=1.,IOR=1.18,Normal=n.bump(n.noise(7,4),.12,.03))
    lp=n('LightPath'); tr=n('BsdfTransparent'); tr.inputs[0].default_value=(.66,.85,.72,1); mx=n('MixShader'); n.set(mx.inputs[0],lp.outputs['Is Shadow Ray']); n.set(mx.inputs[1],n.b.outputs[0]); n.set(mx.inputs[2],tr.outputs[0]); n.t.links.new(mx.outputs[0],n.out.inputs[0]); M['glass']=n.m
    n=N('bubble'); n.b.inputs['Base Color'].default_value=(1,1,1,1); lw=n('LayerWeight'); lw.inputs[0].default_value=.55
    tr=n('BsdfTransparent'); gl=n('BsdfGlossy'); gl.inputs['Roughness'].default_value=.02; mx=n('MixShader'); em=n('Emission'); em.inputs[0].default_value=(.55,.80,.82,1); em.inputs[1].default_value=.85; ad=n('AddShader'); n.set(ad.inputs[0],gl.outputs[0]); n.set(ad.inputs[1],em.outputs[0])
    n.set(mx.inputs[0],n.ramp(lw.outputs[1],(.52,.04),(.90,.85))); n.set(mx.inputs[1],tr.outputs[0]); n.set(mx.inputs[2],ad.outputs[0]); n.t.links.new(mx.outputs[0],n.out.inputs[0]); M['bubble']=n.m
    n=N('sail'); w=n.noise(1,4,.6,vec=(.5,.5,.08)); M['sail']=n.done(Base_Color=n.mix(n.ramp(w,(.3,0),(.7,1)),(.62,.52,.37),(.36,.27,.17)),Roughness=.9)
    n=N('foam'); M['foam']=n.done(Base_Color=(.85,.95,.95),Roughness=.3)
    n=N('rope'); w=n('TexWave',bands_direction='DIAGONAL'); n.set(w.inputs[0],n.co); w.inputs['Scale'].default_value=9; M['rope']=n.done(Base_Color=n.mix(w.outputs[1],(.17,.11,.055),(.42,.30,.17)),Roughness=.9,Normal=n.bump(w.outputs[1],.8,.03))
    n=N('lead'); M['lead']=n.done(Base_Color=n.mix(n.noise(4,6),(.20,.21,.21),(.36,.36,.34)),Metallic=.6,Roughness=.6,Normal=n.bump(n.noise(3,5),.4,.05))
    return M

# ---------------------------------------------------------------- the computer
MOD=.65*2/223
def gear(M,n,z,x=0,y=0,mod=MOD,spokes=0,mat='gear',th=.010,phase=0.,tooth=1.35,parent=None,hub=None):
    r=n*mod/2; h=mod*1.0*tooth
    k=np.arange(n*2); a=k*np.pi/n+phase; rr=np.where(k%2==0,r+h*.55,r-h*.55)
    L=[np.c_[rr*np.cos(a),rr*np.sin(a)]]
    if spokes:
        r1=r*.86-h; r0=r*.24; w=r*.055
        for s in range(spokes):
            b0,b1=s*2*np.pi/spokes,(s+1)*2*np.pi/spokes
            o=np.linspace(b0+np.arcsin(w/r1),b1-np.arcsin(w/r1),28); i=np.linspace(b1-np.arcsin(w/r0),b0+np.arcsin(w/r0),12)
            L.append(np.r_[np.c_[r1*np.cos(o),r1*np.sin(o)],np.c_[r0*np.cos(i),r0*np.sin(i)]])
    g=plate(f'gear{n}',L,th/2,M[mat],min(.0028,mod*.2),parent=parent,loc=(x,y,z))
    q=hub or max(.022,r*.13)
    lathe('hub',[(0,th*.5+.03),(q*.55,th*.5+.03),(q*.62,th*.5+.024),(q*.62,th*.5+.012),(q,th*.5+.010),(q,-.02)],M['bronze'],28,parent=g)
    return g
def computer(M):
    W,H,Dp=1.98,3.34,.98; T=.095
    case=empty('case'); face=empty('face',parent=case,loc=(0,-Dp/2+.035,0),rot=(math.pi/2,0,0))
    for s in(-1,1):
        box('side',T,Dp,H,M['oak_z'],.02,parent=case,loc=(s*(W-T)/2,0,0)); box('cap',W-2*T,Dp-.004,T,M['oak_x'],.02,parent=case,loc=(0,0,s*(H-T)/2))
        box('lip',W+.10,Dp+.10,.075,M['oak_x'],.028,parent=case,loc=(0,0,s*(H/2+.037)))
    box('back',W-2*T,.04,H-2*T,M['oak_z'],.005,parent=case,loc=(0,Dp/2-.03,0))
    pw,ph=.895,1.572
    rect=[(-pw,-ph),(pw,-ph),(pw,ph),(-pw,ph)]
    plate('front',[rect,ring(.607,180)],.009,M['dial'],.004,parent=face,loc=(0,0,0))
    # raised ring round the opening and two rails where the plates meet
    plate('rim',[ring(.832,160),ring(.803,160)],.010,M['bronze'],.004,parent=face,loc=(0,0,.016))
    for s in(-1,1):
        box('rail',2*pw,.045,.022,M['bronze'],.006,parent=face,loc=(0,s*.875,.016))
        for x in(-.84,-.42,0,.42,.84): lathe('rivet',[(0,.030),(.012,.028),(.019,.020),(.021,.0)],M['bronze'],16,parent=face,loc=(x,s*.875,.024))
        for x in(-.845,.845):
            for y in(1.52,.94): lathe('nail',[(0,.022),(.016,.019),(.026,.010),(.029,0)],M['bronze'],16,parent=face,loc=(x,s*y,.010))
    # inner frame plate, dark, with pillars
    plate('frame',[[(-.84,-1.45),(.84,-1.45),(.84,1.45),(-.84,1.45)]],.012,M['dark'],.003,parent=face,loc=(0,0,-.52))
    for x,y in((-.72,.60),(.72,.60),(-.72,-.60),(.72,-.60)): lathe('pillar',[(.03,-.5),(.03,-.02)],M['bronze'],16,parent=face,loc=(x,y,0))
    G={}
    # the real train: b1 223, b2 64, c1 38, c2 48, d1 24, d2 127, l1 38, l2 53, m1 96 teeth
    rad=lambda n,m=MOD:n*m/2
    G['b1']=gear(M,223,-.10,spokes=4,parent=face,hub=.085,th=.016)
    G['b2']=gear(M,64,-.17,parent=face)
    ac=.62; cx,cy=[(rad(64)+rad(38))*f(ac) for f in(math.cos,math.sin)]
    G['c1']=gear(M,38,-.17,cx,cy,parent=face); G['c2']=gear(M,48,-.23,cx,cy,parent=face)
    ad=1.5; dx,dy=cx+(rad(48)+rad(24))*math.cos(ad),cy+(rad(48)+rad(24))*math.sin(ad)
    G['d1']=gear(M,24,-.23,dx,dy,parent=face); G['d2']=gear(M,127,-.31,dx,dy,spokes=5,parent=face)
    al=3.7; lx,ly=[(rad(64)+rad(38))*f(al) for f in(math.cos,math.sin)]
    G['l1']=gear(M,38,-.17,lx,ly,parent=face); G['l2']=gear(M,53,-.23,lx,ly,parent=face)
    am=4.0; mx,my=lx+(rad(53)+rad(96))*math.cos(am),ly+(rad(53)+rad(96))*math.sin(am)
    G['m1']=gear(M,96,-.23,mx,my,spokes=4,parent=face)
    for x,y in((0,0),(cx,cy),(dx,dy),(lx,ly),(mx,my)): lathe('arbor',[(.016,-.52),(.016,-.02)],M['bronze'],12,parent=face,loc=(x,y,0))
    # epicycles riding on b1 round a fixed centre wheel (the planets' gearing of the 2021 reconstruction, simplified)
    m2=.0088; G['fix']=gear(M,56,-.045,mod=m2,parent=face,mat='bronze',hub=.10,th=.016,spokes=0)
    G['ep']=[]
    for n,a in((40,.25),(30,.25+math.pi*.62),(48,.25+math.pi*1.25)):
        arm=empty('arm',parent=face); g=gear(M,n,-.045,(56+n)*m2/2,0,mod=m2,parent=arm,spokes=4 if n>32 else 0,th=.016,phase=math.pi/n if n%2 else 0)
        lathe('post',[(.022,.05),(.022,-.05)],M['bronze'],14,parent=arm,loc=((56+n)*m2/2,0,-.06)); G['ep'].append((arm,g,n,a))
    # pointers
    def pointer(L,w,z,mat,ball=None,bm='gold'):
        e=empty('ptr',parent=face,loc=(0,0,z)); t=L
        plate('hand',[[(-.10,-w*.7),(L*.55,-w*.45),(t-.05,-w*.22),(t,0),(t-.05,w*.22),(L*.55,w*.45),(-.10,w*.7)]],.005,M[mat],.0025,parent=e)
        if ball:
            r,at=ball; bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=40,ring_count=24); o=C.object; o.parent=e; o.location=(at,0,r*.55); o.data.materials.append(M[bm]); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
            if bm=='silver':     # the Moon ball: half black, half silver, as on the real one
                o.data.materials.append(M['black'])
                for p in o.data.polygons: p.material_index=1 if p.center.y>0 else 0
        return e
    G['date']=pointer(.775,.030,.030,'bronze'); G['sun']=pointer(.60,.040,.050,'gold',(.058,.43)); G['moon']=pointer(.66,.034,.072,'silver',(.072,.30),'silver')
    lathe('boss',[(0,.135),(.03,.133),(.05,.122),(.058,.105),(.058,.0)],M['gold'],40,parent=face)
    # hand crank on the right side
    ax=empty('crank',parent=case,loc=(W/2,-.05,0),rot=(0,math.pi/2,0)); G['crank']=ax
    lathe('axle',[(.0,.17),(.045,.17),(.045,-.1)],M['bronze'],20,parent=ax); lathe('esc',[(.045,.03),(.12,.026),(.125,.0)],M['bronze'],32,parent=ax)
    box('arm',.075,.40,.035,M['bronze'],.012,parent=ax,loc=(0,.16,.15)); lathe('knob',[(0,.36),(.05,.355),(.066,.31),(.05,.22),(.045,.17),(.06,.165),(.06,.15)],M['oak_z'],24,parent=ax,loc=(0,.32,0))
    # corner straps
    for sx in(-1,1):
        for sz in(-1,1):
            z=sz*(H/2-.20)
            box('strapf',.085,.012,.16,M['bronze'],.004,parent=case,loc=(sx*(W/2-.04),-Dp/2-.004,z))
            lathe('nail',[(0,.018),(.014,.015),(.021,.006),(.022,0)],M['bronze'],14,parent=case,loc=(sx*(W/2-.045),-Dp/2-.010,z),rot=(math.pi/2,0,0))
    # what is left of the wooden cover: one hinge leaf and a snapped board
    return case,G
def sweep(t):
    """How far the hidden drive has turned by t: steady while it falls, running down to a stop after it lands."""
    f=lambda t:.85*t if t<LAND else .85*LAND+.85*(1-math.exp(-1.05*(t-LAND)))/1.05
    return f(t)-f(4.5)+2.737
def setcomputer(case,G,t):
    s=sweep(t); b=-s
    r=lambda k,a:setattr(G[k],'rotation_euler',(0,0,a))
    r('b1',b); r('b2',b); c=-b*64/38; r('c1',c); r('c2',c); d=-c*48/24; r('d1',d); r('d2',d); r('l1',c); r('l2',c); r('m1',-c*53/96)
    for arm,g,n,a in G['ep']: arm.rotation_euler=(0,0,b+a); g.rotation_euler=(0,0,b*56/n)   # rolls round the fixed wheel
    r('date',.9+b); r('sun',5.55+b*1.0); r('moon',.35+b*2.6); G['crank'].rotation_euler=(-s*4.6+1.1,math.pi/2,0)
    # fall: terminal speed, rocking wide, then a corner digs in and it settles
    rx,ry,rz=math.radians(-10),math.radians(6.5),math.radians(-15)
    if t<LAND:
        u=LAND-t; z=REST.z+5.2*u; k=cam.ss(u,0,1.3)
        e=Euler((rx+k*(.15*math.sin(1.9*u+.4)+.02),ry+k*.19*math.sin(1.55*u),rz+k*.13*math.sin(1.1*u+.2)-k*.10))
        x=REST.x+k*.20*math.sin(1.55*u)
    else:
        # the low right corner strikes, the case rocks back over it, overshoots once and settles
        u=t-LAND; q=math.exp(-3.3*u)*math.sin(8.2*u); q2=math.exp(-4.2*u)*math.sin(10.5*u+.2)-math.sin(.2)*math.exp(-12*u); z=REST.z+.03*(1-math.exp(-9*u))+.045*abs(q)
        e=Euler((rx+q2*.055,ry-q*.125,rz+q*.035)); x=REST.x-.05*q
    case.location=(x,0,z); case.rotation_euler=e

# ---------------------------------------------------------------- the seabed
HIT=1.
def sandz(x,y):
    x=np.asarray(x,float); y=np.asarray(y,float)
    w=x*.35+.9*np.sin(y*.33+.5)+.5*np.sin(x*.21+y*.13); s=(y*1.0+w+.35*np.sin(x*1.1+y*.4)+.18*np.sin(x*2.3-y*.9))*2.9
    rip=(np.sin(s)+.28*np.sin(2*s+.9))*.062*(.65+.35*np.sin(x*.5+y*.27))
    big=.22*np.sin(x*.16+1)*np.sin(y*.12+.4)+.0035*np.clip(y-6,0,None)**1.45+.05*np.sin(x*.8+.3)*np.sin(y*.6)
    d=np.hypot((x-.1)/1.25,(y+.05)/.85); an=np.arctan2(y+.05,x-.1); mound=HIT*((.25+.07*np.sin(an*5+1)+.03*np.sin(an*9+2)-.07*np.sin(an)+.02*np.sin(x*9+y*7))*np.exp(-((d-1.10)/.26)**2)-.10*np.exp(-(d/.8)**4))
    rip=rip*(1-.75*HIT*np.exp(-(d/1.5)**4))
    return rip+big+mound
def seabed(M):
    # fine near the camera, coarse far away
    yy=np.concatenate([np.arange(-6.6,6,.034),6+np.cumsum(.034*1.022**np.arange(272))]); nx=700
    v=[];f=[]
    U=np.linspace(-1,1,nx)
    X=np.outer(np.clip((yy+7.4)*.62+1.2,0,None),U); X=X+np.sign(X)*(np.clip(np.abs(U)-.86,0,None)/.14)**3*500; Y=np.repeat(yy[:,None],nx,1); Z=sandz(np.clip(X,-90,90),np.clip(Y,None,120))
    v=np.c_[X.ravel(),Y.ravel(),Z.ravel()]; m=len(yy); i=np.arange((m-1)*nx).reshape(m-1,nx)[:,:-1].ravel()
    mesh('sand',v,np.c_[i,i+1,i+nx+1,i+nx],M['sand'])
    # shell grit, pebbles and broken shell, one mesh with a colour per stone
    base=D.meshes.new('ico'); import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=2,radius=1); b.to_mesh(base); b.free()
    bv=np.array([p.co for p in base.vertices]); bf=np.array([p.vertices for p in base.polygons]); V=[];F=[];Cc=[]
    tints=np.array([(.62,.52,.38),(.33,.27,.20),(.80,.74,.62),(.48,.30,.19),(.17,.15,.13),(.70,.62,.50)])
    for k in range(2600):
        y=-5.4+R.rand()**2.1*26; x=(R.rand()*2-1)*((y+7.4)*.55+.8); s=.010+.05*R.rand()**5+(.09*R.rand() if R.rand()<.02 else 0)
        if abs(x)<1.7 and abs(y)<.9: continue
        if -4.1<y<-1.3 and s>.03: s*=.4
        q=bv*(1+.25*np.sin(bv[:,[1,2,0]]*3+k))*np.array([1,.6+.5*R.rand(),.35+.35*R.rand()])*s; a=R.rand()*6.28; c_,s_=np.cos(a),np.sin(a)
        q=q@np.array([[c_,s_,0],[-s_,c_,0],[0,0,1]]); q=q+[x,y,float(sandz(x,y))+s*.12]; F.append(bf+len(V)*len(bv)); V.append(q); Cc.append(np.repeat([tints[R.randint(6)]*(.75+.5*R.rand())],len(bv),0))
    o=mesh('pebbles',np.concatenate(V),np.concatenate(F),M['pebble']); tint(o,np.concatenate(Cc))
def tint(o,c):
    a=o.data.attributes.new('tint','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())

def amphora(M,kind,mat,loc,rot,scale=1.):
    e=empty('amph',loc=loc,rot=rot); e.scale=(scale,)*3
    if kind=='rhodian':
        p=smoothprof([(.02,0),(.16,.03),(.19,.35),(.30,.75),(.85,1.7),(1.42,3.0),(1.62,4.3),(1.52,5.2),(1.05,5.75),(.60,6.1),(.50,6.8),(.49,7.8),(.53,8.05)],90); lip=[(.64,8.10),(.67,8.22),(.62,8.34),(.52,8.36),(.42,8.28),(.38,7.8),(.38,6.6),(.42,6.1)]
        h=[(.42,7.35),(.80,7.50),(1.12,7.62),(1.30,7.35),(1.33,6.7),(1.30,6.0),(1.22,5.2)]
    else:
        p=smoothprof([(.02,0),(.20,.05),(.26,.4),(.55,.9),(1.15,2.0),(1.50,3.4),(1.55,4.5),(1.25,5.4),(.72,6.0),(.62,6.6),(.64,7.3)],90); lip=[(.80,7.34),(.84,7.55),(.80,7.75),(.68,7.78),(.52,7.7),(.48,7.0),(.50,6.2)]
        h=[(.62,7.05),(1.05,7.2),(1.30,6.9),(1.36,6.2),(1.34,5.6),(1.22,5.1)]
    lathe('a',np.r_[p,lip],M[mat],72,parent=e)
    for s in(-1,1): tube('h',[(s*x,0,z) for x,z in h],([.21,.20,.19,.185,.18,.19,.25] if len(h)==7 else [.20,.19,.185,.18,.19,.24]),M[mat],5,parent=e)
    return e

def fishes(M,t,n,centre,spread,heading,seed,size=1.1):
    r=np.random.RandomState(seed); V=[];F=[];T=[]; ns=15; nr=10; off=0
    u=np.linspace(0,1,ns); hh=.17*np.sin(np.pi*np.clip(u*1.02,0,1)**.72)**.9*(1-.25*u)+.012; ww=hh*.42
    for k in range(n):
        p=r.randn(3)*spread+centre; p=p+np.array([math.cos(heading),math.sin(heading),0])*(t*1.3+(4.2*(1-math.exp(-1.6*max(0,t-LAND-.05-.1*(k%4)))) if seed==3 else 0)); yaw=heading+r.randn()*.16; s=size*(.75+.5*r.rand()); ph=r.rand()*6.28
        a=np.arange(nr)/nr*2*np.pi
        bend=(.055 if t<LAND+.1 or seed!=3 else .055+.04*math.exp(-.8*(t-LAND)))*np.sin(9*t+(9*(t-LAND) if t>LAND and seed==3 else 0)+ph-u*4.2)*u**1.5
        q=np.array([[(.5-ui)*1.0, bend[i]+ww[i]*np.cos(b),hh[i]*np.sin(b)] for i,ui in enumerate(u) for b in a]); c=np.array([[0,0,.5+.5*np.sin(b)] for ui in u for b in a])
        fc=[(i*nr+j,i*nr+(j+1)%nr,(i+1)*nr+(j+1)%nr,(i+1)*nr+j) for i in range(ns-1) for j in range(nr)]
        b=bend[-1]; m=len(q); fin=np.array([(-.44,b,0),(-.70,b*1.8,.17),(-.61,b*1.5,0),(-.70,b*1.8,-.17),(.18,0,.15),(-.02,0,.265),(-.22,0,.12),(-.05,0,-.15),(-.20,0,-.235),(-.26,0,-.10)])
        q=np.r_[q,fin]; c=np.r_[c,np.repeat([[0,0,.72]],len(fin),0)]; fc+=[(m,m+1,m+2),(m,m+2,m+3),(m+4,m+5,m+6),(m+7,m+8,m+9)]
        cy,sy=math.cos(yaw),math.sin(yaw); q=q*s@np.array([[cy,sy,0],[-sy,cy,0],[0,0,1]])+p
        V.append(q);T.append(c);F+=[tuple(i+off for i in g) for g in fc]; off+=len(q)
    o=mesh('fish',np.concatenate(V),F,M['fish']); tint(o,np.concatenate(T))
def meadow(M,t):
    """Neptune grass, the ribbon meadow that covers this seabed."""
    r=np.random.RandomState(5); V=[];T=[]; seg=9; cnt=0
    for k in range(1500):
        side=1 if r.rand()<.52 else -1; y=9+r.rand()**.8*48; x=side*(3.4+.30*(y-8)*r.rand()**.6+abs(r.randn())*(1+.13*y)) 
        if side>0: x+=1.2
        if math.sin(x*.55+1.3)+math.sin(y*.37+x*.2)<-.35: continue
        z=float(sandz(x,y))
        for j in range(8):
            L=3.0+3.8*r.rand(); a=r.rand()*6.28; lean=.12+.35*r.rand(); w=.050+.022*r.rand(); u=np.linspace(0,1,seg+1); ph=x*.35+y*.22
            sway=.42*math.sin(1.25*t-ph)+.35+(.55*math.exp(-1.6*max(0,t-LAND-.03*y))*math.sin(4.5*(t-LAND-.03*y))*math.exp(-y/26) if t>LAND+.03*y else 0)
            px=x+math.cos(a)*(.18+L*lean*u**1.8)+L*.42*sway*u**2; py=y+math.sin(a)*(.18+L*lean*u**1.8); pz=z-.1+L*u*(1-.22*u)
            wx,wy=-math.sin(a)*w,math.cos(a)*w; tp=np.clip((1-u)*6,0.15,1)
            V.append(np.stack([np.c_[px-wx*tp,py-wy*tp,pz],np.c_[px+wx*tp,py+wy*tp,pz]],1).reshape(-1,3))
            g=np.array([.050,.120,.022])*(.6+.9*r.rand()); br=np.array([.20,.13,.05]); q=np.clip(u*1.5-.75+.35*(r.rand()-.5),0,.8)[:,None]; c=g*(1-q)*(0.45+.75*u[:,None])+br*q; T.append(np.repeat(c,2,0)); cnt+=1
    b=np.arange(seg)*2; one=np.c_[b,b+1,b+3,b+2]; F=(one[None]+np.arange(cnt)[:,None,None]*(seg+1)*2).reshape(-1,4)
    o=mesh('grass',np.concatenate(V),F,M['grass']); tint(o,np.concatenate(T))
def rocks(M):
    import bmesh
    for k,(x,y,s,h) in enumerate([(-9.5,24,5.2,.62),(-15,33,8,.7),(12.5,27,5.8,.55),(19,40,11,.7),(-7.0,17.5,1.9,.55),(8.6,18,1.6,.6),(-27,50,13,.8),(3,58,9,.40)]):
        b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=6,radius=1)
        for v in b.verts:
            p=v.co.copy(); q=p*1.35+Vector((k*7.1,3,1)); d=1+.42*noise.fractal(q,1.,2.1,3)+.16*abs(noise.noise(q*3.1))-.10*abs(noise.noise(q*6.3)); v.co=Vector((p.x*d*s,p.y*d*s*.8,p.z*d*s*h))
        m=D.meshes.new('rock'); b.to_mesh(m); b.free(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); m.materials.append(M['rock']); link(D.objects.new('rock',m),loc=(x,y,float(sandz(x,y))+s*h*.1))

def ship(M,t):
    """The freighter going under: shell-built hull seen from below, lead patches, mast and yard, steering oar."""
    e=empty('ship',loc=(-11.3,100,45.1-1.6*t),rot=(math.radians(20),math.radians(22+1.1*t),math.radians(-18))); e.scale=(.345,)*3
    L,B,H=104,29,20; nu,nv=90,28; u=np.linspace(-1,1,nu); th=np.linspace(0,np.pi,nv); V=[]
    for a in u:
        w=B/2*(1-abs(a)**2.6)**.62; k=-H*(1-.92*abs(a)**4.2); sh=2.2+9.5*abs(a)**3
        for b in th: V.append((a*L/2*(1+.05*max(0,-math.cos(b)*0+math.sin(b)-0.)),-w*math.copysign(abs(math.cos(b))**.75,math.cos(b)),sh+(k-sh)*math.sin(b)**1.15))
    F=[(i*nv+j,(i+1)*nv+j,(i+1)*nv+j+1,i*nv+j+1) for i in range(nu-1) for j in range(nv-1)]
    mesh('hull',V,F,M['hull'],parent=e)
    for j in range(3,nv-3,3): tube('wale',[Vector(V[i*nv+j])*1.004 for i in range(2,nu-2,6)],.34,M['hull'],2,parent=e)
    tube('keel',[(-54,0,12),(-48,0,-6),(-36,0,-18.6),(0,0,-20.6),(34,0,-19),(47,0,-8),(54,0,13),(57,0,22)],.9,M['hull'],3,parent=e)
    tube('mast',[(3,0,-4),(4,0,20),(5,.5,34)],[1.25,1.0,.85],M['hull'],4,parent=e); tube('stump',[(5,.5,34),(12,3,40),(26,6,38)],[.8,.7,.45],M['hull'],4,parent=e)
    tube('yard',[(-14,-6,30),(4,0,31),(27,5,25)],[.35,.7,.3],M['hull'],3,parent=e)
    nu,nv=46,34; r=np.random.RandomState(6); V=[];F=[]                                   # the square sail, split and streaming upward as she sinks
    for a in range(nu):
        for b in range(nv):
            u,v=a/(nu-1),b/(nv-1); V.append((-13+39*u+2.5*math.sin(3*v+5*u)+3*v,-6+11*u+(5.2*math.sin(math.pi*u)*v+1.6*math.sin(7*u+4*v-1.5*t)*v),30.5-5*u*u+v*(17+7*math.sin(2.2*u+.6))*(1-.25*u)))
    for a in range(nu-1):
        for b in range(nv-1):
            u,v=a/(nu-1),b/(nv-1)
            if v>.70+.22*math.sin(17*u+1)*math.sin(5*u)+.10*math.sin(41*u): continue
            if abs(u-.60-.05*math.sin(6*v))<.022+.05*v and v>.18: continue
            i0=a*nv+b; F.append((i0,i0+nv,i0+nv+1,i0+1))
    mesh('sail',V,F,M['sail'],parent=e)
    for q in((-30,0,3),(-12,3,3),(16,-3,3),(32,2,3)): tube('stay',[q,(4,0,29)],.13,M['hull'],2,parent=e)
    # air bursting out of the hold, and planks knocked loose
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=2,radius=1); bv=np.array([v.co for v in b.verts]); bf=np.array([[v.index for v in p.verts] for p in b.faces]); b.free(); V=[];F=[]
    base=np.array(e.location)
    for k in range(1300):
        c=r.randint(3); h_=((r.rand()*46+t*9*(1+.2*c))%46); src=[(-6.5,0),(2.5,2),(10,-1)][c]; sp=.55+.10*h_; x=base[0]+src[0]+r.randn()*sp+1.5*math.sin(h_*.16+c); y=base[1]+src[1]+r.randn()*sp; z=base[2]-4+h_
        V.append(bv*.75*(.10+.34*r.rand()**2.5)*np.array([1.2,1.2,.75])+[x,y,z]); F.append(bf+k*len(bv))
    mesh('burst',np.concatenate(V),np.concatenate(F),M['foam'])
    for k in range(9): box('loose',.6+5*r.rand()**2,.5,.16,M['hull'],.03,loc=(base[0]+r.randn()*12,base[1]-10+r.randn()*8,base[2]-14-16*r.rand()+1.4*(LAND-t)),rot=tuple(r.rand(3)*6))
    tube('oar',[(-44,14.5,10),(-50,17,-14)],.55,M['hull'],3,parent=e); box('blade',5,.5,11,M['hull'],.1,parent=e,loc=(-51,17.3,-17),rot=(0,.2,0))

def bubbles(M,t,n=1500):
    """Air leaving the case: rises from where the box was when each bubble left it."""
    r=np.random.RandomState(11); import bmesh
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=3,radius=1); bv=np.array([v.co for v in b.verts]); bf=np.array([[v.index for v in p.verts] for p in b.faces]); b.free(); V=[];F=[]
    for k in range(n):
        q=r.rand(14); t0=-3.+q[0]*(LAND+4.2); age=t-t0
        if (t0>LAND and q[1]<.80) or age<0 or age>3.4: continue
        u=max(0,LAND-t0); s=(.008+.050*q[2]**3.2)*(1+.05*age); up=2.6+1.6*q[3]; a=q[4]*6.28; sp=.35+.30*age
        x=.1+.55*(q[5]*2-1)+sp*.55*math.cos(a+3.1*age)*q[6]; y=.1+(.35 if t0>LAND else .75)*(q[7]*2-1)+sp*.55*math.sin(a+2.7*age)*q[8]; z=REST.z+5.2*u+(1.5-3.2*q[12]**2 if t0<LAND else 1.3)+up*age
        if abs(x-.1)<.99 and abs(y)<.5: x=.1+math.copysign(1.0+.25*q[13],x-.1)
        V.append(bv*s*np.array([1.05+.25*q[9],1.05+.25*q[10],.70+.2*q[11]])+[x,y,z]); F.append(bf+(len(V)-1)*len(bv))
    if V: mesh('bubbles',np.concatenate(V),np.concatenate(F),M['bubble'])

def coinpose(t,k,x,y,z,tx,ty,a):
    tl=[3.2,4.75,3.6,5.05,4.35,3.0,4.55,5.4,3.9,4.9,3.4,4.2,5.7][k-1]; u=tl-t
    if u<=0: h=.05*math.exp(5*u)*abs(math.sin(16*u)); return dict(loc=(x,y,z+h),rot=(tx+h*3,ty+h*2,a))
    w=min(1,u/.25); g=5.3*u+k; return dict(loc=(x+.95*min(u,.9)+.10*math.sin(3.1*u+k)*w,min(y+.40*u,-2.4),z+3.0*u),rot=(tx+w*(g*(1 if k%2 else -1)),ty+w*.7*math.sin(4*u+k),a+u))
def cargo(M,t):
    amphora(M,'rhodian','clay2',(-3.5,5.2,.9),(math.radians(83),math.radians(38),math.radians(-46)))
    amphora(M,'rhodian','clay1',(4.25,8.6,-3.4),(math.radians(-9),math.radians(9),math.radians(14)))
    amphora(M,'rhodian','clay1',(9.5,16,1.0),(math.radians(84),0,math.radians(100)))
    amphora(M,'koan','clay2',(-6.4,11.5,.8),(math.radians(80),0,math.radians(20))); amphora(M,'koan','clay1',(-8.6,13.5,-.5),(math.radians(24),math.radians(14),0))
    amphora(M,'rhodian','clay2',(1.9,16.5,-1.0),(math.radians(-22),math.radians(18),0))
    # still falling
    for k,(x,y,z,a,b) in enumerate([(20.,74,24.,1.1,.75),(27.,95,20.,.6,-.9)]):
        amphora(M,'rhodian' if k%2 else 'koan','clay1' if k%2 else 'clay2',(x,y,z+4.3*(LAND+.45-t)),(a+.35*(t-4.5),b+.2*(t-4.5),.5*k))
    # luxury goods in the foreground: a cast glass bowl with ribs and the silver coins of Ephesus
    prof=np.array([(0,0),(.13,.004),(.23,.03),(.32,.10),(.375,.20),(.392,.285),(.385,.30),(.368,.29),(.350,.20),(.30,.115),(.21,.05),(.12,.026),(0,.024)]); p=smoothprof(prof,70)*.64; na=160
    v=[];a_=np.arange(na)/na*2*np.pi
    for i_,(r_,z_) in enumerate(p/.64):
        out=i_<34; rib=.018*np.clip(np.cos(a_*22),-.2,1)*np.clip((z_-.02)/.05,0,1)*np.clip((.235-z_)/.05,0,1) if out else 0*a_
        v+=list(np.c_[(r_+rib)*np.cos(a_),(r_+rib)*np.sin(a_),np.full(na,z_)]*.64)
    f_=[(i_*na+j_,i_*na+(j_+1)%na,(i_+1)*na+(j_+1)%na,(i_+1)*na+j_) for i_ in range(len(p)-1) for j_ in range(na)]
    bx,by=-.62,-4.36; mesh('bowl',v,f_,M['glass'],loc=(bx,by,float(sandz(bx,by))+.080),rot=(math.radians(30),math.radians(-20),.4))
    r=np.random.RandomState(4); put=[]; rr=.070
    while len(put)<13:
        x=.56+r.randn()*.21; y=-4.20+r.randn()*.24; lap=[q for q in put if math.hypot(q[0]-x,q[1]-y)<2.02*rr]
        if len(lap)>1 or any(math.hypot(q[0]-x,q[1]-y)<1.1*rr for q in lap): continue
        put.append((x,y)); k=len(put); a=(r.rand()-.5)*2.2; n=52; q=np.arange(n)/n*6.283; w=rr*(1+.05*np.sin(q*2+k)+.03*np.sin(q*5+k*2)+.012*np.sin(q*11+k)); gx=(float(sandz(x+.05,y))-float(sandz(x-.05,y)))/.1; gy=(float(sandz(x,y+.05))-float(sandz(x,y-.05)))/.1
        tx,ty=(gy+r.randn()*.06,-gx+r.randn()*.06); lift=.010
        if lap: L=lap[0]; dx,dy=x-L[0],y-L[1]; q_=math.hypot(dx,dy); ty+=.17*dx/q_; tx-=.17*dy/q_; lift=.026
        plate('coin',[np.c_[w*np.cos(q),w*np.sin(q)]],.0035,M['coin'],.0045,**coinpose(t,k,x,y,float(sandz(x,y))+lift,tx,ty,a))
    # ship's timbers with their lead sheathing
    for x,y,z,a,l in((-2.6,8.2,.6,.5,7),(4.6,14,.8,2.4,9),(-4.9,18,1.2,1.0,10)): box('plank',l,.9,.22,M['oak_x'],.03,loc=(x,y,z),rot=(.25,.13,a))
    tube('rope',[(1.7,2.6,.25),(1.0,2.2,.16),(.6,2.9,.2),(1.5,3.9,.22),(2.4,3.3,.2),(2.6,2.3,.18),(1.9,1.8,.2),(1.45,1.2,.25)],.075,M['rope'],4)

# ---------------------------------------------------------------- light, water, camera
def light(t):
    w=D.worlds.new('w'); C.scene.world=w; w.use_nodes=True; T=w.node_tree; T.nodes.clear(); nn=T.nodes.new; L=T.links.new
    g=nn('ShaderNodeNewGeometry'); d=nn('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; d.inputs[1].default_value=(0,0,-1); L(g.outputs['Incoming'],d.inputs[0])
    m=nn('ShaderNodeMapRange'); m.inputs[1].default_value=-1; m.inputs[2].default_value=1; L(d.outputs['Value'],m.inputs[0])
    r=nn('ShaderNodeValToRGB'); e=r.color_ramp.elements
    st=[(0,(.18,.15,.10)),(.44,(.10,.15,.14)),(.52,(.12,.25,.30)),(.72,(.24,.44,.50)),(.86,(.62,.90,.95)),(.90,(2.6,3.0,2.8)),(1.,(3.4,3.7,3.3))]   # sand below, blue-green haze, the bright round window of sky overhead
    while len(e)<len(st): e.new(.5)
    for q,(p,c) in zip(e,st): q.position=p; q.color=(*c,1)
    L(m.outputs[0],r.inputs[0]); b=nn('ShaderNodeBackground'); b.inputs[1].default_value=.33; L(r.outputs[0],b.inputs[0]); o=nn('ShaderNodeOutputWorld'); L(b.outputs[0],o.inputs[0])
    w.cycles.sampling_method='NONE'
    s=D.lights.new('sun','SUN'); s.energy=84; s.color=(1.,.90,.70); s.angle=math.radians(.12); so=link(D.objects.new('sun',s)); so.rotation_euler=(-SUN).to_track_quat('-Z','Y').to_euler()
    # the sea surface as a slide in a projector: caustics fall on everything, shadows and all
    n=D.materials.new('gobo'); n.use_nodes=True; T=n.node_tree; T.nodes.clear(); nn=T.nodes.new; L=T.links.new
    co=nn('ShaderNodeTexCoord'); mp=nn('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/CAUS,)*3; L(co.outputs['Object'],mp.inputs[0])
    im=nn('ShaderNodeTexImage'); im.image=img(WORK+'/gobo.exr'); L(mp.outputs[0],im.inputs[0]); tr=nn('ShaderNodeBsdfTransparent'); L(im.outputs[0],tr.inputs[0]); o=nn('ShaderNodeOutputMaterial'); L(tr.outputs[0],o.inputs[0])
    p=mesh('gobo',[(-3000,-3000,0),(3000,-3000,0),(3000,3000,0),(-3000,3000,0)],[(0,1,2,3)],n,loc=(GOX,GOY,GOZ))
    for a in('visible_camera','visible_glossy','visible_diffuse','visible_transmission','visible_volume_scatter'): setattr(p,a,False)
CAUS=6.0; GOX=GOY=0.; GOZ=60.
def camera(t):
    c=D.cameras.new('cam'); o=link(D.objects.new('cam',c)); C.scene.camera=o
    c.sensor_fit='VERTICAL'; c.angle_y=math.radians(62); c.clip_end=1000; c.dof.use_dof=True; c.dof.aperture_fstop=1.05; o.rotation_mode='QUATERNION'
    return o
def aim(o,t):
    p,y,pi,r,d=cam.camera(t); R_,U,F=cam.basis(y,pi,r); o.location=p; o.rotation_quaternion=Matrix(((R_[0],U[0],-F[0]),(R_[1],U[1],-F[1]),(R_[2],U[2],-F[2]))).to_quaternion(); o.data.dof.focus_distance=d-.40
def build(t,shutter=.5/24):
    global HIT; R.seed(7)
    HIT=0. if t<LAND else 1-math.exp(-22*(t-LAND))
    clear(); M=materials(); case,G=computer(M); seabed(M); rocks(M); meadow(M,t); ship(M,t); cargo(M,t); bubbles(M,t)
    fishes(M,t,46,np.array([-4.4,17,5.6]),np.array([1.7,3.,.9]),math.radians(200),3,1.35); fishes(M,t,70,np.array([15,48,12]),np.array([6,5,2.2]),math.radians(-12),8,1.7)
    light(t); o=camera(t); aovs(TB)
    mv=[case,G['crank'],o]+[G[k] for k in('b1','b2','c1','c2','d1','d2','l1','l2','m1','date','sun','moon')]+[x for a in G['ep'] for x in a[:2]]
    def pose(tt):
        if t>=LAND and tt<LAND: tt=t             # no blur back through the hit
        setcomputer(case,G,tt); aim(o,tt)
    key_shutter(pose,mv,t,shutter,lens=o)
