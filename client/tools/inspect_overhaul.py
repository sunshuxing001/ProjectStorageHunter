"""Capture isolated, SDK-mocked scenes for visual review. No live ads or browser profile."""
import argparse
import hashlib
import importlib.util
import struct
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('regression',ROOT/'tests/test_crazygames.py')
regression=importlib.util.module_from_spec(spec);spec.loader.exec_module(regression)

def mp4_boxes(data,start=0,end=None):
    end=len(data) if end is None else end
    while start+8<=end:
        size,kind=struct.unpack_from('>I4s',data,start)
        header=8
        if size==1:
            size=struct.unpack_from('>Q',data,start+8)[0];header=16
        if size==0:size=end-start
        if size<header or start+size>end:raise ValueError('Invalid MP4 box size')
        yield kind,start+header
        if kind in (b'moov',b'trak',b'mdia',b'minf',b'stbl'):
            yield from mp4_boxes(data,start+header,start+size)
        start+=size

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--out',default='/tmp/overhaul-review');parser.add_argument('--quality-check',action='store_true');parser.add_argument('--phase4-check',action='store_true');parser.add_argument('--generated-check',action='store_true');parser.add_argument('--media-check',action='store_true');parser.add_argument('--layout-check',action='store_true');parser.add_argument('--pace-check',action='store_true');parser.add_argument('--metrics-check',action='store_true');parser.add_argument('--visual-check',action='store_true');parser.add_argument('--built',action='store_true',help='Capture the standalone bundle rather than the development entry');args=parser.parse_args()
    dest=Path(args.out);dest.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(regression.QuietHandler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=regression.os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))
            context=browser.new_context()
            context.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=regression.SDK))
            entry='crazygames_build/index.html' if args.built else 'restoration_demo.html'
            page=context.new_page();page.goto(f'http://127.0.0.1:{server.server_port}/{entry}');page.wait_for_function('progressReady')
            if args.quality_check:
                import sys
                sys.path.insert(0,str(ROOT/'tests'))
                from quality_checks import check_quality
                import json
                quality=check_quality(page,f'http://127.0.0.1:{server.server_port}/crazygames_build/index.html')
                (dest/'quality-validation.json').write_text(json.dumps(quality,indent=2)+'\n')
                print('Quality fixes: shortcuts, menu pause, localized deals, buyer lock/restore, pointer sampling and safe areas passed')
                browser.close();return
            if args.generated_check:
                import sys
                sys.path.insert(0,str(ROOT/'tests'))
                from overhaul_checks import check_generated_art
                check_generated_art(page,f'http://127.0.0.1:{server.server_port}/crazygames_build/index.html')
                print('Generated art: 143 decoded images/atlases, pointer cleaning, refresh, legacy migration passed')
                browser.close();return
            if args.visual_check:
                import json
                page.goto(f'http://127.0.0.1:{server.server_port}/crazygames_build/index.html');page.wait_for_function('progressReady')
                page.wait_for_function("document.getElementById('loading-overlay').classList.contains('done')")
                page.evaluate("tutorialDismissed=true;tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;clearInterval(auctionInterval);syncTutorialUI();playerCash=1250;workshopToolTier=1;playerRank=1;updateHud()")
                results=[]
                for key in page.evaluate('Object.keys(REPOSITORIES)'):
                    page.evaluate("key=>{selectedUnitKey=key;currentLockerOutcome='authentic';goToWorkshop();}",key)
                    page.wait_for_function('currentRelicImg && currentRelicImg===relicImageCache[RELIC_TEXTURE_MAP[selectedUnitKey]] && objectAlphaPixels')
                    page.evaluate('lusterAchieved=1;wsShineSweep=.7;wsPointer.inside=false;wsParticles=[];ensureWorkshopFXLoop()')
                    page.wait_for_timeout(80)
                    result=page.evaluate("""() => {
                        const c=document.createElement('canvas');c.width=c.height=500;
                        const ctx=c.getContext('2d');ctx.drawImage(cSpark,0,0,500,500);
                        const px=ctx.getImageData(0,0,500,500).data;
                        let exterior=0,leaks=0,interior=0;
                        for(let y=5;y<495;y+=2)for(let x=5;x<495;x+=2){
                            const i=(y*500+x)*4;
                            if(objectAlphaPixels[i+3]>32 && px[i+3]>0)interior++;
                            if(objectAlphaPixels[i+3])continue;
                            let clear=true;
                            for(let dy=-3;dy<=3;dy+=3)for(let dx=-3;dx<=3;dx+=3)if(objectAlphaPixels[((y+dy)*500+x+dx)*4+3])clear=false;
                            if(clear){exterior++;if(px[i+3]>0)leaks++;}
                        }
                        return {key:selectedUnitKey,exteriorSamples:exterior,exteriorLeaks:leaks,litSurfaceSamples:interior};
                    }""")
                    assert result['exteriorLeaks']==0 and result['litSurfaceSamples']>0,result
                    results.append(result)
                # These are labelled visual checkpoints, not timing or gameplay evidence.
                for w,h in [(1280,720),(390,844)]:
                    page.set_viewport_size({'width':w,'height':h})
                    page.evaluate("selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop()")
                    page.wait_for_function('currentRelicImg===relicImageCache[RELIC_TEXTURE_MAP.mechanic]')
                    page.wait_for_timeout(300)
                    page.screenshot(path=str(dest/f'workshop-dirty-{w}x{h}.png'))
                    page.evaluate('quickCleanCheat();wsPointer.inside=false;wsParticles=[];wsShineSweep=0')
                    page.wait_for_timeout(300)
                    page.screenshot(path=str(dest/f'workshop-clean-{w}x{h}.png'))
                (ROOT.parent/'docs/overhaul/visual-render-validation.json').write_text(json.dumps({'bundle':'crazygames_build/index.html','checks':results,'screenshots':'Dirty and clean visual checkpoints; clean uses QA helper, not a gameplay completion trial'},indent=2)+'\n')
                print('24 relics: polish + live sweep have zero pixels on the alpha exterior; dirty/clean screenshots captured')
                browser.close();return
            if args.metrics_check:
                import sys
                sys.path.insert(0,str(ROOT/'tests'))
                from overhaul_checks import check_workshop_metrics
                check_workshop_metrics(page,dest);print('Workshop metrics: seven viewports, three languages, C/S grades passed');browser.close();return
            if args.pace_check:
                import json,time
                results=[]
                page.evaluate("tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;clearInterval(auctionInterval);syncTutorialUI();playerCash=100000;workshopToolTier=1;playerRank=1;switchScreen('screen-warehouse')")
                for key in ['mechanic','collector','water_lilies','euv_wafer']:
                    page.evaluate("key=>{selectedUnitKey=key;currentLockerOutcome='authentic';goToWorkshop();}",key)
                    page.wait_for_function('objectAlphaPixels && currentRelicImg')
                    started=time.monotonic()
                    if page.evaluate("restorationProcess.kind==='fasteners'"):
                        for i in range(3):page.locator('.process-screw').nth(i).click()
                    box=page.locator('#canvas-mud').bounding_box()
                    for tool in ['sponge','wirebrush','polish']:
                        page.locator(f'.tool-card[data-tool="{tool}"]').click()
                        stage=time.monotonic();n=0
                        while time.monotonic()-stage<7:
                            row=(n//9)%9;col=n%9
                            if row%2:col=8-col
                            x=box['x']+box['width']*(.1+.8*col/8);y=box['y']+box['height']*(.1+.8*row/8)
                            page.mouse.move(x,y)
                            if n==0:page.mouse.down()
                            n+=1
                        page.mouse.up()
                    kind=page.evaluate('restorationProcess.kind')
                    if kind in ['kintsugi','precision']:
                        page.locator('.process-tool[data-tool="'+('air' if kind=='precision' else 'kintsugi')+'"]').click()
                        for pt in page.evaluate('restorationProcess.points'):
                            page.mouse.click(box['x']+box['width']*pt['x']/500,box['y']+box['height']*pt['y']/500)
                        if kind=='precision':page.locator('#btn-process-power').click()
                    state=page.evaluate('({grade:lastGrade,mud:mudRemaining,rust:rustRemaining,polish:lusterAchieved,process:isRestorationProcessComplete()})')
                    elapsed=round(time.monotonic()-started,2)
                    results.append(dict(key=key,seconds=elapsed,**state))
                    print(json.dumps(results[-1]),flush=True)
                    assert state['grade']=='S' and state['process'],results[-1]
                mean=sum(r['seconds'] for r in results)/len(results)
                assert 20<=mean<=35,mean
                (ROOT.parent/'docs/overhaul/repair-pace-validation.json').write_text(json.dumps({'method':'Real pointer strokes, three 7s tool sweeps, Lv.1 tools and Rank 1; one representative per process; excludes loading and appraisal','meanSeconds':round(mean,2),'samples':results},indent=2)+'\n')
                browser.close();return
            if args.layout_check:
                import sys
                sys.path.insert(0,str(ROOT/'tests'))
                from overhaul_checks import check_phase4_layout
                check_phase4_layout(page);print('Phase 4 layouts passed');browser.close();return
            if args.media_check:
                import base64,json
                metadata=[]
                for label,w,h in [('landscape',1280,720),('portrait',360,540)]:
                    video=ROOT/'submission'/('preview_landscape_1920x1080.mp4' if label=='landscape' else 'preview_portrait_1080x1620.mp4')
                    page.set_viewport_size({'width':w,'height':h})
                    page.set_content('<body style="margin:0;background:black"><video style="width:100vw;height:100vh;object-fit:contain" muted></video></body>')
                    meta=page.evaluate("""src=>new Promise((resolve,reject)=>{const v=document.querySelector('video');v.onloadedmetadata=()=>resolve({duration:v.duration,width:v.videoWidth,height:v.videoHeight});v.onerror=reject;v.src=src;})""",'data:video/mp4;base64,'+base64.b64encode(video.read_bytes()).decode())
                    raw=video.read_bytes();boxes=list(mp4_boxes(raw))
                    meta.update(file=video.name,bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),
                                moofCount=sum(kind==b'moof' for kind,_ in boxes),
                                sampleCounts=[struct.unpack_from('>I',raw,payload+8)[0] for kind,payload in boxes if kind==b'stsz'])
                    metadata.append(meta)
                    assert 15<=meta['duration']<=20
                    assert (meta['width'],meta['height'])==((1920,1080) if label=='landscape' else (1080,1620))
                    assert meta['moofCount']==0 and meta['sampleCounts'] and all(meta['sampleCounts']),meta
                    for sec in [1.5,8.8,12.8,15.8]:
                        page.evaluate("""sec=>new Promise(resolve=>{const v=document.querySelector('video');v.onseeked=resolve;v.currentTime=sec;})""",sec)
                        page.screenshot(path=str(dest/f'preview-{label}-{sec}.png'))
                (ROOT.parent/'docs/overhaul/media-validation.json').write_text(json.dumps(metadata,indent=2)+'\n')
                print(json.dumps(metadata,indent=2));browser.close();return
            if args.phase4_check:
                import sys
                sys.path.insert(0,str(ROOT/'tests'))
                from overhaul_checks import check_phase4
                errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
                check_phase4(page,f'http://127.0.0.1:{server.server_port}/crazygames_build/index.html')
                assert not errors,errors
                print('Phase 4 detailed checks passed')
                browser.close();return
            page.evaluate("tutorialCompleted=true;tutorialBonusClaimed=true;playerCash=100000;playerRank=8;syncTutorialUI();clearInterval(auctionInterval);document.getElementById('warehouse-shutter-fx').className='warehouse-shutter-fx'")
            scenes={'auction':"lockerOutcomes.arcade='counterfeit';startAuctionPhase('arcade');clearInterval(auctionInterval);updateFlashlightBeamAt(50,54)",'workshop':"selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop()",'unboxing':"enterUnboxingPhase(true)",'counter':"selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop();quickCleanCheat();openAppraisalModal()",'warehouse':"document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));switchScreen('screen-warehouse');renderWarehouseWave()",'museum':"unlockedRelics.mechanic=true;relicRecords.mechanic={grade:'S',bestVal:800,stamp:true};openMuseumScreen()"}
            scenes.update({
                'fasteners':"selectedUnitKey='collector';currentLockerOutcome='authentic';goToWorkshop()",
                'kintsugi':"selectedUnitKey='water_lilies';currentLockerOutcome='authentic';goToWorkshop()",
                'precision':"selectedUnitKey='euv_wafer';currentLockerOutcome='authentic';goToWorkshop()"
            })
            for name,setup in scenes.items():
                page.evaluate(setup)
                page.wait_for_timeout(1000)
                for w,h in [(1280,720),(1920,1080),(907,510),(800,450),(390,844),(844,390),(360,540)]:
                    page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(180)
                    page.screenshot(path=str(dest/f'{name}-{w}x{h}.png'))
                    print(name,w,h,page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
                if name=='counter':page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'))")
            browser.close()
    finally:server.shutdown()

if __name__=='__main__':main()
