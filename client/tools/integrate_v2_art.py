#!/usr/bin/env python3
"""Validate and integrate delivered V2 AI art assets from output/imagegen/v2/.

Usage:
    python3 client/tools/integrate_v2_art.py
    python3 client/tools/integrate_v2_art.py --build
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
CLIENT_ROOT = REPO_ROOT / 'client'
ASSETS_JS = CLIENT_ROOT / 'v2' / 'src' / 'assets.js'
PROMPTS_JSONL = REPO_ROOT / 'docs' / 'art-handoff-v2' / 'prompts_v2.jsonl'
RAW_DIR = REPO_ROOT / 'output' / 'imagegen' / 'v2'
PROD_DIR = CLIENT_ROOT / 'assets' / 'v2'


def load_tasks() -> list[dict]:
    if not PROMPTS_JSONL.exists():
        raise FileNotFoundError(f'Missing handoff manifest: {PROMPTS_JSONL}')
    tasks = []
    for line in PROMPTS_JSONL.read_text(encoding='utf-8').splitlines():
        line = line.strip()
        if line:
            tasks.append(json.loads(line))
    return tasks


def check_has_meaningful_alpha(im: Image.Image) -> bool:
    if im.mode != 'RGBA':
        im = im.convert('RGBA')
    extrema = im.getchannel('A').getextrema()
    return extrema[0] < 245


def convert_asset(src: Path, dst: Path, task: dict) -> dict:
    dst.parent.mkdir(parents=True, exist_ok=True)
    target_w, target_h = task['productionSize']
    requires_alpha = bool(task['requiresAlpha'])

    with Image.open(src) as im:
        if requires_alpha:
            im = im.convert('RGBA')
            if not check_has_meaningful_alpha(im):
                raise ValueError(f'{src.name} requires transparent RGBA background but alpha channel is opaque!')
        else:
            im = im.convert('RGB')

        im.thumbnail((target_w, target_h), Image.Resampling.LANCZOS)
        if dst.suffix.lower() == '.webp':
            im.save(dst, format='WEBP', quality=88, method=6)
        else:
            im.save(dst, format='JPEG', quality=88, optimize=True)

    return {
        'id': task['id'],
        'source': str(src.relative_to(REPO_ROOT)),
        'output': str(dst.relative_to(REPO_ROOT)),
        'bytes': dst.stat().st_size,
        'size': [target_w, target_h],
    }


def update_assets_js(overrides: dict[str, str]):
    txt = ASSETS_JS.read_text(encoding='utf-8')
    block = f'export const V2_ART_OVERRIDES = {json.dumps(overrides, indent=2)};'
    new_txt, count = re.subn(
        r'export const V2_ART_OVERRIDES = \{[\s\S]*?\};',
        block,
        txt,
        count=1,
    )
    if count != 1:
        raise RuntimeError('Could not locate V2_ART_OVERRIDES in client/v2/src/assets.js')
    ASSETS_JS.write_text(new_txt, encoding='utf-8')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--build', action='store_true', help='Run build_crazygames.py after integration')
    args = parser.parse_args()

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    PROD_DIR.mkdir(parents=True, exist_ok=True)

    tasks = load_tasks()
    integrated = []
    missing = []
    overrides = {}

    for task in tasks:
        raw_path = REPO_ROOT / task['rawOutput']
        prod_path = REPO_ROOT / task['productionOutput']
        if not raw_path.exists():
            missing.append(task['id'])
            continue
        info = convert_asset(raw_path, prod_path, task)
        integrated.append(info)
        rel_client = str(prod_path.relative_to(CLIENT_ROOT)).replace('\\', '/')
        overrides[task['overrideKey']] = rel_client

    update_assets_js(overrides)
    print(f'V2 Art Integration Summary: {len(integrated)}/{len(tasks)} integrated, {len(missing)} awaiting delivery.')
    if integrated:
        print(json.dumps(integrated, indent=2))

    if args.build:
        subprocess.run([sys.executable, str(CLIENT_ROOT / 'tools' / 'build_crazygames.py')], check=True)


if __name__ == '__main__':
    main()
