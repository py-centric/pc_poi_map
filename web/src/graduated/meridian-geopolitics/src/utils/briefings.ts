import { type ActiveConflict } from '../data/conflicts.ts';
import { type StrategicFlashpoint } from '../data/flashpoints.ts';
import { type CountryProfile } from '../data/countries.ts';
import { type Alliance as AllianceBloc } from '../data/alliances.ts';

export type BriefingEntityType =
  | 'country'
  | 'alliance'
  | 'conflict'
  | 'flashpoint'
  | 'global';

export interface BriefingRequestPayload {
  entityType: BriefingEntityType;
  entityId: string;
  entityName: string;
  contextSummary: string;
  forceRefresh?: boolean;
}

export interface GroundedBriefingHeadline {
  headline: string;
  dateOrOutlet: string;
  summary: string;
}

export interface GroundedSourceCitation {
  title: string;
  uri: string;
  domain: string;
}

export interface GlobalBriefingResponse {
  entityType: BriefingEntityType;
  entityId: string;
  entityName: string;
  executiveSummary: string;
  items: GroundedBriefingHeadline[];
  sources: GroundedSourceCitation[];
  generatedAtIso: string;
  cached?: boolean;
}

/**
 * Validates and normalizes untrusted external URLs from search grounding chunks,
 * strictly allowing only http: and https: protocols.
 */
