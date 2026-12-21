import { fetchWithTimeout, getOrFetch } from '../cache.js';

export interface EconomicIndicators {
  iso2: string;
  gdpGrowthPct: number | null;
  gdpGrowthYear: string | null;
  inflationPct: number | null;
  inflationYear: string | null;
  unemploymentPct: number | null;
  unemploymentYear: string | null;
  gdpPerCapitaUsd: number | null;
}

async function fetchWorldBankIndicator(
  iso2: string,
  indicator: string
): Promise<{ value: number | null; year: string | null }> {
  const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(
    iso2
  )}/indicator/${indicator}?format=json&mrv=5`;
  const res = await fetchWithTimeout(url, {}, 7000);
  if (!res.ok) return { value: null, year: null };
  const json = (await res.json()) as unknown[];
  const rows = Array.isArray(json[1]) ? (json[1] as Array<{ value: number | null; date: string }>) : [];
  const valid = rows.find((r) => r.value !== null && r.value !== undefined);
  return valid
    ? { value: Number(valid.value!.toFixed(2)), year: valid.date }
    : { value: null, year: null };
}

export async function getEconomicIndicators(iso2: string): Promise<EconomicIndicators> {
  const code = iso2.toUpperCase().slice(0, 2);
  const env = await getOrFetch(`economy:${code}`, 86400, async () => {
    const [gdpGrowth, inflation, unemployment, gdpPerCapita] = await Promise.all([
      fetchWorldBankIndicator(code, 'NY.GDP.MKTP.KD.ZG').catch(() => ({ value: null, year: null })),
      fetchWorldBankIndicator(code, 'FP.CPI.TOTL.ZG').catch(() => ({ value: null, year: null })),
      fetchWorldBankIndicator(code, 'SL.UEM.TOTL.ZS').catch(() => ({ value: null, year: null })),
      fetchWorldBankIndicator(code, 'NY.GDP.PCAP.CD').catch(() => ({ value: null, year: null })),
    ]);

    return {
      iso2: code,
      gdpGrowthPct: gdpGrowth.value,
      gdpGrowthYear: gdpGrowth.year,
      inflationPct: inflation.value,
      inflationYear: inflation.year,
      unemploymentPct: unemployment.value,
      unemploymentYear: unemployment.year,
      gdpPerCapitaUsd: gdpPerCapita.value !== null ? Math.round(gdpPerCapita.value) : null,
    };
  });
  return env.data;
}
