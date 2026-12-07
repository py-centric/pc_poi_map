import type { StoreBranch, DayHours, StoreNewsItem } from './types.ts';
import { formatTime12h, getDirectionsUrl } from './distance.ts';

export interface CalendarBrandingOptions {
  prodId?: string;
  uidDomain?: string;
}

export const DEFAULT_CALENDAR_PROD_ID = '-//PyCentric Platform//Geospatial Locator//EN';
export const DEFAULT_CALENDAR_UID_DOMAIN = 'geospatial.pycentric.local';

const DAY_NAME_TO_ICAL: Record<string, string> = {
  sunday: 'SU',
  monday: 'MO',
  tuesday: 'TU',
  wednesday: 'WE',
  thursday: 'TH',
  friday: 'FR',
  saturday: 'SA',
};

const DAY_NAME_TO_INDEX: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats a Date into RFC 5545 UTC timestamp: YYYYMMDDTHHMMSSZ
 */
function formatUtcTimestamp(date: Date): string {
  return (
    date.getUTCFullYear() +
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    'T' +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    pad2(date.getUTCSeconds()) +
    'Z'
  );
}

/**
 * Formats local year/month/day + HH:MM into RFC 5545 local datetime: YYYYMMDDTHHMMSS
 */
function formatLocalDateTime(year: number, month: number, day: number, hour: number, minute: number): string {
  return `${year}${pad2(month)}${pad2(day)}T${pad2(hour)}${pad2(minute)}00`;
}

/**
 * Formats YYYYMMDD date string for VALUE=DATE all-day events.
 */
function formatDateOnly(date: Date): string {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

/**
 * Escapes special characters per RFC 5545 Section 3.3.11 (TEXT).
 */
function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * Folds long content lines at 75 octets per RFC 5545 Section 3.1.
 */
function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let cursor = 0;
  chunks.push(line.slice(0, 75));
  cursor = 75;
  while (cursor < line.length) {
    chunks.push(' ' + line.slice(cursor, cursor + 74));
    cursor += 74;
  }
  return chunks.join('\r\n');
}

function buildCalendarDocument(
  events: string[],
  includeJohannesburgTz: boolean,
  branding?: CalendarBrandingOptions
): string {
  const prodId = branding?.prodId?.trim() || DEFAULT_CALENDAR_PROD_ID;
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${prodId}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  if (includeJohannesburgTz) {
    lines.push(
      'BEGIN:VTIMEZONE',
      'TZID:Africa/Johannesburg',
      'X-LIC-LOCATION:Africa/Johannesburg',
      'BEGIN:STANDARD',
      'TZOFFSETFROM:+0200',
      'TZOFFSETTO:+0200',
      'TZNAME:SAST',
      'DTSTART:19700101T000000',
      'END:STANDARD',
      'END:VTIMEZONE'
    );
  }

  lines.push(...events, 'END:VCALENDAR');
  return lines.map(foldIcsLine).join('\r\n') + '\r\n';
}

function getFullAddress(store: StoreBranch): string {
  return `${store.addressLines.join(', ')}, ${store.city}, ${store.state} ${store.postalCode}, ${store.country}`;
}

function formatDayHoursLabel(dayHours?: DayHours): string {
  if (!dayHours) return 'Hours unavailable';
  if (dayHours.isClosed) return 'Closed';
  if (dayHours.is24Hours) return 'Open 24 Hours';
  return `${formatTime12h(dayHours.open)} - ${formatTime12h(dayHours.close)}`;
}

/**
 * Finds the next Date on or after `baseDate` matching the given day-of-week index (0=Sun..6=Sat).
 */
function getNextOccurrenceDate(baseDate: Date, targetDayIdx: number): Date {
  const result = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const delta = (targetDayIdx - result.getDay() + 7) % 7;
  result.setDate(result.getDate() + delta);
  return result;
}

export interface VisitEventOptions {
  dateStr: string; // YYYY-MM-DD
  startTimeStr: string; // HH:MM
  durationMinutes: number;
  eventTitle?: string;
  note?: string;
  mapLink?: string;
  branding?: CalendarBrandingOptions;
}

/**
 * Generates an RFC 5545 .ics string for a scheduled store visit or event reminder.
 */