export function sanitizeHttpUrl(rawUri: string | undefined | null): string | null {
  if (!rawUri || typeof rawUri !== 'string') return null;
  const trimmed = rawUri.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractDomainLabel(safeUri: string, fallbackTitle?: string): string {
  try {
    const parsed = new URL(safeUri);
    const host = parsed.hostname.replace(/^www\./i, '');
    if (
      host.includes('vertexaisearch.cloud.google.com') &&
      fallbackTitle &&
      fallbackTitle.trim()
    ) {
      return fallbackTitle.trim();
    }
    return host || fallbackTitle?.trim() || 'Source';
  } catch {
    return fallbackTitle?.trim() || 'Source';
  }
}

export function buildBriefingContextDescriptor(params: {
  selectedConflict?: ActiveConflict;
  selectedFlashpoint?: StrategicFlashpoint;
  selectedCountry?: CountryProfile;
  primaryAlliance?: AllianceBloc | null;
  secondaryAlliance?: AllianceBloc | null;
}): BriefingRequestPayload {
  if (params.selectedConflict) {
    const c = params.selectedConflict;
    return {
      entityType: 'conflict',
      entityId: c.id,
      entityName: c.name,
      contextSummary: `${c.intensity} in ${c.region} (${c.category}). ${c.summary}`,
    };
  }

  if (params.selectedFlashpoint) {
    const fp = params.selectedFlashpoint;
    return {
      entityType: 'flashpoint',
      entityId: fp.id,
      entityName: fp.name,
      contextSummary: `${fp.category} in ${fp.region} (${fp.severity} watch). ${fp.summary}`,
    };
  }

  if (params.selectedCountry) {
    const country = params.selectedCountry;
    return {
      entityType: 'country',
      entityId: country.id,
      entityName: country.name,
      contextSummary: `Sovereign state in ${country.region} (Capital: ${country.capital}), ${country.regime}, ${country.alignment} alignment, ${country.unscStatus}.`,
    };
  }

  if (params.primaryAlliance && params.secondaryAlliance) {
    return {
      entityType: 'alliance',
      entityId: `${params.primaryAlliance.id}-${params.secondaryAlliance.id}`,
      entityName: `${params.primaryAlliance.code} & ${params.secondaryAlliance.code}`,
      contextSummary: `Strategic and diplomatic relations, dual membership, and policy developments involving ${params.primaryAlliance.name} (${params.primaryAlliance.code}) and ${params.secondaryAlliance.name} (${params.secondaryAlliance.code}).`,
    };
  }

  if (params.primaryAlliance) {
    const a = params.primaryAlliance;
    return {
      entityType: 'alliance',
      entityId: a.id,
      entityName: `${a.code} (${a.name})`,
      contextSummary: `${a.bindingLevel} headquartered in ${a.headquarters}. ${a.summary}`,
    };
  }

  return {
    entityType: 'global',
    entityId: 'multipolar-world',
    entityName: 'Global Alliances & Security',
    contextSummary:
      'Major international diplomacy, multilateral alliance summits (NATO, EU, BRICS+, G7, G20, ASEAN, AU), defense treaties, and geopolitical flashpoints.',
  };
}

function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/^#+\s*/g, '')
    .replace(/`+/g, '')
    .replace(/\[(\d+)\]/g, '')
    .trim();
}

export interface RawGroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

/**
 * Parses Gemini Search Grounding text output + groundingChunks into structured
 * briefing headlines, summaries, and deduplicated verified http/https citations.
 */
export function parseGroundedBriefingResponse(
  rawText: string,
  groundingChunks: RawGroundingChunk[] | undefined
): {
  executiveSummary: string;
  items: GroundedBriefingHeadline[];
  sources: GroundedSourceCitation[];
} {
  // 1. Extract and sanitize deduplicated web citations from groundingChunks
  const seenUris = new Set<string>();
  const sources: GroundedSourceCitation[] = [];

  if (Array.isArray(groundingChunks)) {
    for (const chunk of groundingChunks) {
      const safeUri = sanitizeHttpUrl(chunk?.web?.uri);
      if (!safeUri || seenUris.has(safeUri)) continue;
      seenUris.add(safeUri);
      const rawTitle = stripMarkdownFormatting(chunk?.web?.title ?? '');
      const domain = extractDomainLabel(safeUri, rawTitle);
      sources.push({
        title: rawTitle || domain,
        uri: safeUri,
        domain,
      });
      if (sources.length >= 6) break;
    }
  }

  const cleanedText = (rawText ?? '').trim();
  if (!cleanedText) {
    return {
      executiveSummary: '',
      items: [],
      sources,
    };
  }

  // 2. Parse structured OVERVIEW: and ITEM blocks (HEADLINE: / CONTEXT: / SUMMARY:)
  let executiveSummary = '';
  const items: GroundedBriefingHeadline[] = [];

  const overviewMatch = cleanedText.match(
    /OVERVIEW:\s*([\s\S]*?)(?=\n\s*(?:HEADLINE:|ITEM\s*\d*:|---|\*\s|-\s|\d+\.\s)|$)/i
  );
  if (overviewMatch?.[1]) {
    executiveSummary = stripMarkdownFormatting(
      overviewMatch[1].replace(/\s+/g, ' ')
    );
  }

  const itemRegex =
    /HEADLINE:\s*(.+?)\r?\n(?:\s*(?:DATE|OUTLET|CONTEXT|META):\s*(.+?)\r?\n)?\s*SUMMARY:\s*([\s\S]*?)(?=\r?\n\s*(?:HEADLINE:|---)|$)/gi;

  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(cleanedText)) !== null) {
    const headline = stripMarkdownFormatting(match[1] ?? '');
    const dateOrOutlet = stripMarkdownFormatting(match[2] ?? 'Recent Dispatch');
    const summary = stripMarkdownFormatting(
      (match[3] ?? '').replace(/\s+/g, ' ')
    );
    if (headline && summary) {
      items.push({ headline, dateOrOutlet, summary });
    }
    if (items.length >= 4) break;
  }

  // 3. Fallback parser if the model returned markdown bullets or numbered items
  if (items.length === 0) {
    const paragraphs = cleanedText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    for (const block of paragraphs) {
      if (/^OVERVIEW:/i.test(block)) continue;
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

      // Check bullet list inside a block
      const bulletLines = lines.filter((l) => /^([-*•]|\d+\.)\s+/.test(l));
      if (bulletLines.length >= 2) {
        for (const bLine of bulletLines) {
          const withoutBullet = bLine.replace(/^([-*•]|\d+\.)\s+/, '');
          const colonIdx = withoutBullet.indexOf(':');
          if (colonIdx > 8 && colonIdx < 120) {
            const h = stripMarkdownFormatting(withoutBullet.slice(0, colonIdx));
            const s = stripMarkdownFormatting(withoutBullet.slice(colonIdx + 1));
            if (h && s) {
              items.push({
                headline: h,
                dateOrOutlet: 'Search Grounded',
                summary: s,
              });
            }
          } else {
            const clean = stripMarkdownFormatting(withoutBullet);
            const firstPeriod = clean.indexOf('. ');
            if (firstPeriod > 12) {
              items.push({
                headline: clean.slice(0, firstPeriod),
                dateOrOutlet: 'Search Grounded',
                summary: clean.slice(firstPeriod + 2),
              });
            }
          }
          if (items.length >= 4) break;
        }
      } else if (!executiveSummary && items.length === 0 && paragraphs.length > 1) {
        executiveSummary = stripMarkdownFormatting(block.replace(/\s+/g, ' '));
      } else if (lines.length >= 2) {
        const h = stripMarkdownFormatting(lines[0].replace(/^([-*•]|\d+\.)\s+/, ''));
        const s = stripMarkdownFormatting(lines.slice(1).join(' '));
        if (h && s) {
          items.push({
            headline: h,
            dateOrOutlet: 'Search Grounded',
            summary: s,
          });
        }
      }
      if (items.length >= 4) break;
    }

    if (!executiveSummary && paragraphs.length > 0) {
      executiveSummary = stripMarkdownFormatting(
        paragraphs[0].replace(/^OVERVIEW:\s*/i, '').replace(/\s+/g, ' ')
      );
    }
  }

  return {
    executiveSummary,
    items,
    sources,
  };
}
