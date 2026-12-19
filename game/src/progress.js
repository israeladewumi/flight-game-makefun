// Persistent progress in localStorage: medals earned, landmarks logged,
// best score, chosen livery and mode. Everything degrades gracefully
// when storage is unavailable (file:// in some browsers).
const KEY = 'updraft-ledger-progress-v1';
export function loadProgress() {
  const fresh = {
    medals: [], landmarks: [], best: 0, livery: 0, mode: 'campaign',
    course: 1, bankedTotal: 0, landings: 0,
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh;
    return { ...fresh, ...JSON.parse(raw) };
  } catch { return fresh; }
}
export function saveProgress(progress) {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* offline-safe */ }
}
