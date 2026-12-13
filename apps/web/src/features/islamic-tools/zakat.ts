/**
 * Zakat calculation (final plan §6). Pure function — unit-tested.
 * Nisab thresholds: 87.48 g gold / 612.36 g silver at the settings rates.
 * The silver threshold (the lower of the two) is the applied nisab;
 * both thresholds are exposed so the UI can show them transparently.
 */
export interface ZakatInput {
  cash: number;
  goldGrams: number;
  silverGrams: number;
  otherAssets: number;
  liabilities: number;
}

export interface NisabRates {
  goldPerGram: number;
  silverPerGram: number;
}

export interface ZakatResult {
  goldValue: number;
  silverValue: number;
  grossAssets: number;
  netAssets: number;
  goldThreshold: number;
  silverThreshold: number;
  meetsNisab: boolean;
  zakatDue: number;
}

const GOLD_NISAB_GRAMS = 87.48;
const SILVER_NISAB_GRAMS = 612.36;
const ZAKAT_RATE = 0.025;

export function calculateZakat(
  input: ZakatInput,
  rates: NisabRates,
): ZakatResult {
  const goldValue = input.goldGrams * rates.goldPerGram;
  const silverValue = input.silverGrams * rates.silverPerGram;
  const grossAssets = input.cash + goldValue + silverValue + input.otherAssets;
  const netAssets = Math.max(0, grossAssets - input.liabilities);
  const goldThreshold = GOLD_NISAB_GRAMS * rates.goldPerGram;
  const silverThreshold = SILVER_NISAB_GRAMS * rates.silverPerGram;
  const meetsNisab = netAssets >= silverThreshold;
  return {
    goldValue,
    silverValue,
    grossAssets,
    netAssets,
    goldThreshold,
    silverThreshold,
    meetsNisab,
    zakatDue: meetsNisab ? netAssets * ZAKAT_RATE : 0,
  };
}
