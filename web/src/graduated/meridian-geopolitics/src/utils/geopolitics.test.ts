import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  resolveFeatureCountry,
  computeAllianceStats,
  computeBlocOverlap,
  resolveCountryChoropleth,
  compareCountries,
  searchCountries,
  computePairwiseAllianceMatrix,
} from './geopolitics.ts';
import { ALLIANCES } from '../data/alliances.ts';

const WORLD_ATLAS_110M_INDEX: Array<{ id?: string; properties: { name: string } }> = [{"id": "242", "properties": {"name": "Fiji"}}, {"id": "834", "properties": {"name": "Tanzania"}}, {"id": "732", "properties": {"name": "W. Sahara"}}, {"id": "124", "properties": {"name": "Canada"}}, {"id": "840", "properties": {"name": "United States of America"}}, {"id": "398", "properties": {"name": "Kazakhstan"}}, {"id": "860", "properties": {"name": "Uzbekistan"}}, {"id": "598", "properties": {"name": "Papua New Guinea"}}, {"id": "360", "properties": {"name": "Indonesia"}}, {"id": "032", "properties": {"name": "Argentina"}}, {"id": "152", "properties": {"name": "Chile"}}, {"id": "180", "properties": {"name": "Dem. Rep. Congo"}}, {"id": "706", "properties": {"name": "Somalia"}}, {"id": "404", "properties": {"name": "Kenya"}}, {"id": "729", "properties": {"name": "Sudan"}}, {"id": "148", "properties": {"name": "Chad"}}, {"id": "332", "properties": {"name": "Haiti"}}, {"id": "214", "properties": {"name": "Dominican Rep."}}, {"id": "643", "properties": {"name": "Russia"}}, {"id": "044", "properties": {"name": "Bahamas"}}, {"id": "238", "properties": {"name": "Falkland Is."}}, {"id": "578", "properties": {"name": "Norway"}}, {"id": "304", "properties": {"name": "Greenland"}}, {"id": "260", "properties": {"name": "Fr. S. Antarctic Lands"}}, {"id": "626", "properties": {"name": "Timor-Leste"}}, {"id": "710", "properties": {"name": "South Africa"}}, {"id": "426", "properties": {"name": "Lesotho"}}, {"id": "484", "properties": {"name": "Mexico"}}, {"id": "858", "properties": {"name": "Uruguay"}}, {"id": "076", "properties": {"name": "Brazil"}}, {"id": "068", "properties": {"name": "Bolivia"}}, {"id": "604", "properties": {"name": "Peru"}}, {"id": "170", "properties": {"name": "Colombia"}}, {"id": "591", "properties": {"name": "Panama"}}, {"id": "188", "properties": {"name": "Costa Rica"}}, {"id": "558", "properties": {"name": "Nicaragua"}}, {"id": "340", "properties": {"name": "Honduras"}}, {"id": "222", "properties": {"name": "El Salvador"}}, {"id": "320", "properties": {"name": "Guatemala"}}, {"id": "084", "properties": {"name": "Belize"}}, {"id": "862", "properties": {"name": "Venezuela"}}, {"id": "328", "properties": {"name": "Guyana"}}, {"id": "740", "properties": {"name": "Suriname"}}, {"id": "250", "properties": {"name": "France"}}, {"id": "218", "properties": {"name": "Ecuador"}}, {"id": "630", "properties": {"name": "Puerto Rico"}}, {"id": "388", "properties": {"name": "Jamaica"}}, {"id": "192", "properties": {"name": "Cuba"}}, {"id": "716", "properties": {"name": "Zimbabwe"}}, {"id": "072", "properties": {"name": "Botswana"}}, {"id": "516", "properties": {"name": "Namibia"}}, {"id": "686", "properties": {"name": "Senegal"}}, {"id": "466", "properties": {"name": "Mali"}}, {"id": "478", "properties": {"name": "Mauritania"}}, {"id": "204", "properties": {"name": "Benin"}}, {"id": "562", "properties": {"name": "Niger"}}, {"id": "566", "properties": {"name": "Nigeria"}}, {"id": "120", "properties": {"name": "Cameroon"}}, {"id": "768", "properties": {"name": "Togo"}}, {"id": "288", "properties": {"name": "Ghana"}}, {"id": "384", "properties": {"name": "Côte d'Ivoire"}}, {"id": "324", "properties": {"name": "Guinea"}}, {"id": "624", "properties": {"name": "Guinea-Bissau"}}, {"id": "430", "properties": {"name": "Liberia"}}, {"id": "694", "properties": {"name": "Sierra Leone"}}, {"id": "854", "properties": {"name": "Burkina Faso"}}, {"id": "140", "properties": {"name": "Central African Rep."}}, {"id": "178", "properties": {"name": "Congo"}}, {"id": "266", "properties": {"name": "Gabon"}}, {"id": "226", "properties": {"name": "Eq. Guinea"}}, {"id": "894", "properties": {"name": "Zambia"}}, {"id": "454", "properties": {"name": "Malawi"}}, {"id": "508", "properties": {"name": "Mozambique"}}, {"id": "748", "properties": {"name": "eSwatini"}}, {"id": "024", "properties": {"name": "Angola"}}, {"id": "108", "properties": {"name": "Burundi"}}, {"id": "376", "properties": {"name": "Israel"}}, {"id": "422", "properties": {"name": "Lebanon"}}, {"id": "450", "properties": {"name": "Madagascar"}}, {"id": "275", "properties": {"name": "Palestine"}}, {"id": "270", "properties": {"name": "Gambia"}}, {"id": "788", "properties": {"name": "Tunisia"}}, {"id": "012", "properties": {"name": "Algeria"}}, {"id": "400", "properties": {"name": "Jordan"}}, {"id": "784", "properties": {"name": "United Arab Emirates"}}, {"id": "634", "properties": {"name": "Qatar"}}, {"id": "414", "properties": {"name": "Kuwait"}}, {"id": "368", "properties": {"name": "Iraq"}}, {"id": "512", "properties": {"name": "Oman"}}, {"id": "548", "properties": {"name": "Vanuatu"}}, {"id": "116", "properties": {"name": "Cambodia"}}, {"id": "764", "properties": {"name": "Thailand"}}, {"id": "418", "properties": {"name": "Laos"}}, {"id": "104", "properties": {"name": "Myanmar"}}, {"id": "704", "properties": {"name": "Vietnam"}}, {"id": "408", "properties": {"name": "North Korea"}}, {"id": "410", "properties": {"name": "South Korea"}}, {"id": "496", "properties": {"name": "Mongolia"}}, {"id": "356", "properties": {"name": "India"}}, {"id": "050", "properties": {"name": "Bangladesh"}}, {"id": "064", "properties": {"name": "Bhutan"}}, {"id": "524", "properties": {"name": "Nepal"}}, {"id": "586", "properties": {"name": "Pakistan"}}, {"id": "004", "properties": {"name": "Afghanistan"}}, {"id": "762", "properties": {"name": "Tajikistan"}}, {"id": "417", "properties": {"name": "Kyrgyzstan"}}, {"id": "795", "properties": {"name": "Turkmenistan"}}, {"id": "364", "properties": {"name": "Iran"}}, {"id": "760", "properties": {"name": "Syria"}}, {"id": "051", "properties": {"name": "Armenia"}}, {"id": "752", "properties": {"name": "Sweden"}}, {"id": "112", "properties": {"name": "Belarus"}}, {"id": "804", "properties": {"name": "Ukraine"}}, {"id": "616", "properties": {"name": "Poland"}}, {"id": "040", "properties": {"name": "Austria"}}, {"id": "348", "properties": {"name": "Hungary"}}, {"id": "498", "properties": {"name": "Moldova"}}, {"id": "642", "properties": {"name": "Romania"}}, {"id": "440", "properties": {"name": "Lithuania"}}, {"id": "428", "properties": {"name": "Latvia"}}, {"id": "233", "properties": {"name": "Estonia"}}, {"id": "276", "properties": {"name": "Germany"}}, {"id": "100", "properties": {"name": "Bulgaria"}}, {"id": "300", "properties": {"name": "Greece"}}, {"id": "792", "properties": {"name": "Turkey"}}, {"id": "008", "properties": {"name": "Albania"}}, {"id": "191", "properties": {"name": "Croatia"}}, {"id": "756", "properties": {"name": "Switzerland"}}, {"id": "442", "properties": {"name": "Luxembourg"}}, {"id": "056", "properties": {"name": "Belgium"}}, {"id": "528", "properties": {"name": "Netherlands"}}, {"id": "620", "properties": {"name": "Portugal"}}, {"id": "724", "properties": {"name": "Spain"}}, {"id": "372", "properties": {"name": "Ireland"}}, {"id": "540", "properties": {"name": "New Caledonia"}}, {"id": "090", "properties": {"name": "Solomon Is."}}, {"id": "554", "properties": {"name": "New Zealand"}}, {"id": "036", "properties": {"name": "Australia"}}, {"id": "144", "properties": {"name": "Sri Lanka"}}, {"id": "156", "properties": {"name": "China"}}, {"id": "158", "properties": {"name": "Taiwan"}}, {"id": "380", "properties": {"name": "Italy"}}, {"id": "208", "properties": {"name": "Denmark"}}, {"id": "826", "properties": {"name": "United Kingdom"}}, {"id": "352", "properties": {"name": "Iceland"}}, {"id": "031", "properties": {"name": "Azerbaijan"}}, {"id": "268", "properties": {"name": "Georgia"}}, {"id": "608", "properties": {"name": "Philippines"}}, {"id": "458", "properties": {"name": "Malaysia"}}, {"id": "096", "properties": {"name": "Brunei"}}, {"id": "705", "properties": {"name": "Slovenia"}}, {"id": "246", "properties": {"name": "Finland"}}, {"id": "703", "properties": {"name": "Slovakia"}}, {"id": "203", "properties": {"name": "Czechia"}}, {"id": "232", "properties": {"name": "Eritrea"}}, {"id": "392", "properties": {"name": "Japan"}}, {"id": "600", "properties": {"name": "Paraguay"}}, {"id": "887", "properties": {"name": "Yemen"}}, {"id": "682", "properties": {"name": "Saudi Arabia"}}, {"id": "010", "properties": {"name": "Antarctica"}}, {"id": null, "properties": {"name": "N. Cyprus"}}, {"id": "196", "properties": {"name": "Cyprus"}}, {"id": "504", "properties": {"name": "Morocco"}}, {"id": "818", "properties": {"name": "Egypt"}}, {"id": "434", "properties": {"name": "Libya"}}, {"id": "231", "properties": {"name": "Ethiopia"}}, {"id": "262", "properties": {"name": "Djibouti"}}, {"id": null, "properties": {"name": "Somaliland"}}, {"id": "800", "properties": {"name": "Uganda"}}, {"id": "646", "properties": {"name": "Rwanda"}}, {"id": "070", "properties": {"name": "Bosnia and Herz."}}, {"id": "807", "properties": {"name": "Macedonia"}}, {"id": "688", "properties": {"name": "Serbia"}}, {"id": "499", "properties": {"name": "Montenegro"}}, {"id": null, "properties": {"name": "Kosovo"}}, {"id": "780", "properties": {"name": "Trinidad and Tobago"}}, {"id": "728", "properties": {"name": "S. Sudan"}}];