export function generateStoreVisitIcs(store: StoreBranch, options: VisitEventOptions): string {
  const [year, month, day] = options.dateStr.split('-').map(Number);
  const [startHour, startMinute] = options.startTimeStr.split(':').map(Number);

  const startDate = new Date(year, month - 1, day, startHour, startMinute, 0);
  const endDate = new Date(startDate.getTime() + options.durationMinutes * 60 * 1000);
  const dtStamp = formatUtcTimestamp(new Date());

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = dayNames[startDate.getDay()];
  const dayHours = store.hours.find((h) => h.day.toLowerCase() === dayName.toLowerCase());

  const fullAddress = getFullAddress(store);
  const mapUrl = options.mapLink || getDirectionsUrl(store);
  const customTitle = options.eventTitle?.trim();
  const summaryText = customTitle
    ? `${customTitle} -- ${store.title}`
    : `Store Visit: ${store.title}`;

  const descriptionParts = [
    customTitle ? `${customTitle} at ${store.title}` : `Planned visit to ${store.title}`,
    `Address: ${fullAddress}`,
    `Phone: ${store.phone}`,
    `${dayName} Hours: ${formatDayHoursLabel(dayHours)}`,
    `Directions: ${mapUrl}`,
  ];
  if (options.note && options.note.trim()) {
    descriptionParts.push(`Notes: ${options.note.trim()}`);
  }

  const uidDomain = options.branding?.uidDomain?.trim() || DEFAULT_CALENDAR_UID_DOMAIN;
  const uid = `visit-${store.id}-${startDate.getTime()}@${uidDomain}`;
  const eventLines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${formatUtcTimestamp(startDate)}`,
    `DTEND:${formatUtcTimestamp(endDate)}`,
    `SUMMARY:${escapeIcsText(summaryText)}`,
    `LOCATION:${escapeIcsText(fullAddress)}`,
    `GEO:${store.position.lat};${store.position.lng}`,
    `URL:${mapUrl}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder: Visit ${store.title} in 30 minutes`)}`,
    'END:VALARM',
    'END:VEVENT',
  ];

  return buildCalendarDocument(eventLines, false, options.branding);
}

/**
 * Generates an RFC 5545 .ics string for a single day's store opening/closing hours.
 */
