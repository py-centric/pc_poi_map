import 'geo.dart';
import 'hours.dart';
import 'models.dart';

bool _matchesRadius(Poi poi, PoiFilter filter) {
  final origin = filter.origin;
  final radius = filter.radiusMeters;
  if (origin == null || radius == null) return true;
  return haversineMeters(origin, LatLng(poi.lat, poi.lng)) <= radius;
}

List<Poi> filterPois(List<Poi> pois, PoiFilter filter) {
  final categorySet =
      filter.categories.isNotEmpty ? filter.categories.toSet() : null;

  return pois.where((poi) {
    if (categorySet != null && !categorySet.contains(poi.category)) {
      return false;
    }
    if (filter.minRating != null) {
      final rating = poi.rating;
      if (rating == null || rating < filter.minRating!) return false;
    }
    if (filter.hasBackupPower && !poi.hasBackupPower) return false;
    if (filter.openNowAtMs != null &&
        !isOpenAt(poi.openingHours, filter.openNowAtMs!)) {
      return false;
    }
    return _matchesRadius(poi, filter);
  }).toList();
}
