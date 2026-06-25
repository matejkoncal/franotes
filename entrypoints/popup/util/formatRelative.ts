const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;

export function formatRelative(ts: number, nowMs: number = Date.now()): string {
  const seconds = Math.round((nowMs - ts) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < MINUTE) return `${seconds}s ago`;
  if (seconds < HOUR) return `${Math.round(seconds / MINUTE)}m ago`;
  if (seconds < DAY) return `${Math.round(seconds / HOUR)}h ago`;
  if (seconds < MONTH) return `${Math.round(seconds / DAY)}d ago`;
  return new Date(ts).toLocaleDateString();
}
