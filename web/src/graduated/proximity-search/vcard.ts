import type { StoreBranch } from './types.ts';
import { getNavigationUrl } from './distance.ts';

export interface VCardOptions {
  mapsUrl?: string;
  organizationName?: string;
}

/**
 * Escapes special characters per RFC 2426 / RFC 6350 vCard TEXT values.
 */
function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * Formats a clean single-line postal address for a StoreBranch.
 */
function getFormattedStoreAddress(store: StoreBranch): string {
  return `${store.addressLines.join(', ')}, ${store.city}, ${store.state} ${store.postalCode}, ${store.country}`;
}

/**
 * Generates an RFC-compliant vCard 3.0 (.vcf) string for a store branch,
 * including its name, phone number, address, category, coordinates, and website/map link.
 */
export function generateStoreVCard(
  store: StoreBranch,
  mapsUrlOrOptions?: string | VCardOptions
): string {
  const options: VCardOptions =
    typeof mapsUrlOrOptions === 'string'
      ? { mapsUrl: mapsUrlOrOptions }
      : (mapsUrlOrOptions ?? {});
  const street = store.addressLines.join(', ');
  const fullAddress = getFormattedStoreAddress(store);
  const resolvedMapsUrl = options.mapsUrl || getNavigationUrl(store);
  const orgPrefix = options.organizationName?.trim() || 'PyCentric Store';

  const noteParts = [
    `${store.category} Branch`,
    store.mallDirectory
      ? `Located in ${store.mallDirectory.mallName} (${store.mallDirectory.storeFloor}, ${store.mallDirectory.storeUnit})`
      : '',
    `Google Maps: ${resolvedMapsUrl}`,
  ].filter(Boolean);

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCardValue(store.title)}`,
    `N:;${escapeVCardValue(store.title)};;;`,
    `ORG:${escapeVCardValue(`${orgPrefix} -- ${store.category}`)}`,
    `CATEGORIES:${escapeVCardValue(store.category)}`,
  ];

  if (store.phone) {
    lines.push(`TEL;TYPE=WORK,VOICE:${store.phone}`);
  }

  if (store.email) {
    lines.push(`EMAIL;TYPE=WORK,INTERNET:${store.email}`);
  }

  lines.push(
    `ADR;TYPE=WORK:;;${escapeVCardValue(street)};${escapeVCardValue(store.city)};${escapeVCardValue(store.state)};${escapeVCardValue(store.postalCode)};${escapeVCardValue(store.country)}`,
    `LABEL;TYPE=WORK:${escapeVCardValue(fullAddress)}`,
    `GEO:${store.position.lat};${store.position.lng}`,
    `URL:${store.websiteUrl || resolvedMapsUrl}`,
    `NOTE:${escapeVCardValue(noteParts.join(' | '))}`,
    `REV:${new Date().toISOString()}`,
    'END:VCARD'
  );

  return lines.join('\r\n') + '\r\n';
}

/**
 * Triggers a browser download of a vCard (.vcf) contact file.
 */
export function downloadVCardFile(vcardContent: string, filename: string): void {
  const safeName = filename.endsWith('.vcf') ? filename : `${filename}.vcf`;
  const blob = new Blob([vcardContent], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
