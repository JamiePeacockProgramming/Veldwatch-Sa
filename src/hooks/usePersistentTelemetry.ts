import { useCallback, useEffect, useRef, useState } from 'react';
import { PROVINCE_LIST } from '../data/provincesBaseline';
import type {
  DataProvenance,
  NaturalEventRecord,
  ProvinceCode,
  ProvinceLiveTelemetry,
  TelemetrySnapshotRecord,
  WorldBankIndicatorSeries,
} from '../types';
import { formatSastFromDate, formatUtcIso } from '../utils/dateSast';
import {
  type CachedSnapshotEnvelope,
  readPersistedSnapshot,
  writePersistedSnapshot,
} from '../utils/telemetryCache';

// Conservative 45-minute quota-preserving revalidation interval
const REVALIDATE_INTERVAL_MS = 45 * 60 * 1000;
const MANUAL_COOLDOWN_MS = 60 * 1000;

const TELEMETRY_KEY = 'telemetry_sa_provinces';
const TELEMETRY_HISTORY_KEY = 'telemetry_history_v1';
const EVENTS_KEY = 'events_sa_eonet';
const INDICATORS_KEY = 'indicators_zaf_wb';
const MAX_SNAPSHOT_HISTORY = 48;

interface EdgeApiResponse<T> {
  status: 'live' | 'cached' | 'awaiting';
  data: T | null;
  verifiedAtUtc: string | null;
  verifiedAtSast: string | null;
  sourceName: string;
  sourceUrl: string;
  cacheReason?: string;
}

export interface TelemetryBundleState {
  provinces: Record<ProvinceCode, ProvinceLiveTelemetry>;
  telemetryProvenance: DataProvenance;
  snapshotHistory: TelemetrySnapshotRecord[];
  events: NaturalEventRecord[];
  eventsProvenance: DataProvenance;
  indicators: WorldBankIndicatorSeries[];
  indicatorsProvenance: DataProvenance;
  isFetching: boolean;
  lastAttemptSast: string | null;
  cooldownRemainingSec: number;
  refreshAll: (force?: boolean) => Promise<void>;
}

function createAwaitingProvinceMap(reason?: string): Record<ProvinceCode, ProvinceLiveTelemetry> {
  const provenance: DataProvenance = {
    status: 'awaiting',
    sourceName: 'Open-Meteo Weather & GloFAS Hydrology API',
    sourceUrl: 'https://open-meteo.com/en/docs',
    verifiedAtUtc: null,
    verifiedAtSast: null,
    cacheReason:
      reason ||
      'Awaiting Initial Verified Telemetry — no prior verified snapshot cached locally yet.',
  };

  const map = {} as Record<ProvinceCode, ProvinceLiveTelemetry>;
  for (const p of PROVINCE_LIST) {
    map[p.code] = {
      provinceCode: p.code,
      stationId: p.referenceStationId,
      stationName: p.referenceStationName,
      coordinates: p.stationCoords,
      temperatureC: null,
      apparentTemperatureC: null,
      relativeHumidityPct: null,
      precipitationMm24h: null,
      precipitationProbPct: null,
      cloudCoverPct: null,
      windSpeedKmh: null,
      surfacePressureHpa: null,
      riverDischargeM3s: null,
      riverDischargeMeanM3s: null,
      riverDischargeMaxM3s: null,
      soilMoistureM3m3: null,
      pm25UgM3: null,
      pm10UgM3: null,
      so2UgM3: null,
      no2UgM3: null,
      hourlyForecast: [],
      provenance,
    };
  }
  return map;
}

