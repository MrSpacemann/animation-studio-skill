#!/usr/bin/env python3
"""Renders a filmed-look film (Blender's Cycles from Python): preview, stills, finals in short batches, checks, MP4.

  python3 styles/filmed/kit/render3d.py <film> --stills 0.5,4.5          full-size stills for the look stop
  python3 styles/filmed/kit/render3d.py <film> --preview                 EVERY frame, small and grainy, plus contact sheets
  python3 styles/filmed/kit/render3d.py <film> --final --minutes 9       the next frames, for at most about 9 minutes; run it again until "left 0"
  python3 styles/filmed/kit/render3d.py <film> --check                   missing frames, wrong sizes, frames that jump
  python3 styles/filmed/kit/render3d.py <film> --encode out.mp4 [--audio mix.wav]    the MP4 and a 720-wide phone copy

<film> is a folder with film.py: FPS, FRAMES, setup(work), frame(t,w,h,spp,work,threads). See styles/filmed/demo/.
A frame that is finished is saved at once and never rendered again, so a stopped run loses minutes, not hours.
After a change to the scene, delete the frames it touches (or use another --out): old frames are not re-checked."""
import argparse, os, shutil, subprocess, sys, tempfile, time
from pathlib import Path
HERE=Path(__file__).resolve().parent
A=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter); add=A.add_argument
add('film'); add('--stills'); add('--preview',action='store_true'); add('--final',action='store_true'); add('--check',action='store_true'); add('--encode'); add('--audio')
add('--frames',help='only these: 90:112 or 0,14,98'); add('--every',type=int,default=1); add('--minutes',type=float,default=9.); add('--jobs',type=int); add('--w',type=int); add('--ratio',default='9:16'); add('--spp',type=int); add('--out'); add('--_worker',help=argparse.SUPPRESS)
a=A.parse_args(); film=Path(a.film).resolve(); sys.path[:0]=[str(film),str(HERE)]
rw,rh=map(int,a.ratio.split(':')); even=lambda x:int(round(x/2))*2

def info():
    """FPS and FRAMES read from film.py's text, so checks and encodes need no Blender."""
    import re; s=(film/'film.py').read_text(); return tuple(int(re.search(rf'\b{k}\s*=\s*(\d+)',s).group(1)) for k in('FPS','FRAMES'))
FPS,N=info()
def pick():
    if not a.frames: f=range(N)
    elif ':' in a.frames: f=range(*map(int,a.frames.split(':')))
    else: f=map(int,a.frames.split(','))
    return [x for x in f if 0<=x<N][::a.every]