test('all 177 world-atlas 110m country geometries resolve to CountryProfile records', () => {
  const topoPath = path.resolve(process.cwd(), 'node_modules/world-atlas/countries-110m.json');
  const geoms: Array<{ id?: string; properties: { name: string } }> = fs.existsSync(topoPath)
    ? JSON.parse(fs.readFileSync(topoPath, 'utf8')).objects.countries.geometries
    : WORLD_ATLAS_110M_INDEX;

  assert.equal(geoms.length, 177);

  const unresolved: string[] = [];
  for (const g of geoms) {
    const profile = resolveFeatureCountry(g.id, g.properties.name);
    if (!profile) {
      unresolved.push(`${g.id ?? 'NO_ID'}:${g.properties.name}`);
    }
  }
  assert.deepEqual(unresolved, [], `Unresolved world-atlas polygons: ${unresolved.join(', ')}`);
});

test('every member ID across all 14 alliances resolves to a valid CountryProfile', () => {
  for (const alliance of ALLIANCES) {
    const stats = computeAllianceStats(alliance.id);
    assert.ok(stats, `Missing stats for ${alliance.id}`);
    assert.equal(
      stats.memberCount,
      alliance.memberIds.length,
      `Alliance ${alliance.code} has unresolved member IDs`
    );
  }
});