async function fetchEdgeJson<T>(path: string): Promise<EdgeApiResponse<T> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(path, {
      headers: { accept: 'application/json' },
      signal: controller.signal,
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return null;
    return (await res.json()) as EdgeApiResponse<T>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchDirectOpenMeteo(): Promise<Omit<ProvinceLiveTelemetry, 'provenance'>[]> {
  const lats = PROVINCE_LIST.map((p) => p.stationCoords[1]).join(',');
  const lngs = PROVINCE_LIST.map((p) => p.stationCoords[0]).join(',');

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m,surface_pressure` +
    `&hourly=temperature_2m,precipitation,precipitation_probability,cloud_cover,soil_moisture_0_to_7cm` +
    `&forecast_days=2&timezone=Africa%2FJohannesburg`;

  const floodUrl =
    `https://flood-api.open-meteo.com/v1/flood?latitude=${lats}&longitude=${lngs}` +
    `&daily=river_discharge,river_discharge_mean,river_discharge_max&forecast_days=3&timezone=Africa%2FJohannesburg`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const airUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lngs}` +
      `&current=pm2_5,pm10,sulphur_dioxide,nitrogen_dioxide&timezone=Africa%2FJohannesburg`;
    const [wRes, fRes, aRes] = await Promise.all([
      fetch(weatherUrl, { signal: controller.signal }),
      fetch(floodUrl, { signal: controller.signal }).catch(() => null),
      fetch(airUrl, { signal: controller.signal }).catch(() => null),
    ]);
    if (!wRes.ok) throw new Error(`Open-Meteo HTTP ${wRes.status}`);
    const wJson = await wRes.json();
    const wArr = Array.isArray(wJson) ? wJson : [wJson];
    if (wArr.length !== PROVINCE_LIST.length) {
      throw new Error(`Open-Meteo returned ${wArr.length} locations; expected ${PROVINCE_LIST.length}.`);
    }

    let fArr: Array<Record<string, unknown>> = [];
    if (fRes && fRes.ok) {
      const fJson = await fRes.json();
      fArr = Array.isArray(fJson) ? fJson : [fJson];
    }

    let aArr: Array<Record<string, unknown>> = [];
    if (aRes && aRes.ok) {
      const aJson = await aRes.json();
      aArr = Array.isArray(aJson) ? aJson : [aJson];
    }

    return PROVINCE_LIST.map((p, idx) => {
      const w = wArr[idx] ?? {};
      const f = (fArr[idx] ?? {}) as {
        daily?: {
          river_discharge?: Array<number | null>;
          river_discharge_mean?: Array<number | null>;
          river_discharge_max?: Array<number | null>;
        };
      };
      const a = (aArr[idx] ?? {}) as {
        current?: {
          pm2_5?: number | null;
          pm10?: number | null;
          sulphur_dioxide?: number | null;
          nitrogen_dioxide?: number | null;
        };
      };
      const times: string[] = w.hourly?.time ?? [];
      const temps: number[] = w.hourly?.temperature_2m ?? [];
      const precips: number[] = w.hourly?.precipitation ?? [];
      const probs: number[] = w.hourly?.precipitation_probability ?? [];
      const clouds: number[] = w.hourly?.cloud_cover ?? [];
      const soils: number[] = w.hourly?.soil_moisture_0_to_7cm ?? [];

      const precip24h = precips
        .slice(0, 24)
        .reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);

      return {
        provinceCode: p.code,
        stationId: p.referenceStationId,
        stationName: p.referenceStationName,
        coordinates: p.stationCoords,
        temperatureC: w.current?.temperature_2m ?? null,
        apparentTemperatureC: w.current?.apparent_temperature ?? null,
        relativeHumidityPct: w.current?.relative_humidity_2m ?? null,
        precipitationMm24h: Number(precip24h.toFixed(1)),
        precipitationProbPct: probs[0] ?? null,
        cloudCoverPct: w.current?.cloud_cover ?? null,
        windSpeedKmh: w.current?.wind_speed_10m ?? null,
        surfacePressureHpa: w.current?.surface_pressure ?? null,
        riverDischargeM3s: f.daily?.river_discharge?.[0] ?? null,
        riverDischargeMeanM3s: f.daily?.river_discharge_mean?.[0] ?? null,
        riverDischargeMaxM3s: f.daily?.river_discharge_max?.[0] ?? null,
        soilMoistureM3m3: soils[0] ?? null,
        pm25UgM3: a.current?.pm2_5 ?? null,
        pm10UgM3: a.current?.pm10 ?? null,
        so2UgM3: a.current?.sulphur_dioxide ?? null,
        no2UgM3: a.current?.nitrogen_dioxide ?? null,
        hourlyForecast: times.slice(0, 24).map((t, h) => ({
          timeIso: t,
          tempC: temps[h] ?? 0,
          precipMm: precips[h] ?? 0,
          cloudCoverPct: clouds[h] ?? 0,
        })),
      };
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchDirectEonet(): Promise<NaturalEventRecord[]> {
  const url =
    'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=25&bbox=15.5,-21.5,33.5,-35.5';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`NASA EONET HTTP ${res.status}`);
    const json = (await res.json()) as {
      events?: Array<{
        id: string;
        title: string;
        link?: string;
        categories?: Array<{ title: string }>;
        geometry?: Array<{
          date: string;
          coordinates: number[];
          magnitudeValue?: number;
          magnitudeUnit?: string;
        }>;
      }>;
    };

    return (json.events ?? [])
      .map((ev) => {
        const g = ev.geometry?.[ev.geometry.length - 1];
        if (!g || typeof g.coordinates?.[0] !== 'number' || typeof g.coordinates?.[1] !== 'number') {
          return null;
        }
        return {
          id: ev.id,
          title: ev.title,
          category: ev.categories?.[0]?.title ?? 'Environmental Event',
          status: 'Active / Open',
          dateUtc: g.date,
          coordinates: [g.coordinates[0], g.coordinates[1]] as [number, number],
          sourceUrl: ev.link || 'https://eonet.gsfc.nasa.gov/',
          sourceName: 'NASA EONET v3',
          magnitudeValue: g.magnitudeValue,
          magnitudeUnit: g.magnitudeUnit,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchDirectWorldBank(): Promise<WorldBankIndicatorSeries[]> {
  const defs = [
    { code: 'AG.LND.PRCP.MM', name: 'Average Precipitation Depth (South Africa)', unit: 'mm/year' },
    { code: 'EG.FEC.RNEW.ZS', name: 'Renewable Energy Consumption Share', unit: '% of total' },
    { code: 'AG.LND.ARBL.ZS', name: 'Arable Land Share of Land Area', unit: '%' },
    { code: 'NY.GDP.MKTP.CD', name: 'Gross Domestic Product (Current USD)', unit: 'USD' },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const series = await Promise.all(
      defs.map(async (d) => {
        const res = await fetch(
          `https://api.worldbank.org/v2/country/ZAF/indicator/${d.code}?format=json&per_page=25`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`World Bank ${d.code} HTTP ${res.status}`);
        const raw = (await res.json()) as [unknown, Array<{ date: string; value: number | null }>];
        const rows = Array.isArray(raw?.[1]) ? raw[1] : [];
        const points = rows
          .map((r) => ({ year: Number(r.date), value: r.value }))
          .filter((p) => !Number.isNaN(p.year) && p.value !== null)
          .sort((a, b) => a.year - b.year);

        const provenance: DataProvenance = {
          status: 'live',
          sourceName: 'World Bank Open Data API (ZAF)',
          sourceUrl: `https://data.worldbank.org/indicator/${d.code}?locations=ZA`,
          verifiedAtUtc: formatUtcIso(new Date()),
          verifiedAtSast: formatSastFromDate(new Date()),
        };

        return {
          indicatorCode: d.code,
          indicatorName: d.name,
          unit: d.unit,
          sourceUrl: `https://data.worldbank.org/indicator/${d.code}?locations=ZA`,
          points,
          provenance,
        };
      })
    );
    return series;
  } finally {
    clearTimeout(timer);
  }
}