export function generateSingleDayHoursIcs(
  store: StoreBranch,
  dateStr: string,
  mapLink?: string,
  branding?: CalendarBrandingOptions
): string | null {
  const [year, month, day] = dateStr.split('-').map(Number);
  const targetDate = new Date(year, month - 1, day);
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = dayNames[targetDate.getDay()];
  const dayHours = store.hours.find((h) => h.day.toLowerCase() === dayName.toLowerCase());

  if (!dayHours || dayHours.isClosed) {
    return null;
  }

  const dtStamp = formatUtcTimestamp(new Date());
  const fullAddress = getFullAddress(store);
  const mapUrl = mapLink || getDirectionsUrl(store);
  const uidDomain = branding?.uidDomain?.trim() || DEFAULT_CALENDAR_UID_DOMAIN;
  const uid = `hours-${store.id}-${dateStr}@${uidDomain}`;

  const description = [
    `${store.title} (${dayName} Store Hours)`,
    `Hours: ${formatDayHoursLabel(dayHours)}`,
    `Address: ${fullAddress}`,
    `Phone: ${store.phone}`,
    `Directions: ${mapUrl}`,
  ].join('\n');

  const eventLines: string[] = ['BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${dtStamp}`];

  if (dayHours.is24Hours) {
    const nextDay = new Date(year, month - 1, day + 1);
    eventLines.push(
      `DTSTART;VALUE=DATE:${formatDateOnly(targetDate)}`,
      `DTEND;VALUE=DATE:${formatDateOnly(nextDay)}`,
      `SUMMARY:${escapeIcsText(`${store.title} -- Open 24 Hours`)}`
    );
  } else {
    const [openH, openM] = dayHours.open.split(':').map(Number);
    const [closeH, closeM] = dayHours.close.split(':').map(Number);

    let endYear = year;
    let endMonth = month;
    let endDay = day;
    let adjustedCloseH = closeH;
    if (closeH >= 24) {
      const nextDay = new Date(year, month - 1, day + 1);
      endYear = nextDay.getFullYear();
      endMonth = nextDay.getMonth() + 1;
      endDay = nextDay.getDate();
      adjustedCloseH = closeH - 24;
    }

    eventLines.push(
      `DTSTART;TZID=Africa/Johannesburg:${formatLocalDateTime(year, month, day, openH, openM)}`,
      `DTEND;TZID=Africa/Johannesburg:${formatLocalDateTime(endYear, endMonth, endDay, adjustedCloseH, closeM)}`,
      `SUMMARY:${escapeIcsText(`${store.title} Hours (${formatTime12h(dayHours.open)} - ${formatTime12h(dayHours.close)})`)}`
    );
  }

  eventLines.push(
    `LOCATION:${escapeIcsText(fullAddress)}`,
    `GEO:${store.position.lat};${store.position.lng}`,
    `URL:${mapUrl}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'TRANSP:TRANSPARENT',
    'END:VEVENT'
  );

  return buildCalendarDocument(eventLines, !dayHours.is24Hours, branding);
}

/**
 * Generates an RFC 5545 .ics string with recurring weekly store opening/closing hours.
 * Groups days sharing identical opening/closing times into compact RRULE events.
 */
export function generateWeeklyHoursIcs(
  store: StoreBranch,
  mapLink?: string,
  branding?: CalendarBrandingOptions
): string | null {
  const openDays = store.hours.filter((h) => !h.isClosed);
  if (openDays.length === 0) return null;

  const dtStamp = formatUtcTimestamp(new Date());
  const fullAddress = getFullAddress(store);
  const mapUrl = mapLink || getDirectionsUrl(store);
  const uidDomain = branding?.uidDomain?.trim() || DEFAULT_CALENDAR_UID_DOMAIN;
  const now = new Date();

  // Group open days by schedule signature so identical Mon-Thu hours become one clean weekly event
  const groups = new Map<string, DayHours[]>();
  for (const dayHours of openDays) {
    const key = dayHours.is24Hours ? '24H' : `${dayHours.open}-${dayHours.close}`;
    const list = groups.get(key) || [];
    list.push(dayHours);
    groups.set(key, list);
  }

  const allEventLines: string[] = [];
  let usesTz = false;
  let groupIdx = 0;

  groups.forEach((daysList) => {
    groupIdx += 1;
    const sample = daysList[0];
    const byDays = daysList
      .map((d) => DAY_NAME_TO_ICAL[d.day.toLowerCase()])
      .filter(Boolean);

    if (byDays.length === 0) return;

    const firstDayIndex = DAY_NAME_TO_INDEX[sample.day.toLowerCase()] ?? 1;
    const startOccurrence = getNextOccurrenceDate(now, firstDayIndex);
    const y = startOccurrence.getFullYear();
    const m = startOccurrence.getMonth() + 1;
    const d = startOccurrence.getDate();

    const dayLabels = daysList.map((item) => item.day.slice(0, 3)).join(', ');
    const hoursLabel = formatDayHoursLabel(sample);
    const description = [
      `${store.title} Weekly Store Hours`,
      `Days: ${dayLabels}`,
      `Hours: ${hoursLabel}`,
      `Address: ${fullAddress}`,
      `Phone: ${store.phone}`,
      `Directions: ${mapUrl}`,
    ].join('\n');

    allEventLines.push(
      'BEGIN:VEVENT',
      `UID:weekly-hours-${store.id}-${groupIdx}@${uidDomain}`,
      `DTSTAMP:${dtStamp}`
    );

    if (sample.is24Hours) {
      const nextDay = new Date(y, m - 1, d + 1);
      allEventLines.push(
        `DTSTART;VALUE=DATE:${formatDateOnly(startOccurrence)}`,
        `DTEND;VALUE=DATE:${formatDateOnly(nextDay)}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${byDays.join(',')}`,
        `SUMMARY:${escapeIcsText(`${store.title} -- Open 24 Hours`)}`
      );
    } else {
      usesTz = true;
      const [openH, openM] = sample.open.split(':').map(Number);
      const [closeH, closeM] = sample.close.split(':').map(Number);

      let endY = y;
      let endM = m;
      let endD = d;
      let adjustedCloseH = closeH;
      if (closeH >= 24) {
        const nextDay = new Date(y, m - 1, d + 1);
        endY = nextDay.getFullYear();
        endM = nextDay.getMonth() + 1;
        endD = nextDay.getDate();
        adjustedCloseH = closeH - 24;
      }

      allEventLines.push(
        `DTSTART;TZID=Africa/Johannesburg:${formatLocalDateTime(y, m, d, openH, openM)}`,
        `DTEND;TZID=Africa/Johannesburg:${formatLocalDateTime(endY, endM, endD, adjustedCloseH, closeM)}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${byDays.join(',')}`,
        `SUMMARY:${escapeIcsText(`${store.title} Open Hours (${formatTime12h(sample.open)} - ${formatTime12h(sample.close)})`)}`
      );
    }

    allEventLines.push(
      `LOCATION:${escapeIcsText(fullAddress)}`,
      `GEO:${store.position.lat};${store.position.lng}`,
      `URL:${mapUrl}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    );
  });

  if (allEventLines.length === 0) return null;
  return buildCalendarDocument(allEventLines, usesTz, branding);
}

