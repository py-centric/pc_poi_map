import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMapExportMetadata, sanitizeSlug } from './exportMapPng.ts';

test('sanitizeSlug normalizes labels cleanly for filenames', () => {
  assert.equal(sanitizeSlug('NATO + EU Dual!'), 'nato-eu-dual');
  assert.equal(sanitizeSlug('  1955 -- Warsaw Pact  '), '1955-warsaw-pact');
});

test('buildMapExportMetadata captures dual-bloc overlap filter, country focus, and projection', () => {
  const meta = buildMapExportMetadata({
    lens: 'alliances',
    projectionId: 'globe',
    primaryAllianceId: 'nato',
    secondaryAllianceId: 'eu',
    selectedCountryId: '250', // France
    selectedFlashpointId: null,
    showChokepoints: true,
    showBilateralArcs: true,
    isTimelineMode: false,
    timelineYear: 2026,
    timelineBlocFilter: null,
    scopeLabel: 'NATO + EU',
    countLabel: '23 Dual · 36 Combined',
    gdpLabel: '$54.2T',
  });

  assert.match(meta.title, /NATO \+ EU/);
  assert.match(meta.subtitle, /France/);
  assert.equal(meta.filename, 'meridian-atlas-nato-eu-fra-globe.png');
  assert.ok(meta.legendItems.some((i) => Boolean(i.secondaryHatchColor)));
});

test('buildMapExportMetadata captures active Timeline mode year, milestone, and bloc filter', () => {
  const meta = buildMapExportMetadata({
    lens: 'alliances',
    projectionId: 'natural-earth',
    primaryAllianceId: null,
    secondaryAllianceId: null,
    selectedCountryId: null,
    selectedFlashpointId: null,
    showChokepoints: false,
    showBilateralArcs: false,
    isTimelineMode: true,
    timelineYear: 1955,
    timelineBlocFilter: 'soviet-warsaw',
    scopeLabel: '1955 · Cold War Blocs',
    countLabel: 'Warsaw Pact & USSR',
    gdpLabel: 'Historical Era',
  });

  assert.match(meta.title, /1955/);
  assert.match(meta.subtitle, /Warsaw Pact/);
  assert.equal(
    meta.filename,
    'meridian-atlas-timeline-1955-ussr-warsaw-pact-natural-earth.png'
  );
  assert.equal(meta.legendItems.length, 2);
});
