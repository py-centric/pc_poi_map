import 'package:flutter/widgets.dart';
import '../core/models.dart';

abstract class MapProviderPort {
  String get providerId;

  Widget buildMapSurface({
    required BuildContext context,
    required LatLng center,
    required int zoom,
    required List<ClusterNode> nodes,
    String? selectedId,
    ValueChanged<ClusterNode>? onSelectNode,
  });
}

class FakeMapProvider implements MapProviderPort {
  List<ClusterNode> lastNodes = const [];
  LatLng? lastCenter;
  int? lastZoom;

  @override
  String get providerId => 'fake-flutter-map-provider';

  @override
  Widget buildMapSurface({
    required BuildContext context,
    required LatLng center,
    required int zoom,
    required List<ClusterNode> nodes,
    String? selectedId,
    ValueChanged<ClusterNode>? onSelectNode,
  }) {
    lastNodes = nodes;
    lastCenter = center;
    lastZoom = zoom;
    return Semantics(
      label: 'Interactive map canvas',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final node in nodes)
            GestureDetector(
              onTap: () => onSelectNode?.call(node),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Text(node.isCluster ? 'Cluster (${node.count})' : node.id),
              ),
            ),
        ],
      ),
    );
  }
}
