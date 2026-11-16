"""Syntax-check every inline script without executing the game."""
import os
from pathlib import Path
import re
import subprocess
import tempfile
html=(Path(__file__).resolve().parents[1]/'restoration_demo.html').read_text()
for i,script in enumerate(re.findall(r'<script(?![^>]*src=)[^>]*>(.*?)</script>',html,re.S)):
    with tempfile.NamedTemporaryFile('w',suffix='.js',delete=False) as f:
        f.write(script);name=f.name
    try:
        result=subprocess.run(['node','--check',name],capture_output=True,text=True)
        assert result.returncode==0,f'Script {i}: {result.stderr}'
    finally:os.unlink(name)
print('JS syntax OK')
