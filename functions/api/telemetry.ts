import {
  type EdgeEnv,
  fetchWithTimeout,
  jsonResponse,
  pointFeatureCollection,
  runEdgeSWR,
} from './_shared';

const STATIONS = [
  { code: 'GP', id: 'ZA-JHB-068368', name: 'Johannesburg / OR Tambo Highveld Station', lat: -26.139, lng: 28.246 },
  { code: 'WC', id: 'ZA-CPT-068816', name: 'Cape Town / Peninsula Synoptic Station', lat: -33.965, lng: 18.602 },
  { code: 'KZN', id: 'ZA-DUR-068588', name: 'Durban / eThekwini Coastal Station', lat: -29.614, lng: 31.119 },
  { code: 'EC', id: 'ZA-PLZ-068842', name: 'Gqeberha / Algoa Bay Station', lat: -33.985, lng: 25.617 },
  { code: 'FS', id: 'ZA-BFN-068442', name: 'Bloemfontein / Central Plateau Station', lat: -29.093, lng: 26.302 },
  { code: 'LP', id: 'ZA-PTG-068174', name: 'Polokwane / Northern Plateau Station', lat: -23.845, lng: 29.458 },
  { code: 'MP', id: 'ZA-MQP-068289', name: 'Mbombela / Lowveld Escarpment Station', lat: -25.383, lng: 31.105 },
  { code: 'NW', id: 'ZA-MBD-068242', name: 'Mahikeng / Western Savanna Station', lat: -25.798, lng: 25.545 },
  { code: 'NC', id: 'ZA-UTN-068424', name: 'Upington / Kalahari-Orange Station', lat: -28.400, lng: 21.260 },
];

