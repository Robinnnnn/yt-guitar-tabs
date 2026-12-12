// A skin is data only. Layout, playback, and the score stay under player control.
export const themes = [
  {
    id: 'nocturne',
    name: 'Nocturne',
    title: 'serif',
    background: 5,
    strings: 83,
    contrast: 1,
    glow: 1,
    hues: [332, 203, 25, 163, 274, 48, 230],
  },
  {
    id: 'studio',
    name: 'Studio',
    title: 'sans',
    background: 29,
    strings: 118,
    contrast: 1.03,
    glow: 0.45,
    hues: [196, 215, 235, 259, 284, 309, 332],
  },
  {
    id: 'afterglow',
    name: 'Afterglow',
    title: 'mono',
    background: 0,
    strings: 66,
    contrast: 1.34,
    glow: 1.35,
    hues: [340, 320, 15, 35, 280, 198, 173],
  },
];

export function validateTheme(skin) {
  const within = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
  if (
    !skin ||
    typeof skin !== 'object' ||
    Object.keys(skin).some((key) => !Object.hasOwn(themes[0], key)) ||
    typeof skin.id !== 'string' ||
    !/^[a-z][a-z0-9-]{0,39}$/.test(skin.id) ||
    typeof skin.name !== 'string' ||
    !skin.name.trim() ||
    skin.name.length > 40 ||
    !['serif', 'sans', 'mono'].includes(skin.title) ||
    !Number.isInteger(skin.background) ||
    !within(skin.background, 0, 40) ||
    !Number.isInteger(skin.strings) ||
    !within(skin.strings, 64, 160) ||
    !within(skin.contrast, 0.8, 1.5) ||
    !within(skin.glow, 0.25, 1.5) ||
    !Array.isArray(skin.hues) ||
    skin.hues.length !== 7 ||
    !skin.hues.every((hue) => within(hue, 0, 360))
  )
    throw new Error('Invalid theme');
  return skin;
}

// Preserve older shared theme links. The public picker only changes lighting.
export function resolveTheme(name) {
  return themes.find(theme => theme.id === name) ?? themes[0];
}
