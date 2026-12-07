import type { CandidateHome, MedianPriceTrendPoint, PropertyPriceTrend } from '../types.ts';
import { detectCurrencyMetadata } from '../utils/mortgageCalculator.ts';

const LAST_SIX_MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Formats a bigint minor-unit (cents) median price into compact display form (e.g. R7.45M).
 */
export function formatCompactMedianPrice(amountCents: bigint, currencySymbol: string): string {
  const majorRounded = (amountCents + 50n) / 100n;
  if (currencySymbol === '¥') {
    if (majorRounded >= 100_000_000n) {
      const scaled = Number((majorRounded * 100n) / 100_000_000n) / 100;
      return `¥${scaled.toFixed(2)}B`;
    }
    const millions = (majorRounded + 500_000n) / 1_000_000n;
    return `¥${millions.toString()}M`;
  }
  if (majorRounded >= 1_000_000n) {
    const scaled = Number((majorRounded * 100n) / 1_000_000n) / 100;
    return `${currencySymbol}${scaled.toFixed(2)}M`;
  }
  if (majorRounded >= 1_000n) {
    const thousands = (majorRounded + 500n) / 1_000n;
    return `${currencySymbol}${thousands.toString()}K`;
  }
  return `${currencySymbol}${majorRounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

function roundToThousandMajorCents(cents: bigint): bigint {
  const step = 100_000n; // 1,000.00 major units = 100,000 cents
  return ((cents + step / 2n) / step) * step;
}

/**
 * Synthesizes 6-month median neighborhood property price trends using bigint minor units (cents).
 */
export function buildMedianPriceTrends(
  home: Pick<
    CandidateHome,
    | 'id'
    | 'neighborhood'
    | 'cityName'
    | 'priceCents'
    | 'formattedPrice'
    | 'vibe'
    | 'schoolScore'
    | 'walkScore'
  >,
  nearbyPlacesCount?: number
): PropertyPriceTrend {
  const { currencyCode, currencySymbol } = detectCurrencyMetadata(home.formattedPrice);
  const seed = hashSeed(`${home.id}|${home.neighborhood}|${home.cityName}`);

  // Anchor neighborhood median near property price using integer basis points (9400..10400 bps)
  const medianRatioBps = BigInt(9400 + (seed % 11) * 100);
  const rawMedianCents = (home.priceCents * medianRatioBps + 5000n) / 10000n;
  const currentMedianPriceCents = roundToThousandMajorCents(rawMedianCents);

  const schoolDemand = home.schoolScore >= 9 ? 0.018 : home.schoolScore >= 8 ? 0.008 : -0.004;
  const walkDemand = home.walkScore >= 88 ? 0.012 : home.walkScore >= 75 ? 0.005 : -0.003;
  const placesDemand =
    typeof nearbyPlacesCount === 'number' && nearbyPlacesCount >= 12
      ? 0.007
      : typeof nearbyPlacesCount === 'number' && nearbyPlacesCount > 0
      ? 0.002
      : 0;
  const cycleBias = ((seed % 15) - 5) * 0.0045;

  const sixMonthDrift = Math.max(
    -0.042,
    Math.min(0.068, schoolDemand + walkDemand + placesDemand + cycleBias)
  );
  const startScaleBps = BigInt(Math.round((1 / (1 + sixMonthDrift)) * 10_000));
  const startPriceCents = (currentMedianPriceCents * startScaleBps + 5000n) / 10_000n;

  const points: MedianPriceTrendPoint[] = LAST_SIX_MONTHS.map((month, idx) => {
    const progress = idx / (LAST_SIX_MONTHS.length - 1);
    const wave =
      idx === 0 || idx === LAST_SIX_MONTHS.length - 1
        ? 0
        : Math.sin((idx + (seed % 5)) * 1.35) * 0.0065;
    const multiplierBps = BigInt(Math.round((1 + sixMonthDrift * progress + wave) * 10_000));
    const medianPriceCents = roundToThousandMajorCents(
      (startPriceCents * multiplierBps + 5000n) / 10_000n
    );
    const diffCents = medianPriceCents - startPriceCents;
    const safeStart = startPriceCents > 0n ? startPriceCents : 100n;
    const changeTenthsPct = Number((diffCents * 1000n) / safeStart);
    const changePctVsStart = Number((changeTenthsPct / 10).toFixed(1));

    return {
      month,
      medianPriceCents,
      formattedPrice: formatCompactMedianPrice(medianPriceCents, currencySymbol),
      changePctVsStart,
    };
  });

  const firstVal = points[0].medianPriceCents;
  const lastVal = points[points.length - 1].medianPriceCents;
  const safeFirst = firstVal > 0n ? firstVal : 100n;
  const sixMonthChangePct = Number(
    (Number(((lastVal - firstVal) * 1000n) / safeFirst) / 10).toFixed(1)
  );
  const direction: PropertyPriceTrend['direction'] =
    sixMonthChangePct > 0.3 ? 'up' : sixMonthChangePct < -0.3 ? 'down' : 'flat';

  return {
    sixMonthChangePct,
    direction,
    currencyCode,
    currencySymbol,
    currentMedianPriceCents: lastVal,
    formattedCurrentMedian: formatCompactMedianPrice(lastVal, currencySymbol),
    points,
    source:
      typeof nearbyPlacesCount === 'number' && nearbyPlacesCount > 0
        ? 'places-market-service'
        : 'neighborhood-market-index',
  };
}