def sheet(folder,frames,out,cols=9,w=216):
    from PIL import Image, ImageDraw
    h=w*rh//rw; c=Image.new('RGB',(w*cols,(h+20)*(-(-len(frames)//cols))),(20,20,20)); d=ImageDraw.Draw(c)
    for i,f in enumerate(frames): x,y=w*(i%cols),(h+20)*(i//cols); c.paste(Image.open(folder/f'{f:04d}.png').convert('RGB').resize((w,h),Image.LANCZOS),(x,y+20)); d.text((x+4,y+4),f'{f/FPS:.2f} s',fill=(255,255,255))
    c.save(out,quality=90); print(out)

def worker():
    out,w,spp,threads,minutes,fr=a._worker.split('|'); w,spp,threads,minutes=int(w),int(spp),int(threads),float(minutes); out=Path(out); end=time.time()+minutes*60; last=0.
    import film as F
    with tempfile.TemporaryDirectory(prefix='filmed-') as work:
        F.setup(work)
        for f in map(int,fr.split(',')):
            if (out/f'{f:04d}.png').exists(): continue
            if last and time.time()+last*1.15>end: break           # would not finish in time
            t0=time.time(); F.frame(f/FPS,w,even(w*rh/rw),spp,work,threads)
            for src,dst in(('clean.png',out/'clean'/f'{f:04d}.png'),('frame.png',out/f'{f:04d}.png')):
                if os.path.exists(f'{work}/{src}'): tmp=f'{dst}.part'; shutil.copy(f'{work}/{src}',tmp); os.replace(tmp,dst)     # never a half-written frame
            last=time.time()-t0; print(f'FRAME {f} {last:.0f}s',flush=True)
def render(out,frames,w,spp,jobs,minutes):
    out.mkdir(parents=True,exist_ok=True); (out/'clean').mkdir(exist_ok=True); cpu=os.cpu_count() or 4
    todo=[f for f in frames if not (out/f'{f:04d}.png').exists()]; jobs=max(1,min(jobs,len(todo))); t0=time.time(); ps=[]
    if todo: print(f'{len(todo)} of {len(frames)} frames to render at {w}x{even(w*rh/rw)}, {spp} samples, {jobs} at a time',flush=True)
    for j in range(jobs if todo else 0):
        log=open(out/f'worker{j}.log','w'); th=0 if jobs<=2 else max(1,-(-cpu//jobs))
        ps.append((subprocess.Popen([sys.executable,__file__,str(film),'--ratio',a.ratio,'--_worker','|'.join(map(str,(out,w,spp,th,minutes,','.join(map(str,todo[j::jobs])))))],stdout=log,stderr=subprocess.STDOUT),log))
    bad=[log.name for p,log in ps if p.wait()]
    left=[f for f in frames if not (out/f'{f:04d}.png').exists()]; did=len(todo)-len(left)
    if did: s=(time.time()-t0)/did; print(f'{did} frames in {(time.time()-t0)/60:.1f} min, {s:.0f} s a frame; left {len(left)}'+(f' (about {len(left)*s/60:.0f} min)' if left else ''))
    else: print(f'left {len(left)}')
    if bad: sys.exit('a worker failed, see '+', '.join(bad))
    return left

def check(folder,frames,w):
    import numpy as np; from PIL import Image
    miss=[f for f in frames if not (folder/f'{f:04d}.png').exists()]; have=[f for f in frames if f not in set(miss)]; P=[];bad=[]
    for f in have:
        im=Image.open(folder/f'{f:04d}.png'); P.append(np.asarray(im.convert('RGB').resize((90,90*rh//rw))).astype(float))
        if w and im.size!=(w,even(w*rh/rw)): bad.append(f)
    far=lambda i,j:abs(P[i]-P[j]).mean(); run=lambda i,j:0<=i and j<len(P) and have[j]-have[i]==j-i; jump=[]
    for i in range(1,len(P)):
        if run(i-1,i+1) and min(far(i-1,i),far(i,i+1))>1.7*max(far(i-1,i+1),.4): jump.append(have[i])                       # one odd frame
        elif run(i-2,i+1) and far(i-1,i)>1.7*max(far(i-2,i-1),far(i,i+1),.4): jump.append(have[i])                          # a cut nobody asked for
    dark=[f for f,p in zip(have,P) if p.mean()<4]
    print(f'frames {len(have)}/{len(frames)}; missing {miss[:12] or "none"}; wrong size {bad[:12] or "none"}; black {dark[:12] or "none"}; jumps {[f"{f} ({f/FPS:.2f} s)" for f in jump[:12]] or "none"}')
    return not(miss or bad or dark)

if a._worker: worker()
elif a.stills:
    out=Path(a.out or film/'stills'); fr=sorted({min(N-1,round(float(t)*FPS)) for t in a.stills.split(',')}); render(out,fr,a.w or 1080,a.spp or 48,a.jobs or 1,1e6); print(*[out/f'{f:04d}.png' for f in fr],sep='\n')
elif a.preview:
    out=Path(a.out or film/'preview'); fr=pick(); left=render(out,fr,a.w or 306,a.spp or 8,a.jobs or min(3,os.cpu_count() or 1),a.minutes)
    if not left:
        sheet(out,fr[::max(1,len(fr)//27)],out/'film.jpg'); check(out,fr,None)
        if len(fr)==N: subprocess.run(['ffmpeg','-v','error','-y','-framerate',str(FPS),'-i',str(out/'%04d.png'),'-c:v','libx264','-crf','20','-pix_fmt','yuv420p',str(out/'preview.mp4')],check=True); print(out/'preview.mp4')
elif a.final:
    render(Path(a.out or film/'final'),pick(),a.w or 1080,a.spp or 16,a.jobs or 2,a.minutes)
elif a.check:
    sys.exit(0 if check(Path(a.out or film/'final'),pick(),a.w or 1080) else 1)
elif a.encode:
    src=Path(a.out or film/'final')
    if not check(src,range(N),None): sys.exit('not every frame is there and sound: nothing encoded')
    snd=['-i',a.audio] if a.audio else []; ac=['-c:a','aac','-b:a','256k','-shortest'] if a.audio else []; tag=['-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart']
    subprocess.run(['ffmpeg','-v','error','-y','-framerate',str(FPS),'-i',str(src/'%04d.png'),*snd,'-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','slow','-crf','13',*tag,*ac,a.encode],check=True)
    ph=str(Path(a.encode).with_suffix(''))+'-phone.mp4'; subprocess.run(['ffmpeg','-v','error','-y','-i',a.encode,'-vf','scale=720:-2','-c:v','libx264','-preset','slow','-crf','21','-maxrate','11M','-bufsize','16M',*tag,*(['-c:a','copy'] if a.audio else []),ph],check=True); print(a.encode,ph,sep='\n')
else: A.print_help()
