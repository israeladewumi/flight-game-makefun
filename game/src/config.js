// UPDRAFT LEDGER - shared tuning constants for the flight model and renderer.
export const WORLD = {
  seaLevel: 0,
  ceilingFt: 9800,
  stallKt: 46,
  cruiseKt: 118,
  redlineKt: 196,
  ringRadiusM: 26,
  thermalRadiusM: 90,
  chargeMax: 100,
  terrainStepM: 46,
  viewDepthM: 1900,
};
export const COLOURS = {
  ink: '#17324a',
  paper: '#fff7e3',
  gold: '#ffb52e',
  coral: '#ff5d47',
  teal: '#0e9a8b',
  skyTop: '#2f8fe8',
  skyMid: '#8fd4ff',
  skyLow: '#ffe9bd',
};
export const RULE_LINE = 'DIVE TO CHARGE · CLIMB TO SPEND · LAND TO BANK';
export const fmt = (n) => Math.round(n).toLocaleString('en-GB');
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingDeg = (rad) => ((Math.round(rad * 180 / Math.PI) % 360) + 360) % 360;