const MONTH_NAME_TO_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

interface ResolvedNewsSchedule {
  year: number;
  month: number; // 1-12
  day: number;
  startHour: number;
  startMinute: number;
  durationMinutes: number;
  weeklyByDay?: string;
}

function parseExplicitTimeFromText(text: string): { hour: number; minute: number } | null {
  // Matches "10:00", "14:30", "9:00 AM", "2:30 PM", "10h00"
  const match = text.match(/\b(\d{1,2})[:h](\d{2})(?:\s*(am|pm))?\b/i);
  if (match) {
    let hour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    const meridiem = match[3]?.toLowerCase();
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return { hour, minute };
    }
  }

  // Matches "10 AM", "2 PM"
  const shortMatch = text.match(/\b(\d{1,2})\s*(am|pm)\b/i);
  if (shortMatch) {
    let hour = parseInt(shortMatch[1], 10);
    const meridiem = shortMatch[2].toLowerCase();
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23) {
      return { hour, minute: 0 };
    }
  }

  return null;
}

function getNextOpenDateFrom(store: StoreBranch, startDate: Date): Date {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const candidate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  for (let i = 0; i < 7; i++) {
    const dayName = dayNames[candidate.getDay()];
    const hours = store.hours.find((h) => h.day.toLowerCase() === dayName.toLowerCase());
    if (hours && !hours.isClosed) {
      return candidate;
    }
    candidate.setDate(candidate.getDate() + 1);
  }
  return new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
}

