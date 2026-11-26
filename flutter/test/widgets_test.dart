// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pc_poi_map/pc_poi_map.dart';

void main() {
  const samplePoi = Poi(
    id: 'p1',
    name: 'Braamfontein Espresso',
    category: 'cafe',
    lat: -26.1929,
    lng: 28.0305,
    attributes: {'rating': 4.7, 'hasBackupPower': true},
    promoted: true,
    updatedAt: '2026-11-23T08:00:00Z',
  );

  testWidgets('PoiMapView renders via MapProviderPort and toggles list mode', (tester) async {
    final provider = FakeMapProvider();
    Poi? selected;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: PoiMapView(
            pois: const [samplePoi],
            provider: provider,
            onSelectPoi: (p) => selected = p,
          ),
        ),
      ),
    );

    expect(provider.lastNodes.length, equals(1));
    await tester.tap(find.text('p1'));
    await tester.pump();
    expect(selected?.id, equals('p1'));

    await tester.tap(find.text('Switch to accessible list'));
    await tester.pump();
    expect(find.text('Braamfontein Espresso'), findsOneWidget);
  });

  testWidgets('PoiFilterSheet toggles backup power filter', (tester) async {
    PoiFilter current = const PoiFilter();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: PoiFilterSheet(
            value: current,
            categories: const ['cafe', 'coworking'],
            onChanged: (next) => current = next,
          ),
        ),
      ),
    );

    await tester.tap(find.text('Backup power'));
    await tester.pump();
    expect(current.hasBackupPower, isTrue);
  });

  testWidgets('PopularTimesChart renders CustomPaint', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: PopularTimesChart(
            dayOfWeek: 1,
            activeHour: 10,
            matrix: List.generate(7, (_) => List.generate(24, (h) => h * 4.0)),
          ),
        ),
      ),
    );
    expect(find.byType(CustomPaint), findsWidgets);
  });
}
