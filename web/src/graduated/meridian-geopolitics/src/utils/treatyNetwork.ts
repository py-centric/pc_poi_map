import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCollide,
  forceRadial,
  type SimulationNodeDatum,
  type SimulationLinkDatum,
} from 'd3-force';
import { ALL_COUNTRIES, type BilateralTie, type CountryProfile } from '../data/countries.ts';
import { getCountryAlliances, getCountryById } from './geopolitics.ts';

export type TreatyEdgeKind =
  | 'Treaty Ally'
  | 'Strategic Partner'
  | 'Rivalry / Flashpoint'
  | 'Shared Bloc';

export interface TreatyNetworkNode extends SimulationNodeDatum {
  id: string;
  iso3: string;
  name: string;
  isFocal: boolean;
  primaryRelation: TreatyEdgeKind | 'Focal State';
  gdpBillions: number;
  radius: number;
  x: number;
  y: number;
}

export interface TreatyNetworkLink {
  id: string;
  sourceId: string;
  targetId: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  kind: TreatyEdgeKind;
  label: string;
  isPrimaryEgoEdge: boolean;
}

export interface TreatyNetworkLayout {
  focalCountry: CountryProfile;
  width: number;
  height: number;
  nodes: TreatyNetworkNode[];
  links: TreatyNetworkLink[];
  counts: {
    allies: number;
    partners: number;
    rivalries: number;
    interPartnerLinks: number;
  };
  isSynthesizedFromBlocs: boolean;
}

const CORE_COHESION_BLOCS = [
  'aukus',
  'fvey',
  'quad',
  'nato',
  'csto',
  'gcc',
  'eu',
  'asean',
  'mercosur',
  'brics',
  'sco',
  'au',
];

function collectBidirectionalTies(focal: CountryProfile): {
  ties: BilateralTie[];
  isSynthesized: boolean;
} {
  const tieMap = new Map<string, BilateralTie>();

  // 1. Explicit outgoing ties on focal country
  for (const t of focal.bilateralTies) {
    if (t.targetId !== focal.id && getCountryById(t.targetId)) {
      tieMap.set(t.targetId, t);
    }
  }

  // 2. Incoming reverse ties from other sovereign states in ALL_COUNTRIES
  for (const other of ALL_COUNTRIES) {
    if (other.id === focal.id) continue;
    if (tieMap.has(other.id)) continue;
    const reverse = other.bilateralTies.find((t) => t.targetId === focal.id);
    if (reverse) {
      tieMap.set(other.id, {
        targetId: other.id,
        type: reverse.type,
        label: reverse.label,
      });
    }
  }

  let isSynthesized = false;

  // 3. If a smaller country has fewer than 3 documented bilateral entries, enrich with top shared treaty/regional peers
  if (tieMap.size < 3) {
    const memberships = getCountryAlliances(focal.id);
    const prioritizedBlocs = [...memberships].sort(
      (a, b) => a.memberIds.length - b.memberIds.length
    );

    for (const bloc of prioritizedBlocs) {
      if (tieMap.size >= 6) break;
      const peers = bloc.memberIds
        .filter((id) => id !== focal.id && !tieMap.has(id))
        .map((id) => getCountryById(id))
        .filter((c): c is CountryProfile => Boolean(c))
        .sort((a, b) => {
          const sameRegionA = a.region === focal.region ? 1 : 0;
          const sameRegionB = b.region === focal.region ? 1 : 0;
          if (sameRegionA !== sameRegionB) return sameRegionB - sameRegionA;
          return b.gdpBillions - a.gdpBillions;
        })
        .slice(0, 3);

      for (const peer of peers) {
        if (tieMap.size >= 6) break;
        isSynthesized = true;
        const edgeType: BilateralTie['type'] =
          bloc.id === 'nato' || bloc.id === 'csto' || bloc.id === 'aukus' || bloc.id === 'gcc'
            ? 'Treaty Ally'
            : 'Strategic Partner';
        tieMap.set(peer.id, {
          targetId: peer.id,
          type: edgeType,
          label: `Shared ${bloc.code} Multilateral Framework`,
        });
      }
    }

    // Fallback to regional diplomatic neighbors if state belongs to 0 tracked blocs
    if (tieMap.size < 3) {
      const neighbors = ALL_COUNTRIES.filter(
        (c) =>
          c.id !== focal.id &&
          !tieMap.has(c.id) &&
          c.region === focal.region &&
          c.id !== '010' &&
          c.id !== '260'
      )
        .sort((a, b) => b.gdpBillions - a.gdpBillions)
        .slice(0, 4 - tieMap.size);

      for (const nb of neighbors) {
        isSynthesized = true;
        tieMap.set(nb.id, {
          targetId: nb.id,
          type: 'Strategic Partner',
          label: `${focal.region} Regional Diplomatic Neighbor`,
        });
      }
    }
  }

  return {
    ties: [...tieMap.values()].slice(0, 10),
    isSynthesized,
  };
}

