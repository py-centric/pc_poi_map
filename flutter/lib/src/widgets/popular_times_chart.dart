// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import '../core/analytics.dart';
import '../core/models.dart';

class PopularTimesChart extends StatelessWidget {
  const PopularTimesChart({
    super.key,
    required this.dayOfWeek,
    this.matrix,
    this.activeHour,
    this.liveReport,
    this.nowMs,
    this.height = 120,
  });

  final List<List<double>>? matrix;
  final int dayOfWeek;
  final int? activeHour;
  final CrowdReport? liveReport;
  final int? nowMs;
  final double height;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final hours = getPopularTimesForDay(matrix, dayOfWeek);
    final liveLevel = (activeHour != null && liveReport != null && nowMs != null)
        ? computeEffectiveCrowdLevel(hours[activeHour!], liveReport, nowMs!)
        : null;

    return Semantics(
      label: 'Popular times 24-hour chart',
      child: SizedBox(
        height: height,
        width: double.infinity,
        child: CustomPaint(
          painter: _PopularTimesPainter(
            hours: hours,
            activeHour: activeHour,
            liveLevel: liveLevel,
            barColor: scheme.secondaryContainer,
            activeBarColor: scheme.primary,
            liveDotColor: scheme.tertiary,
          ),
        ),
      ),
    );
  }
}

class _PopularTimesPainter extends CustomPainter {
  _PopularTimesPainter({
    required this.hours,
    required this.activeHour,
    required this.liveLevel,
    required this.barColor,
    required this.activeBarColor,
    required this.liveDotColor,
  });

  final List<double> hours;
  final int? activeHour;
  final double? liveLevel;
  final Color barColor;
  final Color activeBarColor;
  final Color liveDotColor;

  @override
  void paint(Canvas canvas, Size size) {
    final barPaint = Paint()..color = barColor;
    final activePaint = Paint()..color = activeBarColor;
    final slotWidth = size.width / 24.0;
    final barWidth = (slotWidth - 2).clamp(1.0, slotWidth);

    for (var i = 0; i < 24; i++) {
      final frac = (hours[i] / 100.0).clamp(0.0, 1.0);
      final h = (frac * (size.height - 8)).clamp(2.0, size.height);
      final rect = RRect.fromRectAndRadius(
        Rect.fromLTWH(i * slotWidth + 1, size.height - h, barWidth, h),
        const Radius.circular(2),
      );
      canvas.drawRRect(rect, i == activeHour ? activePaint : barPaint);
    }

    if (liveLevel != null && activeHour != null) {
      final dotPaint = Paint()..color = liveDotColor;
      final cx = activeHour! * slotWidth + slotWidth / 2;
      final cy = size.height - (liveLevel! / 100.0) * (size.height - 8);
      canvas.drawCircle(Offset(cx, cy), 4, dotPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _PopularTimesPainter oldDelegate) =>
      oldDelegate.hours != hours ||
      oldDelegate.activeHour != activeHour ||
      oldDelegate.liveLevel != liveLevel;
}
