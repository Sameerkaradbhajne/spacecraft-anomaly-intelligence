/**
 * Strict monochrome design tokens for Spacecraft Anomaly Intelligence.
 * Only the 10 approved greyscale hex values are permitted anywhere in the app.
 */

export const PALETTE = {
  black: '#000000',
  void: '#0A0A0A',
  ink: '#111111',
  graphite: '#1A1A1A',
  rule: '#2A2A2A',
  ash: '#6B6B6B',
  silver: '#A3A3A3',
  mist: '#D4D4D4',
  paper: '#F2F2F2',
  white: '#FFFFFF',
};

export const FONTS = {
  display: '"Instrument Serif", Georgia, serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
};

export const TYPE_SCALE = {
  hero: 'clamp(4rem, 11vw, 11.25rem)', // 64px -> 180px
  h1: 'clamp(3rem, 7vw, 6rem)',
  h2: 'clamp(2.25rem, 4.5vw, 4rem)',
  h3: 'clamp(1.5rem, 2.5vw, 2.25rem)',
  label: '0.6875rem', // 11px
  micro: '0.625rem', // 10px
  body: '0.8125rem', // 13px
  stat: 'clamp(2rem, 3.5vw, 3.25rem)',
};

export const SPACING = {
  navHeight: '56px',
  sectionY: 'clamp(4rem, 8vw, 7.5rem)',
  gutter: '1px',
  panelPad: '1.25rem',
  containerMax: '1600px',
};

export const MOTION = {
  easeOut: [0.22, 1, 0.36, 1],
  revealDuration: 0.5,
  lineDuration: 0.7,
  invertTransition: '120ms linear',
};

export const CHART_MONOCHROME = {
  dark: {
    bg: PALETTE.black,
    paper: PALETTE.void,
    grid: PALETTE.rule,
    axis: PALETTE.ash,
    text: PALETTE.silver,
    textStrong: PALETTE.white,
    series: [
      { color: PALETTE.white, dash: 'solid', width: 1.75 },
      { color: PALETTE.mist, dash: 'dash', width: 1.25 },
      { color: PALETTE.silver, dash: 'dot', width: 1.25 },
      { color: PALETTE.ash, dash: 'dashdot', width: 1.25 },
    ],
  },
  light: {
    bg: PALETTE.white,
    paper: PALETTE.paper,
    grid: PALETTE.mist,
    axis: PALETTE.ash,
    text: PALETTE.ash,
    textStrong: PALETTE.black,
    series: [
      { color: PALETTE.black, dash: 'solid', width: 1.75 },
      { color: PALETTE.graphite, dash: 'dash', width: 1.25 },
      { color: PALETTE.ash, dash: 'dot', width: 1.25 },
      { color: PALETTE.silver, dash: 'dashdot', width: 1.25 },
    ],
  },
};
