import {
  formatMinorUnits,
  type BusinessProfile,
  type OptimizedRouteResult,
  type PetStop,
  type RouteLeg,
  type VehicleRoute,
} from '../types.ts';
import { validateTimeWindows } from './tspSolver.ts';

export type PdfExportColumnKey =
  | 'stopOrder'
  | 'client'
  | 'address'
  | 'coordinates'
  | 'windowEta'
  | 'serviceType'
  | 'legDrive'
  | 'revenue'
  | 'priority'
  | 'serviceNotes';

export interface PdfExportColumnDefinition {
  key: PdfExportColumnKey;
  label: string;
  description: string;
  defaultEnabled: boolean;
  required?: boolean;
}

export const PDF_EXPORT_COLUMN_DEFINITIONS: PdfExportColumnDefinition[] = [
  {
    key: 'stopOrder',
    label: 'Stop #',
    description: 'Sequence number, departure, and return markers',
    defaultEnabled: true,
    required: true,
  },
  {
    key: 'client',
    label: 'Client & Contact',
    description: 'Appointment name, owner/contact, and category',
    defaultEnabled: true,
    required: true,
  },
  {
    key: 'address',
    label: 'Street Address',
    description: 'Full dispatch street address for navigation',
    defaultEnabled: true,
  },
  {
    key: 'coordinates',
    label: 'GPS Coordinates',
    description: 'Exact latitude and longitude decimals',
    defaultEnabled: false,
  },
  {
    key: 'windowEta',
    label: 'Window & ETA',
    description: 'Requested appointment window and projected arrival',
    defaultEnabled: true,
  },
  {
    key: 'serviceType',
    label: 'Service & Duration',
    description: 'Scheduled service package and on-site duration',
    defaultEnabled: true,
  },
  {
    key: 'legDrive',
    label: 'Leg Distance & Drive',
    description: 'Turn-by-turn leg distance and travel time',
    defaultEnabled: true,
  },
  {
    key: 'revenue',
    label: 'Revenue',
    description: 'Per-stop service fee in minor units (cents) plus vehicle and fleet totals',
    defaultEnabled: true,
  },
  {
    key: 'priority',
    label: 'Priority & Status',
    description: 'Stop priority tier and time-window compliance',
    defaultEnabled: true,
  },
  {
    key: 'serviceNotes',
    label: 'Service Notes',
    description: 'Special site instructions and handling notes',
    defaultEnabled: true,
  },
];

export const DEFAULT_PDF_EXPORT_COLUMNS: PdfExportColumnKey[] =
  PDF_EXPORT_COLUMN_DEFINITIONS.filter((col) => col.defaultEnabled).map((col) => col.key);

export interface ItineraryExportOptions {
  cityName: string;
  stops: PetStop[];
  routeResult: OptimizedRouteResult;
  departureMinutes: number;
  hasOptimized: boolean;
  activeVanFilter?: string;
  businessProfile?: BusinessProfile;
  selectedPdfColumns?: PdfExportColumnKey[];
  currencySymbol?: string;
}

export interface ExportStopRow {
  vanLabel: string;
  vanColor: string;
  stopOrder: string;
  stopType: 'Departure' | 'Stop' | 'Return';
  clientName: string;
  contactName: string;
  category: string;
  address: string;
  lat: string;
  lng: string;
  timeWindow: string;
  eta: string;
  windowStatus: string;
  serviceType: string;
  durationMin: number;
  serviceCostCents: bigint;
  urgency: string;
  priorityLabel: string;
  legDistance: string;
  legDuration: string;
  notes: string;
}

export interface ExportVanSection {
  vehicleId: string;
  vehicleLabel: string;
  color: string;
  appointmentCount: number;
  totalRevenueCents: bigint;
  formattedDistance: string;
  formattedDriveDuration: string;
  formattedShiftDuration: string;
  departureTime: string;
  returnTime: string;
  rows: ExportStopRow[];
}

function formatMinutesToAmPm(totalMin: number): string {
  if (isNaN(totalMin)) return '--:--';
  const hrs = Math.floor(totalMin / 60) % 24;
  const mins = Math.floor(totalMin % 60);
  const ampm = hrs >= 12 ? 'PM' : 'AM';
  const displayHrs = hrs % 12 === 0 ? 12 : hrs % 12;
  const displayMins = mins < 10 ? `0${mins}` : `${mins}`;
  return `${displayHrs}:${displayMins} ${ampm}`;
}

