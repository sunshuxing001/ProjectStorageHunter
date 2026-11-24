#!/usr/bin/env python3
"""End-to-end Playwright QA verification suite for Storage Hunter: Clean & Flip (V4 2.5D PixiJS).

Enforces Spec Section 12.1 gates:
  - Check 1: Boot (<5s), Stage-0 Gramophone FTUE, SDK Basic compliance, modal pause/resume,
             mute sync, ESM /v4/index.html zero errors, zero playTone/oscillators.
  - Check 2: Workshop multi-layer real mouse scrubbing (mud -> brush -> rust -> polish -> 92%
             auto-finish -> 3s climax -> Grade Seal -> btn_workshop_sell).
  - Check 3: Full 3-loop gameplay (Workshop -> Counter -> Upgrade -> Auction -> Workshop) +
             reload persistence + zero console/page errors.
  - Check 4: STRICT Zero Text-Truncation Gate across 6 viewports x 3 languages x 4 screens
             (no truncated===true, no actualW > maxW + 1, no '...'/'…', no CJK in EN/ES).
  - Check 5: STRICT Zero Overlap & >=44x44 Touch Target Gate across all 6 viewports x 3 languages
             x 4 screens (bounds inside [0..w, 0..h], w>=44 & h>=44, Toast & float deltas never
             intersect cash pill, focal relic/buyer, or main buttons).
"""
from __future__ import annotations

import functools
import http.server
import os
import re
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

CLIENT_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = CLIENT_ROOT.parent
V4_SRC_DIR = CLIENT_ROOT / 'v4' / 'src'
BUILT_HTML = CLIENT_ROOT / 'crazygames_build' / 'index.html'
SHOT_DIR = REPO_ROOT / 'docs' / 'v4-verification'

CHROME_EXECUTABLE = os.environ.get(
    'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
)
CHROME_ARGS = [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
]

CJK_RE = re.compile(r'[\u4e00-\u9fff]')
EMOJI_RE = re.compile(
    r'[\U0001F300-\U0001FAFF\U00002600-\U000026FF\U00002700-\U000027BF\uFE0F]'
)

VIEWPORTS = [
    (1920, 1080),
    (1280, 720),
    (800, 450),
    (844, 390),
    (390, 844),
    (360, 640),
]
LANGUAGES = ['en', 'es', 'zh']
SCREENS = ['workshop', 'counter', 'auction', 'upgrade_modal']

