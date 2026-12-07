import {
  type MapLens,
  GOVERNANCE_COLORS,
  ALIGNMENT_COLORS,
  getAllianceById,
  getCountryById,
} from './geopolitics.ts';
import { type MapProjectionId, getProjectionMeta } from './projections.ts';
import { STRATEGIC_FLASHPOINTS } from '../data/flashpoints.ts';
import {
  RISK_TIER_DEFINITIONS,
  getActiveConflictById,
} from './conflicts.ts';
import {
  clampTimelineYear,
  getActiveMilestoneForYear,
  computeTimelineBlocCounts,
} from './timeline.ts';

export interface ExportLegendItem {
  label: string;
  color: string;
  secondaryHatchColor?: string;
  bordered?: boolean;
}

export interface MapExportOptions {
  lens: MapLens;
  projectionId: MapProjectionId;
  primaryAllianceId: string | null;
  secondaryAllianceId: string | null;
  selectedCountryId: string | null;
  selectedFlashpointId: string | null;
  selectedConflictId?: string | null;
  focusedCityLabel?: string | null;
  showChokepoints: boolean;
  showActiveConflicts?: boolean;
  showBilateralArcs: boolean;
  isTimelineMode: boolean;
  timelineYear: number;
  timelineBlocFilter: string | null;
  scopeLabel: string;
  countLabel: string;
  gdpLabel: string;
}

