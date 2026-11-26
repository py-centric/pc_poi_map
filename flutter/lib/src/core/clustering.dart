import 'dart:math' as math;
import 'geo.dart';
import 'models.dart';

const double _kMaxMercatorLat = 85.05112878;

({double x, double y}) _projectToWorldPx(double lat, double lng, int zoom) {
  final scale = 256.0 * math.pow(2, zoom);
  final x = ((lng + 180.0) / 360.0) * scale;
  final clampedLat = lat.clamp(-_kMaxMercatorLat, _kMaxMercatorLat);
  final sinLat = math.sin(clampedLat * math.pi / 180.0);
  final y = (0.5 - math.log((1 + sinLat) / (1 - sinLat)) / (4 * math.pi)) * scale;
  return (x: x, y: y);
}

ClusterNode _buildCellNode(String key, List<Poi> members) {
  members.sort((a, b) => a.id.compareTo(b.id));
  final bbox = computeBBox(members.map((m) => LatLng(m.lat, m.lng)).toList())!;
  if (members.length == 1) {
    final sole = members.first;
    return ClusterNode(
      id: sole.id,
      isCluster: false,
      lat: sole.lat,
      lng: sole.lng,
      count: 1,
      memberIds: [sole.id],
      bbox: bbox,
    );
  }
  final lat = members.fold(0.0, (sum, m) => sum + m.lat) / members.length;
  final lng = members.fold(0.0, (sum, m) => sum + m.lng) / members.length;
  return ClusterNode(
    id: 'cluster:$key',
    isCluster: true,
    lat: lat,
    lng: lng,
    count: members.length,
    memberIds: members.map((m) => m.id).toList(),
    bbox: bbox,
  );
}

List<ClusterNode> clusterPois(
  List<Poi> pois,
  int zoom, {
  double cellSizePx = 64.0,
}) {
  if (cellSizePx <= 0) {
    throw RangeError('cellSizePx must be positive');
  }
  final z = math.max(0, zoom);
  final buckets = <String, List<Poi>>{};
  for (final poi in pois) {
    final pt = _projectToWorldPx(poi.lat, poi.lng, z);
    final gx = (pt.x / cellSizePx).floor();
    final gy = (pt.y / cellSizePx).floor();
    final key = '$z:$gx:$gy';
    buckets.putIfAbsent(key, () => []).add(poi);
  }
  final nodes = buckets.entries
      .map((e) => _buildCellNode(e.key, e.value))
      .toList();
  nodes.sort((a, b) => a.id.compareTo(b.id));
  return nodes;
}
