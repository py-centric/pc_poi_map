import test from 'node:test';
import assert from 'node:assert/strict';
import { searchLocations } from './gazetteer.ts';
import {
  computeCountryRiskProfile,
  computeGlobalRiskSummary,
  getActiveConflictById,
} from './conflicts.ts';
import { buildBilateralTreatyNetwork } from './treatyNetwork.ts';

test('searchLocations finds major non-capital cities, capitals, and countries with exact coordinates', () => {
  const shanghai = searchLocations('Shanghai');
  assert.ok(shanghai.length > 0);
  assert.equal(shanghai[0].kind, 'city');
  assert.equal(shanghai[0].name, 'Shanghai');
  assert.equal(shanghai[0].countryId, '156');
  assert.ok(Math.abs(shanghai[0].coordinates[0] - 121.4737) < 0.1);

  const geneva = searchLocations('Geneva');
  assert.ok(geneva.length > 0);
  assert.equal(geneva[0].kind, 'city');
  assert.equal(geneva[0].countryId, '756');

  const ukraine = searchLocations('Ukraine');
  assert.ok(ukraine.length > 0);
  assert.equal(ukraine[0].kind, 'country');
  assert.equal(ukraine[0].countryId, '804');
});

test('computeCountryRiskProfile and computeGlobalRiskSummary classify active war zones vs stable democracies', () => {
  const ukrRisk = computeCountryRiskProfile('804');
  assert.ok(ukrRisk);
  assert.ok(ukrRisk.score >= 90);
  assert.equal(ukrRisk.tier, 'Severe / Active War');
  assert.ok(ukrRisk.directConflicts.length >= 1);

  const cheRisk = computeCountryRiskProfile('756');
  assert.ok(cheRisk);
  assert.ok(cheRisk.score <= 21);
  assert.equal(cheRisk.tier, 'Low Risk / Stable');

  const summary = computeGlobalRiskSummary();
  assert.equal(summary.activeConflictCount, 14);
  assert.ok(summary.highIntensityWarCount >= 4);
  assert.equal(summary.tierCounts.length, 5);
  assert.ok(getActiveConflictById('russo-ukrainian-war'));
});

test('buildBilateralTreatyNetwork computes bounded D3 force positions for both major powers and smaller states', () => {
  const usNet = buildBilateralTreatyNetwork('840', 316, 228);
  assert.ok(usNet);
  assert.ok(usNet.nodes.length >= 8);
  assert.ok(usNet.links.length >= 8);
  assert.ok(usNet.counts.allies >= 4);
  assert.ok(usNet.counts.rivalries >= 2);
  assert.ok(usNet.counts.interPartnerLinks >= 1);

  for (const node of usNet.nodes) {
    assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y));
    assert.ok(node.x >= 10 && node.x <= 306);
    assert.ok(node.y >= 10 && node.y <= 218);
  }

  // Verify smaller state without explicit bilateralTies still generates a valid treaty peer network
  const kenyaNet = buildBilateralTreatyNetwork('404', 316, 228);
  assert.ok(kenyaNet);
  assert.ok(kenyaNet.nodes.length >= 4);
  assert.equal(kenyaNet.isSynthesizedFromBlocs, true);
});