test('NATO has 32 members and EU has 27 members with 23 dual NATO+EU overlapping states', () => {
  const nato = computeAllianceStats('nato');
  const eu = computeAllianceStats('eu');
  assert.equal(nato?.memberCount, 32);
  assert.equal(eu?.memberCount, 27);

  const overlap = computeBlocOverlap('nato', 'eu');
  assert.ok(overlap);
  // 23 EU states are also in NATO (all 27 minus Austria, Cyprus, Ireland, Malta = 23)
  assert.equal(overlap.overlap.length, 23);
  assert.equal(overlap.onlyPrimary.length, 9); // US, UK, Canada, Norway, Iceland, Turkey, Albania, Montenegro, North Macedonia
  assert.equal(overlap.onlySecondary.length, 4); // Austria, Cyprus, Ireland, Malta
});

test('BRICS+ and SCO overlap identifies China, Russia, India, and Iran', () => {
  const overlap = computeBlocOverlap('brics', 'sco');
  assert.ok(overlap);
  const names = overlap.overlap.map((c) => c.name).sort();
  assert.deepEqual(names, ['China', 'India', 'Iran', 'Russia']);
});

test('resolveCountryChoropleth marks dual-member overlap with secondary hatch color', () => {
  // India (356) is in both BRICS+ and QUAD
  const style = resolveCountryChoropleth('356', {
    lens: 'alliances',
    primaryAllianceId: 'quad',
    secondaryAllianceId: 'brics',
  });
  assert.equal(style.isDualMemberOverlap, true);
  assert.equal(style.isHighlighted, true);
  assert.ok(style.secondaryColor);
  assert.match(style.statusLabel, /QUAD \+ BRICS\+/);
});

test('compareCountries computes shared alliances and direct bilateral ties accurately', () => {
  const usIndia = compareCountries('840', '356');
  assert.ok(usIndia);
  const sharedCodes = usIndia.sharedAlliances.map((a) => a.code).sort();
  assert.deepEqual(sharedCodes, ['G20', 'QUAD']);
  assert.equal(usIndia.directTie?.type, 'Strategic Partner');
  assert.ok(usIndia.gdpRatioAtoB > 5);
});

test('searchCountries filters by query, region, and alliance membership', () => {
  const aseanMatches = searchCountries('', 'All', 'asean');
  assert.equal(aseanMatches.length, 11);

  const japanSearch = searchCountries('tokyo', 'All', 'all');
  assert.equal(japanSearch[0]?.iso3, 'JPN');
});

test('computePairwiseAllianceMatrix produces symmetric intersection counts', () => {
  const { cells } = computePairwiseAllianceMatrix();
  assert.equal(cells['g7:nato']?.count, 6); // All G7 except Japan
  assert.equal(cells['nato:g7']?.count, 6);
});
