"""Syntax-check all V2 JS modules and any built standalone bundle."""
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
V2_SRC = ROOT / 'v2' / 'src'

for js_file in sorted(V2_SRC.glob('*.js')):
    result = subprocess.run(['node', '--check', str(js_file)], capture_output=True, text=True)
    assert result.returncode == 0, f'{js_file.name}: {result.stderr}'

built = ROOT / 'crazygames_build' / 'index.html'
if built.exists():
    html = built.read_text(encoding='utf-8')
    for i, script in enumerate(re.findall(r'<script(?![^>]*src=)[^>]*>(.*?)</script>', html, re.S)):
        with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
            f.write(script)
            name = f.name
        try:
            result = subprocess.run(['node', '--check', name], capture_output=True, text=True)
            assert result.returncode == 0, f'Built script {i}: {result.stderr}'
        finally:
            Path(name).unlink(missing_ok=True)

print('V2 JS syntax OK')