export function usePersistentTelemetry(): TelemetryBundleState {
  const [provinces, setProvinces] = useState<Record<ProvinceCode, ProvinceLiveTelemetry>>(() =>
    createAwaitingProvinceMap()
  );
  const [telemetryProvenance, setTelemetryProvenance] = useState<DataProvenance>({
    status: 'awaiting',
    sourceName: 'Open-Meteo Weather & GloFAS Hydrology API',
    sourceUrl: 'https://open-meteo.com/en/docs',
    verifiedAtUtc: null,
    verifiedAtSast: null,
    cacheReason: 'Initializing zero-downtime telemetry cache...',
  });

  const [snapshotHistory, setSnapshotHistory] = useState<TelemetrySnapshotRecord[]>([]);
  const [events, setEvents] = useState<NaturalEventRecord[]>([]);
  const [eventsProvenance, setEventsProvenance] = useState<DataProvenance>({
    status: 'awaiting',
    sourceName: 'NASA EONET Natural Event Tracker',
    sourceUrl: 'https://eonet.gsfc.nasa.gov/api/v3/events',
    verifiedAtUtc: null,
    verifiedAtSast: null,
    cacheReason: 'Initializing NASA EONET feed...',
  });

  const [indicators, setIndicators] = useState<WorldBankIndicatorSeries[]>([]);
  const [indicatorsProvenance, setIndicatorsProvenance] = useState<DataProvenance>({
    status: 'awaiting',
    sourceName: 'World Bank Open Data API (ZAF)',
    sourceUrl: 'https://data.worldbank.org/country/south-africa',
    verifiedAtUtc: null,
    verifiedAtSast: null,
    cacheReason: 'Initializing World Bank open indicators...',
  });

  const [isFetching, setIsFetching] = useState(false);
  const [lastAttemptSast, setLastAttemptSast] = useState<string | null>(null);
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState(0);
  const lastManualTriggerRef = useRef<number>(0);

  const applyTelemetryPayload = useCallback(
    (
      rows: Omit<ProvinceLiveTelemetry, 'provenance'>[],
      prov: DataProvenance
    ) => {
      const next = createAwaitingProvinceMap();
      for (const r of rows) {
        next[r.provinceCode] = { ...r, provenance: prov };
      }
      setProvinces(next);
      setTelemetryProvenance(prov);
    },
    []
  );

  const refreshAll = useCallback(
    async (force = false) => {
      const now = Date.now();
      if (force && now - lastManualTriggerRef.current < MANUAL_COOLDOWN_MS) {
        return;
      }
      if (force) {
        lastManualTriggerRef.current = now;
        setCooldownRemainingSec(60);
      }

      setIsFetching(true);
      setLastAttemptSast(formatSastFromDate(new Date()));

      // Load local persisted snapshots first
      const [cachedTel, cachedHist, cachedEv, cachedInd] = await Promise.all([
        readPersistedSnapshot<Omit<ProvinceLiveTelemetry, 'provenance'>[]>(TELEMETRY_KEY),
        readPersistedSnapshot<TelemetrySnapshotRecord[]>(TELEMETRY_HISTORY_KEY),
        readPersistedSnapshot<NaturalEventRecord[]>(EVENTS_KEY),
        readPersistedSnapshot<WorldBankIndicatorSeries[]>(INDICATORS_KEY),
      ]);

      let currentHistory: TelemetrySnapshotRecord[] = cachedHist?.data ?? [];
      if (currentHistory.length > 0) {
        setSnapshotHistory(currentHistory);
      }

      const appendHistorySnapshot = async (
        rows: Omit<ProvinceLiveTelemetry, 'provenance'>[],
        prov: DataProvenance
      ) => {
        if (!prov.verifiedAtUtc || !prov.verifiedAtSast || prov.status === 'awaiting') return;
        const exists = currentHistory.some((h) => h.verifiedAtUtc === prov.verifiedAtUtc);
        if (exists) return;
        const entry: TelemetrySnapshotRecord = {
          snapshotId: `snap-${prov.verifiedAtUtc}`,
          verifiedAtUtc: prov.verifiedAtUtc,
          verifiedAtSast: prov.verifiedAtSast,
          sourceName: prov.sourceName,
          sourceUrl: prov.sourceUrl,
          status: prov.status,
          provinces: rows,
        };
        const updated = [...currentHistory, entry].slice(-MAX_SNAPSHOT_HISTORY);
        currentHistory = updated;
        setSnapshotHistory(updated);
        await writePersistedSnapshot({
          key: TELEMETRY_HISTORY_KEY,
          data: updated,
          sourceName: prov.sourceName,
          sourceUrl: prov.sourceUrl,
          verifiedAtUtc: prov.verifiedAtUtc,
          verifiedAtSast: prov.verifiedAtSast,
          savedEpochMs: Date.now(),
        });
      };

      const shouldFetchTel =
        force || !cachedTel || now - cachedTel.savedEpochMs >= REVALIDATE_INTERVAL_MS;
      const shouldFetchEv =
        force || !cachedEv || now - cachedEv.savedEpochMs >= REVALIDATE_INTERVAL_MS;
      const shouldFetchInd =
        force || !cachedInd || now - cachedInd.savedEpochMs >= REVALIDATE_INTERVAL_MS;

      // Hydrate from local cache immediately if fresh or as zero-downtime placeholder
      if (cachedTel) {
        const prov: DataProvenance = {
          status: 'cached',
          sourceName: cachedTel.sourceName,
          sourceUrl: cachedTel.sourceUrl,
          verifiedAtUtc: cachedTel.verifiedAtUtc,
          verifiedAtSast: cachedTel.verifiedAtSast,
          cacheReason: `Last verified recording: ${cachedTel.verifiedAtSast} — Serving persisted telemetry to preserve API rate limits.`,
        };
        applyTelemetryPayload(cachedTel.data, prov);
      }
      if (cachedEv) {
        setEvents(cachedEv.data);
        setEventsProvenance({
          status: 'cached',
          sourceName: cachedEv.sourceName,
          sourceUrl: cachedEv.sourceUrl,
          verifiedAtUtc: cachedEv.verifiedAtUtc,
          verifiedAtSast: cachedEv.verifiedAtSast,
          cacheReason: `Last verified recording: ${cachedEv.verifiedAtSast} — Serving persisted telemetry to preserve API rate limits.`,
        });
      }
      if (cachedInd) {
        setIndicators(cachedInd.data);
        setIndicatorsProvenance({
          status: 'cached',
          sourceName: cachedInd.sourceName,
          sourceUrl: cachedInd.sourceUrl,
          verifiedAtUtc: cachedInd.verifiedAtUtc,
          verifiedAtSast: cachedInd.verifiedAtSast,
          cacheReason: `Last verified recording: ${cachedInd.verifiedAtSast} — Serving persisted telemetry to preserve API rate limits.`,
        });
      }

      // 1. Telemetry revalidation (Cloudflare Pages Function -> direct Open-Meteo fallback -> Cache)
      if (shouldFetchTel) {
        try {
          const edge = await fetchEdgeJson<Omit<ProvinceLiveTelemetry, 'provenance'>[]>(
            `/api/telemetry${force ? '?force=1' : ''}`
          );
          if (
            edge &&
            edge.data &&
            edge.data.length === PROVINCE_LIST.length &&
            edge.status !== 'awaiting'
          ) {
            const prov: DataProvenance = {
              status: edge.status,
              sourceName: edge.sourceName,
              sourceUrl: edge.sourceUrl,
              verifiedAtUtc: edge.verifiedAtUtc,
              verifiedAtSast: edge.verifiedAtSast,
              cacheReason: edge.cacheReason,
            };
            applyTelemetryPayload(edge.data, prov);
            if (edge.verifiedAtUtc && edge.verifiedAtSast) {
              const env: CachedSnapshotEnvelope<Omit<ProvinceLiveTelemetry, 'provenance'>[]> = {
                key: TELEMETRY_KEY,
                data: edge.data,
                sourceName: edge.sourceName,
                sourceUrl: edge.sourceUrl,
                verifiedAtUtc: edge.verifiedAtUtc,
                verifiedAtSast: edge.verifiedAtSast,
                savedEpochMs: Date.now(),
              };
              await writePersistedSnapshot(env);
              await appendHistorySnapshot(edge.data, prov);
            }
          } else {
            const directRows = await fetchDirectOpenMeteo();
            const d = new Date();
            const prov: DataProvenance = {
              status: 'live',
              sourceName: 'Open-Meteo Weather, GloFAS Hydrology & Air Quality API',
              sourceUrl: 'https://open-meteo.com/en/docs',
              verifiedAtUtc: formatUtcIso(d),
              verifiedAtSast: formatSastFromDate(d),
            };
            applyTelemetryPayload(directRows, prov);
            await writePersistedSnapshot({
              key: TELEMETRY_KEY,
              data: directRows,
              sourceName: prov.sourceName,
              sourceUrl: prov.sourceUrl,
              verifiedAtUtc: prov.verifiedAtUtc!,
              verifiedAtSast: prov.verifiedAtSast!,
              savedEpochMs: Date.now(),
            });
            await appendHistorySnapshot(directRows, prov);
          }
        } catch {
          if (!cachedTel) {
            setProvinces(
              createAwaitingProvinceMap(
                'Awaiting Initial Verified Telemetry — upstream API unreachable or rate-limited and no local snapshot exists yet.'
              )
            );
            setTelemetryProvenance({
              status: 'awaiting',
              sourceName: 'Open-Meteo Weather & GloFAS Hydrology API',
              sourceUrl: 'https://open-meteo.com/en/docs',
              verifiedAtUtc: null,
              verifiedAtSast: null,
              cacheReason:
                'Awaiting Initial Verified Telemetry — upstream unreachable and no prior snapshot cached.',
            });
          }
        }
      }

      // 2. NASA EONET Natural Events revalidation
      if (shouldFetchEv) {
        try {
          const edge = await fetchEdgeJson<NaturalEventRecord[]>(
            `/api/events${force ? '?force=1' : ''}`
          );
          if (edge && edge.data !== null && edge.status !== 'awaiting') {
            const prov: DataProvenance = {
              status: edge.status,
              sourceName: edge.sourceName,
              sourceUrl: edge.sourceUrl,
              verifiedAtUtc: edge.verifiedAtUtc,
              verifiedAtSast: edge.verifiedAtSast,
              cacheReason: edge.cacheReason,
            };
            setEvents(edge.data);
            setEventsProvenance(prov);
            if (edge.verifiedAtUtc && edge.verifiedAtSast) {
              await writePersistedSnapshot({
                key: EVENTS_KEY,
                data: edge.data,
                sourceName: edge.sourceName,
                sourceUrl: edge.sourceUrl,
                verifiedAtUtc: edge.verifiedAtUtc,
                verifiedAtSast: edge.verifiedAtSast,
                savedEpochMs: Date.now(),
              });
            }
          } else {
            const directEvents = await fetchDirectEonet();
            const d = new Date();
            const prov: DataProvenance = {
              status: 'live',
              sourceName: 'NASA EONET Earth Observatory Natural Event Tracker',
              sourceUrl: 'https://eonet.gsfc.nasa.gov/api/v3/events',
              verifiedAtUtc: formatUtcIso(d),
              verifiedAtSast: formatSastFromDate(d),
            };
            setEvents(directEvents);
            setEventsProvenance(prov);
            await writePersistedSnapshot({
              key: EVENTS_KEY,
              data: directEvents,
              sourceName: prov.sourceName,
              sourceUrl: prov.sourceUrl,
              verifiedAtUtc: prov.verifiedAtUtc!,
              verifiedAtSast: prov.verifiedAtSast!,
              savedEpochMs: Date.now(),
            });
          }
        } catch {
          if (!cachedEv) {
            setEventsProvenance({
              status: 'awaiting',
              sourceName: 'NASA EONET Earth Observatory Natural Event Tracker',
              sourceUrl: 'https://eonet.gsfc.nasa.gov/api/v3/events',
              verifiedAtUtc: null,
              verifiedAtSast: null,
              cacheReason:
                'Awaiting Initial Verified Telemetry — NASA EONET unreachable and no prior snapshot cached.',
            });
          }
        }
      }

      // 3. World Bank Open Indicators revalidation
      if (shouldFetchInd) {
        try {
          const edge = await fetchEdgeJson<WorldBankIndicatorSeries[]>(
            `/api/indicators${force ? '?force=1' : ''}`
          );
          if (edge && edge.data && edge.data.length > 0 && edge.status !== 'awaiting') {
            const prov: DataProvenance = {
              status: edge.status,
              sourceName: edge.sourceName,
              sourceUrl: edge.sourceUrl,
              verifiedAtUtc: edge.verifiedAtUtc,
              verifiedAtSast: edge.verifiedAtSast,
              cacheReason: edge.cacheReason,
            };
            setIndicators(
              edge.data.map((s) => ({
                ...s,
                provenance: prov,
              }))
            );
            setIndicatorsProvenance(prov);
            if (edge.verifiedAtUtc && edge.verifiedAtSast) {
              await writePersistedSnapshot({
                key: INDICATORS_KEY,
                data: edge.data,
                sourceName: edge.sourceName,
                sourceUrl: edge.sourceUrl,
                verifiedAtUtc: edge.verifiedAtUtc,
                verifiedAtSast: edge.verifiedAtSast,
                savedEpochMs: Date.now(),
              });
            }
          } else {
            const directInd = await fetchDirectWorldBank();
            const d = new Date();
            const prov: DataProvenance = {
              status: 'live',
              sourceName: 'World Bank Open Data API (ZAF)',
              sourceUrl: 'https://data.worldbank.org/country/south-africa',
              verifiedAtUtc: formatUtcIso(d),
              verifiedAtSast: formatSastFromDate(d),
            };
            setIndicators(directInd);
            setIndicatorsProvenance(prov);
            await writePersistedSnapshot({
              key: INDICATORS_KEY,
              data: directInd,
              sourceName: prov.sourceName,
              sourceUrl: prov.sourceUrl,
              verifiedAtUtc: prov.verifiedAtUtc!,
              verifiedAtSast: prov.verifiedAtSast!,
              savedEpochMs: Date.now(),
            });
          }
        } catch {
          if (!cachedInd) {
            setIndicatorsProvenance({
              status: 'awaiting',
              sourceName: 'World Bank Open Data API (ZAF)',
              sourceUrl: 'https://data.worldbank.org/country/south-africa',
              verifiedAtUtc: null,
              verifiedAtSast: null,
              cacheReason:
                'Awaiting Initial Verified Telemetry — World Bank API unreachable and no prior snapshot cached.',
            });
          }
        }
      }

      setIsFetching(false);
    },
    [applyTelemetryPayload]
  );

  useEffect(() => {
    void refreshAll(false);
    const interval = setInterval(() => {
      void refreshAll(false);
    }, REVALIDATE_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refreshAll]);

  useEffect(() => {
    if (cooldownRemainingSec <= 0) return;
    const t = setInterval(() => {
      setCooldownRemainingSec((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldownRemainingSec]);

  return {
    provinces,
    telemetryProvenance,
    snapshotHistory,
    events,
    eventsProvenance,
    indicators,
    indicatorsProvenance,
    isFetching,
    lastAttemptSast,
    cooldownRemainingSec,
    refreshAll,
  };
}
