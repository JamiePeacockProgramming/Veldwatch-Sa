export function formatSastFromDate(date: Date): string {
  const sastMs = date.getTime() + 2 * 60 * 60 * 1000;
  const d = new Date(sastMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(
    d.getUTCHours()
  )}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} SAST`;
}

export function formatUtcIso(date: Date): string {
  return date.toISOString();
}
