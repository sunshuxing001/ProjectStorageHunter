import base64,json
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
OUT=Path(__file__).resolve().parent
sheet=Image.new('RGB',(1222,1100),'#161c25');draw=ImageDraw.Draw(sheet);results=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');p=b.new_page(viewport={'width':611,'height':343})
 games=json.loads((OUT/'sources/new-games.json').read_text())
 for row,slug in enumerate(['hoard-sweeper','house-renovate','bring-back-the-lake']):
  p.set_content('<body style="margin:0;background:black"><video style="width:100vw;height:100vh" muted></video></body>')
  duration=p.evaluate("src=>new Promise(r=>{let v=document.querySelector('video');v.onloadedmetadata=()=>r(v.duration);v.src=src})",'data:video/mp4;base64,'+base64.b64encode(Path(f'/tmp/{slug}.mp4').read_bytes()).decode())
  for col,frac in enumerate([.2,.7]):
   p.evaluate("t=>new Promise(r=>{let v=document.querySelector('video');v.onseeked=r;v.currentTime=t})",duration*frac);p.wait_for_timeout(100);f=OUT/f'{slug}-{col}.png';p.screenshot(path=str(f));sheet.paste(Image.open(f),(col*611,row*365+22))
  draw.text((8,row*365+3),slug,fill='white')
  g=next(g for g in games if g['slug']==slug);results.append({'slug':slug,'source':'https://videos.crazygames.com/'+g['videos']['sizes'][4]['location'],'duration':duration,'method':'Official preview sampled at 20% and 70%; not full playthrough'})
 b.close()
sheet.save(OUT/'published-comparison.jpg');(OUT/'sources/preview-sources.json').write_text(json.dumps(results,indent=2))
