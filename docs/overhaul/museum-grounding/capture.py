"""Compatibility entry for the current eight-frame museum checks.

Historical screenshots here describe the 2026-11-17 version. New captures go to
museum-walk-fixes by default; pass --out to choose another evidence directory.
"""
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
if __name__ == '__main__':
    runpy.run_path(str(ROOT / 'client/tools/check_museum_walk.py'), run_name='__main__')
