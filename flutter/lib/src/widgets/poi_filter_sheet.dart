// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import '../core/models.dart';

class PoiFilterSheet extends StatelessWidget {
  const PoiFilterSheet({
    super.key,
    required this.value,
    required this.categories,
    required this.onChanged,
    this.nowMs,
  });

  final PoiFilter value;
  final List<String> categories;
  final ValueChanged<PoiFilter> onChanged;
  final int? nowMs;

  void _toggleCategory(String cat) {
    final next = value.categories.toSet();
    if (!next.add(cat)) {
      next.remove(cat);
    }
    onChanged(value.copyWith(categories: next.toList()));
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            children: [
              for (final cat in categories)
                FilterChip(
                  label: Text(cat),
                  selected: value.categories.contains(cat),
                  onSelected: (_) => _toggleCategory(cat),
                ),
            ],
          ),
          SwitchListTile(
            title: const Text('Backup power'),
            value: value.hasBackupPower,
            onChanged: (v) => onChanged(value.copyWith(hasBackupPower: v)),
          ),
          SwitchListTile(
            title: const Text('Open now (SAST)'),
            value: value.openNowAtMs != null,
            onChanged: (v) => onChanged(
              v
                  ? value.copyWith(
                      openNowAtMs:
                          nowMs ?? DateTime.now().millisecondsSinceEpoch,
                    )
                  : value.copyWith(clearOpenNow: true),
            ),
          ),
          Slider(
            value: value.minRating ?? 0.0,
            min: 0.0,
            max: 5.0,
            divisions: 10,
            label: (value.minRating ?? 0.0).toStringAsFixed(1),
            onChanged: (v) => onChanged(value.copyWith(minRating: v)),
          ),
        ],
      ),
    );
  }
}