export interface MapExportMetadata {
  title: string;
  subtitle: string;
  filterSummary: string;
  projectionSummary: string;
  metricsSummary: string;
  filename: string;
  legendItems: ExportLegendItem[];
}

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function buildMapExportMetadata(
  options: MapExportOptions
): MapExportMetadata {
  const projMeta = getProjectionMeta(options.projectionId);
  const selectedCountry = getCountryById(options.selectedCountryId);
  const selectedFp = options.selectedFlashpointId
    ? STRATEGIC_FLASHPOINTS.find((f) => f.id === options.selectedFlashpointId)
    : undefined;
  const selectedConflict = getActiveConflictById(options.selectedConflictId);

  const focusTag = options.focusedCityLabel
    ? ` · City Focus: ${options.focusedCityLabel}`
    : selectedConflict
    ? ` · Conflict: ${selectedConflict.name}`
    : selectedCountry
    ? ` · Focus: ${selectedCountry.name}`
    : selectedFp
    ? ` · Focus: ${selectedFp.name}`
    : '';

  if (options.isTimelineMode) {
    const y = clampTimelineYear(options.timelineYear);
    const milestone = getActiveMilestoneForYear(y);
    const blocCounts = computeTimelineBlocCounts(y);
    const activeBloc = options.timelineBlocFilter
      ? blocCounts.find((b) => b.id === options.timelineBlocFilter)
      : undefined;

    const filterSummary = activeBloc
      ? `Filter: ${activeBloc.label} (${activeBloc.count} States)${focusTag}`
      : `${milestone.eraLabel}${focusTag}`;

    const slugParts = [
      'meridian-atlas',
      'timeline',
      String(y),
      activeBloc ? sanitizeSlug(activeBloc.shortLabel) : sanitizeSlug(milestone.id),
      options.projectionId,
    ];

    const legendItems: ExportLegendItem[] = activeBloc
      ? [
          {
            label: `${activeBloc.shortLabel} (${activeBloc.count})`,
            color: activeBloc.color,
          },
          {
            label: 'Outside Selected Bloc',
            color: '#F3EFE6',
            bordered: true,
          },
        ]
      : blocCounts.map((b) => ({
          label: `${b.shortLabel} (${b.count})`,
          color: b.color,
        }));

    return {
      title: `Meridian Atlas -- ${y}: ${milestone.title}`,
      subtitle: `Historical Timeline Overlay · ${filterSummary}`,
      filterSummary,
      projectionSummary: `${projMeta.label} (${projMeta.classification})`,
      metricsSummary: `${options.scopeLabel} · ${options.countLabel}`,
      filename: `${slugParts.filter(Boolean).join('-')}.png`,
      legendItems,
    };
  }

  // Standard Contemporary Mode
  const primary = getAllianceById(options.primaryAllianceId);
  const secondary =
    options.secondaryAllianceId &&
    options.secondaryAllianceId !== options.primaryAllianceId
      ? getAllianceById(options.secondaryAllianceId)
      : undefined;

  let lensTitle = 'Alliances & Multilateral Blocs';
  let filterPart = 'All 14 Global Blocs';
  let slugFilter = 'multipolar';
  let legendItems: ExportLegendItem[] = [];

  if (options.lens === 'alliances') {
    if (primary && secondary) {
      lensTitle = `${primary.code} + ${secondary.code} Dual-Bloc Comparison`;
      filterPart = `Filter: ${primary.code} ∩ ${secondary.code} Overlap${focusTag}`;
      slugFilter = `${primary.id}-${secondary.id}`;
      legendItems = [
        {
          label: `${primary.code} (${primary.memberIds.length})`,
          color: primary.color,
        },
        {
          label: `${secondary.code} (${secondary.memberIds.length})`,
          color: secondary.color,
        },
        {
          label: 'Dual-Bloc Overlap',
          color: primary.color,
          secondaryHatchColor: secondary.color,
        },
        {
          label: 'Non-Member',
          color: '#F3EFE6',
          bordered: true,
        },
      ];
    } else if (primary) {
      lensTitle = `${primary.code} -- ${primary.name}`;
      filterPart = `Filter: ${primary.code} (${primary.memberIds.length} Member States)${focusTag}`;
      slugFilter = primary.id;
      legendItems = [
        {
          label: `${primary.code} Member (${primary.memberIds.length})`,
          color: primary.color,
        },
        {
          label: 'Non-Member',
          color: '#F3EFE6',
          bordered: true,
        },
      ];
    } else {
      filterPart = `Multipolar Overview (14 Major Blocs)${focusTag}`;
      legendItems = [
        { label: 'NATO + EU Dual', color: '#1E3A8A' },
        { label: 'NATO', color: '#2563EB' },
        { label: 'EU (Non-NATO)', color: '#0369A1' },
        { label: 'BRICS+', color: '#B45309' },
        { label: 'ASEAN', color: '#115E59' },
        { label: 'African Union', color: '#14532D' },
      ];
    }
  } else if (options.lens === 'governance') {
    lensTitle = 'Global Regime & Governance Classification';
    filterPart = `Thematic Lens: Regimes${focusTag}`;
    slugFilter = 'regimes';
    legendItems = Object.entries(GOVERNANCE_COLORS).map(([label, color]) => ({
      label,
      color,
    }));
  } else if (options.lens === 'alignment') {
    lensTitle = 'Global Strategic Alignment Posture';
    filterPart = `Thematic Lens: Strategic Alignment${focusTag}`;
    slugFilter = 'alignment';
    legendItems = Object.entries(ALIGNMENT_COLORS).map(([label, color]) => ({
      label,
      color,
    }));
  } else if (options.lens === 'defense') {
    lensTitle = 'Sovereign Defense Expenditure (% of GDP)';
    filterPart = `Thematic Lens: Defense Burden${focusTag}`;
    slugFilter = 'defense-gdp';
    legendItems = [
      { label: '≥3.5% High Mobilization', color: '#7F1D1D' },
      { label: '2.0%-3.4% Treaty Target', color: '#B45309' },
      { label: '1.2%-1.9% Moderate', color: '#1D4ED8' },
      { label: '<1.2% Low / Neutral', color: '#94A3B8' },
    ];
  } else if (options.lens === 'risk') {
    lensTitle = 'Geopolitical Risk Index & Active Armed Conflicts';
    filterPart = `Thematic Lens: Composite Risk Index (0-100)${focusTag}`;
    slugFilter = 'risk-index';
    legendItems = RISK_TIER_DEFINITIONS.map((def) => ({
      label: def.shortLabel,
      color: def.color,
    }));
  }

  const countrySlug = selectedConflict
    ? sanitizeSlug(selectedConflict.id)
    : selectedCountry
    ? sanitizeSlug(selectedCountry.iso3)
    : selectedFp
    ? sanitizeSlug(selectedFp.id)
    : '';

  const filename = [
    'meridian-atlas',
    sanitizeSlug(slugFilter),
    countrySlug,
    options.projectionId,
  ]
    .filter(Boolean)
    .join('-') + '.png';

  return {
    title: `Meridian Atlas -- ${lensTitle}`,
    subtitle: filterPart,
    filterSummary: filterPart,
    projectionSummary: `${projMeta.label} (${projMeta.classification})`,
    metricsSummary: `${options.scopeLabel} · ${options.countLabel} · GDP ${options.gdpLabel}`,
    filename,
    legendItems,
  };
}

