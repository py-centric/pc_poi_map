import type { StoreBranch } from './types.ts';
import { getStoreOpenStatus } from './distance.ts';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface CsvExportOptions {
  filename?: string;
  filePrefix?: string;
}

/**
 * Builds an RFC 4180 CSV string for the provided store branches.
 */
export function buildStoresCsvContent(stores: StoreBranch[]): string {
  if (stores.length === 0) return '';

  const headers = [
    'ID',
    'Store Name',
    'Category',
    'Address',
    'City',
    'Province',
    'Postal Code',
    'Country',
    'Phone',
    'Email',
    'Current Status',
    'Rating',
    'Review Count',
    'Latitude',
    'Longitude',
    'Amenities',
    'Popular Items',
    'Parking Details',
    'Website',
  ];

  const rows = stores.map((store) => {
    const status = getStoreOpenStatus(store.hours);
    return [
      store.id,
      store.title,
      store.category,
      store.addressLines.join(', '),
      store.city,
      store.state,
      store.postalCode,
      store.country,
      store.phone,
      store.email,
      status.statusText,
      store.rating.toFixed(1),
      store.reviewCount,
      store.position.lat,
      store.position.lng,
      store.amenities.join('; '),
      store.popularItems.join('; '),
      store.parkingDetails,
      store.websiteUrl || '',
    ].map(escapeCsvCell);
  });

  return [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.join(',')),
  ].join('\r\n');
}

/**
 * Generates an RFC 4180 CSV string for the provided store branches and triggers a local browser download.
 */
export function exportStoresToCsv(
  stores: StoreBranch[],
  filenameOrOptions?: string | CsvExportOptions
): void {
  if (stores.length === 0) return;

  const csvContent = buildStoresCsvContent(stores);
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });

  const options: CsvExportOptions =
    typeof filenameOrOptions === 'string'
      ? { filename: filenameOrOptions }
      : (filenameOrOptions ?? {});
  const prefix = options.filePrefix?.trim() || 'store-branches';
  const todayStamp = new Date().toISOString().slice(0, 10);
  const downloadName = options.filename || `${prefix}-${todayStamp}.csv`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = downloadName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
