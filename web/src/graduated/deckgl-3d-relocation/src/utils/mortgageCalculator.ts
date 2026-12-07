import type { CandidateHome, MortgageEstimateProfile } from '../types.ts';

export const DEFAULT_CURRENT_INTEREST_RATE_BPS = 635; // 6.35%
export const DEFAULT_ZA_INTEREST_RATE_BPS = 1100; // 11.00%
export const DEFAULT_DOWN_PAYMENT_BPS = 2000; // 20.00%
export const DEFAULT_ZA_DOWN_PAYMENT_BPS = 1000; // 10.00%
export const DEFAULT_LOAN_TERM_YEARS: 15 | 30 = 30;

export function detectCurrencyMetadata(formattedPrice?: string): {
  currencyCode: string;
  currencySymbol: string;
} {
  if (!formattedPrice) return { currencyCode: 'USD', currencySymbol: '$' };
  const trimmed = formattedPrice.trim();
  if (trimmed.startsWith('£')) return { currencyCode: 'GBP', currencySymbol: '£' };
  if (trimmed.startsWith('€')) return { currencyCode: 'EUR', currencySymbol: '€' };
  if (trimmed.startsWith('¥')) return { currencyCode: 'JPY', currencySymbol: '¥' };
  if (trimmed.startsWith('R$') || trimmed.startsWith('BRL')) {
    return { currencyCode: 'BRL', currencySymbol: 'R$' };
  }
  if (trimmed.startsWith('R ') || /^R\d/.test(trimmed) || trimmed.startsWith('ZAR')) {
    return { currencyCode: 'ZAR', currencySymbol: 'R' };
  }
  if (trimmed.startsWith('A$')) return { currencyCode: 'AUD', currencySymbol: 'A$' };
  if (trimmed.startsWith('C$')) return { currencyCode: 'CAD', currencySymbol: 'C$' };
  return { currencyCode: 'USD', currencySymbol: '$' };
}

export function detectCurrencySymbol(formattedPrice?: string): string {
  return detectCurrencyMetadata(formattedPrice).currencySymbol;
}

