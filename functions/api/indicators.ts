import { type EdgeEnv, fetchWithTimeout, jsonResponse, runEdgeSWR } from './_shared';

const INDICATORS = [
  { code: 'AG.LND.PRCP.MM', name: 'Average Precipitation Depth (South Africa)', unit: 'mm/year' },
  { code: 'EG.FEC.RNEW.ZS', name: 'Renewable Energy Consumption Share', unit: '% of total' },
  { code: 'AG.LND.ARBL.ZS', name: 'Arable Land Share of Land Area', unit: '%' },
  { code: 'NY.GDP.MKTP.CD', name: 'Gross Domestic Product (Current USD)', unit: 'USD' },
];

export const onRequestGet: PagesFunction<EdgeEnv> = async (context) => {
  const url = new URL(context.request.url);
  const force = url.searchParams.get('force') === '1';

  const result = await runEdgeSWR(
    context.env,
    'veldwatch:sa:worldbank:v1',
    'World Bank Open Data API (ZAF)',
    'https://data.worldbank.org/country/south-africa',
    async () => {
      const seriesList = await Promise.all(
        INDICATORS.map(async (ind) => {
          const apiUrl = `https://api.worldbank.org/v2/country/ZAF/indicator/${ind.code}?format=json&per_page=25`;
          const res = await fetchWithTimeout(apiUrl, 9000);
          if (!res.ok) {
            throw new Error(`World Bank ${ind.code} HTTP ${res.status}`);
          }
          const raw = (await res.json()) as [unknown, Array<{ date: string; value: number | null }>];
          const rows = Array.isArray(raw?.[1]) ? raw[1] : [];
          const points = rows
            .map((r) => ({ year: Number(r.date), value: r.value }))
            .filter((p) => !Number.isNaN(p.year) && p.value !== null)
            .sort((a, b) => a.year - b.year);

          return {
            indicatorCode: ind.code,
            indicatorName: ind.name,
            unit: ind.unit,
            sourceUrl: `https://data.worldbank.org/indicator/${ind.code}?locations=ZA`,
            points,
          };
        })
      );

      return seriesList;
    },
    force
  );

  return jsonResponse(result, 200);
};
