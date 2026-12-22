"""The demo as render3d.py sees it: how long it is, and how to make the picture at t."""
import os, numpy as np, OpenEXR
import bpy, scene, textures, water
FPS=24; FRAMES=154

def setup(work):
    """Once per process: textures, painted in code."""
    scene.WORK=water.WORK=work; textures.write(work)

def frame(t,w,h,spp,work,threads=0):
    """Writes work/clean.png (no words) and work/frame.png."""
    H=textures.caustics(t); g=np.repeat((np.clip(H,0,9)/9.)[...,None],3,2).astype(np.float32)
    OpenEXR.File({'type':OpenEXR.scanlineimage},{'RGB':OpenEXR.Channel(np.ascontiguousarray(g))}).write(work+'/gobo.exr'); np.save(work+'/gobo.npy',H.astype(np.float32))
    scene.build(t); scene.settings(w,h,spp,work+'/f.exr')
    if threads: r=bpy.context.scene.render; r.threads_mode='FIXED'; r.threads=threads
    bpy.ops.render.render(write_still=True); water.compose(work+'/f.exr',t,work+'/frame.png'); os.replace(work+'/frame_clean.png',work+'/clean.png')
