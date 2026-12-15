import {
  type EdgeEnv,
  fetchWithTimeout,
  jsonResponse,
  pointFeatureCollection,
  runEdgeSWR,
} from './_shared';

function parseCsvRow(row: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < row.length; i += 1) {
    const character = row[i];
    if (character === '"') {
      if (quoted && row[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === ',' && !quoted) {
      cells.push(cell);
      cell = '';
    } else {
      cell += character;
    }
  }
  cells.push(cell);
  return cells;
}

async function fetchFirmsHotspots(mapKey: string): Promise<Array<{
  id: string;
  title: string;
  category: string;
  status: string;
  dateUtc: string;
  coordinates: [number, number];
  sourceUrl: string;
  sourceName: string;
  magnitudeValue?: number;
  magnitudeUnit?: string;
}>> {
  const area = '16,-35,33,-22';
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(
    mapKey
  )}/VIIRS_SNPP_NRT/${area}/1`;
  const response = await fetchWithTimeout(url, 9000);
  if (!response.ok) {
    throw new Error(`NASA FIRMS HTTP ${response.status}`);
  }

  const lines = (await response.text()).trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = parseCsvRow(lines[0]);
  const column = (name: string) => headers.indexOf(name);
  const latIndex = column('latitude');
  const lonIndex = column('longitude');
  const dateIndex = column('acq_date');
  const timeIndex = column('acq_time');
  const frpIndex = column('frp');
  const satelliteIndex = column('satellite');
  if ([latIndex, lonIndex, dateIndex, timeIndex].some((index) => index < 0)) return [];

  return lines.slice(1, 2001).flatMap((line) => {
    const cells = parseCsvRow(line);
    const latitude = Number(cells[latIndex]);
    const longitude = Number(cells[lonIndex]);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];

    const frp = frpIndex >= 0 ? Number(cells[frpIndex]) : Number.NaN;
    const acquisitionTime = (cells[timeIndex] ?? '').padStart(4, '0');
    const dateTime = `${cells[dateIndex]}T${acquisitionTime.slice(0, 2)}:${acquisitionTime.slice(
      2
    )}:00Z`;
    const satellite = satelliteIndex >= 0 ? cells[satelliteIndex] : 'VIIRS';
    const id = `firms-${satellite}-${cells[dateIndex]}-${acquisitionTime}-${latitude}-${longitude}`;

    return [{
      id,
      title: 'Active satellite wildfire hotspot',
      category: 'Wildfire Hotspot',
      status: 'Active satellite detection',
      dateUtc: dateTime,
      coordinates: [longitude, latitude] as [number, number],
      sourceUrl: 'https://firms.modaps.eosdis.nasa.gov/map/',
      sourceName: 'NASA FIRMS VIIRS Suomi-NPP NRT',
      ...(Number.isFinite(frp) ? { magnitudeValue: frp, magnitudeUnit: 'MW' } : {}),
    }];
  });
}

export const onRequestGet: PagesFunction<EdgeEnv> = async (context) => {
  const url = new URL(context.request.url);
  const force = url.searchParams.get('force') === '1';

  // NASA EONET v3 filtered to Southern Africa bounding box [minLon, maxLat, maxLon, minLat]
  const eonetUrl =
    'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=25&bbox=15.5,-21.5,33.5,-35.5';

  const result = await runEdgeSWR(
    context.env,
    context.env.NASA_FIRMS_MAP_KEY
      ? 'veldwatch:sa:events:v3:firms'
      : 'veldwatch:sa:events:v3:eonet',
    context.env.NASA_FIRMS_MAP_KEY
      ? 'NASA EONET Natural Events with optional FIRMS Wildfire Hotspots'
      : 'NASA EONET Earth Observatory Natural Event Tracker',
    'https://eonet.gsfc.nasa.gov/api/v3/events',
    async () => {
      const hotspotPromise = context.env.NASA_FIRMS_MAP_KEY
        ? fetchFirmsHotspots(context.env.NASA_FIRMS_MAP_KEY).catch(() => [])
        : Promise.resolve([]);
      const res = await fetchWithTimeout(eonetUrl, 9000);
      if (!res.ok) {
        throw new Error(`NASA EONET HTTP ${res.status}`);
      }
      const json = (await res.json()) as {
        events?: Array<{
          id: string;
          title: string;
          link?: string;
          categories?: Array<{ title: string }>;
          geometry?: Array<{
            date: string;
            coordinates: number[] | number[][];
            magnitudeValue?: number;
            magnitudeUnit?: string;
          }>;
        }>;
      };

      const events = (json.events ?? [])
        .map((ev) => {
          const latestGeom = ev.geometry?.[ev.geometry.length - 1];
          const coords = latestGeom?.coordinates;
          if (!coords || typeof coords[0] !== 'number' || typeof coords[1] !== 'number') {
            return null;
          }
          return {
            id: ev.id,
            title: ev.title,
            category: ev.categories?.[0]?.title ?? 'Environmental Event',
            status: 'Active / Open',
            dateUtc: latestGeom.date,
            coordinates: [coords[0], coords[1]] as [number, number],
            sourceUrl: ev.link || 'https://eonet.gsfc.nasa.gov/',
            sourceName: 'NASA EONET v3',
            magnitudeValue: latestGeom.magnitudeValue,
            magnitudeUnit: latestGeom.magnitudeUnit,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      return [...events, ...await hotspotPromise];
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
      (result.data ?? []).map((event) => ({
        id: event.id,
        coordinates: event.coordinates,
        properties: event,
      }))
    ),
  }, 200);
};
