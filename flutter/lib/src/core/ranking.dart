import 'dart:math' as math;
import 'analytics.dart';
import 'geo.dart';
import 'models.dart';

const double _kSevenDaysMinutes = 7 * 24 * 60.0;

double defaultPoiScorer(Poi poi, RankContext ctx) {
  final rating = poi.rating ?? 3.0;
  final ratingScore = (rating / 5.0).clamp(0.0, 1.0);

  final distanceScore = ctx.origin != null
      ? 1.0 / (1.0 + haversineMeters(ctx.origin!, LatLng(poi.lat, poi.lng)) / 2000.0)
      : 0.5;

  final powerScore = poi.hasBackupPower ? 1.0 : 0.0;

  var freshnessScore = 0.5;
  if (ctx.nowMs != null) {
    final parsed = DateTime.tryParse(poi.updatedAt);
    if (parsed != null) {
      final ageMin = math.max(
        0.0,
        (ctx.nowMs! - parsed.millisecondsSinceEpoch) / 60000.0,
      );
      freshnessScore = computeFreshnessWeight(
        ageMin,
        halfLifeMinutes: _kSevenDaysMinutes,
      );
    }
  }

  final base = ratingScore * 0.5 +
      distanceScore * 0.3 +
      powerScore * 0.1 +
      freshnessScore * 0.1;
  return poi.promoted ? math.min(1.0, base + 0.05) : base;
}

List<RankedPoi> rankPois(
  List<Poi> pois, [
  RankContext ctx = const RankContext(),
  PoiScorer scorer = defaultPoiScorer,
]) {
  final maxPromoted = math.max(0, ctx.maxPromoted);
  final scored = pois.map((p) => (poi: p, score: scorer(p, ctx))).toList();
  scored.sort((a, b) {
    final cmp = b.score.compareTo(a.score);
    return cmp != 0 ? cmp : a.poi.id.compareTo(b.poi.id);
  });

  final primary = <RankedPoi>[];
  final demoted = <RankedPoi>[];
  var promotedUsed = 0;

  for (final item in scored) {
    if (item.poi.promoted) {
      if (promotedUsed < maxPromoted) {
        promotedUsed += 1;
        primary.add(RankedPoi(
          poi: item.poi,
          score: item.score,
          promotedCapped: false,
        ));
      } else {
        demoted.add(RankedPoi(
          poi: item.poi,
          score: item.score,
          promotedCapped: true,
        ));
      }
    } else {
      primary.add(RankedPoi(
        poi: item.poi,
        score: item.score,
        promotedCapped: false,
      ));
    }
  }

  return [...primary, ...demoted];
}
