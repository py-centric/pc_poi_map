import 'dart:math' as math;
import 'models.dart';

double computeFreshnessWeight(double ageMinutes, {double halfLifeMinutes = 45}) {
  if (halfLifeMinutes <= 0) {
    throw RangeError('halfLifeMinutes must be positive');
  }
  if (ageMinutes <= 0) return 1.0;
  return math.pow(0.5, ageMinutes / halfLifeMinutes).toDouble();
}

double computeEffectiveCrowdLevel(
  double baselinePercent,
  CrowdReport? report,
  int nowMs, {
  double halfLifeMinutes = 45,
}) {
  final base = baselinePercent.clamp(0.0, 100.0);
  if (report == null) return base;
  final ageMinutes = math.max(0.0, (nowMs - report.reportedAtMs) / 60000.0);
  final weight = computeFreshnessWeight(
    ageMinutes,
    halfLifeMinutes: halfLifeMinutes,
  );
  final live = report.levelPercent.clamp(0.0, 100.0);
  return weight * live + (1 - weight) * base;
}

List<double> getPopularTimesForDay(List<List<double>>? matrix, int dayOfWeek) {
  final idx = ((dayOfWeek % 7) + 7) % 7;
  final row = (matrix != null && idx < matrix.length) ? matrix[idx] : null;
  return List<double>.generate(24, (hour) {
    final val = (row != null && hour < row.length) ? row[hour] : 0.0;
    return val.clamp(0.0, 100.0);
  });
}

List<NormalizedRadarAxis> normalizeRadarAxes(
  Map<String, Object?> attributes,
  List<RadarAxisSpec> specs,
) {
  return specs.map((spec) {
    final rawVal = (attributes[spec.key] as num?)?.toDouble() ?? spec.min;
    final span = spec.max - spec.min;
    final ratio = span == 0 ? 0.0 : ((rawVal - spec.min) / span).clamp(0.0, 1.0);
    final normalized = spec.invert ? 1.0 - ratio : ratio;
    return NormalizedRadarAxis(
      key: spec.key,
      label: spec.label,
      rawValue: rawVal,
      normalized: normalized,
    );
  }).toList();
}
