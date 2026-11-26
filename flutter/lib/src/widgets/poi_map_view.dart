// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import '../core/clustering.dart';
import '../core/models.dart';
import '../ports/map_provider_port.dart';
import 'poi_card.dart';

class PoiMapView extends StatefulWidget {
  const PoiMapView({
    super.key,
    required this.pois,
    required this.provider,
    this.center = const LatLng(-26.2041, 28.0473),
    this.zoom = 12,
    this.selectedId,
    this.onSelectPoi,
    this.onSelectCluster,
  });

  final List<Poi> pois;
  final MapProviderPort provider;
  final LatLng center;
  final int zoom;
  final String? selectedId;
  final ValueChanged<Poi>? onSelectPoi;
  final ValueChanged<ClusterNode>? onSelectCluster;

  @override
  State<PoiMapView> createState() => _PoiMapViewState();
}

class _PoiMapViewState extends State<PoiMapView> {
  bool _listMode = false;

  @override
  Widget build(BuildContext context) {
    final nodes = clusterPois(widget.pois, widget.zoom);
    final byId = {for (final p in widget.pois) p.id: p};

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('${widget.pois.length} locations'),
            TextButton(
              onPressed: () => setState(() => _listMode = !_listMode),
              child: Text(_listMode ? 'Switch to map' : 'Switch to accessible list'),
            ),
          ],
        ),
        if (_listMode)
          Column(
            children: [
              for (final poi in widget.pois)
                PoiCard(
                  poi: poi,
                  selected: poi.id == widget.selectedId,
                  onTap: () => widget.onSelectPoi?.call(poi),
                ),
            ],
          )
        else
          widget.provider.buildMapSurface(
            context: context,
            center: widget.center,
            zoom: widget.zoom,
            nodes: nodes,
            selectedId: widget.selectedId,
            onSelectNode: (node) {
              if (node.isCluster) {
                widget.onSelectCluster?.call(node);
              } else {
                final poi = byId[node.id];
                if (poi != null) widget.onSelectPoi?.call(poi);
              }
            },
          ),
      ],
    );
  }
}
