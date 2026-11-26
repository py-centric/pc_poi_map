// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import '../core/models.dart';

class PoiCard extends StatelessWidget {
  const PoiCard({
    super.key,
    required this.poi,
    this.selected = false,
    this.isOpen,
    this.distanceMeters,
    this.onTap,
  });

  final Poi poi;
  final bool selected;
  final bool? isOpen;
  final double? distanceMeters;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Semantics(
      button: true,
      selected: selected,
      label: '${poi.name}, ${poi.category}',
      child: Card(
        color: selected ? scheme.primaryContainer : scheme.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(
            color: selected ? scheme.primary : scheme.outlineVariant,
          ),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 48),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          poi.name,
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                      ),
                      if (poi.rating != null)
                        Text(poi.rating!.toStringAsFixed(1)),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    children: [
                      Text(poi.category),
                      if (poi.hasBackupPower) const Text('Backup Power'),
                      if (poi.promoted)
                        Text('Promoted', style: TextStyle(color: scheme.tertiary)),
                      if (isOpen != null) Text(isOpen! ? 'Open' : 'Closed'),
                      if (distanceMeters != null)
                        Text('${(distanceMeters! / 1000).toStringAsFixed(1)} km'),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
