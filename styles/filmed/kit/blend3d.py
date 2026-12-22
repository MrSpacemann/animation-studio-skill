"""Blender (Cycles) helpers for the filmed look: shapes from numbers, a short way to write materials, per-sample haze,
motion blur for rigid parts, render settings. Everything is a function of t; nothing is loaded from a 3D library."""
import bpy, math, numpy as np
from mathutils import Vector, Matrix, Euler, noise
D,C=bpy.data,bpy.context

# ---------------------------------------------------------------- helpers
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def link(o,parent=None,loc=None,rot=None):
    C.scene.collection.objects.link(o)
    if parent: o.parent=parent
    if loc is not None: o.location=loc
    if rot is not None: o.rotation_euler=rot
    return o
def mesh(name,v,f,mat=None,smooth=True,**k):
    m=D.meshes.new(name); m.from_pydata([tuple(p) for p in v],[],[tuple(q) for q in f]); m.update()
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    if mat: m.materials.append(mat)
    return link(D.objects.new(name,m),**k)
def bevel(o,w,seg=2):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.harden_normals=False; return o
def box(name,sx,sy,sz,mat,bev=.015,**k):
    v=[(x*sx/2,y*sy/2,z*sz/2) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return bevel(mesh(name,v,f,mat,smooth=False,**k),bev)
def plate(name,loops,depth,mat,bev=.003,**k):
    """Flat metal cut to outline: first loop outside, others holes. Lies in xy, front face at +depth."""
    c=D.curves.new(name,'CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=depth; c.bevel_depth=bev; c.bevel_resolution=1
    for L in loops:
        s=c.splines.new('POLY'); s.points.add(len(L)-1); s.use_cyclic_u=True
        s.points.foreach_set('co',np.c_[np.array(L),np.zeros(len(L)),np.ones(len(L))].ravel())
    c.materials.append(mat); return link(D.objects.new(name,c),**k)
def ring(r,n=96,cx=0,cy=0): a=np.arange(n)/n*2*np.pi; return np.c_[cx+r*np.cos(a),cy+r*np.sin(a)]
def lathe(name,prof,mat,n=64,**k):
    p=np.array(prof); a=np.arange(n)/n*2*np.pi; m=len(p)
    v=[(r*np.cos(t),r*np.sin(t),z) for r,z in p for t in a]
    f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]
    return mesh(name,v,f,mat,**k)
def smoothprof(pts,n=60):
    from scipy.interpolate import PchipInterpolator, splprep, splev
    pts=np.array(pts,float); tck,_=splprep(pts.T,s=0,k=3); return np.array(splev(np.linspace(0,1,n),tck)).T
def tube(name,pts,r,mat,res=6,**k):
    c=D.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=res; c.use_fill_caps=True
    s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=min(4,len(pts))
    rr=r if hasattr(r,'__len__') else [r]*len(pts)
    for q,p,w in zip(s.points,pts,rr): q.co=(*p,1); q.radius=w
    c.materials.append(mat); return link(D.objects.new(name,c),**k)
def empty(name,**k): return link(D.objects.new(name,None),**k)

# ---------------------------------------------------------------- materials
class N:
    """Small node-graph writer."""
    def __init__(s,name):
        s.m=D.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear()
        s.out=s.t.nodes.new('ShaderNodeOutputMaterial'); s.b=s('BsdfPrincipled'); s.t.links.new(s.b.outputs[0],s.out.inputs[0])
        s.co=s('TexCoord').outputs['Object']
    def __call__(s,kind,**k):
        n=s.t.nodes.new('ShaderNode'+kind)
        for a,v in k.items(): setattr(n,a,v)
        return n
    def set(s,inp,v):
        if hasattr(v,'links') or isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,inp)
        else: inp.default_value=v
    def noise(s,scale,detail=5,rough=.55,co=None,dist=0,vec=None):
        n=s('TexNoise'); c=co or s.co
        if vec: c=s.map(c,vec)
        s.set(n.inputs['Vector'],c); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail
        n.inputs['Roughness'].default_value=rough; n.inputs['Distortion'].default_value=dist; return n.outputs[0]
    def map(s,c,scale,loc=(0,0,0),rot=(0,0,0)):
        n=s('Mapping'); s.set(n.inputs[0],c); n.inputs['Scale'].default_value=scale; n.inputs['Location'].default_value=loc; n.inputs['Rotation'].default_value=rot; return n.outputs[0]
    def ramp(s,f,*stops):
        n=s('ValToRGB'); e=n.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for q,(p,c) in zip(e,stops): q.position=p; q.color=(*c,1) if hasattr(c,'__len__') else (c,c,c,1)
        s.set(n.inputs[0],f); return n.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        n=s('Mix',data_type='RGBA',blend_type=mode); s.set(n.inputs[0],f)
        for i,v in((6,a),(7,b)): s.set(n.inputs[i],(*v,1) if isinstance(v,tuple) and len(v)==3 else v)
        return n.outputs[2]
    def math(s,op,a,b=0.):
        n=s('Math',operation=op); s.set(n.inputs[0],a); s.set(n.inputs[1],b); return n.outputs[0]
    def bump(s,h,strength=.4,dist=.02,prev=None):
        n=s('Bump'); s.set(n.inputs['Height'],h); n.inputs['Strength'].default_value=strength; n.inputs['Distance'].default_value=dist
        if prev: s.set(n.inputs['Normal'],prev)
        return n.outputs[0]
    def ao(s,d,samples=4):
        n=s('AmbientOcclusion',samples=samples); n.inputs['Distance'].default_value=d; return n.outputs['AO']
    def done(s,**k):
        for a,v in k.items(): s.set(s.b.inputs[a.replace('_',' ')],(*v,1) if isinstance(v,tuple) and len(v)==3 else v)
        return s.m
