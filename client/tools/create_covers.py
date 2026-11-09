"""Create original, consistent submission covers using only vector-like Pillow drawing."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, random
OUT = Path(__file__).resolve().parents[1] / 'submission'
FONT = '/System/Library/Fonts/Supplemental/Arial Black.ttf'

def make(width, height, filename):
    scale = 2
    w, h = width * scale, height * scale
    im = Image.new('RGB', (w,h))
    px = im.load()
    for y in range(h):
        for x in range(w):
            glow = max(0, 1-math.hypot((x-w*.55)/w, (y-h*.58)/h)*1.6)
            px[x,y] = (int(9+glow*16), int(18+glow*29), int(32+glow*39))
    d = ImageDraw.Draw(im)
    portrait = height > width
    landscape = width / height > 1.5
    fs = int(w * (.057 if landscape else .095))
    font = ImageFont.truetype(FONT, fs)
    small = ImageFont.truetype(FONT, int(fs*.34))
    top = int(h*.05)
    for text, y in [('STORAGE',top),('HUNTER',top+int(fs*1.03))]:
        box=d.textbbox((0,0),text,font=font);tw=box[2]-box[0]
        d.text(((w-tw)/2,y),text,font=font,fill='#f5dfab',stroke_width=1)
    label='CLEAN & FLIP'; box=d.textbbox((0,0),label,font=small)
    d.text(((w-box[2])/2,top+int(fs*2.3)),label,font=small,fill='#e8edf2')
    rw=int(w*(.48 if landscape else (.86 if portrait else .76)));rh=int(rw*.60)
    cx=w//2;cy=int(h*(.64 if portrait else (.68 if landscape else .71)))
    if portrait: cy=int(h*.64)
    x0=cx-rw//2;y0=cy-rh//2;x1=x0+rw;y1=y0+rh
    shadow=Image.new('RGBA',(w,h));sd=ImageDraw.Draw(shadow)
    sd.ellipse((x0-rw*.05,y1-rh*.08,x1+rw*.05,y1+rh*.18),fill=(0,0,0,170))
    im=Image.alpha_composite(im.convert('RGBA'),shadow.filter(ImageFilter.GaussianBlur(rw*.035)));d=ImageDraw.Draw(im)
    d.rounded_rectangle((x0+rw*.20,y0-rh*.18,x1-rw*.20,y0+rh*.06),radius=int(rw*.045),outline='#a7b5c3',width=int(rw*.027))
    d.rounded_rectangle((x0,y0,x1,y1),radius=int(rw*.035),fill='#c4ccd1',outline='#f7efda',width=int(rw*.009))
    d.rounded_rectangle((x0+rw*.02,y0+rh*.04,cx,y1-rh*.03),radius=int(rw*.025),fill='#776855')
    rng=random.Random(17)
    for _ in range(650):
        x=rng.uniform(x0+rw*.02,cx);y=rng.uniform(y0+rh*.04,y1-rh*.03);r=rng.uniform(1,rw*.009)
        d.ellipse((x-r,y-r,x+r,y+r),fill=rng.choice(['#6b5740','#8a7759','#594d40']))
    r=int(rw*.165)
    for sx in [x0+rw*.215,x0+rw*.785]:
        sy=y0+rh*.56
        for factor,color in [(1.08,'#d9bc7b'),(1,'#263342'),(.90,'#0b1724'),(.72,'#526473'),(.67,'#152537'),(.48,'#273a4b'),(.29,'#a0adb4'),(.22,'#243442')]:
            rr=r*factor;d.ellipse((sx-rr,sy-rr,sx+rr,sy+rr),fill=color)
        for k in range(25):
            xx=sx-r*.65+k*r*1.3/24
            length=math.sqrt(max(0,(r*.68)**2-(xx-sx)**2))
            d.line((xx,sy-length,xx,sy+length),fill='#354758',width=max(1,int(rw*.0015)))
    d.rounded_rectangle((cx-rw*.095,y0+rh*.19,cx+rw*.095,y0+rh*.60),radius=int(rw*.009),fill='#182635',outline='#d5aa54',width=int(rw*.004))
    for k in range(9):
        xx=cx-rw*.07+k*rw*.0175
        d.line((xx,y0+rh*.24,xx,y0+rh*.33),fill='#d5aa54',width=max(1,int(rw*.002)))
    d.rectangle((cx-rw*.065,y0+rh*.39,cx+rw*.065,y0+rh*.53),fill='#485866')
    for k in range(5):
        xx=cx-rw*.07+k*rw*.035
        d.rounded_rectangle((xx,y0+rh*.70,xx+rw*.023,y0+rh*.84),radius=int(rw*.003),fill='#1b2b3b')
    # A diagonal gleam, sparkles, and a few coins imply restoration and resale.
    for sx,sy,rr in [(x1-rw*.06,y0+rh*.05,rw*.05),(x1+rw*.035,y0+rh*.44,rw*.025)]:
        d.polygon([(sx-rr,sy),(sx-rr*.18,sy-rr*.18),(sx,sy-rr),(sx+rr*.18,sy-rr*.18),(sx+rr,sy),(sx+rr*.18,sy+rr*.18),(sx,sy+rr),(sx-rr*.18,sy+rr*.18)],fill='#fff2b8')
    for k in range(3):
        xx=x0+rw*(.70+k*.075);yy=y1+rh*(.05+k*.015);rr=rw*.033
        d.ellipse((xx-rr,yy-rr*.45,xx+rr,yy+rr*.45),fill='#e4b657',outline='#fff0b7',width=int(rw*.003))
    im.convert('RGB').resize((width,height),Image.Resampling.LANCZOS).save(OUT/filename)

if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    for w,h,name in [(1920,1080,'cover_landscape_1920x1080.png'),(800,1200,'cover_portrait_800x1200.png'),(800,800,'cover_square_800x800.png')]:
        make(w,h,name)
        print(OUT/name)