function resolveNewsEventSchedule(
  store: StoreBranch,
  item: StoreNewsItem,
  itemIndex = 0
): ResolvedNewsSchedule {
  const now = new Date();
  const label = item.dateLabel.trim();
  const lowerLabel = label.toLowerCase();
  const combinedText = `${item.dateLabel} ${item.summary}`;

  let targetDate: Date | null = null;
  let weeklyByDay: string | undefined;

  const isUntilRange = /\b(until|thru|through|ends?|valid\s+(?:till|until)|before)\b/i.test(lowerLabel);

  // 1. Specific calendar date e.g. "15 Dec", "15 December 2026", "5-7 Dec", or "Dec 15"
  const dayMonthMatch = lowerLabel.match(
    /\b(\d{1,2})(?:\s*(?:-|-|to)\s*\d{1,2})?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+(\d{4}))?\b/i
  );
  const monthDayMatch = !dayMonthMatch
    ? lowerLabel.match(
        /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:\s*(?:-|-|to)\s*\d{1,2})?(?:,?\s+(\d{4}))?\b/i
      )
    : null;

  if (dayMonthMatch || monthDayMatch) {
    const dayNum = parseInt(dayMonthMatch ? dayMonthMatch[1] : monthDayMatch![2], 10);
    const monthStr = (dayMonthMatch ? dayMonthMatch[2] : monthDayMatch![1]).toLowerCase();
    const explicitYearStr = dayMonthMatch ? dayMonthMatch[3] : monthDayMatch![3];
    const monthIdx = MONTH_NAME_TO_INDEX[monthStr];

    if (monthIdx !== undefined && dayNum >= 1 && dayNum <= 31) {
      let year = explicitYearStr ? parseInt(explicitYearStr, 10) : now.getFullYear();
      const parsed = new Date(year, monthIdx, dayNum);
      const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (!explicitYearStr && parsed.getTime() < todayMidnight.getTime()) {
        year += 1;
      }
      const resolved = new Date(year, monthIdx, dayNum);

      if (isUntilRange) {
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        targetDate =
          resolved.getTime() > tomorrow.getTime()
            ? getNextOpenDateFrom(store, tomorrow)
            : resolved;
      } else {
        targetDate = resolved;
      }
    }
  }

  // 2. Named weekday ("Every Saturday", "This Saturday", "Next Friday")
  if (!targetDate) {
    const weekdayMatch = lowerLabel.match(
      /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i
    );
    if (weekdayMatch) {
      const matchedDay = weekdayMatch[1].toLowerCase();
      const dayIdx = DAY_NAME_TO_INDEX[matchedDay];
      if (dayIdx !== undefined) {
        const nextOcc = getNextOccurrenceDate(now, dayIdx);
        if (/\bnext\b/i.test(lowerLabel) && nextOcc.getDate() === now.getDate()) {
          nextOcc.setDate(nextOcc.getDate() + 7);
        }
        targetDate = nextOcc;
        if (/\bevery\b/i.test(lowerLabel)) {
          weeklyByDay = DAY_NAME_TO_ICAL[matchedDay];
        }
      }
    }
  }

  // 3. Relative phrasing ("Today", "Tomorrow", "This Weekend", "Every Weekend")
  if (!targetDate) {
    if (/\btoday\b|\btonight\b/i.test(lowerLabel)) {
      targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (/\btomorrow\b/i.test(lowerLabel)) {
      targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    } else if (/\bweekend\b/i.test(lowerLabel)) {
      const sat = getNextOccurrenceDate(now, 6);
      targetDate = getNextOpenDateFrom(store, sat);
      if (/\bevery\b/i.test(lowerLabel)) {
        weeklyByDay = 'SA';
      }
    }
  }

  // 4. Fallback: stagger upcoming open dates neatly starting tomorrow
  if (!targetDate) {
    const fallbackStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1 + Math.max(0, itemIndex)
    );
    targetDate = getNextOpenDateFrom(store, fallbackStart);
  }

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = dayNames[targetDate.getDay()];
  const dayHours = store.hours.find((h) => h.day.toLowerCase() === dayName.toLowerCase());

  const parsedTime = parseExplicitTimeFromText(combinedText);
  let startHour = item.type === 'Community Event' ? 10 : 9;
  let startMinute = 0;

  if (parsedTime) {
    startHour = parsedTime.hour;
    startMinute = parsedTime.minute;
  } else if (dayHours && !dayHours.isClosed && !dayHours.is24Hours) {
    const [openH, openM] = dayHours.open.split(':').map(Number);
    const [closeH, closeM] = dayHours.close.split(':').map(Number);
    const openMins = openH * 60 + openM;
    const closeMins = closeH * 60 + closeM;
    const preferredMins = item.type === 'Community Event' ? 10 * 60 : openMins + 60;
    const clampedMins = Math.min(Math.max(openMins, preferredMins), Math.max(openMins, closeMins - 90));
    startHour = Math.floor(clampedMins / 60);
    startMinute = clampedMins % 60;
  }

  const durationMinutes = item.type === 'Community Event' ? 90 : 60;

  return {
    year: targetDate.getFullYear(),
    month: targetDate.getMonth() + 1,
    day: targetDate.getDate(),
    startHour,
    startMinute,
    durationMinutes,
    weeklyByDay,
  };
}

