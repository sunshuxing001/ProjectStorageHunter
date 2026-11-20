// Crisp inline SVG icon library — zero native OS emojis.
const ICON_PATHS = {
  gavel: '<path d="M14 4l6 6-2.5 2.5-6-6L14 4zM8.5 9.5l6 6-2 2-6-6 2-2zM4 20h10v2H4v-2zm5.5-7.5l-5.5 5.5 2 2 5.5-5.5-2-2z"/>',
  flashlight: '<path d="M6 2h12v4l-2 3v13H8V9L6 6V2zm5 9v3h2v-3h-2z"/>',
  loupe: '<path d="M10.5 3a7.5 7.5 0 105.02 13.08l4.7 4.7 1.42-1.42-4.7-4.7A7.5 7.5 0 0010.5 3zm0 2a5.5 5.5 0 110 11 5.5 5.5 0 010-11z"/>',
  uv: '<path d="M9 2h6v5l2 3v11a1 1 0 01-1 1H8a1 1 0 01-1-1V10l2-3V2zm2 10v6h2v-6h-2zm-5-2l-3-1m18 1l3-1"/>',
  sponge: '<rect x="3" y="6" width="18" height="12" rx="4"/><circle cx="8" cy="11" r="1.2" fill="#120e0b"/><circle cx="13" cy="10" r="1" fill="#120e0b"/><circle cx="16" cy="13" r="1.3" fill="#120e0b"/><circle cx="10" cy="14" r="1" fill="#120e0b"/>',
  brush: '<path d="M4 17l5-5 8-8 3 3-8 8-5 5H4v-3zm11-11l3 3"/>',
  polish: '<path d="M12 2l2.4 5.6L20 10l-5.6 2.4L12 18l-2.4-5.6L4 10l5.6-2.4L12 2zm7 14l1 2.5L22.5 19 20 20l-1 2.5L18 20l-2.5-1 2.5-1 1-2z"/>',
  oil: '<path d="M12 3s6 6.8 6 11a6 6 0 11-12 0c0-4.2 6-11 6-11zm-2 11a2 2 0 002 2"/>',
  kintsugi: '<path d="M4 20L10 13l3 2 7-11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="13" r="1.5"/>',
  swab: '<path d="M5 19L16 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="17.5" cy="6.5" rx="3.2" ry="2.2" transform="rotate(-45 17.5 6.5)"/>',
  solder: '<path d="M3 21l4-4 9-9 2 2-9 9-4 4H3zm13-13l3-3 2 2-3 3-2-2z"/>',
  power: '<path d="M12 2v9m-5.2-6.2a8 8 0 1010.4 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  stamp_real: '<path d="M9 3h6l-1 6h4a2 2 0 012 2v3H4v-3a2 2 0 012-2h4L9 3zM3 17h18v3H3v-3z"/>',
  stamp_fake: '<path d="M12 2L2 20h20L12 2zm0 6v6m0 3v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  chip: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3"/>',
  vault: '<path d="M3 9l9-6 9 6v2H3V9zm2 4h3v7H5v-7zm5.5 0h3v7h-3v-7zM16 13h3v7h-3v-7zM2 21h20v2H2v-2z"/>',
  shop: '<path d="M4 6h16l1 4H3l1-4zm1 5h14v9H5v-9zm4 3v6h6v-6H9z"/>',
  sound_on: '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 00-2.5-4.03v8.05A4.5 4.5 0 0016.5 12zM14 3.23v2.06a7 7 0 010 13.42v2.06a9 9 0 000-17.54z"/>',
  sound_off: '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3l3.5 3.5-1.4 1.4L15 13.4l-3.6 3.5-1.4-1.4 3.5-3.5-3.5-3.5 1.4-1.4L15 10.6l3.6-3.5 1.4 1.4L16.5 12z"/>',
  radar: '<path d="M12 2a10 10 0 1010 10h-2a8 8 0 11-8-8V2zm0 4a6 6 0 106 6h-2a4 4 0 11-4-4V6zm0 4a2 2 0 102 2 2 2 0 00-2-2z"/>',
  book: '<path d="M4 4a2 2 0 012-2h6v18H6a2 2 0 00-2 2V4zm16-2h-6v18h6a2 2 0 012 2V4a2 2 0 00-2-2z"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10m-2.5-7.5C9.5 8.1 10.6 7.5 12 7.5s2.5.6 2.5 1.8c0 2.5-5 1.7-5 4.4 0 1.2 1.1 1.8 2.5 1.8s2.5-.6 2.5-1.8" fill="none" stroke="#120e0b" stroke-width="1.8" stroke-linecap="round"/>',
  check: '<path d="M5 13l4 4L19 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  warn: '<path d="M12 3L2 20h20L12 3zm0 6v5m0 3.5h.01" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  video: '<path d="M3 6a2 2 0 012-2h10a2 2 0 012 2v3l4-2.5v11L17 15v1a2 2 0 01-2 2H5a2 2 0 01-2-2V6z"/>',
  lock: '<path d="M7 10V7a5 5 0 0110 0v3h2a1 1 0 011 1v9a1 1 0 01-1 1H5a1 1 0 01-1-1v-9a1 1 0 011-1h2zm2 0h6V7a3 3 0 00-6 0v3z"/>',
  arrow_right: '<path d="M5 12h14m-6-6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  key: '<path d="M7 14a5 5 0 113.9-8.1L21 16v4h-4v-2h-2v-2h-2.1A5 5 0 017 14zm0-6a2 2 0 100 4 2 2 0 000-4z"/>',
  scroll: '<path d="M6 3h11a3 3 0 013 3v11a3 3 0 01-3 3H7a3 3 0 01-3-3V6a3 3 0 012-2.83V3zm2 4v2h8V7H8zm0 4v2h8v-2H8zm0 4v2h5v-2H8z"/>',
  flame: '<path d="M12.5 2c1 3.6-2 5.4-2 8.2 0 1.4.9 2.3 2 2.3 1.3 0 2.2-1.2 2.2-3 2.5 2 3.8 4.4 3.8 7A6.5 6.5 0 116 14.2c0-2.5 1.4-4.7 3.2-6.7-.2 1.8.8 2.9 1.8 2.9-.2-2.6.8-5.7 1.5-8.4z"/>',
  pedestal: '<path d="M7 4h10l1 3H6l1-3zm1 4h8v10H8V8zm-3 11h14v3H5v-3z"/>',
  compass: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 8.5l-2.2 5.2-5.2 2.2 2.2-5.2 5.2-2.2z"/>',
  chest: '<path d="M4 7a3 3 0 013-3h10a3 3 0 013 3v3H4V7zm0 4h7v2h2v-2h7v8a1 1 0 01-1 1H5a1 1 0 01-1-1v-8z"/>',
  star: '<path d="M12 2l2.6 6.1L21 9l-4.8 4.4L17.4 20 12 16.6 6.6 20l1.2-6.6L3 9l6.4-.9L12 2z"/>',
  quote: '<path d="M5 7h5v6H7v3h2v2H5V7zm9 0h5v6h-3v3h2v2h-4V7z"/>'
};

export function iconSvg(name, cls = '') {
  const body = ICON_PATHS[name] || ICON_PATHS.gavel;
  return `<svg class="sh-ico ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;
}