export interface ExportMapResult {
  filename: string;
  width: number;
  height: number;
}

/**
 * Renders the live SVG map + archival title header, active lens/filter metadata,
 * and cartographic swatch legend onto a high-resolution 2700×1840 PNG and downloads it.
 */
export async function exportSvgMapToPng(
  svgElement: SVGSVGElement,
  options: MapExportOptions
): Promise<ExportMapResult> {
  const metadata = buildMapExportMetadata(options);

  const SCALE = 3; // 3x crisp archival resolution -> 2700px wide
  const mapWidth = 900 * SCALE; // 2700
  const mapHeight = 510 * SCALE; // 1530
  const headerHeight = 156;
  const footerHeight = 154;
  const totalWidth = mapWidth;
  const totalHeight = headerHeight + mapHeight + footerHeight; // 1840

  // Clone SVG and make it standalone at exact 2700×1530 vector resolution
  const svgClone = svgElement.cloneNode(true) as SVGSVGElement;
  svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svgClone.setAttribute('width', String(mapWidth));
  svgClone.setAttribute('height', String(mapHeight));
  svgClone.setAttribute('viewBox', '0 0 900 510');
  svgClone.removeAttribute('class');

  // Insert solid cartographic parchment background rect right after <defs>
  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('x', '0');
  bgRect.setAttribute('y', '0');
  bgRect.setAttribute('width', '900');
  bgRect.setAttribute('height', '510');
  bgRect.setAttribute('fill', '#E7E2D8');
  const firstDef = svgClone.querySelector('defs');
  if (firstDef && firstDef.nextSibling) {
    svgClone.insertBefore(bgRect, firstDef.nextSibling);
  } else {
    svgClone.insertBefore(bgRect, svgClone.firstChild);
  }

  const serializedSvg = new XMLSerializer().serializeToString(svgClone);
  const svgBlob = new Blob([serializedSvg], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const objectUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.decoding = 'sync';
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error('Failed to rasterize SVG map for PNG export.'));
      image.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = totalWidth;
    canvas.height = totalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable.');
    }

    // 1. Base Archival Paper Canvas
    ctx.fillStyle = '#FDFBF7';
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    // 2. Top Cartographic Plate Header
    ctx.fillStyle = '#181614';
    ctx.font = "600 44px 'Fraunces', Georgia, serif";
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(metadata.title, 64, 74, 1780);

    ctx.fillStyle = '#57534E';
    ctx.font = "500 25px 'Plus Jakarta Sans', -apple-system, sans-serif";
    ctx.fillText(metadata.subtitle, 64, 118, 1780);

    // Right-aligned Projection & Quantitative Scope Stamp
    ctx.textAlign = 'right';
    ctx.fillStyle = '#181614';
    ctx.font = "600 24px 'Plus Jakarta Sans', -apple-system, sans-serif";
    ctx.fillText(metadata.projectionSummary, totalWidth - 64, 70);

    ctx.fillStyle = '#57534E';
    ctx.font = "500 22px 'IBM Plex Mono', monospace";
    ctx.fillText(metadata.metricsSummary, totalWidth - 64, 114);
    ctx.textAlign = 'left';

    // Hairline rule below header
    ctx.fillStyle = '#D6CEBE';
    ctx.fillRect(0, headerHeight - 3, totalWidth, 3);

    // 3. High-Resolution 3x Vector Map Viewport
    ctx.fillStyle = '#E7E2D8';
    ctx.fillRect(0, headerHeight, mapWidth, mapHeight);
    ctx.drawImage(img, 0, headerHeight, mapWidth, mapHeight);

    // Hairline rule above footer
    const footerTop = headerHeight + mapHeight;
    ctx.fillStyle = '#D6CEBE';
    ctx.fillRect(0, footerTop, totalWidth, 3);

    // 4. Bottom Swatch Legend Plate
    let cursorX = 64;
    const swatchY = footerTop + 56;
    const swatchSize = 28;
    ctx.font = "600 23px 'Plus Jakarta Sans', -apple-system, sans-serif";

    for (const item of metadata.legendItems) {
      if (item.secondaryHatchColor) {
        // Draw diagonal dual-bloc hatch swatch
        ctx.save();
        ctx.beginPath();
        ctx.rect(cursorX, swatchY, swatchSize, swatchSize);
        ctx.clip();
        ctx.fillStyle = item.color;
        ctx.fillRect(cursorX, swatchY, swatchSize, swatchSize);
        ctx.fillStyle = item.secondaryHatchColor;
        ctx.beginPath();
        ctx.moveTo(cursorX + swatchSize, swatchY);
        ctx.lineTo(cursorX + swatchSize, swatchY + swatchSize);
        ctx.lineTo(cursorX, swatchY + swatchSize);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FDFBF7';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cursorX, swatchY + swatchSize);
        ctx.lineTo(cursorX + swatchSize, swatchY);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#78716C';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cursorX, swatchY, swatchSize, swatchSize);
      } else {
        ctx.fillStyle = item.color;
        ctx.fillRect(cursorX, swatchY, swatchSize, swatchSize);
        if (item.bordered) {
          ctx.strokeStyle = '#A8A29E';
          ctx.lineWidth = 2;
          ctx.strokeRect(cursorX, swatchY, swatchSize, swatchSize);
        }
      }

      cursorX += swatchSize + 14;
      ctx.fillStyle = '#292524';
      ctx.fillText(item.label, cursorX, swatchY + 22);
      cursorX += ctx.measureText(item.label).width + 42;
    }

    // Optional Chokepoint indicator on right of footer
    ctx.textAlign = 'right';
    ctx.fillStyle = '#78716C';
    ctx.font = "500 21px 'Plus Jakarta Sans', -apple-system, sans-serif";
    const layerNotes: string[] = [];
    if (!options.isTimelineMode && options.showActiveConflicts) {
      layerNotes.push('⊗ Active Conflicts');
    }
    if (!options.isTimelineMode && options.showChokepoints) {
      layerNotes.push('◆ Strategic Flashpoints');
    }
    if (options.isTimelineMode) {
      layerNotes.push('● Historical Event Markers');
    }
    layerNotes.push('Meridian Geopolitical Atlas');
    ctx.fillText(layerNotes.join(' · '), totalWidth - 64, swatchY + 22);
    ctx.textAlign = 'left';

    // Convert canvas to PNG Blob and trigger download
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode high-resolution PNG.'));
        }
      }, 'image/png');
    });

    const downloadUrl = URL.createObjectURL(pngBlob);
    const anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.download = metadata.filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);

    return {
      filename: metadata.filename,
      width: totalWidth,
      height: totalHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
