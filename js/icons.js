// @ts-check
// Drawings on the buttons that have no text.
const svg = (/** @type {string} */ body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const line = (/** @type {string} */ d) =>
  `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (/** @type {string} */ d) => `<path d="${d}" fill="currentColor"/>`;

/** @type {Record<string, string>} */
export const ICONS = {
  power: svg(line('M12 3v9M7 6.2a8 8 0 1 0 10 0')),
  mute: svg(line('M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11M3.5 3.5l17 17')),
  back: svg(line('M9.5 5 4.5 10l5 5M4.5 10H14a5.5 5.5 0 0 1 5.5 5.5V19')),
  previous: svg(solid('M3 6h2.2v12H3zM13 6v12l-7.4-6zM21 6v12l-7.6-6z')),
  play: svg(solid('M3 5.5v13l9.5-6.5zM14.5 6h2.4v12h-2.4zM19 6h2.4v12H19z')),
  next: svg(solid('M18.8 6H21v12h-2.2zM11 6v12l7.4-6zM3 6v12l7.6-6z')),
};
