# Paints every texture the scene uses. Nothing here is a photo: the caustics are traced light, the dial is drawn from the real inscriptions.
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
import os
# any sans font with Greek capitals
B=next(p for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','/System/Library/Fonts/Supplemental/Arial Unicode.ttf','/System/Library/Fonts/Helvetica.ttc') if os.path.exists(p))

def caustics(t, n=768, tile=1.0, seed=3, depth=0.09, amp=0.0032, grid=3):
    """Light refracted through a rolling sea, landing on a flat floor: photons bent by the slope, counted where they land."""
    r=np.random.RandomState(seed); m=n*grid
    u=(np.arange(m)+.5)/m; X,Y=np.meshgrid(u,u)
    gx=np.zeros_like(X); gy=np.zeros_like(X)
    for i in range(44):
        kx,ky=r.randint(-9,10),r.randint(-9,10)
        k=np.hypot(kx,ky)
        if k<1.5: continue
        a=amp*.95/k**1.0; w=1.15*np.sqrt(k); ph=r.rand()*6.283
        c=np.cos(2*np.pi*(kx*X+ky*Y)-w*t+ph)*a*2*np.pi
        gx+=kx*c; gy+=ky*c
    x=(X-depth*gx*2.2)%1; y=(Y-depth*gy*2.2)%1
    H,_,_=np.histogram2d(y.ravel(),x.ravel(),bins=n,range=[[0,1],[0,1]])
    H=gaussian_filter(np.minimum(H,40),1.3,mode='wrap')*.68+gaussian_filter(H,6,mode='wrap')*.32; H=np.clip(H-.42,.10,None)**1.15; H/=H.mean()
    return H

def dial(px=2048, W=1.80, Hh=3.16):
    """Front face, height map (white=metal surface, dark=cut away). x right, y up, centre = dial centre."""
    S=px/W; w,h=px,int(Hh*S)
    im=Image.new('L',(w,h),255); d=ImageDraw.Draw(im); cx,cy=w/2,h/2
    circ=lambda r,wd,f=0:d.ellipse([cx-r*S,cy-r*S,cx+r*S,cy+r*S],outline=f,width=wd)
    for r,wd in((.612,5),(.640,3),(.700,7),(.706,7),(.735,3),(.798,6)): circ(r,wd)
    def tick(a,r0,r1,wd):
        c,s=np.cos(a),np.sin(a); d.line([cx+c*r0*S,cy-s*r0*S,cx+c*r1*S,cy-s*r1*S],fill=0,width=wd)
    for i in range(365):
        a=np.pi/2-i/365*2*np.pi
        tick(a,.612,.640 if i%5 else .648,3); tick(a,.706,.735 if i%5 else .742,3)
    zod='ΚΡΙΟΣ ΤΑΥΡΟΣ ΔΙΔΥΜΟΙ ΚΑΡΚΙΝΟΣ ΛΕΩΝ ΠΑΡΘΕΝΟΣ ΧΗΛΑΙ ΣΚΟΡΠΙΟΣ ΤΟΞΟΤΗΣ ΑΙΓΟΚΕΡΩΣ ΥΔΡΟΧΟΟΣ ΙΧΘΥΕΣ'.split()
    mon='ΘΩΘ ΦΑΩΦΙ ΑΘΥΡ ΧΟΙΑΚ ΤΥΒΙ ΜΕΧΕΙΡ ΦΑΜΕΝΩΘ ΦΑΡΜΟΥΘΙ ΠΑΧΩΝ ΠΑΥΝΙ ΕΠΕΙΦΙ ΜΕΣΟΡΗ'.split()
    def arc(words,r,size,off,gap):
        f=ImageFont.truetype(B,int(size*S))
        for i,wd in enumerate(words):
            a0=np.pi/2-(i+.5+off)/12*2*np.pi
            for j,ch in enumerate(wd):
                a=a0-(j-(len(wd)-1)/2)*gap
                g=Image.new('L',(int(size*S*2),)*2,0); gd=ImageDraw.Draw(g)
                gd.text((size*S,size*S),ch,font=f,fill=255,anchor='mm')
                g=g.rotate(np.degrees(a)-90,resample=Image.BICUBIC)
                im.paste(0,(int(cx+np.cos(a)*r*S-size*S),int(cy-np.sin(a)*r*S-size*S)),g)
            tick(np.pi/2-(i+off)/12*2*np.pi,r-.028,r+.032,5)
    arc(zod,.671,.040,0,.048); arc(mon,.767,.044,.37,.046)
    # parapegma: the star calendar cut into the plates above and below the dial (words known from the real plates)
    L=['ΚΡΙΟΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ','ΙΣΗΜΕΡΙΑ ΕΑΡΙΝΗ','ΥΑΔΕΣ ΔΥΝΟΥΣΙΝ ΕΣΠΕΡΙΑΙ','ΤΑΥΡΟΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ','ΛΥΡΑ ΕΠΙΤΕΛΛΕΙ ΕΣΠΕΡΙΑ','ΠΛΕΙΑΣ ΕΠΙΤΕΛΛΕΙ ΕΩΙΑ','ΔΙΔΥΜΟΙ ΑΡΧΟΝΤΑΙ ΕΠΙΤΕΛΛΕΙΝ','ΑΕΤΟΣ ΕΠΙΤΕΛΛΕΙ ΕΣΠΕΡΙΟΣ']
    M=['ΧΗΛΑΙ ΑΡΧΟΝΤΑΙ ΕΠΙΤΕΛΛΕΙΝ','ΙΣΗΜΕΡΙΑ ΦΘΙΝΟΠΩΡΙΝΗ','ΣΚΟΡΠΙΟΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ','ΠΛΕΙΑΣ ΔΥΝΕΙ ΕΩΙΑ','ΤΟΞΟΤΗΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ','ΑΙΓΟΚΕΡΩΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ','ΤΡΟΠΑΙ ΧΕΙΜΕΡΙΝΑΙ','ΑΕΤΟΣ ΔΥΝΕΙ ΕΣΠΕΡΙΟΣ']
    f=ImageFont.truetype(B,int(.052*S))
    for lines,y0 in((L,1.50),(M,-.93)):
        for i,l in enumerate(lines):
            y=cy-(y0-i*.072)*S; x=cx-.80*S
            f0=ImageFont.truetype(B,int(.05*S)); d.text((x,y),'ΑΒΓΔΕΖΗΘ'[i],font=f0,fill=0)
            x+=.10*S
            for ch in l:                       # hand-cut letters: uneven spacing and height
                q=((i*31+ord(ch)*17+int(x))%7-3)*.0006*S
                d.text((x,y+q),ch,font=f,fill=0); x+=f.getlength(ch)*1.16
    for y in(.875,-.875): d.line([0,cy-y*S,w,cy-y*S],fill=0,width=10)
    return im.convert('L')

def coin(px=512):
    im=Image.new('L',(px,px),70); d=ImageDraw.Draw(im); c=px/2; e=lambda x,y,a,b,v,rot=0:(lambda g:(ImageDraw.Draw(g).ellipse([c-a,c-b,c+a,c+b],fill=255),im.paste(v,(int(x-c),int(y-c)),g.rotate(rot,resample=Image.BICUBIC))))(Image.new('L',(px,px),0))
    for i in range(60):
        a=i/60*6.283; e(c+np.cos(a)*222,c+np.sin(a)*222,8,8,215)
    for s in(-1,1): e(c+s*82,c+18,92,34,200,s*38); e(c+s*82,c+18,78,22,150,s*38); e(c+s*58,c+70,60,20,185,s*62)
    e(c,c+62,38,88,235)
    for k in range(5): d.line([c-34,c+22+k*24,c+34,c+22+k*24],fill=110,width=7)
    e(c,c-50,40,42,240); e(c,c-112,29,27,240)
    for s in(-1,1): d.line([c+s*12,c-130,c+s*40,c-172],fill=220,width=9); d.line([c+s*34,c-30,c+s*96,c-62],fill=205,width=9)
    f=ImageFont.truetype(B,92); d.text((c-150,c-90),'Ε',font=f,fill=235,anchor='mm'); d.text((c+150,c-90),'Φ',font=f,fill=235,anchor='mm')
    return Image.fromarray(gaussian_filter(np.asarray(im).astype(float),4).astype(np.uint8))
def write(folder):
    im=dial(); Image.fromarray(gaussian_filter(np.asarray(im).astype(float),1.1).astype(np.uint8)).save(folder+'/dial.png'); coin().save(folder+'/coin.png')
