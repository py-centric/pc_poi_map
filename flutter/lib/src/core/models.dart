import 'dart:convert';

const int kPoiSchemaVersion = 1;

class LatLng {
  const LatLng(this.lat, this.lng);
  final double lat;
  final double lng;

  Map<String, dynamic> toJson() => {'lat': lat, 'lng': lng};

  factory LatLng.fromJson(Map<String, dynamic> json) => LatLng(
        (json['lat'] as num).toDouble(),
        (json['lng'] as num).toDouble(),
      );
}

class BBox {
  const BBox({
    required this.minLat,
    required this.minLng,
    required this.maxLat,
    required this.maxLng,
  });

  final double minLat;
  final double minLng;
  final double maxLat;
  final double maxLng;
}

class OpeningHoursWindow {
  const OpeningHoursWindow({
    required this.day,
    required this.open,
    required this.close,
  });

  final int day;
  final String open;
  final String close;

  Map<String, dynamic> toJson() => {'day': day, 'open': open, 'close': close};

  factory OpeningHoursWindow.fromJson(Map<String, dynamic> json) =>
      OpeningHoursWindow(
        day: (json['day'] as num).toInt(),
        open: json['open'] as String,
        close: json['close'] as String,
      );
}

class Poi {
  const Poi({
    required this.id,
    required this.name,
    required this.category,
    required this.lat,
    required this.lng,
    required this.attributes,
    required this.updatedAt,
    this.h3,
    this.promoted = false,
    this.openingHours = const [],
    this.popularTimes,
  });

  final String id;
  final String name;
  final String category;
  final double lat;
  final double lng;
  final Map<String, Object?> attributes;
  final String? h3;
  final bool promoted;
  final String updatedAt;
  final List<OpeningHoursWindow> openingHours;
  final List<List<double>>? popularTimes;

  double? get rating => (attributes['rating'] as num?)?.toDouble();
  bool get hasBackupPower => attributes['hasBackupPower'] == true;
  int? get dayPassCents => (attributes['dayPassCents'] as int?);

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'category': category,
        'lat': lat,
        'lng': lng,
        'attributes': attributes,
        if (h3 != null) 'h3': h3,
        'promoted': promoted,
        'updatedAt': updatedAt,
        'openingHours': openingHours.map((w) => w.toJson()).toList(),
      };

  factory Poi.fromJson(Map<String, dynamic> json) {
    final rawHours = (json['openingHours'] as List<dynamic>?) ?? const [];
    return Poi(
      id: json['id'] as String,
      name: json['name'] as String,
      category: json['category'] as String,
      lat: (json['lat'] as num).toDouble(),
      lng: (json['lng'] as num).toDouble(),
      attributes: Map<String, Object?>.from(
        (json['attributes'] as Map<String, dynamic>?) ?? const {},
      ),
      h3: json['h3'] as String?,
      promoted: json['promoted'] == true,
      updatedAt: json['updatedAt'] as String,
      openingHours: rawHours
          .map((e) => OpeningHoursWindow.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class PoiFilter {
  const PoiFilter({
    this.categories = const [],
    this.minRating,
    this.openNowAtMs,
    this.hasBackupPower = false,
    this.origin,
    this.radiusMeters,
  });

  final List<String> categories;
  final double? minRating;
  final int? openNowAtMs;
  final bool hasBackupPower;
  final LatLng? origin;
  final double? radiusMeters;

  PoiFilter copyWith({
    List<String>? categories,
    double? minRating,
    int? openNowAtMs,
    bool clearOpenNow = false,
    bool? hasBackupPower,
    LatLng? origin,
    double? radiusMeters,
  }) {
    return PoiFilter(
      categories: categories ?? this.categories,
      minRating: minRating ?? this.minRating,
      openNowAtMs: clearOpenNow ? null : (openNowAtMs ?? this.openNowAtMs),
      hasBackupPower: hasBackupPower ?? this.hasBackupPower,
      origin: origin ?? this.origin,
      radiusMeters: radiusMeters ?? this.radiusMeters,
    );
  }
}

class RankContext {
  const RankContext({
    this.nowMs,
    this.origin,
    this.maxPromoted = 2,
  });

  final int? nowMs;
  final LatLng? origin;
  final int maxPromoted;
}

typedef PoiScorer = double Function(Poi poi, RankContext ctx);

class RankedPoi {
  const RankedPoi({
    required this.poi,
    required this.score,
    required this.promotedCapped,
  });

  final Poi poi;
  final double score;
  final bool promotedCapped;
}

class ClusterNode {
  const ClusterNode({
    required this.id,
    required this.isCluster,
    required this.lat,
    required this.lng,
    required this.count,
    required this.memberIds,
    required this.bbox,
  });

  final String id;
  final bool isCluster;
  final double lat;
  final double lng;
  final int count;
  final List<String> memberIds;
  final BBox bbox;
}

class CrowdReport {
  const CrowdReport({
    required this.levelPercent,
    required this.reportedAtMs,
  });

  final double levelPercent;
  final int reportedAtMs;
}

class RadarAxisSpec {
  const RadarAxisSpec({
    required this.key,
    required this.label,
    required this.min,
    required this.max,
    this.invert = false,
  });

  final String key;
  final String label;
  final double min;
  final double max;
  final bool invert;
}

class NormalizedRadarAxis {
  const NormalizedRadarAxis({
    required this.key,
    required this.label,
    required this.rawValue,
    required this.normalized,
  });

  final String key;
  final String label;
  final double rawValue;
  final double normalized;
}

String serializePoiCollection(List<Poi> pois) {
  return jsonEncode({
    'schemaVersion': kPoiSchemaVersion,
    'pois': pois.map((p) => p.toJson()).toList(),
  });
}

List<Poi> deserializePoiCollection(String raw) {
  final parsed = jsonDecode(raw) as Map<String, dynamic>;
  if (parsed['schemaVersion'] != kPoiSchemaVersion || parsed['pois'] is! List) {
    throw FormatException('Unsupported POI schemaVersion: ${parsed['schemaVersion']}');
  }
  return (parsed['pois'] as List<dynamic>)
      .map((e) => Poi.fromJson(e as Map<String, dynamic>))
      .toList();
}
