import 'models.dart';

/// Africa/Johannesburg (SAST) is fixed UTC+2 with no daylight saving time.
const int kSastOffsetMs = 2 * 60 * 60 * 1000;

int parseHhMmToMinutes(String hhmm) {
  final parts = hhmm.split(':');
  if (parts.length != 2) {
    throw RangeError('Invalid HH:MM time: $hhmm');
  }
  final h = int.parse(parts[0]);
  final m = int.parse(parts[1]);
  if (h < 0 || h > 23 || m < 0 || m > 59) {
    throw RangeError('Out-of-range HH:MM time: $hhmm');
  }
  return h * 60 + m;
}

bool _matchesSameDay(OpeningHoursWindow win, int nowMin) {
  final openMin = parseHhMmToMinutes(win.open);
  final closeMin = parseHhMmToMinutes(win.close);
  if (openMin == closeMin) return true;
  if (openMin < closeMin) {
    return nowMin >= openMin && nowMin < closeMin;
  }
  return nowMin >= openMin;
}

bool _matchesSpillover(OpeningHoursWindow win, int nowMin) {
  final openMin = parseHhMmToMinutes(win.open);
  final closeMin = parseHhMmToMinutes(win.close);
  return openMin > closeMin && nowMin < closeMin;
}

bool isOpenAt(List<OpeningHoursWindow> windows, int utcEpochMs) {
  if (windows.isEmpty) return false;
  final sast = DateTime.fromMillisecondsSinceEpoch(
    utcEpochMs + kSastOffsetMs,
    isUtc: true,
  );
  final day = sast.weekday % 7;
  final nowMin = sast.hour * 60 + sast.minute;
  final prevDay = (day + 6) % 7;

  for (final win in windows) {
    if (win.day == day && _matchesSameDay(win, nowMin)) return true;
    if (win.day == prevDay && _matchesSpillover(win, nowMin)) return true;
  }
  return false;
}
