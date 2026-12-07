import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDynamicMapLegend } from './mapLegend.ts';
import {
  compareCountries,
  getEffectiveBilateralTreaties,
} from './geopolitics.ts';

test('buildDynamicMapLegend updates colors and meanings across all 5 lenses and dual-bloc overlap', () => {
  const multipolar = buildDynamicMapLegend({
    lens: 'alliances',
    primaryAllianceId: null,
    secondaryAllianceId: null,
    isTimelineMode: false,
    timelineYear: 1955,
    timelineBlocFilter: null,
    showActiveConflicts: true,
    showChokepoints: true,
    showBilateralArcs: true,
    hasSelectedCountryWithArcs: false,
    hasFocusedCity: false,
  });
  assert.equal(multipolar.title, 'Multipolar Alliances Lens');
  assert.ok(multipolar.colorEntries.length >= 6);
  assert.ok(
    multipolar.symbolEntries.some((s) => s.kind === 'conflict-ring'),
    'Includes active conflict ring symbol when showActiveConflicts is true'
  );
  assert.ok(
    multipolar.symbolEntries.some((s) => s.kind === 'flashpoint-diamond'),
    'Includes flashpoint diamond symbol when showChokepoints is true'
  );

  const dualOverlap = buildDynamicMapLegend({
    lens: 'alliances',
    primaryAllianceId: 'nato',
    secondaryAllianceId: 'eu',
    isTimelineMode: false,
    timelineYear: 1955,
    timelineBlocFilter: null,
    showActiveConflicts: false,
    showChokepoints: false,
    showBilateralArcs: true,
    hasSelectedCountryWithArcs: true,
    hasFocusedCity: true,
  });
  assert.equal(dualOverlap.title, 'NATO + EU Overlap');
  assert.ok(Boolean(dualOverlap.colorEntries[0].secondaryHatchColor));
  assert.ok(dualOverlap.symbolEntries.some((s) => s.kind === 'treaty-arc-ally'));
  assert.ok(dualOverlap.symbolEntries.some((s) => s.kind === 'city-pin'));

  const regimes = buildDynamicMapLegend({
    lens: 'governance',
    primaryAllianceId: null,
    secondaryAllianceId: null,
    isTimelineMode: false,
    timelineYear: 1955,
    timelineBlocFilter: null,
    showActiveConflicts: true,
    showChokepoints: false,
    showBilateralArcs: false,
    hasSelectedCountryWithArcs: false,
    hasFocusedCity: false,
  });
  assert.equal(regimes.title, 'Regime & Governance Lens');
  assert.equal(regimes.colorEntries.length, 5);
  assert.ok(regimes.colorEntries[0].meaning.length > 15);

  const risk = buildDynamicMapLegend({
    lens: 'risk',
    primaryAllianceId: null,
    secondaryAllianceId: null,
    isTimelineMode: false,
    timelineYear: 1955,
    timelineBlocFilter: null,
    showActiveConflicts: true,
    showChokepoints: true,
    showBilateralArcs: false,
    hasSelectedCountryWithArcs: false,
    hasFocusedCity: false,
  });
  assert.equal(risk.title, 'Geopolitical Risk Index (0-100)');
  assert.equal(risk.colorEntries.length, 5);

  const timeline = buildDynamicMapLegend({
    lens: 'alliances',
    primaryAllianceId: null,
    secondaryAllianceId: null,
    isTimelineMode: true,
    timelineYear: 1955,
    timelineBlocFilter: 'nato-west',
    showActiveConflicts: true,
    showChokepoints: true,
    showBilateralArcs: true,
    hasSelectedCountryWithArcs: false,
    hasFocusedCity: false,
  });
  assert.match(timeline.title, /1955 Historical Alignments/);
  assert.ok(timeline.symbolEntries.some((s) => s.kind === 'timeline-event'));
  assert.ok(timeline.symbolEntries.some((s) => s.kind === 'timeline-frontier'));
});

test('compareCountries computes governance, economic per-capita, risk, and bilateral treaty networks', () => {
  const usaChn = compareCountries('840', '156');
  assert.ok(usaChn);
  assert.ok(usaChn.gdpPerCapitaUsdA > 70000);
  assert.ok(usaChn.gdpPerCapitaUsdB > 10000);
  assert.ok(usaChn.worldGdpSharePctA > 20);
  assert.ok(usaChn.treatiesA.length >= 6);
  assert.ok(usaChn.treatiesB.length >= 6);
  assert.equal(usaChn.directTie?.type, 'Rivalry / Flashpoint');

  // Verify smaller states still receive populated treaty lists via incoming/multilateral fallback
  const swe = getEffectiveBilateralTreaties('752'); // Sweden
  assert.ok(swe.length >= 2, 'Sweden has bilateral/multilateral treaty entries');
});