SDK_STUB_SCRIPT = r"""
(() => {
  window.__cgCalls = {
    init: 0,
    loadingStart: 0,
    loadingStop: 0,
    gameplayStart: 0,
    gameplayStop: 0,
    happytime: 0,
    adsRequested: []
  };
  let settingsListeners = [];
  const settings = { muteAudio: false };
  window.CrazyGames = {
    SDK: {
      environment: 'crazygames',
      init: async () => { window.__cgCalls.init += 1; },
      game: {
        settings,
        addSettingsChangeListener: (fn) => { settingsListeners.push(fn); },
        loadingStart: () => { window.__cgCalls.loadingStart += 1; },
        loadingStop: () => { window.__cgCalls.loadingStop += 1; },
        gameplayStart: () => { window.__cgCalls.gameplayStart += 1; },
        gameplayStop: () => { window.__cgCalls.gameplayStop += 1; },
        happytime: () => { window.__cgCalls.happytime += 1; }
      },
      data: {
        getItem: (k) => sessionStorage.getItem('cg_v4_stub_' + k),
        setItem: (k, v) => { sessionStorage.setItem('cg_v4_stub_' + k, String(v)); },
        removeItem: (k) => { sessionStorage.removeItem('cg_v4_stub_' + k); }
      },
      ad: {
        requestAd: async (type, cb) => {
          window.__cgCalls.adsRequested.push(type);
          cb?.adStarted?.();
          setTimeout(() => cb?.adFinished?.(), 20);
        }
      }
    }
  };
  window.__triggerCgMute = (muted) => {
    settings.muteAudio = !!muted;
    settingsListeners.forEach((fn) => fn(settings));
  };
})();
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(CLIENT_ROOT))
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd


def wait_boot(page, timeout_ms: int = 15000) -> float:
    t0 = time.monotonic()
    page.wait_for_function(
        """() => {
          const s = window.__SH_V4__;
          if (!s || !s.engine || !s.gameState) return false;
          if (typeof s.isReady === 'function') return s.isReady();
          if (s.loadingDone === true) return true;
          const scene = typeof s.getActiveScene === 'function' ? s.getActiveScene() : null;
          return !!scene && (window.__cgCalls ? window.__cgCalls.loadingStop >= 1 : true);
        }""",
        timeout=timeout_ms,
    )
    elapsed = time.monotonic() - t0
    page.wait_for_timeout(200)
    return elapsed


def get_audit(page) -> dict:
    return page.evaluate("() => window.__SH_V4__.getAuditReport()")


def find_interactive(report: dict, ctrl_id: str) -> dict | None:
    for item in reversed(report.get('interactives', [])):
        if item.get('id') == ctrl_id:
            return item
    return None


def wait_interactive(page, ctrl_id: str, require_enabled: bool = True, timeout_ms: int = 8000) -> dict:
    deadline = time.monotonic() + timeout_ms / 1000.0
    last = None
    while time.monotonic() < deadline:
        rep = get_audit(page)
        item = find_interactive(rep, ctrl_id)
        if item is not None:
            last = item
            if not require_enabled or item.get('enabled', True):
                return item
        page.wait_for_timeout(60)
    all_ids = [i.get('id') for i in get_audit(page).get('interactives', [])]
    raise AssertionError(
        f"Interactive '{ctrl_id}' not ready (require_enabled={require_enabled}). "
        f"Last={last}; available={all_ids}"
    )


def click_control(page, ctrl_id: str, use_mouse: bool = True, timeout_ms: int = 8000) -> dict:
    item = wait_interactive(page, ctrl_id, require_enabled=True, timeout_ms=timeout_ms)
    if use_mouse:
        cx = float(item['x']) + float(item['w']) * 0.5
        cy = float(item['y']) + float(item['h']) * 0.5
        page.mouse.click(cx, cy)
    else:
        ok = page.evaluate("(id) => window.__SH_V4__.clickUi(id)", ctrl_id)
        assert ok, f"clickUi({ctrl_id!r}) returned falsy"
    page.wait_for_timeout(120)
    return item


def wait_scene(page, expected_act: str, timeout_ms: int = 8000):
    page.wait_for_function(
        "(act) => window.__SH_V4__ && window.__SH_V4__.gameState.act === act",
        arg=expected_act,
        timeout=timeout_ms,
    )
    # Allow 0.45s horizontal glide transition to settle
    page.wait_for_timeout(600)


def rect_valid(r: dict | None) -> bool:
    return (
        isinstance(r, dict)
        and r.get('w', 0) > 1
        and r.get('h', 0) > 1
    )


def rects_intersect(a: dict | None, b: dict | None, pad: float = -1.0) -> bool:
    if not rect_valid(a) or not rect_valid(b):
        return False
    ax1, ay1 = float(a['x']) - pad, float(a['y']) - pad
    ax2, ay2 = float(a['x']) + float(a['w']) + pad, float(a['y']) + float(a['h']) + pad
    bx1, by1 = float(b['x']), float(b['y'])
    bx2, by2 = float(b['x']) + float(b['w']), float(b['y']) + float(b['h'])
    return ax1 < bx2 and ax2 > bx1 and ay1 < by2 and ay2 > by1


def get_workshop_debug(page) -> dict:
    return page.evaluate("""() => {
      const sc = window.__SH_V4__.getActiveSceneInstance
        ? window.__SH_V4__.getActiveSceneInstance()
        : window.__SH_V4__.scenes?.[window.__SH_V4__.getActiveScene()];
      const dbg = sc && typeof sc.getDebugState === 'function'
        ? sc.getDebugState()
        : (sc && typeof sc.getWorkshopState === 'function' ? sc.getWorkshopState() : {});
      const bounds = sc && typeof sc.getRelicBounds === 'function'
        ? sc.getRelicBounds()
        : (sc && typeof sc.getFocalRect === 'function' ? sc.getFocalRect() : null);
      return { dbg, bounds };
    }""")


def drag_scrub_pass(page, bounds: dict, rows: int = 8, cols: int = 8, reverse: bool = False):
    x0 = float(bounds['x']) + float(bounds['w']) * 0.06
    y0 = float(bounds['y']) + float(bounds['h']) * 0.06
    bw = float(bounds['w']) * 0.88
    bh = float(bounds['h']) * 0.88

    pts: list[tuple[float, float]] = []
    for r in range(rows):
        ty = y0 + bh * (r / max(1, rows - 1))
        row_pts = [
            (x0 + bw * (c / max(1, cols - 1)), ty)
            for c in range(cols)
        ]
        if r % 2 == 1:
            row_pts.reverse()
        pts.extend(row_pts)
    if reverse:
        pts.reverse()

    sx, sy = pts[0]
    page.mouse.move(sx, sy)
    page.mouse.down()
    for tx, ty in pts[1:]:
        page.mouse.move(tx, ty, steps=2)
    page.mouse.up()
    page.wait_for_timeout(140)


def scrub_workshop_to_climax(page, verify_auto_switches: bool = False) -> dict:
    """Perform real mouse drags across the relic through all 3 layers until climax & btn_workshop_sell."""
    # Ensure offscreen canvases & relic texture are completely initialized before scrubbing
    page.wait_for_function(
        """() => {
          const sc = window.__SH_V4__.getActiveSceneInstance
            ? window.__SH_V4__.getActiveSceneInstance()
            : window.__SH_V4__.scenes?.[window.__SH_V4__.getActiveScene()];
          const st = sc && sc.getWorkshopState ? sc.getWorkshopState() : null;
          return !!(st && st.surfacesReady);
        }""",
        timeout=10000,
    )
    saw_tools: list[str] = []

    def cur_tool() -> str:
        st = get_workshop_debug(page)['dbg']
        return str(st.get('activeTool') or st.get('tool') or st.get('currentTool') or '')

    def is_finished() -> bool:
        rep = get_audit(page)
        if find_interactive(rep, 'btn_workshop_sell'):
            return True
        st = get_workshop_debug(page)['dbg']
        return bool(st.get('climaxDone') or st.get('completed') or st.get('finished'))

    initial_tool = cur_tool()
    if initial_tool:
        saw_tools.append(initial_tool)

    for attempt in range(36):
        if is_finished():
            break
        info = get_workshop_debug(page)
        bounds = info['bounds']
        assert rect_valid(bounds), f"Invalid workshop relic bounds: {info}"
        t_before = cur_tool()
        if t_before and (not saw_tools or saw_tools[-1] != t_before):
            saw_tools.append(t_before)

        drag_scrub_pass(page, bounds, rows=8, cols=8, reverse=(attempt % 2 == 1))
        page.wait_for_timeout(240)

        t_after = cur_tool()
        if t_after and (not saw_tools or saw_tools[-1] != t_after):
            saw_tools.append(t_after)

        # Wait briefly if 92% auto-finish wind-sweep or climax animation is playing
        st = get_workshop_debug(page)['dbg']
        if st.get('phase') in ('climax', 'ready') or st.get('climaxActive') or st.get('inClimax') or st.get('allCleaned'):
            break
        if st.get('phase') == 'wind_sweep':
            page.wait_for_timeout(520)

    # Wait up to 7s for 3s climax sequence -> Grade Seal -> btn_workshop_sell
    try:
        wait_interactive(page, 'btn_workshop_sell', require_enabled=True, timeout_ms=7000)
    except AssertionError as exc:
        raise AssertionError(f"{exc} | workshopState={get_workshop_debug(page)['dbg']}") from exc
    page.wait_for_timeout(250)
    final_dbg = get_workshop_debug(page)['dbg']

    if verify_auto_switches:
        expected_seq = ['sponge', 'brush', 'polish']
        cleared_map = final_dbg.get('layerCleared') or {}
        all_cleared = all(cleared_map.get(k) for k in ('grime', 'rust', 'polish'))
        for tool in expected_seq:
            assert tool in saw_tools or all_cleared, (
                f"Expected workshop auto-switch through {expected_seq}, saw={saw_tools}, final={final_dbg}"
            )
    return {'saw_tools': saw_tools, 'final': final_dbg}


def complete_auction_and_win(page, capture_shot: Path | None = None) -> dict:
    """In Auction scene: wait/sweep flashlight to narrow Est. Value, capture optional shot, bid & win."""
    wait_scene(page, 'auction')
    # Let 1s shutter roll up
    page.wait_for_timeout(1200)

    def auc_dbg() -> dict:
        return page.evaluate("""() => {
          const sc = window.__SH_V4__.getActiveSceneInstance
            ? window.__SH_V4__.getActiveSceneInstance()
            : window.__SH_V4__.scenes?.[window.__SH_V4__.getActiveScene()];
          return sc && typeof sc.getDebugState === 'function' ? sc.getDebugState() : {};
        }""")

    before = auc_dbg()
    # Wait through auto-sweep + actively move mouse across locker focal area to ensure clues trigger
    focal = page.evaluate("""() => {
      const sc = window.__SH_V4__.getActiveSceneInstance
        ? window.__SH_V4__.getActiveSceneInstance()
        : window.__SH_V4__.scenes?.[window.__SH_V4__.getActiveScene()];
      return sc && typeof sc.getFocalRect === 'function' ? sc.getFocalRect() : null;
    }""")
    if rect_valid(focal):
        for fx_frac, fy_frac in [(0.3, 0.45), (0.5, 0.52), (0.7, 0.45)]:
            page.mouse.move(
                focal['x'] + focal['w'] * fx_frac,
                focal['y'] + focal['h'] * fy_frac,
                steps=8,
            )
            page.wait_for_timeout(350)
    page.wait_for_timeout(1400)
    after_peek = auc_dbg()

    if capture_shot is not None:
        wait_interactive(page, 'btn_auction_bid', require_enabled=False, timeout_ms=6000)
        page.screenshot(path=str(capture_shot))

    # Bid until we hold high bid and timer/gavel resolves in our favor
    deadline = time.monotonic() + 30.0
    bids_placed = 0
    while time.monotonic() < deadline:
        act = page.evaluate("() => window.__SH_V4__.gameState.act")
        if act == 'workshop':
            break
        rep = get_audit(page)
        bid_btn = find_interactive(rep, 'btn_auction_bid')
        next_btn = find_interactive(rep, 'btn_auction_next')
        if next_btn and next_btn.get('enabled', True):
            # In case a rival outbid us unexpectedly, move to next locker and keep going
            click_control(page, 'btn_auction_next', use_mouse=True)
            page.wait_for_timeout(1200)
            continue
        if bid_btn and bid_btn.get('enabled', True):
            dbg = auc_dbg()
            leader = dbg.get('leader') or dbg.get('highBidder') or ''
            if leader != 'player':
                click_control(page, 'btn_auction_bid', use_mouse=True)
                bids_placed += 1
        page.wait_for_timeout(300)

    wait_scene(page, 'workshop', timeout_ms=10000)
    return {'before': before, 'after_peek': after_peek, 'bids_placed': bids_placed}


def static_audio_audit():
    """Verify ZERO playTone / createOscillator anywhere in client/v4/src/*.js."""
    assert V4_SRC_DIR.exists(), f"Missing V4 source directory: {V4_SRC_DIR}"
    js_files = sorted(V4_SRC_DIR.glob('*.js'))
    assert len(js_files) >= 6, f"Expected V4 JS modules in {V4_SRC_DIR}, found {[p.name for p in js_files]}"
    violations = []
    for js_file in js_files:
        text = js_file.read_text(encoding='utf-8')
        if re.search(r'\bplayTone\b', text):
            violations.append(f"{js_file.name}: contains playTone")
        if re.search(r'\bcreateOscillator\b', text):
            violations.append(f"{js_file.name}: contains createOscillator")
    assert not violations, f"Forbidden synthesized oscillator/playTone found: {violations}"


def audit_texts_and_layout(page, vw: int, vh: int, lang: str, screen: str) -> dict:
    """Run strict Spec 12.1 #2, #3, #4 checks on current screen."""
    report = get_audit(page)
    texts = report.get('texts', [])
    interactives = report.get('interactives', [])
    overlays = report.get('overlays', {}) or {}

    ctx = f"{vw}x{vh} lang={lang} screen={screen}"

    # CHECK 4: STRICT ZERO TEXT-TRUNCATION GATE
    text_failures = []
    for entry in texts:
        txt = str(entry.get('text', ''))
        if not txt.strip():
            continue
        tid = entry.get('id', '?')
        actual_w = float(entry.get('actualW', 0))
        max_w = entry.get('maxW')
        truncated = bool(entry.get('truncated', False))
        if truncated:
            text_failures.append(f"truncated=True id={tid!r} text={txt!r} actualW={actual_w:.1f} maxW={max_w}")
        if max_w is not None and float(max_w) > 0 and actual_w > float(max_w) + 1.0:
            text_failures.append(f"overflow id={tid!r} text={txt!r} actualW={actual_w:.1f} > maxW={float(max_w):.1f}+1")
        if '...' in txt or '…' in txt:
            text_failures.append(f"ellipsis id={tid!r} text={txt!r}")
        if lang in ('en', 'es') and CJK_RE.search(txt):
            text_failures.append(f"CJK_in_{lang} id={tid!r} text={txt!r}")
        if EMOJI_RE.search(txt):
            text_failures.append(f"emoji id={tid!r} text={txt!r}")

    assert not text_failures, f"[Check 4 FAIL @ {ctx}] Text violations:\n  - " + "\n  - ".join(text_failures)

    # CHECK 5A: STRICT IN-BOUNDS & >=44x44 TOUCH TARGET GATE
    touch_failures = []
    for ctrl in interactives:
        cid = ctrl.get('id', '?')
        x, y, w, h = float(ctrl['x']), float(ctrl['y']), float(ctrl['w']), float(ctrl['h'])
        if x < -1.0 or y < -1.0 or x + w > vw + 1.0 or y + h > vh + 1.0:
            touch_failures.append(f"out_of_bounds id={cid!r} rect=({x:.1f},{y:.1f},{w:.1f},{h:.1f}) vp={vw}x{vh}")
        if w < 43.5 or h < 43.5:
            touch_failures.append(f"too_small(<44px) id={cid!r} size={w:.1f}x{h:.1f}")

    assert not touch_failures, f"[Check 5 FAIL @ {ctx}] Touch target violations:\n  - " + "\n  - ".join(touch_failures)

    # CHECK 5B: STRICT ZERO OVERLAP GATE (Toast & Floating cash deltas vs Cash pill, focal, main buttons)
    overlap_failures = []
    toast_rect = overlays.get('toastRect')
    float_rects = overlays.get('floatRects') or []
    cash_rect = overlays.get('cashRect')
    focal_rect = overlays.get('focalRect')
    main_btn_rects = overlays.get('mainButtonRects') or []

    # On modal screens, focalRect is behind the modal; only check toast/floats vs cash & main buttons
    if rect_valid(toast_rect):
        if rects_intersect(toast_rect, cash_rect):
            overlap_failures.append(f"toast intersects cashRect: toast={toast_rect} cash={cash_rect}")
        if screen != 'upgrade_modal' and rects_intersect(toast_rect, focal_rect):
            overlap_failures.append(f"toast intersects focalRect: toast={toast_rect} focal={focal_rect}")
        for idx, mb in enumerate(main_btn_rects):
            if rects_intersect(toast_rect, mb):
                overlap_failures.append(f"toast intersects mainButton[{idx}]: toast={toast_rect} btn={mb}")

    for fidx, fr in enumerate(float_rects):
        if not rect_valid(fr):
            continue
        if rects_intersect(fr, cash_rect):
            overlap_failures.append(f"float[{fidx}] intersects cashRect: float={fr} cash={cash_rect}")
        if screen != 'upgrade_modal' and rects_intersect(fr, focal_rect):
            overlap_failures.append(f"float[{fidx}] intersects focalRect: float={fr} focal={focal_rect}")
        for idx, mb in enumerate(main_btn_rects):
            if rects_intersect(fr, mb):
                overlap_failures.append(f"float[{fidx}] intersects mainButton[{idx}]: float={fr} btn={mb}")

    assert not overlap_failures, f"[Check 5 FAIL @ {ctx}] Overlap violations:\n  - " + "\n  - ".join(overlap_failures)

    return {'texts': len(texts), 'interactives': len(interactives)}


def main():
    assert BUILT_HTML.exists(), f"Missing V4 built HTML: {BUILT_HTML}"
    built_size = BUILT_HTML.stat().st_size
    assert built_size < 18 * 1024 * 1024, f"Built HTML exceeds 18 MiB: {built_size} bytes"
    SHOT_DIR.mkdir(parents=True, exist_ok=True)

    static_audio_audit()

    server = start_server()
    base_url = f"http://127.0.0.1:{server.server_port}/crazygames_build/index.html"
    esm_url = f"http://127.0.0.1:{server.server_port}/v4/index.html"

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path=CHROME_EXECUTABLE if Path(CHROME_EXECUTABLE).exists() else None,
                args=CHROME_ARGS,
            )
            context = browser.new_context(viewport={'width': 1280, 'height': 720}, locale='en-US')
            context.route(
                "https://sdk.crazygames.com/crazygames-sdk-v3.js",
                lambda route: route.fulfill(
                    status=200,
                    content_type="application/javascript",
                    body=SDK_STUB_SCRIPT,
                ),
            )

            page = context.new_page()
            errors: list[str] = []
            page.on('pageerror', lambda err: errors.append(f'pageerror: {err}'))
            page.on('console', lambda msg: errors.append(f'console.{msg.type}: {msg.text}') if msg.type == 'error' else None)

            # =========================================================================
            # CHECK 1: Boot (<5s), Stage-0 FTUE, SDK Basic Compliance, Modal, Mute, ESM
            # =========================================================================
            page.goto(base_url, wait_until='domcontentloaded')
            boot_s = wait_boot(page, timeout_ms=12000)
            assert boot_s < 5.0, f"First-paint boot exceeded 5.0s target: {boot_s:.2f}s"

            boot_info = page.evaluate("""() => ({
              act: window.__SH_V4__.gameState.act,
              relicKey: window.__SH_V4__.gameState.episode?.relicKey,
              episodesCompleted: window.__SH_V4__.gameState.episodesCompleted,
              cgCalls: window.__cgCalls
            })""")
            assert boot_info['act'] == 'workshop', f"Expected Stage 0 boot on workshop, got {boot_info}"
            assert boot_info['relicKey'] == 'gramophone', f"Expected starter gramophone, got {boot_info}"
            assert boot_info['cgCalls']['loadingStop'] >= 1, f"loadingStop not called: {boot_info}"
            assert boot_info['cgCalls']['gameplayStart'] >= 1, f"gameplayStart not called: {boot_info}"
            assert len(boot_info['cgCalls']['adsRequested']) == 0, f"Ads requested in Basic mode: {boot_info}"

            # Capture Stage 0 Gramophone Workshop (before first touch so figure-8 hand is visible)
            page.screenshot(path=str(SHOT_DIR / 'v4-stage0-workshop-1280x720.png'))

            # Modal open/close triggers gameplayStop / gameplayStart
            prev_stops = boot_info['cgCalls']['gameplayStop']
            prev_starts = boot_info['cgCalls']['gameplayStart']
            click_control(page, 'btn_hud_menu', use_mouse=True)
            page.wait_for_timeout(120)
            after_open = page.evaluate("() => window.__cgCalls")
            assert after_open['gameplayStop'] > prev_stops, f"Opening menu modal did not call gameplayStop: {after_open}"
            click_control(page, 'btn_modal_close', use_mouse=True)
            page.wait_for_timeout(1150)
            after_close = page.evaluate("() => window.__cgCalls")
            assert after_close['gameplayStart'] > prev_starts, f"Closing menu modal did not call gameplayStart: {after_close}"

            # Platform mute sync
            page.evaluate("() => window.__triggerCgMute(true)")
            assert page.evaluate("() => !!window.__SH_V4__.audio.externalMuted") is True, "Mute true did not sync"
            page.evaluate("() => window.__triggerCgMute(false)")
            assert page.evaluate("() => !!window.__SH_V4__.audio.externalMuted") is False, "Mute false did not sync"

            # ESM /v4/index.html zero-404 / zero-error check (separate context so main page stays foreground!)
            esm_ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, locale='en-US')
            esm_ctx.route(
                "https://sdk.crazygames.com/crazygames-sdk-v3.js",
                lambda route: route.fulfill(
                    status=200,
                    content_type="application/javascript",
                    body=SDK_STUB_SCRIPT,
                ),
            )
            esm_page = esm_ctx.new_page()
            esm_errors: list[str] = []
            esm_page.on('pageerror', lambda err: esm_errors.append(f'esm.pageerror: {err}'))
            esm_page.on('console', lambda msg: esm_errors.append(f'esm.{msg.type}: {msg.text}') if msg.type == 'error' else None)
            esm_page.on('response', lambda r: esm_errors.append(f'esm.http.{r.status}: {r.url}') if r.status >= 400 else None)
            esm_page.goto(esm_url, wait_until='domcontentloaded')
            wait_boot(esm_page)
            assert len(esm_errors) == 0, f"ESM /v4/index.html errors: {esm_errors}"
            esm_ctx.close()
            page.bring_to_front()

            print(
                f"[Check 1 PASS] Boot={boot_s:.2f}s (<5s), Stage-0 Gramophone, SDK Basic "
                f"(0 ads, modal pause/resume, mute sync), ESM /v4/ 0 errors, 0 playTone/oscillators"
            )

            # =========================================================================
            # CHECK 2: Workshop Multi-Layer Scrubbing & Climax
            # =========================================================================
            ws_res = scrub_workshop_to_climax(page, verify_auto_switches=True)
            page.screenshot(path=str(SHOT_DIR / 'v4-workshop-climax-1280x720.png'))
            grade = ws_res['final'].get('grade') or page.evaluate("() => window.__SH_V4__.gameState.episode?.grade")
            assert grade in ('S', 'A', 'B', 'C'), f"Missing valid Grade Seal after climax: {ws_res}, grade={grade}"
            print(f"[Check 2 PASS] Workshop 3-layer scrubbing -> auto-switches {ws_res['saw_tools']} -> Climax Grade={grade} -> btn_workshop_sell")

            # =========================================================================
            # CHECK 3: Full 3-Loop Gameplay & Persistence
            # =========================================================================
            # Loop 1: Counter -> Haggle -> Sell -> Upgrade Modal -> Auction -> Workshop
            click_control(page, 'btn_workshop_sell', use_mouse=True)
            wait_scene(page, 'counter')
            # Wait for buyer slide-in + value bubbles to pop
            page.wait_for_timeout(1600)
            wait_interactive(page, 'btn_counter_sell', require_enabled=True, timeout_ms=6000)
            page.screenshot(path=str(SHOT_DIR / 'v4-counter-1280x720.png'))

            cash_before_sale1 = page.evaluate("() => window.__SH_V4__.gameState.cash")
            # Try 1 haggle then sell
            haggle_btn = find_interactive(get_audit(page), 'btn_counter_haggle')
            if haggle_btn and haggle_btn.get('enabled', True):
                click_control(page, 'btn_counter_haggle', use_mouse=True)
                page.wait_for_timeout(500)
            click_control(page, 'btn_counter_sell', use_mouse=True)
            page.wait_for_timeout(1100)
            cash_after_sale1 = page.evaluate("() => window.__SH_V4__.gameState.cash")
            assert cash_after_sale1 > cash_before_sale1, (
                f"Cash did not increase after selling at counter: {cash_before_sale1} -> {cash_after_sale1}"
            )

            # Open Upgrade Modal, screenshot, buy an upgrade, close modal
            click_control(page, 'btn_counter_upgrade', use_mouse=True)
            page.wait_for_timeout(250)
            wait_interactive(page, 'btn_upg_radius', require_enabled=False, timeout_ms=4000)
            page.screenshot(path=str(SHOT_DIR / 'v4-upgrade-modal-1280x720.png'))

            upg_before = page.evaluate("() => ({ ...window.__SH_V4__.gameState.upgrades })")
            bought_upg = False
            for upg_id in ('btn_upg_radius', 'btn_upg_power', 'btn_upg_patience'):
                btn = find_interactive(get_audit(page), upg_id)
                if btn and btn.get('enabled', True):
                    click_control(page, upg_id, use_mouse=True)
                    page.wait_for_timeout(200)
                    bought_upg = True
                    break
            upg_after = page.evaluate("() => ({ ...window.__SH_V4__.gameState.upgrades })")
            assert bought_upg and upg_after != upg_before, (
                f"Failed to purchase any upgrade in Upgrade Modal: before={upg_before} after={upg_after}"
            )
            click_control(page, 'btn_modal_close', use_mouse=True)
            page.wait_for_timeout(300)

            # Proceed to Auction 1 (Loop 1 -> Loop 2)
            click_control(page, 'btn_counter_next', use_mouse=True)
            auc1 = complete_auction_and_win(page, capture_shot=SHOT_DIR / 'v4-auction-1280x720.png')

            # Loop 2: Workshop -> Counter -> Auction -> Workshop
            scrub_workshop_to_climax(page, verify_auto_switches=False)
            click_control(page, 'btn_workshop_sell', use_mouse=True)
            wait_scene(page, 'counter')
            page.wait_for_timeout(1500)
            click_control(page, 'btn_counter_sell', use_mouse=True)
            page.wait_for_timeout(900)
            click_control(page, 'btn_counter_next', use_mouse=True)
            complete_auction_and_win(page)

            # Loop 3: Workshop -> Counter -> Auction -> Workshop
            scrub_workshop_to_climax(page, verify_auto_switches=False)
            click_control(page, 'btn_workshop_sell', use_mouse=True)
            wait_scene(page, 'counter')
            page.wait_for_timeout(1500)
            click_control(page, 'btn_counter_sell', use_mouse=True)
            page.wait_for_timeout(900)
            click_control(page, 'btn_counter_next', use_mouse=True)
            complete_auction_and_win(page)

            # Save & verify persistence across full page reload
            pre_reload = page.evaluate("""() => {
              window.__SH_V4__.saveStateNow();
              const st = window.__SH_V4__.gameState;
              return {
                cash: st.cash,
                upgrades: { ...st.upgrades },
                collection: { ...st.collection },
                episodesCompleted: st.episodesCompleted
              };
            }""")
            assert pre_reload['episodesCompleted'] >= 3, f"Expected >=3 completed loops, got {pre_reload}"
            assert len(pre_reload['collection']) >= 1, f"Expected >=1 collected A/S relic, got {pre_reload}"

            page.reload(wait_until='domcontentloaded')
            wait_boot(page)
            post_reload = page.evaluate("""() => {
              const st = window.__SH_V4__.gameState;
              return {
                cash: st.cash,
                upgrades: { ...st.upgrades },
                collection: { ...st.collection },
                episodesCompleted: st.episodesCompleted
              };
            }""")
            assert post_reload == pre_reload, f"Reload persistence mismatch:\n  before={pre_reload}\n  after={post_reload}"
            assert len(errors) == 0, f"Console/Page errors during Checks 1-3: {errors}"
            print(
                f"[Check 3 PASS] 3 full loops completed (cash=${post_reload['cash']}, "
                f"upgrades={post_reload['upgrades']}, collection={post_reload['collection']}), "
                f"reload persistence verified, 0 errors (auc1 bids={auc1['bids_placed']})"
            )

            # =========================================================================
            # CHECKS 4 & 5: 6 Viewports x 3 Languages x 4 Screens
            #   Strict Zero-Truncation Gate + Strict >=44px Touch Target & Zero-Overlap Gate
            # =========================================================================
            matrix_checks = 0
            total_texts_audited = 0
            total_controls_audited = 0

            for vw, vh in VIEWPORTS:
                page.set_viewport_size({'width': vw, 'height': vh})
                page.wait_for_timeout(220)

                for lang in LANGUAGES:
                    page.evaluate("(l) => window.__SH_V4__.applyLanguage(l)", lang)
                    page.wait_for_timeout(120)

                    for screen in SCREENS:
                        if screen == 'upgrade_modal':
                            page.evaluate("() => window.__SH_V4__.openUpgradeModal()")
                            page.wait_for_timeout(200)
                        else:
                            page.evaluate("""(sc) => {
                              window.__SH_V4__.closeModal();
                              window.__SH_V4__.switchScene(sc, { instant: true });
                            }""", screen)
                            page.wait_for_timeout(320)

                        # Trigger a non-destructive toast + floating cash delta if hooks exist
                        # so Check 5 actively verifies their rects against cash/focal/buttons!
                        page.evaluate("""() => {
                          const s = window.__SH_V4__;
                          if (typeof s.showToast === 'function') s.showToast('QA Check');
                          if (typeof s.spawnCashFloat === 'function') s.spawnCashFloat(120);
                        }""")
                        page.wait_for_timeout(80)

                        # Capture required responsive & i18n screenshots cleanly (without synthetic QA toast)
                        shot_name = None
                        if (vw, vh) == (360, 640) and lang == 'en' and screen == 'workshop':
                            shot_name = 'v4-mobile-workshop-360x640.png'
                        elif (vw, vh) == (360, 640) and lang == 'en' and screen == 'auction':
                            shot_name = 'v4-mobile-auction-360x640.png'
                        elif (vw, vh) == (360, 640) and lang == 'en' and screen == 'counter':
                            shot_name = 'v4-mobile-counter-360x640.png'
                        elif (vw, vh) == (360, 640) and lang == 'es' and screen == 'workshop':
                            shot_name = 'v4-es-workshop-360x640.png'
                        elif (vw, vh) == (1280, 720) and lang == 'zh' and screen == 'counter':
                            shot_name = 'v4-zh-counter-1280x720.png'

                        stats = audit_texts_and_layout(page, vw, vh, lang, screen)
                        matrix_checks += 1
                        total_texts_audited += stats['texts']
                        total_controls_audited += stats['interactives']

                        if shot_name is not None:
                            # Clear synthetic QA toast/float before capturing clean visual audit shot
                            page.evaluate("""() => {
                              const s = window.__SH_V4__;
                              if (s.shell && typeof s.shell.clearTransient === 'function') s.shell.clearTransient();
                            }""")
                            if screen == 'counter':
                                page.wait_for_timeout(900)
                            elif screen == 'auction':
                                page.wait_for_timeout(1200)
                            else:
                                page.wait_for_timeout(200)
                            page.screenshot(path=str(SHOT_DIR / shot_name))

                        if screen == 'upgrade_modal':
                            page.evaluate("() => window.__SH_V4__.closeModal()")
                            page.wait_for_timeout(100)

            assert len(errors) == 0, f"Console/Page errors during Checks 4-5: {errors}"
            print(
                f"[Check 4 & 5 PASS] Matrix {matrix_checks}/72 views (6 viewports x 3 langs x 4 screens): "
                f"{total_texts_audited} texts (0 truncated, 0 ellipsis, 0 CJK/emoji leaks), "
                f"{total_controls_audited} controls (100% in-bounds & >=44x44, 0 overlaps)"
            )

            expected_shots = [
                'v4-stage0-workshop-1280x720.png',
                'v4-workshop-climax-1280x720.png',
                'v4-auction-1280x720.png',
                'v4-counter-1280x720.png',
                'v4-upgrade-modal-1280x720.png',
                'v4-mobile-workshop-360x640.png',
                'v4-mobile-auction-360x640.png',
                'v4-mobile-counter-360x640.png',
                'v4-es-workshop-360x640.png',
                'v4-zh-counter-1280x720.png',
            ]
            missing = [n for n in expected_shots if not (SHOT_DIR / n).exists()]
            assert not missing, f"Missing expected V4 verification screenshots: {missing}"
            print(f"[ALL V4 CHECKS 1-5 PASS] Saved all {len(expected_shots)} screenshots to {SHOT_DIR}")

            context.close()
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