function format24hToAmPm(timeStr?: string): string {
  if (!timeStr || timeStr === '--:--' || timeStr === '--') return '--:--';
  if (timeStr.includes('AM') || timeStr.includes('PM')) return timeStr;
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  const hrs = parseInt(parts[0], 10);
  const mins = parseInt(parts[1], 10);
  if (isNaN(hrs) || isNaN(mins)) return timeStr;
  return formatMinutesToAmPm(hrs * 60 + mins);
}

function sanitizePdfText(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeCsvCell(value: string | number | bigint | undefined | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [59, 130, 246];
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return [isNaN(r) ? 59 : r, isNaN(g) ? 130 : g, isNaN(b) ? 246 : b];
}

export function buildExportSections(options: ItineraryExportOptions): ExportVanSection[] {
  const {
    stops,
    routeResult,
    departureMinutes,
    hasOptimized,
    activeVanFilter = 'all',
    businessProfile,
  } = options;
  const departureTimeStr = formatMinutesToAmPm(departureMinutes);
  const depotStop = stops.find((s) => s.id === 'depot') || stops[0];
  const vehiclePrefix = businessProfile?.vehiclePrefix || 'Vehicle';

  const vehicleRoutes: VehicleRoute[] =
    routeResult.vehicleRoutes && routeResult.vehicleRoutes.length > 0
      ? routeResult.vehicleRoutes
      : [
          {
            vehicleId: 'van-1',
            vehicleLabel: `${vehiclePrefix} 01`,
            color: '#3b82f6',
            orderedStops: stops,
            legs: routeResult.legs || [],
            totalDistanceMeters: routeResult.totalDistanceMeters || 0,
            totalDurationSeconds: routeResult.totalDurationSeconds || 0,
            totalDurationMin: routeResult.totalDurationMin || 0,
            formattedTotalDistance: routeResult.formattedTotalDistance || '0.0 km',
            formattedTotalDuration: routeResult.formattedTotalDuration || '0 mins',
            shiftDurationMinutes: routeResult.maxShiftDurationMinutes || 0,
            formattedShiftDuration: routeResult.formattedMaxShiftDuration || '--',
            revenueCents: stops
              .filter((s) => s.id !== 'depot')
              .reduce((sum, s) => sum + (s.serviceCostCents ?? 0n), 0n),
            appointmentCount: stops.filter((s) => s.id !== 'depot').length,
          },
        ];

  const filteredVehicles =
    hasOptimized && activeVanFilter && activeVanFilter !== 'all'
      ? vehicleRoutes.filter((vr) => vr.vehicleId === activeVanFilter)
      : vehicleRoutes;

  const targetVehicles = filteredVehicles.length > 0 ? filteredVehicles : vehicleRoutes;

  return targetVehicles.map((vr, vIdx) => {
    const vanLabel = vr.vehicleLabel || `${vehiclePrefix} 0${vIdx + 1}`;
    const vanColor = vr.color || '#3b82f6';
    const rawStops = vr.orderedStops || [];
    const clientStops = rawStops.filter((s) => s.id !== 'depot');
    const depot = rawStops.find((s) => s.id === 'depot') || depotStop;
    const fullStops = depot ? [depot, ...clientStops] : clientStops;
    const legs: RouteLeg[] = vr.legs || [];

    const val = validateTimeWindows(fullStops, legs, departureMinutes);
    const rows: ExportStopRow[] = [];

    if (depot) {
      rows.push({
        vanLabel,
        vanColor,
        stopOrder: 'DEPOT',
        stopType: 'Departure',
        clientName: depot.name || businessProfile?.depotName || 'Operations HQ',
        contactName: depot.ownerName || 'Dispatch Lead',
        category: 'Base Depot',
        address: depot.address || businessProfile?.depotAddress || 'Main Dispatch Facility',
        lat: depot.location.lat.toFixed(5),
        lng: depot.location.lng.toFixed(5),
        timeWindow: `${depot.timeWindow?.start || '08:00'} - ${depot.timeWindow?.end || '20:00'}`,
        eta: departureTimeStr,
        windowStatus: 'Depart',
        serviceType: 'Shift Start & Pre-Trip Check',
        durationMin: 0,
        serviceCostCents: 0n,
        urgency: 'standard',
        priorityLabel: '--',
        legDistance: '--',
        legDuration: '--',
        notes: depot.specialInstructions || 'Load equipment and depart on schedule',
      });
    }

    let sectionRevenueCents = 0n;
    let clientSeq = 0;

    fullStops.forEach((stop, sIdx) => {
      if (stop.id === 'depot') return;
      clientSeq += 1;

      const arrivalEta = hasOptimized ? val.arrivalTimes[sIdx] || '--:--' : '--:--';
      const isLate = hasOptimized && val.violatedStopIds.includes(stop.id);
      const timelineLeg = val.timelineLegs?.[sIdx - 1];
      const inboundLeg = legs[sIdx - 1];
      const waitMins = timelineLeg?.waitDurationMinutes || 0;

      const windowStatus = !hasOptimized
        ? 'Scheduled'
        : isLate
        ? 'Late Risk'
        : waitMins > 0
        ? `Early (+${waitMins}m wait)`
        : 'On-Time';

      const stopCostCents = stop.serviceCostCents ?? 9500n;
      sectionRevenueCents += stopCostCents;

      rows.push({
        vanLabel,
        vanColor,
        stopOrder: `${clientSeq}`,
        stopType: 'Stop',
        clientName: stop.name,
        contactName: stop.ownerName || 'Client',
        category: stop.breed || stop.species,
        address: stop.address,
        lat: stop.location.lat.toFixed(5),
        lng: stop.location.lng.toFixed(5),
        timeWindow: `${format24hToAmPm(stop.timeWindow?.start)} - ${format24hToAmPm(
          stop.timeWindow?.end
        )}`,
        eta: arrivalEta,
        windowStatus,
        serviceType: stop.serviceType,
        durationMin: stop.durationMin || 45,
        serviceCostCents: stopCostCents,
        urgency: stop.urgency,
        priorityLabel: stop.priority || (stop.urgency === 'critical' ? 'High' : 'Standard'),
        legDistance: inboundLeg?.distanceFormatted || '--',
        legDuration:
          inboundLeg?.durationFormatted ||
          (timelineLeg ? `${timelineLeg.driveDurationMinutes} mins` : '--'),
        notes: stop.notes || stop.specialInstructions || '',
      });
    });

    if (depot && clientStops.length > 0) {
      const returnLeg = legs[fullStops.length - 1];
      const returnTimeline = val.timelineLegs?.[val.timelineLegs.length - 1];
      rows.push({
        vanLabel,
        vanColor,
        stopOrder: 'END',
        stopType: 'Return',
        clientName: `${depot.name || businessProfile?.depotName || 'Operations HQ'} (Return)`,
        contactName: depot.ownerName || 'Dispatch Lead',
        category: 'Base Depot',
        address: depot.address || businessProfile?.depotAddress || 'Main Dispatch Facility',
        lat: depot.location.lat.toFixed(5),
        lng: depot.location.lng.toFixed(5),
        timeWindow: `${depot.timeWindow?.start || '08:00'} - ${depot.timeWindow?.end || '20:00'}`,
        eta: hasOptimized ? format24hToAmPm(val.returnTime) : '--:--',
        windowStatus: 'Shift Complete',
        serviceType: 'Return to Depot',
        durationMin: 0,
        serviceCostCents: 0n,
        urgency: 'standard',
        priorityLabel: '--',
        legDistance: returnLeg?.distanceFormatted || '--',
        legDuration:
          returnLeg?.durationFormatted ||
          (returnTimeline ? `${returnTimeline.driveDurationMinutes} mins` : '--'),
        notes: 'Return vehicle to dispatch depot and close shift log',
      });
    }

    return {
      vehicleId: vr.vehicleId || `van-${vIdx + 1}`,
      vehicleLabel: vanLabel,
      color: vanColor,
      appointmentCount: clientSeq,
      totalRevenueCents: sectionRevenueCents,
      formattedDistance: vr.formattedTotalDistance || '0.0 km',
      formattedDriveDuration: vr.formattedTotalDuration || '0 mins',
      formattedShiftDuration: hasOptimized
        ? val.formattedShiftDuration
        : vr.formattedShiftDuration || '--',
      departureTime: departureTimeStr,
      returnTime: hasOptimized ? format24hToAmPm(val.returnTime) : '--:--',
      rows,
    };
  });
}

function buildFilename(
  cityName: string,
  activeVanFilter: string | undefined,
  businessId: string | undefined,
  ext: 'csv' | 'pdf'
): string {
  const citySlug = cityName
    .split(',')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const bizSlug = (businessId || 'fleet').replace(/[^a-z0-9]+/g, '-');
  const scopeSlug = activeVanFilter && activeVanFilter !== 'all' ? activeVanFilter : 'fleet';
  const dateStr = new Date().toISOString().slice(0, 10);
  return `route-optimizer-${bizSlug}-${citySlug || 'route'}-${scopeSlug}-${dateStr}.${ext}`;
}

function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Builds an RFC 4180 CSV itinerary string with integer minor units (cents) and formatted value.
 */
export function buildItineraryCsvContent(options: ItineraryExportOptions): string {
  const sections = buildExportSections(options);
  const profile = options.businessProfile;
  const currencySymbol = options.currencySymbol ?? profile?.currencySymbol ?? 'R';

  const headers = [
    profile?.vehicleSingular || 'Vehicle',
    'Stop Order',
    'Stop Type',
    profile?.clientLabel || 'Client / Location',
    profile?.contactLabel || 'Contact',
    profile?.categoryLabel || 'Category',
    'Address',
    'Latitude',
    'Longitude',
    'Time Window',
    'Estimated Arrival',
    'Window Status',
    'Service Type',
    'Duration (min)',
    `${profile?.revenueLabel || 'Est. Value'} (Cents)`,
    `${profile?.revenueLabel || 'Est. Value'}`,
    'Priority',
    'Leg Distance',
    'Leg Drive Time',
    profile?.notesLabel || 'Driver Notes',
  ];

  const csvLines: string[] = [headers.map(escapeCsvCell).join(',')];

  sections.forEach((section) => {
    section.rows.forEach((row) => {
      const cells = [
        row.vanLabel,
        row.stopOrder,
        row.stopType,
        row.clientName,
        row.contactName,
        row.category,
        row.address,
        row.lat,
        row.lng,
        row.timeWindow,
        row.eta,
        row.windowStatus,
        row.serviceType,
        row.durationMin,
        row.serviceCostCents.toString(),
        row.stopType === 'Stop' ? formatMinorUnits(row.serviceCostCents, currencySymbol) : '--',
        row.urgency,
        row.legDistance,
        row.legDuration,
        row.notes,
      ];
      csvLines.push(cells.map(escapeCsvCell).join(','));
    });
  });

  return csvLines.join('\r\n');
}

/**
 * Exports the current (or optimized) multi-vehicle route itinerary as a UTF-8 CSV file.
 */
export function exportItineraryToCSV(options: ItineraryExportOptions): void {
  const csvContent = `\uFEFF${buildItineraryCsvContent(options)}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const filename = buildFilename(
    options.cityName,
    options.activeVanFilter,
    options.businessProfile?.id,
    'csv'
  );
  triggerFileDownload(blob, filename);
}

/**
 * Exports the current (or optimized) multi-vehicle route itinerary as a printable PDF manifest.
 */
export async function exportItineraryToPDF(options: ItineraryExportOptions): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const sections = buildExportSections(options);
  const profile = options.businessProfile;
  const currencySymbol = options.currencySymbol ?? profile?.currencySymbol ?? 'R';
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 74, 'F');

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  const bannerTitle = profile
    ? `ROUTE OPTIMIZER - ${profile.name.toUpperCase()} MANIFEST`
    : 'ROUTE OPTIMIZER - DRIVER ROUTE ITINERARY';
  doc.text(sanitizePdfText(bannerTitle), margin, 30);

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const statusLabel = options.hasOptimized
    ? 'Optimized Multi-Stop Dispatch Plan'
    : 'Scheduled Stops (Pre-Optimization)';
  const vehiclePlural = profile?.vehiclePlural || 'Vehicles';
  const vehicleSingular = profile?.vehicleSingular || 'Vehicle';
  const scopeLabel =
    options.hasOptimized && options.activeVanFilter && options.activeVanFilter !== 'all'
      ? `Filtered: ${options.activeVanFilter.toUpperCase()}`
      : `Fleet Scope: ${sections.length} ${sections.length === 1 ? vehicleSingular : vehiclePlural}`;
  doc.text(`${sanitizePdfText(options.cityName)}  |  ${statusLabel}  |  ${scopeLabel}`, margin, 48);

  const generatedAt = new Date().toLocaleString();
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8.5);
  doc.text(`Generated: ${generatedAt}`, pageWidth - margin, 30, { align: 'right' });
  doc.text(`Shift Start: ${formatMinutesToAmPm(options.departureMinutes)}`, pageWidth - margin, 46, {
    align: 'right',
  });

  const requestedColumnSet = new Set<PdfExportColumnKey>(
    options.selectedPdfColumns && options.selectedPdfColumns.length > 0
      ? options.selectedPdfColumns
      : DEFAULT_PDF_EXPORT_COLUMNS
  );
  requestedColumnSet.add('stopOrder');
  requestedColumnSet.add('client');

  const activeColumns: PdfExportColumnKey[] = PDF_EXPORT_COLUMN_DEFINITIONS.map(
    (def) => def.key
  ).filter((key) => requestedColumnSet.has(key));

  const includeRevenue = requestedColumnSet.has('revenue');
  const revenueHeaderLabel = profile?.revenueLabel || 'Revenue';

  const totalStops = sections.reduce((sum, s) => sum + s.appointmentCount, 0);
  const totalFleetRevenueCents = sections.reduce((sum, s) => sum + s.totalRevenueCents, 0n);
  const stopPlural = profile?.stopPlural || 'Stops';
  const revenueSummarySegment = includeRevenue
    ? `   |   Est. ${revenueHeaderLabel}: ${formatMinorUnits(totalFleetRevenueCents, currencySymbol)}`
    : '';
  const summaryText = options.hasOptimized
    ? `Total ${stopPlural}: ${totalStops}   |   Total Route Distance: ${options.routeResult.formattedTotalDistance || '--'}   |   Total Drive Time: ${options.routeResult.formattedTotalDuration || '--'}   |   Max Shift: ${options.routeResult.formattedMaxShiftDuration || '--'}${revenueSummarySegment}`
    : `Total ${stopPlural}: ${totalStops}${revenueSummarySegment}   |   Run "Plan Route" in the app to compute turn-by-turn drive times and ETAs.`;

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, 86, pageWidth - margin * 2, 24, 'F');
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(sanitizePdfText(summaryText), margin + 10, 101);

  let currentY = 124;

  const getHeaderForColumn = (col: PdfExportColumnKey): string => {
    switch (col) {
      case 'stopOrder':
        return '#';
      case 'client':
        return sanitizePdfText(profile?.clientLabel || 'Client / Location');
      case 'address':
        return 'Address';
      case 'coordinates':
        return 'GPS Coords';
      case 'windowEta':
        return 'Window & ETA';
      case 'serviceType':
        return 'Service';
      case 'legDrive':
        return 'Leg Drive';
      case 'revenue':
        return sanitizePdfText(revenueHeaderLabel);
      case 'priority':
        return 'Priority & Status';
      case 'serviceNotes':
        return sanitizePdfText(profile?.notesLabel || 'Service Notes');
    }
  };

  const getCellForColumn = (row: ExportStopRow, col: PdfExportColumnKey): string => {
    switch (col) {
      case 'stopOrder':
        return sanitizePdfText(row.stopOrder);
      case 'client':
        return sanitizePdfText(
          row.stopType === 'Stop'
            ? `${row.clientName}\n${row.contactName} (${row.category})`
            : row.clientName
        );
      case 'address':
        return sanitizePdfText(row.address);
      case 'coordinates':
        return sanitizePdfText(`${row.lat}, ${row.lng}`);
      case 'windowEta':
        return sanitizePdfText(`${row.timeWindow}\nETA: ${row.eta}`);
      case 'serviceType':
        return sanitizePdfText(
          row.stopType === 'Stop' ? `${row.serviceType}\n${row.durationMin} min` : row.serviceType
        );
      case 'legDrive':
        return sanitizePdfText(
          row.legDistance !== '--' || row.legDuration !== '--'
            ? `${row.legDistance}\n${row.legDuration}`
            : '--'
        );
      case 'revenue':
        return row.stopType === 'Stop'
          ? formatMinorUnits(row.serviceCostCents, currencySymbol)
          : '--';
      case 'priority':
        return sanitizePdfText(
          row.stopType === 'Stop'
            ? `${row.priorityLabel.toUpperCase()}\n${row.windowStatus}`
            : row.windowStatus
        );
      case 'serviceNotes':
        return sanitizePdfText(row.notes || '--');
    }
  };

  const dynamicColumnStyles: Record<number, Record<string, unknown>> = {};
  activeColumns.forEach((col, idx) => {
    if (col === 'stopOrder') {
      dynamicColumnStyles[idx] = { cellWidth: 32, halign: 'center', fontStyle: 'bold' };
    } else if (col === 'revenue') {
      dynamicColumnStyles[idx] = { cellWidth: 66, halign: 'right', fontStyle: 'bold' };
    } else if (col === 'legDrive') {
      dynamicColumnStyles[idx] = { cellWidth: 62 };
    } else if (col === 'windowEta' || col === 'coordinates') {
      dynamicColumnStyles[idx] = { cellWidth: 78 };
    } else if (col === 'priority') {
      dynamicColumnStyles[idx] = { cellWidth: 74 };
    } else {
      dynamicColumnStyles[idx] = { cellWidth: 'auto' };
    }
  });

  sections.forEach((section, secIdx) => {
    if (currentY > pageHeight - 130) {
      doc.addPage();
      currentY = 44;
    }

    const [r, g, b] = hexToRgb(section.color);
    doc.setFillColor(r, g, b);
    doc.roundedRect(margin, currentY, pageWidth - margin * 2, 24, 4, 4, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(
      `${sanitizePdfText(section.vehicleLabel)}  (${section.appointmentCount} ${sanitizePdfText(stopPlural)})`,
      margin + 10,
      currentY + 15.5
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const vanRevSegment = includeRevenue
      ? `  |  ${revenueHeaderLabel}: ${formatMinorUnits(section.totalRevenueCents, currencySymbol)}`
      : '';
    const vanMetrics = `Distance: ${section.formattedDistance}  |  Drive: ${section.formattedDriveDuration}  |  Shift: ${section.formattedShiftDuration}${vanRevSegment}  |  ${section.departureTime} -> ${section.returnTime}`;
    doc.text(sanitizePdfText(vanMetrics), pageWidth - margin - 10, currentY + 15.5, {
      align: 'right',
    });

    const tableHead = [activeColumns.map(getHeaderForColumn)];
    const tableBody = section.rows.map((row) =>
      activeColumns.map((col) => getCellForColumn(row, col))
    );

    autoTable(doc, {
      startY: currentY + 28,
      margin: { left: margin, right: margin },
      head: tableHead,
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: activeColumns.length > 8 ? 7.5 : 8,
        cellPadding: 4,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.5,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [248, 250, 252],
        fontStyle: 'bold',
        fontSize: activeColumns.length > 8 ? 7.5 : 8,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: dynamicColumnStyles,
      didParseCell: (hookData: any) => {
        if (hookData.section === 'body') {
          const rowMeta = section.rows[hookData.row.index];
          if (rowMeta && (rowMeta.stopType === 'Departure' || rowMeta.stopType === 'Return')) {
            hookData.cell.styles.fillColor = [238, 242, 255];
            hookData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });

    const finalY = (doc as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || currentY + 120;
    currentY = finalY + (secIdx < sections.length - 1 ? 20 : 12);
  });

  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 28, pageWidth - margin, pageHeight - 28);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(
      `Route Optimizer Offline Driver Manifest (${sanitizePdfText(profile?.name || 'Fleet Dispatch')}) - Verify addresses and site instructions before arrival.`,
      margin,
      pageHeight - 15
    );
    doc.text(`Page ${p} of ${pageCount}`, pageWidth - margin, pageHeight - 15, { align: 'right' });
  }

  const filename = buildFilename(options.cityName, options.activeVanFilter, profile?.id, 'pdf');
  doc.save(filename);
}
