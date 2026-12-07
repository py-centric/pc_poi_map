import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAccessibleMapSummary } from './accessibilitySummary.ts';
import {
  buildBriefingContextDescriptor,
  parseGroundedBriefingResponse,
  sanitizeHttpUrl,
} from './briefings.ts';
import { getCountryById, getAllianceById } from './geopolitics.ts';
import { getActiveConflictById } from './conflicts.ts';

test('buildAccessibleMapSummary computes accurate TTS narration and tabular rows across all 5 lenses', () => {
  const alliancesSummary = buildAccessibleMapSummary({
    lens: 'alliances',
    projectionId: 'natural-earth',
    primaryAllianceId: null,
    secondaryAllianceId: null,
    selectedCountryId: null,
    selectedConflictId: null,
    selectedFlashpointId: null,
    isTimelineMode: false,
    timelineYear: 2026,
    annotationCount: 2,
  });

  assert.ok(alliancesSummary.narrationText.includes('171 sovereign states'));
  assert.ok(alliancesSummary.narrationText.includes('2 custom user annotations'));
  const totalClassified = alliancesSummary.distributionRows.reduce(
    (sum, r) => sum + r.count,
    0
  );
  assert.equal(totalClassified, 171);

  // Dual-bloc NATO + EU overlap
  const overlapSummary = buildAccessibleMapSummary({
    lens: 'alliances',
    projectionId: 'globe',
    primaryAllianceId: 'nato',
    secondaryAllianceId: 'eu',
    selectedCountryId: '276',
    selectedConflictId: null,
    selectedFlashpointId: null,
    isTimelineMode: false,
    timelineYear: 2026,
  });
  assert.ok(overlapSummary.narrationText.includes('23 sovereign states'));
  assert.ok(overlapSummary.narrationText.includes('Germany'));

  // Regimes, Alignment, Defense, and Risk lenses
  for (const lens of ['regimes', 'alignment', 'defense', 'risk'] as const) {
    const res = buildAccessibleMapSummary({
      lens,
      projectionId: 'equal-earth',
      primaryAllianceId: null,
      secondaryAllianceId: null,
      selectedCountryId: null,
      selectedConflictId: null,
      selectedFlashpointId: null,
      isTimelineMode: false,
      timelineYear: 2026,
    });
    assert.ok(res.narrationText.length > 80);
    assert.equal(
      res.distributionRows.reduce((s, r) => s + r.count, 0),
      171,
      `Expected 171 sovereign states summed for ${lens} lens`
    );
  }

  // Timeline mode
  const timelineSummary = buildAccessibleMapSummary({
    lens: 'alliances',
    projectionId: 'natural-earth',
    primaryAllianceId: null,
    secondaryAllianceId: null,
    selectedCountryId: null,
    selectedConflictId: null,
    selectedFlashpointId: null,
    isTimelineMode: true,
    timelineYear: 1962,
  });
  assert.ok(timelineSummary.headline.includes('1962'));
  assert.ok(timelineSummary.distributionRows.length >= 3);
});

test('sanitizeHttpUrl strictly permits http/https and rejects javascript/data URIs', () => {
  assert.equal(
    sanitizeHttpUrl('https://www.reuters.com/world/europe/'),
    'https://www.reuters.com/world/europe/'
  );
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeHttpUrl('not-a-valid-url'), null);
  assert.equal(sanitizeHttpUrl(''), null);
});

test('buildBriefingContextDescriptor prioritizes conflict, country, and alliance context', () => {
  const conflict = getActiveConflictById('russo-ukrainian-war');
  const country = getCountryById('392'); // Japan
  const alliance = getAllianceById('nato');

  const conflictDesc = buildBriefingContextDescriptor({
    selectedConflict: conflict,
    selectedCountry: country,
    primaryAlliance: alliance,
  });
  assert.equal(conflictDesc.entityType, 'conflict');
  assert.equal(conflictDesc.entityId, 'russo-ukrainian-war');

  const countryDesc = buildBriefingContextDescriptor({
    selectedCountry: country,
    primaryAlliance: alliance,
  });
  assert.equal(countryDesc.entityType, 'country');
  assert.equal(countryDesc.entityName, 'Japan');

  const allianceDesc = buildBriefingContextDescriptor({
    primaryAlliance: alliance,
  });
  assert.equal(allianceDesc.entityType, 'alliance');
  assert.ok(allianceDesc.entityName.includes('NATO'));
});

test('parseGroundedBriefingResponse extracts headlines, summaries, and deduplicated safe citations', () => {
  const sampleText = `OVERVIEW: NATO allies met in Brussels to coordinate air defense procurement and Baltic maritime deterrence.

HEADLINE: Allied Defense Ministers Endorse Joint Air Shield Procurement
CONTEXT: Diplomatic Summit · Brussels
SUMMARY: Defense ministers agreed to expand integrated air and missile defense patrols along the eastern flank and increase shared ammunition production.

HEADLINE: Baltic Naval Task Force Expands Subsea Infrastructure Patrols
CONTEXT: Maritime Security
SUMMARY: Naval commands deployed additional mine-countermeasure vessels to monitor undersea energy pipelines and telecommunications cables.`;

  const parsed = parseGroundedBriefingResponse(sampleText, [
    { web: { uri: 'https://www.nato.int/cps/en/natohq/news.htm', title: 'NATO Official News' } },
    { web: { uri: 'https://www.nato.int/cps/en/natohq/news.htm', title: 'Duplicate Link' } },
    { web: { uri: 'javascript:evil()', title: 'Blocked Script' } },
    { web: { uri: 'https://www.ft.com/world', title: 'Financial Times' } },
  ]);

  assert.ok(parsed.executiveSummary.includes('NATO allies met in Brussels'));
  assert.equal(parsed.items.length, 2);
  assert.equal(
    parsed.items[0].headline,
    'Allied Defense Ministers Endorse Joint Air Shield Procurement'
  );
  assert.equal(parsed.sources.length, 2);
  assert.equal(parsed.sources[0].domain, 'nato.int');
  assert.equal(parsed.sources[1].domain, 'ft.com');
});