export const onRequestGet: PagesFunction<EdgeEnv> = async (context) => {
  const url = new URL(context.request.url);
  const force = url.searchParams.get('force') === '1';

  const latitudes = STATIONS.map((s) => s.lat).join(',');
  const longitudes = STATIONS.map((s) => s.lng).join(',');

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitudes}&longitude=${longitudes}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m,surface_pressure` +
    `&hourly=temperature_2m,precipitation,precipitation_probability,cloud_cover,soil_moisture_0_to_7cm` +
    `&forecast_days=2&timezone=Africa%2FJohannesburg`;

  const floodUrl =
    `https://flood-api.open-meteo.com/v1/flood?latitude=${latitudes}&longitude=${longitudes}` +
    `&daily=river_discharge,river_discharge_mean,river_discharge_max&forecast_days=3&timezone=Africa%2FJohannesburg`;

  const airUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitudes}&longitude=${longitudes}` +
    `&current=pm2_5,pm10,sulphur_dioxide,nitrogen_dioxide&timezone=Africa%2FJohannesburg`;

  const result = await runEdgeSWR(
    context.env,
    'veldwatch:sa:telemetry:v2',
    'Open-Meteo Weather, GloFAS Hydrology & Air Quality API',
    'https://open-meteo.com/en/docs',
    async () => {
      const [weatherRes, floodRes, airRes] = await Promise.all([
        fetchWithTimeout(weatherUrl, 9000),
        fetchWithTimeout(floodUrl, 9000).catch(() => null),
        fetchWithTimeout(airUrl, 9000).catch(() => null),
      ]);

      if (!weatherRes.ok) {
        throw new Error(`Open-Meteo HTTP ${weatherRes.status}`);
      }

      const weatherJson = (await weatherRes.json()) as Array<Record<string, unknown>> | Record<string, unknown>;
      const weatherArr = Array.isArray(weatherJson) ? weatherJson : [weatherJson];
      if (weatherArr.length !== STATIONS.length) {
        throw new Error(`Open-Meteo returned ${weatherArr.length} locations; expected ${STATIONS.length}.`);
      }

      let floodArr: Array<Record<string, unknown>> = [];
      if (floodRes && floodRes.ok) {
        const floodJson = (await floodRes.json()) as Array<Record<string, unknown>> | Record<string, unknown>;
        floodArr = Array.isArray(floodJson) ? floodJson : [floodJson];
      }

      let airArr: Array<Record<string, unknown>> = [];
      if (airRes && airRes.ok) {
        const airJson = (await airRes.json()) as Array<Record<string, unknown>> | Record<string, unknown>;
        airArr = Array.isArray(airJson) ? airJson : [airJson];
      }

      return STATIONS.map((station, idx) => {
        const w = (weatherArr[idx] ?? {}) as {
          current?: Record<string, number | null>;
          hourly?: {
            time?: string[];
            temperature_2m?: number[];
            precipitation?: number[];
            precipitation_probability?: number[];
            cloud_cover?: number[];
            soil_moisture_0_to_7cm?: number[];
          };
        };
        const f = (floodArr[idx] ?? {}) as {
          daily?: {
            river_discharge?: Array<number | null>;
            river_discharge_mean?: Array<number | null>;
            river_discharge_max?: Array<number | null>;
          };
        };
        const a = (airArr[idx] ?? {}) as {
          current?: {
            pm2_5?: number | null;
            pm10?: number | null;
            sulphur_dioxide?: number | null;
            nitrogen_dioxide?: number | null;
          };
        };

        const hourlyTimes = w.hourly?.time ?? [];
        const hourlyTemp = w.hourly?.temperature_2m ?? [];
        const hourlyPrecip = w.hourly?.precipitation ?? [];
        const hourlyProb = w.hourly?.precipitation_probability ?? [];
        const hourlyCloud = w.hourly?.cloud_cover ?? [];
        const hourlySoil = w.hourly?.soil_moisture_0_to_7cm ?? [];

        const precip24h = hourlyPrecip
          .slice(0, 24)
          .reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);

        const hourlyForecast = hourlyTimes.slice(0, 24).map((t, hIdx) => ({
          timeIso: t,
          tempC: hourlyTemp[hIdx] ?? 0,
          precipMm: hourlyPrecip[hIdx] ?? 0,
          cloudCoverPct: hourlyCloud[hIdx] ?? 0,
        }));

        return {
          provinceCode: station.code,
          stationId: station.id,
          stationName: station.name,
          coordinates: [station.lng, station.lat] as [number, number],
          temperatureC: w.current?.temperature_2m ?? null,
          apparentTemperatureC: w.current?.apparent_temperature ?? null,
          relativeHumidityPct: w.current?.relative_humidity_2m ?? null,
          precipitationMm24h: Number(precip24h.toFixed(1)),
          precipitationProbPct: hourlyProb[0] ?? null,
          cloudCoverPct: w.current?.cloud_cover ?? null,
          windSpeedKmh: w.current?.wind_speed_10m ?? null,
          surfacePressureHpa: w.current?.surface_pressure ?? null,
          riverDischargeM3s: f.daily?.river_discharge?.[0] ?? null,
          riverDischargeMeanM3s: f.daily?.river_discharge_mean?.[0] ?? null,
          riverDischargeMaxM3s: f.daily?.river_discharge_max?.[0] ?? null,
          soilMoistureM3m3: hourlySoil[0] ?? null,
          pm25UgM3: a.current?.pm2_5 ?? null,
          pm10UgM3: a.current?.pm10 ?? null,
          so2UgM3: a.current?.sulphur_dioxide ?? null,
          no2UgM3: a.current?.nitrogen_dioxide ?? null,
          hourlyForecast,
        };
      });
    },
    force
  );

  return jsonResponse({
    ...result,
    provenanceLabel:
      result.status === 'live'
        ? 'LIVE VERIFIED'
        : result.status === 'cached'
          ? 'CACHED SNAPSHOT'
          : 'AWAITING VERIFIED DATA',
    geojson: pointFeatureCollection(
      (result.data ?? []).map((station) => ({
        id: station.stationId,
        coordinates: station.coordinates,
        properties: station,
      }))
    ),
  }, 200);
};
