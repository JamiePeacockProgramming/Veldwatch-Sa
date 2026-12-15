import type {
  ActiveTab,
  CustomSimulationParams,
  MapLayerId,
  ProvinceCode,
} from '../types';

const VALID_TABS: ActiveTab[] = [
  'observatory',
  'analytics',
  'simulation',
  'glossary',
  'datalab',
  'about',
];

const VALID_PROVINCES: ProvinceCode[] = [
  'GP',
  'WC',
  'KZN',
  'EC',
  'FS',
  'LP',
  'MP',
  'NW',
  'NC',
];

const ALL_LAYER_IDS: MapLayerId[] = [
  'high-risk-zones',
  'thermal-heat',
  'flood-hydrology',
  'economic-impact',
  'cloud-atmospheric',
  'ground-stations',
  'water-commons',
  'food-sovereignty',
  'just-transition',
];

export const DEFAULT_LAYERS: Record<MapLayerId, boolean> = {
  'high-risk-zones': true,
  'thermal-heat': false,
  'flood-hydrology': true,
  'economic-impact': false,
  'cloud-atmospheric': false,
  'ground-stations': true,
  'water-commons': true,
  'food-sovereignty': false,
  'just-transition': false,
};

export interface UrlViewState {
  tab: ActiveTab;
  selectedProvince: ProvinceCode | null;
  layers: Record<MapLayerId, boolean>;
  simMode: 'historical' | 'custom';
  eventId: string;
  simParams: CustomSimulationParams;
  snapshotIdx: number | null;
}

export function parseUrlViewState(): UrlViewState {
  const params = new URLSearchParams(
    typeof window !== 'undefined' ? window.location.search : ''
  );

  const tabRaw = params.get('tab') as ActiveTab | null;
  const tab: ActiveTab = tabRaw && VALID_TABS.includes(tabRaw) ? tabRaw : 'observatory';

  const provRaw = params.get('prov') as ProvinceCode | null;
  const selectedProvince: ProvinceCode | null =
    provRaw && VALID_PROVINCES.includes(provRaw) ? provRaw : null;

  const layersParam = params.get('layers');
  const layers: Record<MapLayerId, boolean> = { ...DEFAULT_LAYERS };
  if (layersParam !== null) {
    const activeSet = new Set(
      layersParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
    for (const id of ALL_LAYER_IDS) {
      layers[id] = activeSet.has(id);
    }
  }

  const simMode = params.get('simMode') === 'custom' ? 'custom' : 'historical';
  const eventId = params.get('event') || 'kzn-floods-2022';

  const scopeRaw = params.get('scope');
  const targetProvince: ProvinceCode | 'NATIONAL' =
    scopeRaw && VALID_PROVINCES.includes(scopeRaw as ProvinceCode)
      ? (scopeRaw as ProvinceCode)
      : 'NATIONAL';

  const clampNum = (raw: string | null, fallback: number, min: number, max: number) => {
    if (raw === null) return fallback;
    const n = Number(raw);
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };

  const simParams: CustomSimulationParams = {
    targetProvince,
    tempAnomalyC: clampNum(params.get('dt'), 2.2, -1.0, 5.0),
    rainfallSurge48hMm: clampNum(params.get('rain'), 145, 0, 350),
    catchmentSaturationPct: clampNum(params.get('sat'), 72, 10, 100),
    infrastructureResilience: clampNum(params.get('res'), 0.55, 0.2, 1.0),
  };

  const snapRaw = params.get('snap');
  const snapshotIdx =
    snapRaw !== null && !Number.isNaN(Number(snapRaw)) ? Math.max(0, Number(snapRaw)) : null;

  return {
    tab,
    selectedProvince,
    layers,
    simMode,
    eventId,
    simParams,
    snapshotIdx,
  };
}

export function syncUrlViewState(state: {
  tab: ActiveTab;
  selectedProvince: ProvinceCode | null;
  layers: Record<MapLayerId, boolean>;
  simMode: 'historical' | 'custom';
  eventId: string;
  simParams: CustomSimulationParams;
  snapshotIdx: number | null;
}): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams();

  params.set('tab', state.tab);
  if (state.selectedProvince) {
    params.set('prov', state.selectedProvince);
  }

  const enabledLayers = ALL_LAYER_IDS.filter((id) => state.layers[id]);
  params.set('layers', enabledLayers.join(','));

  if (state.tab === 'simulation' || state.simMode === 'custom') {
    params.set('simMode', state.simMode);
    params.set('event', state.eventId);
    params.set('scope', state.simParams.targetProvince);
    params.set('dt', state.simParams.tempAnomalyC.toFixed(1));
    params.set('rain', String(state.simParams.rainfallSurge48hMm));
    params.set('sat', String(state.simParams.catchmentSaturationPct));
    params.set('res', state.simParams.infrastructureResilience.toFixed(2));
  }

  if (state.snapshotIdx !== null) {
    params.set('snap', String(state.snapshotIdx));
  }

  const nextSearch = `?${params.toString()}`;
  const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  window.history.replaceState(null, '', nextUrl);
  return window.location.href;
}
