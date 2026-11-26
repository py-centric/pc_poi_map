import 'dart:math' as math;
import 'models.dart';

const double _kEarthRadiusMeters = 6371000.0;
const double _kDegToRad = math.pi / 180.0;

double haversineMeters(LatLng a, LatLng b) {
  final dLat = (b.lat - a.lat) * _kDegToRad;
  final dLng = (b.lng - a.lng) * _kDegToRad;
  final lat1 = a.lat * _kDegToRad;
  final lat2 = b.lat * _kDegToRad;

  final sinHalfLat = math.sin(dLat / 2);
  final sinHalfLng = math.sin(dLng / 2);
  final h = sinHalfLat * sinHalfLat +
      math.cos(lat1) * math.cos(lat2) * sinHalfLng * sinHalfLng;
  final clamped = h.clamp(0.0, 1.0);
  return 2 *
      _kEarthRadiusMeters *
      math.atan2(math.sqrt(clamped), math.sqrt(1 - clamped));
}

BBox? computeBBox(List<LatLng> points) {
  if (points.isEmpty) return null;
  var minLat = double.infinity;
  var minLng = double.infinity;
  var maxLat = double.negativeInfinity;
  var maxLng = double.negativeInfinity;
  for (final pt in points) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng > maxLng) maxLng = pt.lng;
  }
  return BBox(minLat: minLat, minLng: minLng, maxLat: maxLat, maxLng: maxLng);
}

bool bboxContains(BBox bbox, LatLng point) {
  return point.lat >= bbox.minLat &&
      point.lat <= bbox.maxLat &&
      point.lng >= bbox.minLng &&
      point.lng <= bbox.maxLng;
}

BBox expandBBox(BBox bbox, double padDegrees) {
  final pad = math.max(0.0, padDegrees);
  return BBox(
    minLat: math.max(-90.0, bbox.minLat - pad),
    minLng: math.max(-180.0, bbox.minLng - pad),
    maxLat: math.min(90.0, bbox.maxLat + pad),
    maxLng: math.min(180.0, bbox.maxLng + pad),
  );
}

bool bboxIntersects(BBox a, BBox b) {
  return a.minLat <= b.maxLat &&
      a.maxLat >= b.minLat &&
      a.minLng <= b.maxLng &&
      a.maxLng >= b.minLng;
}
