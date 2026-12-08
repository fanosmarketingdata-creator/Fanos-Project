// Batas hari sesi: tengah malam WIB (UTC+7, tanpa DST).
const WIB_MS = 7 * 60 * 60 * 1000;
export const DAY_COOKIE = 'fanos_day';
export const DRAFT_KEY = 'fanos_draft';

/** Tanggal WIB (YYYY-MM-DD). */
export function wibDay(now = Date.now()): string {
  return new Date(now + WIB_MS).toISOString().slice(0, 10);
}

/** Milidetik menuju 00:00 WIB berikutnya. */
export function msToMidnightWIB(now = Date.now()): number {
  const shifted = now + WIB_MS;
  const next = Math.floor(shifted / 86400000) * 86400000 + 86400000;
  return next - shifted;
}
