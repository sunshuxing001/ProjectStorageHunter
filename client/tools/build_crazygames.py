"""Build the standalone HTML upload without editor files or submission media.
Run: python3 client/tools/build_crazygames.py
"""
import base64
import io
import json
import re
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
VERSION = '1.1.0-basic'

def inline_local_images(text: str) -> str:
    pattern = re.compile(r'assets/resources/items/generated/([a-zA-Z0-9_.-]+\.jpg)')
    cache = {}
    def repl(match):
        filename = match.group(1)
        if filename not in cache:
            img_path = ROOT / 'assets' / 'resources' / 'items' / 'generated' / filename
            if not img_path.exists():
                raise FileNotFoundError(f"Missing generated asset: {img_path}")
            with Image.open(img_path) as im:
                im = im.convert('RGB')
                im.thumbnail((640, 640), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                im.save(buf, format='JPEG', quality=84, optimize=True)
                b64 = base64.b64encode(buf.getvalue()).decode('ascii')
            cache[filename] = f'data:image/jpeg;base64,{b64}'
        return cache[filename]
    return pattern.sub(repl, text)

def main():
    source = ROOT/'restoration_demo.html'
    text = source.read_text(encoding='utf-8')
    text = inline_local_images(text)
    assert 'https://sdk.crazygames.com/crazygames-sdk-v3.js' in text
    assert 'showMockAdPlayer' not in text
    assert 'modal-multiplayer' not in text
    assert 'Sotheby' not in text
    assert 'assets/resources/' not in text, "Un-inlined local asset path remaining!"
    html = text.encode('utf-8')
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
