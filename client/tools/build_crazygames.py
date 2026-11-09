"""Build the standalone HTML upload without editor files or submission media.
Run: python3 client/tools/build_crazygames.py
"""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json

ROOT = Path(__file__).resolve().parents[1]
VERSION = '1.0.2-basic'

def main():
    source = ROOT/'restoration_demo.html'
    html = source.read_bytes()
    text = html.decode()
    assert 'https://sdk.crazygames.com/crazygames-sdk-v3.js' in text
    assert 'showMockAdPlayer' not in text
    assert 'modal-multiplayer' not in text
    assert 'Sotheby' not in text
    # The entry is self-contained except for the official SDK. No Cocos engine is needed.
    build = ROOT/'crazygames_build'
    build.mkdir(exist_ok=True)
    (build/'index.html').write_bytes(html)
    output = ROOT/f'storage_hunter_crazygames_v{VERSION}.zip'
    with ZipFile(output, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
        archive.writestr('index.html', html)
    with ZipFile(output) as archive:
        assert archive.namelist() == ['index.html']
        assert archive.testzip() is None
        assert archive.read('index.html') == html
    manifest = {'version':VERSION,'engine':'HTML5 / Canvas 2D', 'launchMode':'Basic Launch (ads disabled)', 'archive':output.name,
                'archiveBytes':output.stat().st_size,'uncompressedBytes':len(html),'fileCount':1,
                'entrySha256':sha256(html).hexdigest()}
    (ROOT/'submission'/'build-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps(manifest,indent=2))

if __name__ == '__main__': main()
