"""Retouch project-owned raster assets without external image services.

Creates versioned derivatives, preserving the input images. Boombox extraction uses
an antialiased, manually traced silhouette and removes the legacy maker plate.
"""
from pathlib import Path
import json
import math
import subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops

ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'assets/resources/items/generated'


def save_cutout(im, output):
    alpha=im.getchannel('A')
    bbox=alpha.point(lambda a:255 if a>24 else 0).getbbox()
    im=im.crop(bbox)
    # A close, proportional frame leaves space around the silhouette.
    area=sum(a>32 for a in im.getchannel('A').get_flattened_data())
    scale=max(1.03,math.sqrt(area/.60/(im.width*im.height)))
    frame=Image.new('RGBA',(round(im.width*scale),round(im.height*scale)))
    frame.alpha_composite(im,((frame.width-im.width)//2,(frame.height-im.height)//2))
    frame.thumbnail((768,768),Image.Resampling.LANCZOS)
    for quality in (92,90,88,86,84,82,80):
        frame.save(output,'WEBP',quality=quality,method=6)
        if output.stat().st_size<=80*1024:break
    assert output.stat().st_size<=80*1024,output
    return frame


def boombox():
    path='client/assets/resources/items/generated/retro_boombox_1984.jpg'
    raw=subprocess.run(['git','show','HEAD:'+path],cwd=ROOT.parent,check=True,capture_output=True).stdout
    import io
    im=Image.open(io.BytesIO(raw)).convert('RGB')
    # Replace the original manufacturer's plate with the surrounding brushed metal.
    px=im.load()
    for y in range(480,496):
        left,right=px[274,y],px[373,y]
        for x in range(275,373):
            t=(x-274)/99
            px[x,y]=tuple(round(a*(1-t)+b*t) for a,b in zip(left,right))
    # Trace the housing and open handle at 4x resolution for clean coverage edges.
    factor=4;mask=Image.new('L',(im.width*factor,im.height*factor));d=ImageDraw.Draw(mask)
    def polygon(points,fill):d.polygon([(round(x*factor),round(y*factor)) for x,y in points],fill=fill)
    polygon([(44,218),(47,202),(70,199),(72,145),(78,133),(561,133),(568,139),(570,198),(592,201),(604,219),(604,478),(597,509),(44,508)],255)
    polygon([(82,154),(558,154),(559,196),(82,196)],0)
    for points in [[(175,69),(302,198)],[(465,69),(340,198)]]:
        d.line([(x*factor,y*factor) for x,y in points],fill=255,width=4*factor)
    for x,y in [(175,69),(465,69)]:d.ellipse(((x-2.7)*factor,(y-2.7)*factor,(x+2.7)*factor,(y+2.7)*factor),fill=255)
    alpha=mask.resize(im.size,Image.Resampling.LANCZOS)
    alpha=alpha.point(lambda a:0 if a<8 else a)
    im=ImageEnhance.Sharpness(im).enhance(1.12).convert('RGBA');im.putalpha(alpha)
    return im


def remove_plinth(key,name):
    im=Image.open(ASSETS/name).convert('RGBA');alpha=im.getchannel('A')
    if key in ('collector','benin_mask','tiki_totem'):
        cut={'collector':623,'benin_mask':495,'tiki_totem':550}[key]
        alpha.paste(0,(0,cut,im.width,im.height))
        if key=='collector':
            edge=Image.new('L',(im.width*4,im.height*4));d=ImageDraw.Draw(edge)
            points=[(0,0),(443,0),(443,526),(397,528),(350,550),(277,580),(221,598),(150,621),(129,621),(100,614),(63,596),(41,578),(30,555),(0,550)]
            d.polygon([(x*4,y*4) for x,y in points],fill=255)
            alpha=ImageChops.multiply(alpha,edge.resize(im.size,Image.Resampling.LANCZOS))
        elif key=='tiki_totem':
            edge=Image.new('L',(im.width*4,im.height*4));d=ImageDraw.Draw(edge)
            points=[(0,0),(306,0),(306,533),(226,536),(200,544),(162,549),(135,550),(103,547),(80,539),(60,529),(0,525)]
            d.polygon([(x*4,y*4) for x,y in points],fill=255)
            alpha=ImageChops.multiply(alpha,edge.resize(im.size,Image.Resampling.LANCZOS))
    elif key=='aztec_mask':
        edge=Image.new('L',(im.width*4,im.height*4));d=ImageDraw.Draw(edge)
        points=[(0,0),(538,0),(538,500),(430,500),(410,534),(387,555),(348,579),(300,599),(248,617),(207,630),(177,637),(144,639),(106,634),(82,624),(67,607),(57,590),(0,590)]
        d.polygon([(x*4,y*4) for x,y in points],fill=255)
        alpha=ImageChops.multiply(alpha,edge.resize(im.size,Image.Resampling.LANCZOS))
    else:
        # The jewellery's suspended pendants are gold; the photographic support is blue velvet.
        keep=Image.new('L',im.size);d=ImageDraw.Draw(keep)
        d.rectangle((0,0,im.width,350),fill=255)
        d.polygon([(126,350),(486,350),(432,408),(379,441),(309,457),(236,448),(169,413)],fill=255)
        rgb=im.load();kp=keep.load()
        for y in range(350,im.height):
            for x in range(im.width):
                r,g,b,_=rgb[x,y]
                if r>g*1.12 and g>b*1.18 and r>b*1.38:kp[x,y]=255
        keep=keep.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.35))
        # This isolated warm-grey streak belongs to the removed velvet plinth.
        ImageDraw.Draw(keep).rectangle((0,440,125,im.height),fill=0)
        alpha=ImageChops.multiply(alpha,keep)
    im.putalpha(alpha)
    return im


def main():
    catalog_path=ROOT/'data/content_catalog.json';catalog=json.loads(catalog_path.read_text())
    inputs={'collector':'crusader_helmet.webp','benin_mask':'benin_ivory_leopard_mask_1550.webp','tiki_totem':'polynesian_tiki_navigators_staff_1770.webp','scarab_amulet':'pharaoh_gold_scarab_pectoral_1330bc.webp','aztec_mask':'aztec_turquoise_serpent_mask_1480.webp'}
    report=[]
    for key in ['mechanic',*inputs]:
        image=boombox() if key=='mechanic' else remove_plinth(key,inputs[key])
        name='retro_boombox_1984_refined.webp' if key=='mechanic' else Path(inputs[key]).stem+'_refined.webp'
        result=save_cutout(image,ASSETS/name)
        catalog['relics'][key]['texture']='assets/resources/items/generated/'+name
        report.append({'key':key,'file':name,'size':list(result.size),'bytes':(ASSETS/name).stat().st_size,'transparentFraction':round(sum(a<=32 for a in result.getchannel('A').get_flattened_data())/(result.width*result.height),4)})
    background=Image.open(ASSETS/'workbench_wood_bg.jpg').convert('RGB')
    background=ImageEnhance.Color(background).enhance(.78)
    background=ImageEnhance.Brightness(background).enhance(1.06)
    background=ImageEnhance.Sharpness(background).enhance(1.12)
    background.save(ASSETS/'workbench_wood_refined.jpg',quality=93,optimize=True)
    catalog_path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
    (ROOT.parent/'docs/overhaul/visual-retouch-assets.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))


if __name__=='__main__':main()
