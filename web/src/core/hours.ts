import type { OpeningHoursWindow } from './types.js';

/** Africa/Johannesburg (SAST) is fixed UTC+2 with no daylight saving time. */
export const SAST_OFFSET_MS = 2 * 60 * 60 * 1000;

export function parseHhMmToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  if (parts.length !== 2) {
    throw new RangeError(`Invalid HH:MM time: ${hhmm}`);
  }
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    throw new RangeError(`Out-of-range HH:MM time: ${hhmm}`);
  }
  return h * 60 + m;
}

function toSastParts(utcEpochMs: number): { day: number; minutes: number } {
  const sast = new Date(utcEpochMs + SAST_OFFSET_MS);
  return {
    day: sast.getUTCDay(),
    minutes: sast.getUTCHours() * 60 + sast.getUTCMinutes(),
  };
}

function matchesSameDay(win: OpeningHoursWindow, nowMinutes: number): boolean {
  const openMin = parseHhMmToMinutes(win.open);
  const closeMin = parseHhMmToMinutes(win.close);
  if (openMin === closeMin) return true;
  if (openMin < closeMin) {
    return nowMinutes >= openMin && nowMinutes < closeMin;
  }
  return nowMinutes >= openMin;
}

function matchesSpillover(win: OpeningHoursWindow, nowMinutes: number): boolean {
  const openMin = parseHhMmToMinutes(win.open);
  const closeMin = parseHhMmToMinutes(win.close);
  return openMin > closeMin && nowMinutes < closeMin;
}

export function isOpenAt(
  windows: readonly OpeningHoursWindow[] | undefined,
  utcEpochMs: number,
): boolean {
  if (!windows || windows.length === 0) return false;
  const { day, minutes } = toSastParts(utcEpochMs);
  const prevDay = (day + 6) % 7;

  for (const win of windows) {
    if (win.day === day && matchesSameDay(win, minutes)) return true;
    if (win.day === prevDay && matchesSpillover(win, minutes)) return true;
  }
  return false;
}
