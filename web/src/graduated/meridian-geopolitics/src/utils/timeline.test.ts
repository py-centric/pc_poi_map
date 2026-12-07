import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampTimelineYear,
  getActiveMilestoneForYear,
  getAdjacentMilestone,
  resolveTimelineCountryStyle,
  computeTimelineBlocCounts,
} from './timeline.ts';

test('clampTimelineYear clamps within 1914..2026', () => {
  assert.equal(clampTimelineYear(1890), 1914);
  assert.equal(clampTimelineYear(1955), 1955);
  assert.equal(clampTimelineYear(2050), 2026);
});

test('milestone lookup and step navigation resolve accurate 20th-21st century eras', () => {
  const m1914 = getActiveMilestoneForYear(1914);
  assert.equal(m1914.year, 1914);

  const m1958 = getActiveMilestoneForYear(1958);
  assert.equal(m1958.year, 1955);

  const nextFrom1955 = getAdjacentMilestone(1955, 'next');
  assert.equal(nextFrom1955.year, 1962);

  const prevFrom1991 = getAdjacentMilestone(1991, 'prev');
  assert.equal(prevFrom1991.year, 1989);
});

test('shifting alliance borders: WWI, WWII, Cold War Sino-Soviet split, Decolonization, USSR dissolution, and Nordic NATO', () => {
  // 1914: Germany (276) in Central Powers, France (250) in Entente, Nigeria (566) Colonial
  assert.equal(resolveTimelineCountryStyle('276', 1914).blocId, 'central-powers');
  assert.equal(resolveTimelineCountryStyle('250', 1914).blocId, 'entente');
  assert.equal(resolveTimelineCountryStyle('566', 1914).blocId, 'imperial-dominions');

  // 1942: US (840) in Allied Powers, Germany (276) in Axis, USSR (643) in Soviet Allied
  assert.equal(resolveTimelineCountryStyle('840', 1942).blocId, 'ww2-allies');
  assert.equal(resolveTimelineCountryStyle('276', 1942).blocId, 'ww2-axis');
  assert.equal(resolveTimelineCountryStyle('643', 1942).blocId, 'ww2-ussr');

  // Cold War Sino-Soviet Split: China (156) is Soviet-aligned in 1955, independent socialist in 1962
  assert.equal(resolveTimelineCountryStyle('156', 1955).blocId, 'soviet-warsaw');
  assert.equal(resolveTimelineCountryStyle('156', 1962).blocId, 'socialist-independent');

  // African Decolonization ("Year of Africa" 1960): Nigeria (566) colonial in 1955, sovereign Non-Aligned in 1962
  assert.equal(resolveTimelineCountryStyle('566', 1955).blocId, 'colonial-era');
  assert.equal(resolveTimelineCountryStyle('566', 1962).blocId, 'non-aligned');

  // USSR Dissolution & Eastern Enlargement: Ukraine (804), Russia (643), Poland (616) & Estonia (233)
  assert.equal(resolveTimelineCountryStyle('804', 1985).blocId, 'soviet-warsaw');
  assert.equal(resolveTimelineCountryStyle('804', 1991).blocId, 'unaligned');
  assert.equal(resolveTimelineCountryStyle('643', 1991).blocId, 'eurasian-brics-sco');
  assert.equal(resolveTimelineCountryStyle('616', 1985).blocId, 'soviet-warsaw');
  assert.equal(resolveTimelineCountryStyle('616', 1999).blocId, 'nato-only');
  assert.equal(resolveTimelineCountryStyle('616', 2004).blocId, 'nato-eu-dual');
  assert.equal(resolveTimelineCountryStyle('233', 1985).blocId, 'soviet-warsaw');
  assert.equal(resolveTimelineCountryStyle('233', 2004).blocId, 'nato-eu-dual');

  // Brexit & Nordic NATO & BRICS+
  assert.equal(resolveTimelineCountryStyle('826', 2015).blocId, 'nato-eu-dual');
  assert.equal(resolveTimelineCountryStyle('826', 2021).blocId, 'nato-only');
  assert.equal(resolveTimelineCountryStyle('752', 2020).blocId, 'eu-only'); // Sweden pre-2024
  assert.equal(resolveTimelineCountryStyle('752', 2024).blocId, 'nato-eu-dual'); // Sweden in NATO 2024
  assert.equal(resolveTimelineCountryStyle('818', 2024).blocId, 'eurasian-brics-sco'); // Egypt joins BRICS+
});

test('bloc filterdims non-matching states and computeTimelineBlocCounts sums accurately', () => {
  const filteredNato = resolveTimelineCountryStyle('643', 1955, 'western-nato');
  assert.equal(filteredNato.isHighlighted, false);
  assert.equal(filteredNato.fill, '#F3EFE6');

  const counts1955 = computeTimelineBlocCounts(1955);
  assert.ok(counts1955.length >= 5);
  const totalInBlocs = counts1955.reduce((s, b) => s + b.count, 0);
  assert.ok(totalInBlocs > 150);
});