export interface MortgageCalcOverrides {
  downPaymentBps?: number;
  interestRateBps?: number;
  downPaymentPercent?: number;
  interestRatePct?: number;
  loanTermYears?: 15 | 30;
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Formats integer cents into a whole-major currency label (e.g. R 12,345).
 */
export function formatMinorUnitsMajor(cents: bigint, currencySymbol: string): string {
  const roundedMajor = (cents + (cents >= 0n ? 50n : -50n)) / 100n;
  const sign = roundedMajor < 0n ? '-' : '';
  const absStr = (roundedMajor < 0n ? -roundedMajor : roundedMajor).toString();
  const grouped = absStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return currencySymbol === 'R' ? `${sign}R ${grouped}` : `${sign}${currencySymbol}${grouped}`;
}

/**
 * Calculates estimated monthly mortgage payments strictly using bigint integer cents
 * and integer basis points (bps) per [INV-ZAR-CENTS].
 */
export function calculateMortgageEstimate(
  home: CandidateHome,
  overrides?: MortgageCalcOverrides
): MortgageEstimateProfile {
  const minPriceCents = 5_000_000n; // 50,000.00 major units
  const fallbackPriceCents = 85_000_000n;
  const rawPriceCents =
    typeof home.priceCents === 'bigint' && home.priceCents > 0n
      ? home.priceCents
      : fallbackPriceCents;
  const propertyPriceCents = rawPriceCents < minPriceCents ? minPriceCents : rawPriceCents;

  const detected = detectCurrencyMetadata(home.formattedPrice);
  const isSouthAfrica =
    detected.currencyCode === 'ZAR' ||
    /(cape town|johannesburg|sandton|pretoria|durban|umhlanga|south africa|za)/i.test(
      `${home.cityId || ''} ${home.cityName || ''} ${home.address || ''}`
    );

  const currencyCode = isSouthAfrica ? 'ZAR' : detected.currencyCode;
  const currencySymbol = isSouthAfrica ? 'R' : detected.currencySymbol;

  const defaultRateBps = isSouthAfrica
    ? DEFAULT_ZA_INTEREST_RATE_BPS
    : DEFAULT_CURRENT_INTEREST_RATE_BPS;
  const defaultDownBps = isSouthAfrica
    ? DEFAULT_ZA_DOWN_PAYMENT_BPS
    : DEFAULT_DOWN_PAYMENT_BPS;

  const requestedDownBps =
    overrides?.downPaymentBps ??
    (overrides?.downPaymentPercent !== undefined
      ? overrides.downPaymentPercent * 100
      : defaultDownBps);
  const downPaymentBps = clampInt(requestedDownBps, 500, 6000); // 5.00% .. 60.00%

  const requestedRateBps =
    overrides?.interestRateBps ??
    (overrides?.interestRatePct !== undefined
      ? overrides.interestRatePct * 100
      : defaultRateBps);
  const interestRateBps = clampInt(requestedRateBps, 150, 1600); // 1.50% .. 16.00%

  const loanTermYears: 15 | 30 = overrides?.loanTermYears === 15 ? 15 : 30;

  // Integer half-up division for down payment in cents
  const downPaymentAmountCents =
    (propertyPriceCents * BigInt(downPaymentBps) + 5000n) / 10000n;
  const loanAmountCents =
    propertyPriceCents > downPaymentAmountCents
      ? propertyPriceCents - downPaymentAmountCents
      : 0n;

  // Fixed-rate amortization scaled to 10^12 dimensionless integer multiplier
  const monthlyRate = interestRateBps / 10000 / 12;
  const totalPayments = loanTermYears * 12;
  let monthlyPrincipalAndInterestCents = 0n;

  if (loanAmountCents > 0n && monthlyRate > 0) {
    const factor = Math.pow(1 + monthlyRate, totalPayments);
    const ratio = (monthlyRate * factor) / (factor - 1);
    const scaledMultiplier = BigInt(Math.round(ratio * 1_000_000_000_000));
    monthlyPrincipalAndInterestCents =
      (loanAmountCents * scaledMultiplier + 500_000_000_000n) / 1_000_000_000_000n;
  } else if (loanAmountCents > 0n) {
    monthlyPrincipalAndInterestCents =
      (loanAmountCents + BigInt(totalPayments) / 2n) / BigInt(totalPayments);
  }

  // Regional property tax / municipal rates in annual basis points
  const cityKey = `${home.cityId || ''} ${home.cityName || ''}`.toLowerCase();
  let annualTaxBps = 112; // 1.12%
  if (isSouthAfrica) {
    annualTaxBps = 72; // 0.72% ZA municipal rates
  } else if (/(austin|texas|chicago|new york|nyc|new jersey)/i.test(cityKey)) {
    annualTaxBps = 165;
  } else if (/(san francisco|sf|bay area|los angeles|san diego|seattle)/i.test(cityKey)) {
    annualTaxBps = 118;
  } else if (/(london|paris|tokyo|sydney)/i.test(cityKey)) {
    annualTaxBps = 65;
  }
  const monthlyPropertyTaxCents =
    (propertyPriceCents * BigInt(annualTaxBps) + 60_000n) / 120_000n;

  // Homeowners / building insurance estimate in annual basis points
  const annualInsuranceBps = isSouthAfrica ? 28 : 34;
  const computedInsuranceCents =
    (propertyPriceCents * BigInt(annualInsuranceBps) + 60_000n) / 120_000n;
  const minInsuranceCents = isSouthAfrica ? 95_000n : 8_500n;
  const monthlyHomeInsuranceCents =
    computedInsuranceCents > minInsuranceCents ? computedInsuranceCents : minInsuranceCents;

  // HOA / Sectional Title Levy in integer cents
  let monthlyHoaCents = 0n;
  const sqft = Math.max(400, Math.round(home.sqft || 1200));
  if (isSouthAfrica) {
    if (home.propertyType === 'Condominium') {
      const varCents = BigInt(Math.min(340_000, Math.round(sqft * 110)));
      monthlyHoaCents = 280_000n + varCents;
    } else if (home.propertyType === 'Modern Loft') {
      const varCents = BigInt(Math.min(280_000, Math.round(sqft * 95)));
      monthlyHoaCents = 250_000n + varCents;
    } else if (home.propertyType === 'Townhome') {
      const varCents = BigInt(Math.min(220_000, Math.round(sqft * 55)));
      monthlyHoaCents = 180_000n + varCents;
    }
  } else if (home.propertyType === 'Condominium') {
    const varCents = BigInt(Math.min(35_000, Math.round(sqft * 14)));
    monthlyHoaCents = 38_000n + varCents;
  } else if (home.propertyType === 'Modern Loft') {
    const varCents = BigInt(Math.min(30_000, Math.round(sqft * 12)));
    monthlyHoaCents = 34_000n + varCents;
  } else if (home.propertyType === 'Townhome') {
    const varCents = BigInt(Math.min(18_000, Math.round(sqft * 6)));
    monthlyHoaCents = 18_000n + varCents;
  }

  // PMI applies in non-ZA regions when down payment < 20% (2000 bps), 0.62% annual (62 bps)
  const monthlyPmiCents =
    !isSouthAfrica && downPaymentBps < 2000
      ? (loanAmountCents * 62n + 60_000n) / 120_000n
      : 0n;

  const totalMonthlyPaymentCents =
    monthlyPrincipalAndInterestCents +
    monthlyPropertyTaxCents +
    monthlyHomeInsuranceCents +
    monthlyHoaCents +
    monthlyPmiCents;

  return {
    propertyPriceCents,
    currencyCode,
    currencySymbol,
    downPaymentBps,
    downPaymentAmountCents,
    loanAmountCents,
    interestRateBps,
    loanTermYears,
    monthlyPrincipalAndInterestCents,
    monthlyPropertyTaxCents,
    monthlyHomeInsuranceCents,
    monthlyHoaCents,
    monthlyPmiCents,
    totalMonthlyPaymentCents,
  };
}
