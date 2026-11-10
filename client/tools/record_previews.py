"""Record 16-second, silent MP4 previews from actual rendered game frames.
Requires Playwright and installed Chrome. Does not request or record live ads.
"""
import base64
import math
import os
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass


def record(browser, base_url, portrait):
    width, height = (1080,1620) if portrait else (1920,1080)
    # Render at native 1080p dimensions; no cropping, frame acceleration, or audio track.
    context = browser.new_context(viewport={'width':width,'height':height}, device_scale_factor=1)
    context.route('https://sdk.crazygames.com/**', lambda route: route.abort())
    game = context.new_page();game.goto(base_url);game.wait_for_function('progressReady')
    game.evaluate("setAppLanguage('en');selectedUnitKey='mechanic';enterUnboxingPhase()")
    encoder = context.new_page();encoder.goto('about:blank')
    cover = ROOT/'submission'/('cover_portrait_800x1200.png' if portrait else 'cover_landscape_1920x1080.png')
    cover_data = base64.b64encode(cover.read_bytes()).decode()
    encoder.evaluate('''async ({width,height,cover}) => {
        const canvas = document.createElement('canvas');canvas.width=width;canvas.height=height;
        document.body.appendChild(canvas);window.ctx = canvas.getContext('2d');
        const image = new Image();image.src='data:image/png;base64,'+cover;await image.decode();ctx.drawImage(image,0,0,width,height);
        const stream=canvas.captureStream(30);
        window.recorder=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.42E01E',videoBitsPerSecond:6000000});
        window.chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
        window.encoded=new Promise(resolve=>recorder.onstop=async()=>{
            const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.readAsDataURL(new Blob(chunks,{type:'video/mp4'}));
        });recorder.start();
    }''', {'width':width,'height':height,'cover':cover_data})
    started=time.monotonic();phase='unboxing';sample=0;button_down=False
    for frame in range(160):
        deadline=started+frame/10
        remaining=deadline-time.monotonic()
        if remaining>0: time.sleep(remaining)
        t=time.monotonic()-started
        if t>3.0 and phase=='unboxing':
            game.evaluate("document.querySelectorAll('.debris-box').forEach(clearDebris);liquidateBulkScrap();claimSecondaryItem(0);claimSecondaryItem(1);goToWorkshop();selectTool('ultrasonic')")
            phase='workshop'
        if phase=='workshop' and t<12.5:
            box=game.locator('#workbench-box canvas').first.bounding_box()
            if not button_down:
                game.mouse.move(box['x']+box['width']*.1,box['y']+box['height']*.1);game.mouse.down();button_down=True
            for _ in range(3):
                row=(sample//16)%16;col=sample%16
                if row%2:col=15-col
                game.mouse.move(box['x']+box['width']*(.08+.84*col/15),box['y']+box['height']*(.08+.84*row/15))
                sample+=1
            if t>10.5:game.evaluate("selectTool('polish')")
        if phase=='workshop' and t>=12.5:
            if button_down:game.mouse.up();button_down=False
            game.locator('#btn-to-appraisal').click();phase='appraisal'
        if frame>=10:
            # Screenshots contain the actual game UI and canvas, without the system cursor.
            data=base64.b64encode(game.screenshot(type='jpeg',quality=85)).decode()
            encoder.evaluate('''async data => {
                const image=new Image();image.src='data:image/jpeg;base64,'+data;await image.decode();
                ctx.drawImage(image,0,0,ctx.canvas.width,ctx.canvas.height);
            }''',data)
    remaining=started+16-time.monotonic()
    if remaining>0:time.sleep(remaining)
    encoder.evaluate('recorder.stop()')
    encoded=encoder.evaluate('encoded')
    path=ROOT/'submission'/('preview_portrait_1080x1620.mp4' if portrait else 'preview_landscape_1920x1080.mp4')
    raw_bytes = base64.b64decode(encoded)
    path.write_bytes(raw_bytes)
    (ROOT/'crazygames_build'/path.name).write_bytes(raw_bytes)
    print(path.name, path.stat().st_size, flush=True)
    context.close()


def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'crazygames_build')))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))
            for portrait in [False,True]:record(browser,f'http://127.0.0.1:{server.server_port}/',portrait)
            browser.close()
    finally:server.shutdown()

if __name__=='__main__':main()
