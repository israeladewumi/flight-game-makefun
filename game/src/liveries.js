// 12 unlockable aircraft liveries. Each one repaints the chase-view
// aircraft (fuselage, wing, stripe, tail) and carries a small handling
// flavour so the choice is felt, not just seen.
export const LIVERIES = [
  { name: 'Postbox Red', body: '#d93a2b', wing: '#f6e7c8', stripe: '#17324a', tail: '#ffb52e', perk: 'balanced trainer' },
  { name: 'Lagoon Teal', body: '#0e9a8b', wing: '#e8fff8', stripe: '#ffb52e', tail: '#ff5d47', perk: '+thermal grip' },
  { name: 'Sunflower', body: '#ffb52e', wing: '#fff3cf', stripe: '#7a4a12', tail: '#d93a2b', perk: '+charge rate' },
  { name: 'Harbour Navy', body: '#1d4e89', wing: '#dbeafe', stripe: '#ff5d47', tail: '#f6e7c8', perk: '+crosswind calm' },
  { name: 'Mesa Copper', body: '#c46a35', wing: '#ffe3c2', stripe: '#5b2d16', tail: '#0e9a8b', perk: '+dive speed' },
  { name: 'Pine Forest', body: '#2e7d4f', wing: '#e6f4d7', stripe: '#ffb52e', tail: '#17324a', perk: '+stall margin' },
  { name: 'Bubblegum Post', body: '#ef6aa5', wing: '#fff0f6', stripe: '#17324a', tail: '#8fd4ff', perk: '+ring magnet' },
  { name: 'Storm Grey', body: '#5b6b7c', wing: '#e8edf2', stripe: '#ffb52e', tail: '#d93a2b', perk: '+gust damping' },
  { name: 'Aurora Violet', body: '#6c4ab0', wing: '#e6dcff', stripe: '#2ee6a8', tail: '#ffb52e', perk: '+night glow' },
  { name: 'Glacier White', body: '#f4f8fb', wing: '#bfe3ff', stripe: '#d93a2b', tail: '#1d4e89', perk: '+climb rate' },
  { name: 'Market Stripe', body: '#ff7a45', wing: '#fff7e3', stripe: '#0e9a8b', tail: '#6c4ab0', perk: '+score flair' },
  { name: 'Midnight Ledger', body: '#22304a', wing: '#ffd97a', stripe: '#ff5d47', tail: '#2ee6a8', perk: 'champion trim' },
];
export function liveryByIndex(i) {
  return LIVERIES[((i % LIVERIES.length) + LIVERIES.length) % LIVERIES.length];
}
