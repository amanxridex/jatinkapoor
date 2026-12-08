export function formatCAD(cents: number): string {
  const dollars = (cents / 100).toFixed(2);
  return `$${dollars}`;
}

export function calculatePriceCents(basePriceCents: number, baseDuration: number, chosenDuration: number): number {
  if (chosenDuration === baseDuration) return basePriceCents;
  return Math.max(0, Math.round(basePriceCents * (chosenDuration / baseDuration)));
}

export function detectVisitorTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Toronto';
  } catch {
    return 'America/Toronto';
  }
}

export function formatUtcInTimezone(isoString: string, timeZone: string): string {
  try {
    const dt = new Date(isoString);
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(dt);
  } catch {
    return isoString;
  }
}

export const COMMON_TIMEZONES = [
  'America/Toronto',
  'America/Vancouver',
  'America/Edmonton',
  'America/Winnipeg',
  'America/Halifax',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
];
