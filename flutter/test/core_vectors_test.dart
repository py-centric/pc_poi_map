import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:pc_poi_map/pc_poi_map.dart';

void main() {
  final raw = File('../test_vectors/poi_map_vectors.json').readAsStringSync();
  final vectors = jsonDecode(raw) as Map<String, dynamic>;
  final pois = (vectors['pois'] as List<dynamic>)
      .map((e) => Poi.fromJson(e as Map<String, dynamic>))
      .toList();

  test('matches shared haversine vectors', () {
    for (final tc in vectors['haversine'] as List<dynamic>) {
      final m = tc as Map<String, dynamic>;
      final d = haversineMeters(
        LatLng((m['lat1'] as num).toDouble(), (m['lng1'] as num).toDouble()),
        LatLng((m['lat2'] as num).toDouble(), (m['lng2'] as num).toDouble()),
      );
      expect(
        (d - (m['expectedMeters'] as num).toDouble()).abs(),
        lessThanOrEqualTo((m['toleranceMeters'] as num).toDouble()),
      );
    }
  });

  test('matches shared Africa/Johannesburg opening hours vectors', () {
    for (final tc in vectors['openingHoursSast'] as List<dynamic>) {
      final m = tc as Map<String, dynamic>;
      final windows = (m['windows'] as List<dynamic>)
          .map((e) => OpeningHoursWindow.fromJson(e as Map<String, dynamic>))
          .toList();
      final ms = DateTime.parse(m['utcIso'] as String).millisecondsSinceEpoch;
      expect(isOpenAt(windows, ms), equals(m['expectedOpen']), reason: m['name'] as String);
    }
  });

  test('matches shared filter vector', () {
    final fc = vectors['filterCase'] as Map<String, dynamic>;
    final origin = fc['origin'] as Map<String, dynamic>;
    final filtered = filterPois(
      pois,
      PoiFilter(
        categories: List<String>.from(fc['categories'] as List<dynamic>),
        minRating: (fc['minRating'] as num).toDouble(),
        openNowAtMs: DateTime.parse(fc['openNowAtIso'] as String).millisecondsSinceEpoch,
        hasBackupPower: fc['hasBackupPower'] as bool,
        origin: LatLng((origin['lat'] as num).toDouble(), (origin['lng'] as num).toDouble()),
        radiusMeters: (fc['radiusMeters'] as num).toDouble(),
      ),
    );
    expect(filtered.map((p) => p.id).toList(), equals(fc['expectedIds']));
  });

  test('matches shared ranking and promoted cap vector', () {
    final rc = vectors['rankingCase'] as Map<String, dynamic>;
    final origin = rc['origin'] as Map<String, dynamic>;
    final ranked = rankPois(
      pois,
      RankContext(
        nowMs: DateTime.parse(rc['nowIso'] as String).millisecondsSinceEpoch,
        origin: LatLng((origin['lat'] as num).toDouble(), (origin['lng'] as num).toDouble()),
        maxPromoted: (rc['maxPromoted'] as num).toInt(),
      ),
    );
    final capped = ranked.where((r) => r.promotedCapped).map((r) => r.poi.id).toList()..sort();
    final expected = List<String>.from(rc['expectedPromotedCappedIds'] as List<dynamic>)..sort();
    expect(capped, equals(expected));
  });

  test('matches shared clustering vector', () {
    final cc = vectors['clusteringCase'] as Map<String, dynamic>;
    final nodes = clusterPois(
      pois,
      (cc['zoom'] as num).toInt(),
      cellSizePx: (cc['cellSizePx'] as num).toDouble(),
    );
    expect(nodes.where((n) => n.isCluster).length, equals(cc['expectedClusterCount']));
    expect(nodes.where((n) => !n.isCluster).length, equals(cc['expectedLeafCount']));
  });

  test('matches shared crowd decay and radar normalization vectors', () {
    final cd = vectors['crowdDecayCase'] as Map<String, dynamic>;
    const nowMs = 1700000000000;
    final eff = computeEffectiveCrowdLevel(
      (cd['baselinePercent'] as num).toDouble(),
      CrowdReport(
        levelPercent: (cd['reportLevelPercent'] as num).toDouble(),
        reportedAtMs: nowMs - ((cd['ageMinutes'] as num).toInt() * 60000),
      ),
      nowMs,
      halfLifeMinutes: (cd['halfLifeMinutes'] as num).toDouble(),
    );
    expect(
      (eff - (cd['expectedEffectivePercent'] as num).toDouble()).abs(),
      lessThanOrEqualTo((cd['tolerance'] as num).toDouble()),
    );

    final rn = vectors['radarNormalizationCase'] as Map<String, dynamic>;
    final specs = (rn['specs'] as List<dynamic>).map((s) {
      final m = s as Map<String, dynamic>;
      return RadarAxisSpec(
        key: m['key'] as String,
        label: m['label'] as String,
        min: (m['min'] as num).toDouble(),
        max: (m['max'] as num).toDouble(),
        invert: m['invert'] as bool,
      );
    }).toList();
    final axes = normalizeRadarAxes(
      Map<String, Object?>.from(rn['attributes'] as Map<String, dynamic>),
      specs,
    );
    final expectedVals = (rn['expectedValues'] as List<dynamic>);
    for (var i = 0; i < axes.length; i++) {
      expect(
        (axes[i].normalized - (expectedVals[i] as num).toDouble()).abs(),
        lessThanOrEqualTo((rn['tolerance'] as num).toDouble()),
      );
    }
  });

  test('round-trips POI JSON codec and bbox helpers', () {
    final encoded = serializePoiCollection(pois);
    final decoded = deserializePoiCollection(encoded);
    expect(decoded.length, equals(pois.length));
    final bbox = computeBBox(pois.map((p) => LatLng(p.lat, p.lng)).toList());
    expect(bbox, isNotNull);
    expect(bboxContains(bbox!, LatLng(pois.first.lat, pois.first.lng)), isTrue);
    expect(bboxIntersects(bbox, expandBBox(bbox, 0.01)), isTrue);
  });
}
