/* ==========================================================================
   يومي — Dynamic Adaptive Color Engine
   Allows ANY hex color for background & every section while keeping
   automatic readability, harmony, and cozy visual balance.
   ========================================================================== */

window.YawmiColors = (function () {
  const DEFAULT_THEME = {
    background: '#FAF5EE',
    sections: {
      work: '#B87D4B',      // Warm Caramel
      home: '#6E8B74',      // Calm Warm Olive / Sage
      sports: '#C96F4B',    // Warm Terracotta
      skincare: '#C4848B'   // Soft Dusty Rose
    }
  };

  const BACKGROUND_PRESETS = [
    { name: 'كريمي دافئ (افتراضي)', hex: '#FAF5EE' },
    { name: 'رملي ناعم', hex: '#F3E9DC' },
    { name: 'خوخي خفيف', hex: '#FBF0EB' },
    { name: 'مريمي هادئ', hex: '#F1F5F0' },
    { name: 'لافندر ناعم', hex: '#F4F1F8' },
    { name: 'أزرق سماوي هادئ', hex: '#EFF4F8' },
    { name: 'ليلي دافئ', hex: '#1F1B18' },
    { name: 'كحلي ليلي', hex: '#161C26' }
  ];

  const SECTION_PRESETS = [
    '#B87D4B', // Caramel
    '#C96F4B', // Terracotta
    '#D49A6A', // Warm Sand
    '#C4848B', // Dusty Rose
    '#B56576', // Rose Berry
    '#6E8B74', // Warm Sage
    '#4F7A65', // Forest Calm
    '#5B8291', // Muted Teal
    '#5D739B', // Soft Indigo
    '#8B6F9E', // Warm Plum
    '#A47551', // Espresso Brown
    '#C79A3B'  // Warm Honey Gold
  ];

  function normalizeHex(hex) {
    if (!hex || typeof hex !== 'string') return '#FAF5EE';
    let clean = hex.trim();
    if (!clean.startsWith('#')) clean = '#' + clean;
    if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
      clean = '#' + clean[1] + clean[1] + clean[2] + clean[2] + clean[3] + clean[3];
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(clean)) return '#FAF5EE';
    return clean.toUpperCase();
  }

  function hexToRgb(hex) {
    const clean = normalizeHex(hex).slice(1);
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function rgbToRgba(rgb, alpha) {
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }

  function mixHex(hexA, hexB, weightA) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const w = Math.max(0, Math.min(1, weightA));
    const r = Math.round(a.r * w + b.r * (1 - w));
    const g = Math.round(a.g * w + b.g * (1 - w));
    const bl = Math.round(a.b * w + b.b * (1 - w));
    return (
      '#' +
      [r, g, bl]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }

  function getLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const toLinear = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  }

  function isDarkColor(hex) {
    return getLuminance(hex) < 0.34;
  }

  function getContrastText(hex) {
    return getLuminance(hex) < 0.44 ? '#FFFFFF' : '#251E18';
  }

  function applyBackgroundTheme(bgHex) {
    const safeBg = normalizeHex(bgHex || DEFAULT_THEME.background);
    const dark = isDarkColor(safeBg);
    const root = document.documentElement;

    root.style.setProperty('--bg-main', safeBg);

    if (dark) {
      root.style.setProperty('--bg-surface', 'rgba(255, 255, 255, 0.08)');
      root.style.setProperty('--bg-surface-strong', 'rgba(255, 255, 255, 0.13)');
      root.style.setProperty('--bg-subtle', 'rgba(255, 255, 255, 0.09)');
      root.style.setProperty('--border-soft', 'rgba(255, 255, 255, 0.14)');
      root.style.setProperty('--border-strong', 'rgba(255, 255, 255, 0.25)');
      root.style.setProperty('--text-primary', '#F8F3EC');
      root.style.setProperty('--text-secondary', '#CFC4B8');
      root.style.setProperty('--text-muted', '#A5998D');
      root.style.setProperty('--status-progress-bg', 'rgba(244, 178, 86, 0.18)');
      root.style.setProperty('--status-progress-text', '#F8C67D');
      root.style.setProperty('--status-progress-border', 'rgba(244, 178, 86, 0.36)');
      root.style.setProperty('--status-done-bg', 'rgba(116, 198, 146, 0.18)');
      root.style.setProperty('--status-done-text', '#9FE0B6');
      root.style.setProperty('--status-done-border', 'rgba(116, 198, 146, 0.36)');
    } else {
      root.style.setProperty('--bg-surface', 'rgba(255, 255, 255, 0.78)');
      root.style.setProperty('--bg-surface-strong', 'rgba(255, 255, 255, 0.94)');
      root.style.setProperty('--bg-subtle', 'rgba(92, 72, 54, 0.07)');
      root.style.setProperty('--border-soft', 'rgba(92, 72, 54, 0.14)');
      root.style.setProperty('--border-strong', 'rgba(92, 72, 54, 0.24)');
      root.style.setProperty('--text-primary', '#2C231C');
      root.style.setProperty('--text-secondary', '#645548');
      root.style.setProperty('--text-muted', '#8A7A6C');
      root.style.setProperty('--status-progress-bg', 'rgba(217, 138, 43, 0.14)');
      root.style.setProperty('--status-progress-text', '#9E5E0E');
      root.style.setProperty('--status-progress-border', 'rgba(217, 138, 43, 0.34)');
      root.style.setProperty('--status-done-bg', 'rgba(74, 139, 98, 0.14)');
      root.style.setProperty('--status-done-text', '#2F6F47');
      root.style.setProperty('--status-done-border', 'rgba(74, 139, 98, 0.34)');
    }

    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) metaTheme.setAttribute('content', safeBg);
  }

  function getSectionStyleVars(accentHex, bgHex) {
    const accent = normalizeHex(accentHex);
    const bg = normalizeHex(bgHex || DEFAULT_THEME.background);
    const darkBg = isDarkColor(bg);
    const accentRgb = hexToRgb(accent);

    // Ensure accent stands out softly against dark or light page backgrounds
    const readableAccent = darkBg && getLuminance(accent) < 0.22
      ? mixHex(accent, '#FFFFFF', 0.58)
      : accent;

    const surface = darkBg
      ? mixHex(accent, bg, 0.16)
      : mixHex(accent, '#FFFFFF', 0.1);

    const border = rgbToRgba(hexToRgb(readableAccent), darkBg ? 0.34 : 0.28);
    const badgeBg = rgbToRgba(hexToRgb(readableAccent), darkBg ? 0.22 : 0.14);
    const track = rgbToRgba(accentRgb, darkBg ? 0.22 : 0.16);
    const text = darkBg ? '#F8F3EC' : '#2C231C';
    const muted = darkBg ? '#CFC4B8' : '#65564A';
    const accentContrast = getContrastText(readableAccent);

    return [
      `--sec-accent: ${readableAccent}`,
      `--sec-accent-contrast: ${accentContrast}`,
      `--sec-surface: ${surface}`,
      `--sec-border: ${border}`,
      `--sec-badge-bg: ${badgeBg}`,
      `--sec-track: ${track}`,
      `--sec-text: ${text}`,
      `--sec-muted: ${muted}`
    ].join('; ');
  }

  function applyTheme(theme) {
    const safeTheme = theme || DEFAULT_THEME;
    applyBackgroundTheme(safeTheme.background);
    const primaryAccent = normalizeHex(safeTheme.sections?.work || DEFAULT_THEME.sections.work);
    const root = document.documentElement;
    root.style.setProperty('--accent-warm', primaryAccent);
    root.style.setProperty('--accent-warm-soft', rgbToRgba(hexToRgb(primaryAccent), 0.15));
    root.style.setProperty('--accent-warm-contrast', getContrastText(primaryAccent));
  }

  return {
    DEFAULT_THEME,
    BACKGROUND_PRESETS,
    SECTION_PRESETS,
    normalizeHex,
    isDarkColor,
    getContrastText,
    getSectionStyleVars,
    applyTheme
  };
})();