def img(path,cs='Non-Color'):
    i=D.images.load(path,check_existing=True); i.colorspace_settings.name=cs; return i


# ---------------------------------------------------------------- haze, shutter, settings
NODES=[3.,6.,12.,25.,50.,100.,230.]      # distances (scene units) at which the haze is stored; the last one is "fully haze"
def aovs(TB,skip=('gobo',)):
    """Per-sample haze: each pixel stores how much of it lies at each distance (h1, h2, h3) and how much light survives the
    trip (tr, from the extinction TB per unit). Haze added from one depth value a pixel leaves jagged fringes on every
    soft edge; this does not. Call it last, when every material exists."""
    v=C.scene.view_layers[0]
    for nm,ty in(('h1','COLOR'),('h2','COLOR'),('h3','VALUE'),('tr','COLOR')): a=v.aovs.add(); a.name=nm; a.type=ty
    for m in D.materials:
        if m.name in skip or not m.use_nodes: continue
        T=m.node_tree; L=T.links.new; nn=T.nodes.new; cd=nn('ShaderNodeCameraData').outputs['View Distance']
        def op(o,a,b):
            n=nn('ShaderNodeMath'); n.operation=o
            for i,x in enumerate((a,b)):
                if isinstance(x,(int,float)): n.inputs[i].default_value=x
                else: L(x,n.inputs[i])
            return n.outputs[0]
        def ramp(x0,x1):
            n=nn('ShaderNodeMapRange'); n.clamp=True; n.inputs[1].default_value=x0; n.inputs[2].default_value=x1; L(cd,n.inputs[0]); return n.outputs[0]
        up=[ramp(a,b) for a,b in zip([0.]+NODES[:-1],NODES)]; hat=[op('SUBTRACT',up[i],up[i+1]) if i<6 else up[6] for i in range(7)]
        def out(nm,xs):
            o=nn('ShaderNodeOutputAOV'); o.aov_name=nm
            if len(xs)==1: L(xs[0],o.inputs[1])
            else:
                c=nn('ShaderNodeCombineColor'); [L(x,c.inputs[i]) for i,x in enumerate(xs)]; L(c.outputs[0],o.inputs[0])
        out('h1',hat[:3]); out('h2',hat[3:6]); out('h3',hat[6:]); fd=op('SUBTRACT',1.,ramp(120.,225.)); out('tr',[op('MULTIPLY',op('EXPONENT',op('MULTIPLY',cd,-b),0),fd) for b in TB])
def key_shutter(pose,movers,t,shutter=.5/24,lens=None):
    """Motion blur: pose(t) is called at both ends of the open shutter and every rigid mover is keyed there. Render frame 1."""
    s=C.scene
    for f,tt in((0,t-shutter),(1,t),(2,t+shutter)):
        pose(tt)
        for x in movers: x.keyframe_insert('location',frame=f); x.keyframe_insert('rotation_quaternion' if x.rotation_mode=='QUATERNION' else 'rotation_euler',frame=f)
        if lens: lens.data.dof.keyframe_insert('focus_distance',frame=f)
    s.frame_set(1); s.render.use_motion_blur=shutter>0; s.render.motion_blur_shutter=1.; s.render.motion_blur_position='CENTER'

def settings(w,h,spp,out):
    s=C.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.05
    s.cycles.use_denoising=True; s.cycles.max_bounces=6; s.cycles.diffuse_bounces=2; s.cycles.glossy_bounces=4; s.cycles.transmission_bounces=4; s.cycles.transparent_max_bounces=12
    s.cycles.sample_clamp_indirect=4; s.cycles.sample_clamp_direct=30; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False; s.cycles.blur_glossy=.6
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=True; s.render.use_persistent_data=True
    s.view_settings.view_transform='Raw'; v=s.view_layers[0]; v.use_pass_position=True; v.use_pass_z=True
    s.render.image_settings.media_type='MULTI_LAYER_IMAGE'; s.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; s.render.image_settings.color_depth='16'; s.render.image_settings.exr_codec='ZIP'; s.render.filepath=out