function buildStoreNewsVEventLines(
  store: StoreBranch,
  item: StoreNewsItem,
  itemIndex: number,
  dtStamp: string,
  mapLink?: string,
  storeLink?: string,
  branding?: CalendarBrandingOptions
): string[] {
  const schedule = resolveNewsEventSchedule(store, item, itemIndex);
  const startLocal = formatLocalDateTime(
    schedule.year,
    schedule.month,
    schedule.day,
    schedule.startHour,
    schedule.startMinute
  );

  const endTotalMinutes =
    schedule.startHour * 60 + schedule.startMinute + schedule.durationMinutes;
  const endDateObj = new Date(
    schedule.year,
    schedule.month - 1,
    schedule.day,
    Math.floor(endTotalMinutes / 60),
    endTotalMinutes % 60
  );
  const endLocal = formatLocalDateTime(
    endDateObj.getFullYear(),
    endDateObj.getMonth() + 1,
    endDateObj.getDate(),
    endDateObj.getHours(),
    endDateObj.getMinutes()
  );

  const fullAddress = getFullAddress(store);
  const mallPrefix = store.mallDirectory
    ? `${store.mallDirectory.mallName} (${store.mallDirectory.storeFloor}, ${store.mallDirectory.storeUnit}), `
    : '';
  const locationText = `${store.title} -- ${mallPrefix}${fullAddress}`;
  const resolvedDirections = mapLink || getDirectionsUrl(store);
  const resolvedUrl = storeLink || resolvedDirections;

  const descriptionParts = [
    `${item.type}${item.highlight ? ` · ${item.highlight}` : ''}`,
    `Schedule: ${item.dateLabel}`,
    '',
    item.summary,
    '',
    `Branch: ${store.title}`,
    `Address: ${mallPrefix}${fullAddress}`,
    store.phone ? `Phone: ${store.phone}` : '',
    storeLink ? `Store Details: ${storeLink}` : '',
    `Directions: ${resolvedDirections}`,
  ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));

  const slug = item.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 32);

  const uidDomain = branding?.uidDomain?.trim() || DEFAULT_CALENDAR_UID_DOMAIN;
  const lines = [
    'BEGIN:VEVENT',
    `UID:news-${store.id}-${slug || 'event'}-${itemIndex}@${uidDomain}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Africa/Johannesburg:${startLocal}`,
    `DTEND;TZID=Africa/Johannesburg:${endLocal}`,
  ];

  if (schedule.weeklyByDay) {
    lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${schedule.weeklyByDay};COUNT=8`);
  }

  lines.push(
    `SUMMARY:${escapeIcsText(`${item.title} -- ${store.title}`)}`,
    `CATEGORIES:${escapeIcsText(item.type)}`,
    `LOCATION:${escapeIcsText(locationText)}`,
    `GEO:${store.position.lat};${store.position.lng}`,
    `URL:${resolvedUrl}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Upcoming at ${store.title}: ${item.title}`)}`,
    'END:VALARM',
    'END:VEVENT'
  );

  return lines;
}

export interface StoreNewsIcsOptions {
  mapLink?: string;
  storeLink?: string;
  itemIndex?: number;
  branding?: CalendarBrandingOptions;
}

/**
 * Generates an RFC 5545 .ics calendar file for a single upcoming Store News item/event.
 */
export function generateStoreNewsEventIcs(
  store: StoreBranch,
  item: StoreNewsItem,
  options: StoreNewsIcsOptions = {}
): string {
  const dtStamp = formatUtcTimestamp(new Date());
  const eventLines = buildStoreNewsVEventLines(
    store,
    item,
    options.itemIndex ?? 0,
    dtStamp,
    options.mapLink,
    options.storeLink,
    options.branding
  );
  return buildCalendarDocument(eventLines, true, options.branding);
}

/**
 * Generates an RFC 5545 .ics calendar bundle containing all upcoming Store News events for a branch.
 */
export function generateAllStoreNewsEventsIcs(
  store: StoreBranch,
  items: StoreNewsItem[],
  options: Omit<StoreNewsIcsOptions, 'itemIndex'> = {}
): string | null {
  if (!items || items.length === 0) return null;
  const dtStamp = formatUtcTimestamp(new Date());
  const allEventLines: string[] = [];
  items.forEach((item, idx) => {
    allEventLines.push(
      ...buildStoreNewsVEventLines(
        store,
        item,
        idx,
        dtStamp,
        options.mapLink,
        options.storeLink,
        options.branding
      )
    );
  });
  return buildCalendarDocument(allEventLines, true, options.branding);
}

/**
 * Triggers a browser download of an .ics calendar file.
 */
export function downloadIcsFile(icsContent: string, filename: string): void {
  const safeName = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