interface InternalSimLink extends SimulationLinkDatum<TreatyNetworkNode> {
  id: string;
  source: string | TreatyNetworkNode;
  target: string | TreatyNetworkNode;
  kind: TreatyEdgeKind;
  label: string;
  isPrimaryEgoEdge: boolean;
}

/**
 * Computes a deterministic, bounded D3 force-directed node-link layout (`d3-force`)
 * for a country's bilateral treaty network, including secondary inter-partner treaty triangles.
 */
export function buildBilateralTreatyNetwork(
  countryId: string,
  width: number = 316,
  height: number = 228
): TreatyNetworkLayout | null {
  const focal = getCountryById(countryId);
  if (!focal) return null;

  const { ties, isSynthesized } = collectBidirectionalTies(focal);
  const cx = width / 2;
  const cy = height / 2;

  const focalNode: TreatyNetworkNode = {
    id: focal.id,
    iso3: focal.iso3,
    name: focal.name,
    isFocal: true,
    primaryRelation: 'Focal State',
    gdpBillions: focal.gdpBillions,
    radius: 17,
    x: cx,
    y: cy,
    fx: cx,
    fy: cy,
  };

  const partnerNodes: TreatyNetworkNode[] = [];
  const simLinks: InternalSimLink[] = [];

  ties.forEach((tie, idx) => {
    const target = getCountryById(tie.targetId);
    if (!target) return;

    // Seed initial angle deterministically by relation category so Allies, Partners, and Rivals cluster cleanly
    const sectorOffset =
      tie.type === 'Treaty Ally'
        ? -Math.PI * 0.65
        : tie.type === 'Strategic Partner'
        ? Math.PI * 0.15
        : Math.PI * 0.85;
    const angle = sectorOffset + (idx / Math.max(1, ties.length)) * Math.PI * 1.4;
    const r0 = 76;
    const nodeRadius = Math.max(
      11.5,
      Math.min(15.5, 10.5 + Math.log10(Math.max(10, target.gdpBillions)) * 1.15)
    );

    partnerNodes.push({
      id: target.id,
      iso3: target.iso3,
      name: target.name,
      isFocal: false,
      primaryRelation: tie.type,
      gdpBillions: target.gdpBillions,
      radius: Number(nodeRadius.toFixed(1)),
      x: cx + Math.cos(angle) * r0,
      y: cy + Math.sin(angle) * r0,
    });

    simLinks.push({
      id: `${focal.id}-${target.id}`,
      source: focal.id,
      target: target.id,
      kind: tie.type,
      label: tie.label,
      isPrimaryEgoEdge: true,
    });
  });

  // Discover secondary inter-partner treaty links (triangles/clusters among partner nodes)
  let interPartnerCount = 0;
  for (let i = 0; i < partnerNodes.length; i++) {
    for (let j = i + 1; j < partnerNodes.length; j++) {
      const a = getCountryById(partnerNodes[i].id);
      const b = getCountryById(partnerNodes[j].id);
      if (!a || !b) continue;

      const directAB =
        a.bilateralTies.find((t) => t.targetId === b.id) ??
        b.bilateralTies.find((t) => t.targetId === a.id);

      if (directAB) {
        interPartnerCount++;
        simLinks.push({
          id: `peer-${a.id}-${b.id}`,
          source: a.id,
          target: b.id,
          kind: directAB.type,
          label: `${a.iso3}-${b.iso3}: ${directAB.label}`,
          isPrimaryEgoEdge: false,
        });
        continue;
      }

      // Check high-cohesion shared security/economic pact
      const alliancesA = getCountryAlliances(a.id);
      const alliancesB = getCountryAlliances(b.id);
      const sharedCoreId = CORE_COHESION_BLOCS.find(
        (blocId) =>
          alliancesA.some((al) => al.id === blocId) &&
          alliancesB.some((al) => al.id === blocId)
      );
      if (sharedCoreId && interPartnerCount < 9) {
        const sharedBloc = alliancesA.find((al) => al.id === sharedCoreId)!;
        interPartnerCount++;
        simLinks.push({
          id: `bloc-${a.id}-${b.id}`,
          source: a.id,
          target: b.id,
          kind: 'Shared Bloc',
          label: `Co-members in ${sharedBloc.code}`,
          isPrimaryEgoEdge: false,
        });
      }
    }
  }

  const allNodes: TreatyNetworkNode[] = [focalNode, ...partnerNodes];

  // Run D3 force simulation deterministically to equilibrium
  const simulation = forceSimulation<TreatyNetworkNode>(allNodes)
    .force(
      'link',
      forceLink<TreatyNetworkNode, InternalSimLink>(simLinks)
        .id((d) => d.id)
        .distance((link) => {
          if (!link.isPrimaryEgoEdge) return 66;
          if (link.kind === 'Treaty Ally') return 72;
          if (link.kind === 'Strategic Partner') return 80;
          return 88;
        })
        .strength((link) => (link.isPrimaryEgoEdge ? 0.85 : 0.25))
    )
    .force('charge', forceManyBody<TreatyNetworkNode>().strength(-210))
    .force(
      'radial',
      forceRadial<TreatyNetworkNode>(
        (d) => (d.isFocal ? 0 : 78),
        cx,
        cy
      ).strength((d) => (d.isFocal ? 1 : 0.45))
    )
    .force(
      'collide',
      forceCollide<TreatyNetworkNode>().radius((d) => d.radius + 11).iterations(2)
    )
    .stop();

  for (let tick = 0; tick < 200; tick++) {
    simulation.tick();
    // Clamp non-focal nodes cleanly inside SVG frame with margin for labels
    for (const node of partnerNodes) {
      const padX = node.radius + 18;
      const padY = node.radius + 16;
      node.x = Math.max(padX, Math.min(width - padX, node.x ?? cx));
      node.y = Math.max(padY, Math.min(height - padY, node.y ?? cy));
    }
  }

  const nodeMap = new Map<string, TreatyNetworkNode>(
    allNodes.map((n) => [n.id, n])
  );

  const resolvedLinks: TreatyNetworkLink[] = simLinks
    .map((l) => {
      const src =
        typeof l.source === 'string' ? nodeMap.get(l.source) : l.source;
      const tgt =
        typeof l.target === 'string' ? nodeMap.get(l.target) : l.target;
      if (!src || !tgt) return null;
      return {
        id: l.id,
        sourceId: src.id,
        targetId: tgt.id,
        sourceX: Number(src.x.toFixed(1)),
        sourceY: Number(src.y.toFixed(1)),
        targetX: Number(tgt.x.toFixed(1)),
        targetY: Number(tgt.y.toFixed(1)),
        kind: l.kind,
        label: l.label,
        isPrimaryEgoEdge: l.isPrimaryEgoEdge,
      };
    })
    .filter((item): item is TreatyNetworkLink => Boolean(item));

  return {
    focalCountry: focal,
    width,
    height,
    nodes: allNodes.map((n) => ({
      ...n,
      x: Number(n.x.toFixed(1)),
      y: Number(n.y.toFixed(1)),
    })),
    links: resolvedLinks,
    counts: {
      allies: ties.filter((t) => t.type === 'Treaty Ally').length,
      partners: ties.filter((t) => t.type === 'Strategic Partner').length,
      rivalries: ties.filter((t) => t.type === 'Rivalry / Flashpoint').length,
      interPartnerLinks: interPartnerCount,
    },
    isSynthesizedFromBlocs: isSynthesized,
  };
}
