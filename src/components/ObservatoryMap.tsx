import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AttributionControl,
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
  type GeoJSONSource,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';
// Vite bundles the MapLibre worker as a hashed asset in dist/assets/ so
// Cloudflare Pages serves it with a JS MIME type (the default derived
// /assets/maplibre-gl-worker.mjs URL does not exist in the deployment and
// SPA fallback returns HTML, breaking GeoJSON/vector-tile processing).
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

setWorkerUrl(maplibreWorkerUrl);
import {
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Compass,
  Droplets,
  Factory,
  Flame,
  Layers,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sprout,
  TrendingUp,
  Waves,
} from 'lucide-react';
import { PROVINCE_BASELINES, PROVINCE_LIST } from '../data/provincesBaseline';
import {
  SA_ECONOMIC_CORRIDORS_GEOJSON,
  SA_FOOD_SOVEREIGNTY_GEOJSON,
  SA_HYDROLOGY_GEOJSON,
  SA_JUST_TRANSITION_GEOJSON,
  SA_PROVINCES_GEOJSON,
  SA_RISK_ZONES_GEOJSON,
  SA_WATER_COMMONS_GEOJSON,
} from '../data/saProvincesGeoJson';
import type {
  ByodDataset,
  DataProvenance,
  MapLayerId,
  NaturalEventRecord,
  ProvinceCode,
  ProvinceLiveTelemetry,
  TelemetrySnapshotRecord,
} from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';

const SA_CENTER: [number, number] = [24.5, -28.5];
const SA_OVERVIEW_ZOOM = 4.45;

interface ObservatoryMapProps {
  darkMode: boolean;
  selectedProvince: ProvinceCode | null;
  onSelectProvince: (code: ProvinceCode) => void;
  provincesTelemetry: Record<ProvinceCode, ProvinceLiveTelemetry>;
  telemetryProvenance: DataProvenance;
  eventsProvenance: DataProvenance;
  snapshotHistory: TelemetrySnapshotRecord[];
  activeSnapshotIndex: number | null;
  onSelectSnapshotIndex: (idx: number | null) => void;
  events: NaturalEventRecord[];
  byodDatasets: ByodDataset[];
  activeLayers: Record<MapLayerId, boolean>;
  onToggleLayer: (id: MapLayerId) => void;
}

const LAYER_CONTROLS: Array<{
  id: MapLayerId;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}> = [
  {
    id: 'high-risk-zones',
    label: 'High-Risk Zones',
    desc: 'Drought, floodplain & infrastructure corridors',
    icon: ShieldAlert,
    accent: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'thermal-heat',
    label: 'Thermal & Heat Maps',
    desc: 'Verified station temperature & heat intensity',
    icon: Flame,
    accent: 'text-orange-600 dark:text-amber-400',
  },
  {
    id: 'flood-hydrology',
    label: 'Flood & Hydrological Data',
    desc: 'Major river basins & GloFAS discharge',
    icon: Droplets,
    accent: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'economic-impact',
    label: 'Economic Impact Areas',
    desc: 'Freight, agricultural & GDP exposure belts',
    icon: TrendingUp,
    accent: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'cloud-atmospheric',
    label: 'Cloud Cover & Atmospheric',
    desc: 'Live/persisted cloud fraction & 24h precip',
    icon: CloudRain,
    accent: 'text-indigo-600 dark:text-cyan-400',
  },
  {
    id: 'ground-stations',
    label: 'Ground Telemetry Stations',
    desc: 'Open-Meteo stations & NASA EONET/FIRMS pins',
    icon: Radio,
    accent: 'text-teal-700 dark:text-teal-400',
  },
  {
    id: 'water-commons',
    label: 'Water Commons & Dams',
    desc: 'CJCM dam storage levels & municipal water stress',
    icon: Waves,
    accent: 'text-cyan-700 dark:text-cyan-300',
  },
  {
    id: 'food-sovereignty',
    label: 'Food Sovereignty & Soil',
    desc: 'Agricultural drought & soil moisture stress zones',
    icon: Sprout,
    accent: 'text-lime-700 dark:text-lime-400',
  },
  {
    id: 'just-transition',
    label: 'Just Transition & Emissions',
    desc: 'Coal/mining PM2.5 / SO2 & renewable nodes',
    icon: Factory,
    accent: 'text-fuchsia-700 dark:text-fuchsia-400',
  },
];

type MapGeoJSONData = Parameters<GeoJSONSource['setData']>[0];

function buildMapStyle(isDark: boolean): StyleSpecification {

  return {
    version: 8,
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: {
      'earth-imagery': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution:
          'Imagery © Esri, Maxar, Earthstar Geographics and the GIS User Community',
      },
      'earth-labels': {
        type: 'raster' as const,
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: 'Labels © Esri, HERE, Garmin, OpenStreetMap contributors, and GIS user community',
      },
      'sa-provinces': {
        type: 'geojson',
        data: SA_PROVINCES_GEOJSON as unknown as MapGeoJSONData,
        promoteId: 'code',
      },
      'sa-risk-zones': {
        type: 'geojson',
        data: SA_RISK_ZONES_GEOJSON as unknown as MapGeoJSONData,
      },
      'sa-hydrology': {
        type: 'geojson',
        data: SA_HYDROLOGY_GEOJSON as unknown as MapGeoJSONData,
      },
      'sa-economic': {
        type: 'geojson',
        data: SA_ECONOMIC_CORRIDORS_GEOJSON as unknown as MapGeoJSONData,
      },
      'sa-water-commons': {
        type: 'geojson',
        data: SA_WATER_COMMONS_GEOJSON as unknown as MapGeoJSONData,
      },
      'sa-food-sovereignty': {
        type: 'geojson',
        data: SA_FOOD_SOVEREIGNTY_GEOJSON as unknown as MapGeoJSONData,
      },
      'sa-just-transition': {
        type: 'geojson',
        data: SA_JUST_TRANSITION_GEOJSON as unknown as MapGeoJSONData,
      },
      'sa-stations': {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
      'sa-eonet': {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
      'sa-byod': {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
    },
    layers: [
      {
        id: 'earth-bathymetry-bg',
        type: 'background',
        paint: {
          'background-color': isDark ? '#070b11' : '#e7edf0',
        },
      },
      {
        id: 'earth-imagery-layer',
        type: 'raster',
        source: 'earth-imagery',
        paint: {
          'raster-opacity': 1,
        },
      },
      {
        id: 'earth-labels-layer',
        type: 'raster' as const,
        source: 'earth-labels',
      },
      // Provincial base polygon fill — transparent by default so the satellite
      // imagery shows through; only a very subtle tint on hover/selection.
      {
        id: 'provinces-fill',
        type: 'fill',
        source: 'sa-provinces',
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            isDark ? '#38bdf8' : '#0f766e',
            ['boolean', ['feature-state', 'hover'], false],
            isDark ? '#38bdf8' : '#0f766e',
            '#cbd5e1',
          ],
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            0.1,
            ['boolean', ['feature-state', 'hover'], false],
            0.06,
            0,
          ],
        },
      },
      // Provincial borders — thin and understated by default so they integrate
      // naturally with the terrain; slightly stronger only on hover/selection.
      {
        id: 'provinces-border',
        type: 'line',
        source: 'sa-provinces',
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            isDark ? '#38bdf8' : '#0f766e',
            ['boolean', ['feature-state', 'hover'], false],
            '#f59e0b',
            '#cbd5e1',
          ],
          'line-width': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            1.75,
            ['boolean', ['feature-state', 'hover'], false],
            1.75,
            1,
          ],
          'line-opacity': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            0.85,
            ['boolean', ['feature-state', 'hover'], false],
            0.85,
            0.4,
          ],
        },
      },
      // Scientific overlays follow provincial fills and borders to remain visible above them.
      // Layer 1: High-Risk Zones
      {
        id: 'layer-risk-fill',
        type: 'fill',
        source: 'sa-risk-zones',
        layout: { visibility: 'visible' },
        paint: {
          'fill-color': [
            'match',
            ['get', 'severity'],
            'Critical',
            '#e11d48',
            'Severe',
            '#ea580c',
            '#d97706',
          ],
          'fill-opacity': isDark ? 0.24 : 0.2,
        },
      },
      {
        id: 'layer-risk-outline',
        type: 'line',
        source: 'sa-risk-zones',
        layout: { visibility: 'visible' },
        paint: {
          'line-color': '#e11d48',
          'line-width': 1.4,
          'line-dasharray': [3, 2],
        },
      },
      // Layer 4: Economic Impact Areas
      {
        id: 'layer-economic-fill',
        type: 'fill',
        source: 'sa-economic',
        filter: ['==', ['geometry-type'], 'Polygon'],
        layout: { visibility: 'none' },
        paint: {
          'fill-color': isDark ? '#10b981' : '#047857',
          'fill-opacity': 0.22,
        },
      },
      {
        id: 'layer-economic-line',
        type: 'line',
        source: 'sa-economic',
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: { visibility: 'none' },
        paint: {
          'line-color': isDark ? '#34d399' : '#059669',
          'line-width': 3.2,
          'line-opacity': 0.82,
        },
      },
      // Layer 3: Flood & Hydrological Data
      {
        id: 'layer-hydrology-line',
        type: 'line',
        source: 'sa-hydrology',
        layout: { visibility: 'visible' },
        paint: {
          'line-color': isDark ? '#38bdf8' : '#0284c7',
          'line-width': 2.2,
          'line-opacity': 0.85,
        },
      },
      // Layer 2: Thermal & Heat Maps (verified station temperatures)
      {
        id: 'layer-thermal-heat',
        type: 'circle',
        source: 'sa-stations',
        filter: ['!=', ['get', 'temperatureC'], null],
        layout: { visibility: 'none' },
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'temperatureC'], 15],
            10,
            24,
            25,
            42,
            38,
            60,
          ],
          'circle-color': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'temperatureC'], 15],
            12,
            '#38bdf8',
            22,
            '#f59e0b',
            32,
            '#ef4444',
          ],
          'circle-blur': 0.75,
          'circle-opacity': 0.48,
        },
      },
      // Layer 5: Cloud Cover & Atmospheric Data
      {
        id: 'layer-cloud-cover',
        type: 'circle',
        source: 'sa-stations',
        filter: ['!=', ['get', 'cloudCoverPct'], null],
        layout: { visibility: 'none' },
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'cloudCoverPct'], 0],
            0,
            10,
            50,
            32,
            100,
            54,
          ],
          'circle-color': isDark ? '#818cf8' : '#6366f1',
          'circle-blur': 0.8,
          'circle-opacity': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'cloudCoverPct'], 0],
            0,
            0.08,
            100,
            0.52,
          ],
        },
      },
      // Layer 6: Ground Telemetry Stations
      {
        id: 'layer-stations-pins',
        type: 'circle',
        source: 'sa-stations',
        layout: { visibility: 'visible' },
        paint: {
          'circle-radius': 6,
          'circle-color': isDark ? '#38bdf8' : '#0f766e',
          'circle-stroke-width': 2,
          'circle-stroke-color': isDark ? '#0c1014' : '#ffffff',
        },
      },
      // CJCM Layer 7: Water Commons & Dam Storage Nodes
      {
        id: 'layer-water-commons-pins',
        type: 'circle',
        source: 'sa-water-commons',
        layout: { visibility: 'visible' },
        paint: {
          'circle-radius': 7.5,
          'circle-color': isDark ? '#22d3ee' : '#0891b2',
          'circle-stroke-width': 2,
          'circle-stroke-color': isDark ? '#0c1014' : '#ffffff',
          'circle-opacity': 0.9,
        },
      },
      // CJCM Layer 8: Food Sovereignty & Soil Moisture Stress Zones
      {
        id: 'layer-food-sovereignty-fill',
        type: 'fill',
        source: 'sa-food-sovereignty',
        layout: { visibility: 'none' },
        paint: {
          'fill-color': isDark ? '#84cc16' : '#65a30d',
          'fill-opacity': 0.2,
        },
      },
      {
        id: 'layer-food-sovereignty-outline',
        type: 'line',
        source: 'sa-food-sovereignty',
        layout: { visibility: 'none' },
        paint: {
          'line-color': isDark ? '#a3e635' : '#4d7c0f',
          'line-width': 1.6,
          'line-dasharray': [2, 2],
        },
      },
      // CJCM Layer 9: Just Transition & Emissions Corridors
      {
        id: 'layer-just-transition-fill',
        type: 'fill',
        source: 'sa-just-transition',
        filter: ['==', ['geometry-type'], 'Polygon'],
        layout: { visibility: 'none' },
        paint: {
          'fill-color': isDark ? '#e879f9' : '#a21caf',
          'fill-opacity': 0.22,
        },
      },
      {
        id: 'layer-just-transition-pins',
        type: 'circle',
        source: 'sa-just-transition',
        filter: ['==', ['geometry-type'], 'Point'],
        layout: { visibility: 'none' },
        paint: {
          'circle-radius': 7,
          'circle-color': [
            'match',
            ['get', 'nodeType'],
            'Renewable Transition Node',
            '#10b981',
            '#c026d3',
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': isDark ? '#0c1014' : '#ffffff',
        },
      },
      // NASA EONET Natural Events overlay (shown with ground stations or high-risk)
      {
        id: 'layer-eonet-pins',
        type: 'circle',
        source: 'sa-eonet',
        layout: { visibility: 'visible' },
        paint: {
          'circle-radius': 7,
          'circle-color': '#f59e0b',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      },
      // BYOD Researcher Uploaded Private Layer
      {
        id: 'layer-byod-points',
        type: 'circle',
        source: 'sa-byod',
        layout: { visibility: 'visible' },
        paint: {
          'circle-radius': 6.5,
          'circle-color': '#d97706',
          'circle-stroke-width': 2,
          'circle-stroke-color': isDark ? '#0c1014' : '#ffffff',
        },
      },
      // Province Code Labels
      {
        id: 'province-labels',
        type: 'symbol',
        source: 'sa-stations',
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular'],
          'text-size': 11,
          'text-offset': [0, 1.35],
          'text-anchor': 'top',
        },
        paint: {
          'text-color': isDark ? '#e2e8f0' : '#1e293b',
          'text-halo-color': isDark ? '#0c1014' : '#ffffff',
          'text-halo-width': 1.2,
          'text-opacity': 0.9,
        },
      },
    ],
  };
}

function isValidLngLat(lng: unknown, lat: unknown): boolean {
  return (
    typeof lng === 'number' &&
    typeof lat === 'number' &&
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

export const ObservatoryMap: React.FC<ObservatoryMapProps> = ({
  darkMode,
  selectedProvince,
  onSelectProvince,
  provincesTelemetry,
  telemetryProvenance,
  eventsProvenance,
  snapshotHistory,
  activeSnapshotIndex,
  onSelectSnapshotIndex,
  events,
  byodDatasets,
  activeLayers,
  onToggleLayer,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const hoveredProvinceRef = useRef<string | null>(null);
  const selectedProvinceRef = useRef<ProvinceCode | null>(selectedProvince);
  selectedProvinceRef.current = selectedProvince;
  const [hoverInfo, setHoverInfo] = useState<{
    code: ProvinceCode;
    name: string;
    x: number;
    y: number;
  } | null>(null);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [mapBootError, setMapBootError] = useState<string | null>(null);

  const stationGeoJson = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: PROVINCE_LIST.map((base) => {
        const tel = provincesTelemetry[base.code];
        const tempLabel =
          tel?.temperatureC !== null && tel?.temperatureC !== undefined
            ? `${tel.temperatureC.toFixed(1)}°C`
            : 'Awaiting';
        return {
          type: 'Feature' as const,
          properties: {
            code: base.code,
            name: base.name,
            stationId: base.referenceStationId,
            stationName: base.referenceStationName,
            temperatureC: tel?.temperatureC ?? null,
            precipitationMm24h: tel?.precipitationMm24h ?? null,
            cloudCoverPct: tel?.cloudCoverPct ?? null,
            riverDischargeM3s: tel?.riverDischargeM3s ?? null,
            riverDischargeMaxM3s: tel?.riverDischargeMaxM3s ?? null,
            soilMoistureM3m3: tel?.soilMoistureM3m3 ?? null,
            pm25UgM3: tel?.pm25UgM3 ?? null,
            pm10UgM3: tel?.pm10UgM3 ?? null,
            so2UgM3: tel?.so2UgM3 ?? null,
            no2UgM3: tel?.no2UgM3 ?? null,
            labelText: `${base.code} · ${tempLabel}`,
          },
          geometry: {
            type: 'Point' as const,
            coordinates: base.stationCoords,
          },
        };
      }),
    };
  }, [provincesTelemetry]);

  const eonetGeoJson = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: events
        .filter((ev) => isValidLngLat(ev.coordinates?.[0], ev.coordinates?.[1]))
        .map((ev) => ({
        type: 'Feature' as const,
        properties: {
          id: ev.id,
          title: ev.title,
          category: ev.category,
          dateUtc: ev.dateUtc,
          sourceName: ev.sourceName,
          sourceUrl: ev.sourceUrl,
          magnitudeValue: ev.magnitudeValue,
          magnitudeUnit: ev.magnitudeUnit,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: ev.coordinates,
        },
      })),
    };
  }, [events]);

  const byodGeoJson = useMemo(() => {
    const features = byodDatasets
      .filter((d) => d.visibleOnMap)
      .flatMap((ds) =>
        ds.features
          .filter((f) => isValidLngLat(f.lng, f.lat))
          .map((f) => ({
          type: 'Feature' as const,
          properties: {
            datasetName: ds.fileName,
            label: f.label,
            metricColumn: ds.selectedMetricColumn,
            metricValue: ds.selectedMetricColumn ? f.properties[ds.selectedMetricColumn] : null,
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [f.lng, f.lat],
          },
        }))
      );
    return { type: 'FeatureCollection' as const, features };
  }, [byodDatasets]);

  const currentGeoJsonRef = useRef({ stationGeoJson, eonetGeoJson, byodGeoJson });
  currentGeoJsonRef.current = { stationGeoJson, eonetGeoJson, byodGeoJson };
  const activeLayersRef = useRef(activeLayers);
  activeLayersRef.current = activeLayers;
  const appliedDarkRef = useRef(darkMode);

  // Initialize MapLibre once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Preflight: the MapLibre constructor throws when WebGL is unavailable,
    // which would otherwise blank the whole app during bootstrap.
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') ?? probe.getContext('webgl');
      if (!gl) {
        setMapBootError(
          'WebGL is unavailable in this browser, so the satellite map cannot start. Telemetry panels and analytics remain usable — try a WebGL-capable browser or enable hardware acceleration.'
        );
        return;
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setMapBootError(
        'WebGL is unavailable in this browser, so the satellite map cannot start. Telemetry panels and analytics remain usable — try a WebGL-capable browser or enable hardware acceleration.'
      );
      return;
    }

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: mapContainerRef.current,
        style: buildMapStyle(darkMode),
        center: SA_CENTER,
        zoom: SA_OVERVIEW_ZOOM,
        minZoom: 3.5,
        maxZoom: 12,
        attributionControl: false,
      });
    } catch (err) {
      console.error('MapLibre failed to initialise:', err);
      setMapBootError(
        'The satellite map could not start in this browser. The scientific layer filters on this panel and the telemetry/analytics views remain fully available.'
      );
      return;
    }
    appliedDarkRef.current = darkMode;

    map.addControl(new NavigationControl({ showCompass: true }), 'bottom-right');
    map.addControl(new ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');
    // Compact attribution pill in the bottom-left corner (stacked above the scale
    // control), offset from the centered snapshot scrubber — never above it.
    map.addControl(new AttributionControl({ compact: true }), 'bottom-left');

    map.on('error', (event) => {
      console.error('MapLibre map error:', event.error);
    });

    const wireInteractions = () => {
      // Hover province highlight + tooltip
      map.on('mousemove', 'provinces-fill', (e: MapLayerMouseEvent) => {
        map.getCanvas().style.cursor = 'pointer';
        const feat = e.features?.[0];
        if (!feat) return;
        const code = feat.properties?.code as ProvinceCode | undefined;
        const name = feat.properties?.name as string | undefined;
        if (!code || !name) return;

        if (hoveredProvinceRef.current && hoveredProvinceRef.current !== code) {
          map.setFeatureState(
            { source: 'sa-provinces', id: hoveredProvinceRef.current },
            { hover: false }
          );
        }
        hoveredProvinceRef.current = code;
        map.setFeatureState({ source: 'sa-provinces', id: code }, { hover: true });

        setHoverInfo({
          code,
          name,
          x: e.point.x,
          y: e.point.y,
        });
      });

      map.on('mouseleave', 'provinces-fill', () => {
        map.getCanvas().style.cursor = '';
        if (hoveredProvinceRef.current) {
          map.setFeatureState(
            { source: 'sa-provinces', id: hoveredProvinceRef.current },
            { hover: false }
          );
          hoveredProvinceRef.current = null;
        }
        setHoverInfo(null);
      });

      // Click province -> smooth flyTo + open Regional Dossier Drawer
      map.on('click', 'provinces-fill', (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        const code = feat?.properties?.code as ProvinceCode | undefined;
        if (!code) return;
        const profile = PROVINCE_BASELINES[code];
        if (!profile) return;

        onSelectProvince(code);
        setIsZoomedIn(true);
        map.flyTo({
          center: profile.center,
          zoom: profile.zoomLevel,
          duration: 850,
          essential: true,
        });
      });

      // Click station pin -> flyTo + popup + select province
      map.on('click', 'layer-stations-pins', (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        const code = feat?.properties?.code as ProvinceCode | undefined;
        if (!code) return;
        const profile = PROVINCE_BASELINES[code];
        if (!profile) return;
        onSelectProvince(code);
        setIsZoomedIn(true);
        map.flyTo({
          center: profile.stationCoords,
          zoom: Math.max(profile.zoomLevel, 7.2),
          duration: 850,
          essential: true,
        });
      });

      // Click EONET or BYOD pin -> detail popup
      map.on('click', 'layer-eonet-pins', (e: MapLayerMouseEvent) => {
        const p = e.features?.[0]?.properties;
        const geom = e.features?.[0]?.geometry as { type?: string; coordinates?: number[] } | undefined;
        const coords = geom?.coordinates;
        if (!p || !coords) return;
        new Popup({ closeButton: true, maxWidth: '280px' })
          .setLngLat([coords[0], coords[1]])
          .setHTML(
            `<div class="text-xs">
              <div class="font-mono text-[10px] uppercase text-amber-600">${p.sourceName || 'NASA EONET Active Event'}</div>
              <div class="mt-0.5 font-semibold">${p.title}</div>
              <div class="mt-1 text-[11px] opacity-75">${p.category} · ${String(p.dateUtc).slice(0, 10)}</div>
              ${p.magnitudeValue !== null && p.magnitudeValue !== undefined ? `<div class="mt-1 text-[11px] opacity-75">Fire radiative power: ${p.magnitudeValue} ${p.magnitudeUnit ?? ''}</div>` : ''}
              <a href="${p.sourceUrl}" target="_blank" rel="noreferrer" class="mt-1.5 inline-block font-mono text-[10px] underline">Verify Source</a>
            </div>`
          )
          .addTo(map);
      });

      map.on('click', 'layer-byod-points', (e: MapLayerMouseEvent) => {
        const p = e.features?.[0]?.properties;
        const geom = e.features?.[0]?.geometry as { type?: string; coordinates?: number[] } | undefined;
        const coords = geom?.coordinates;
        if (!p || !coords) return;
        new Popup({ closeButton: true, maxWidth: '260px' })
          .setLngLat([coords[0], coords[1]])
          .setHTML(
            `<div class="text-xs">
              <div class="font-mono text-[10px] uppercase text-amber-600">Uploaded Dataset: ${p.datasetName}</div>
              <div class="mt-0.5 font-semibold">${p.label}</div>
              ${
                p.metricColumn
                  ? `<div class="mt-1 font-mono text-[11px]">${p.metricColumn}: <strong>${p.metricValue ?? '—'}</strong></div>`
                  : ''
              }
            </div>`
          )
          .addTo(map);
      });

      map.on('click', 'layer-water-commons-pins', (e: MapLayerMouseEvent) => {
        const p = e.features?.[0]?.properties;
        const geom = e.features?.[0]?.geometry as { type?: string; coordinates?: number[] } | undefined;
        const coords = geom?.coordinates;
        if (!p || !coords) return;
        new Popup({ closeButton: true, maxWidth: '270px' })
          .setLngLat([coords[0], coords[1]])
          .setHTML(
            `<div class="text-xs">
              <div class="font-mono text-[10px] uppercase text-cyan-600">Water Commons · ${p.province}</div>
              <div class="mt-0.5 font-semibold">${p.name}</div>
              <div class="mt-1 font-mono text-[11px]">DWS Baseline Storage: <strong>${p.baselineStoragePct}%</strong></div>
              <div class="mt-0.5 text-[11px] opacity-80">${p.stressStatus}</div>
            </div>`
          )
          .addTo(map);
      });

      map.on('click', 'layer-just-transition-pins', (e: MapLayerMouseEvent) => {
        const p = e.features?.[0]?.properties;
        const geom = e.features?.[0]?.geometry as { type?: string; coordinates?: number[] } | undefined;
        const coords = geom?.coordinates;
        if (!p || !coords) return;
        new Popup({ closeButton: true, maxWidth: '270px' })
          .setLngLat([coords[0], coords[1]])
          .setHTML(
            `<div class="text-xs">
              <div class="font-mono text-[10px] uppercase text-fuchsia-600">${p.nodeType} · ${p.province}</div>
              <div class="mt-0.5 font-semibold">${p.name}</div>
            </div>`
          )
          .addTo(map);
      });
    };

    const restoreStyleState = () => {
      const { stationGeoJson: stations, eonetGeoJson: events, byodGeoJson: byod } =
        currentGeoJsonRef.current;
      const dynamicSources: Array<[string, MapGeoJSONData]> = [
        ['sa-stations', stations as unknown as MapGeoJSONData],
        ['sa-eonet', events as unknown as MapGeoJSONData],
        ['sa-byod', byod as unknown as MapGeoJSONData],
      ];
      for (const [id, data] of dynamicSources) {
        const source = map.getSource(id) as GeoJSONSource | undefined;
        source?.setData(data);
      }

      if (selectedProvinceRef.current) {
        map.setFeatureState(
          { source: 'sa-provinces', id: selectedProvinceRef.current },
          { selected: true }
        );
      }
      if (hoveredProvinceRef.current) {
        map.setFeatureState(
          { source: 'sa-provinces', id: hoveredProvinceRef.current },
          { hover: true }
        );
      }
      syncLayerVisibilities(map, activeLayersRef.current);
    };

    // buildMapStyle recreates the complete overlay graph; restore dynamic data and UI state once it loads.
    map.on('style.load', restoreStyleState);
    map.on('load', wireInteractions);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild the single Esri basemap style only when the app Light/Dark UI theme
  // changes, so overlay paints stay readable in both themes. restoreStyleState
  // (on style.load) re-attaches dynamic data, feature-state, and layer visibility,
  // and delegated layer listeners persist across setStyle, so map interactions,
  // layer toggles, and zoom changes never disturb the theme or lose state.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedDarkRef.current === darkMode) return;
    appliedDarkRef.current = darkMode;
    // MapLibre queues setStyle internally if a style is still loading.
    map.setStyle(buildMapStyle(darkMode));
  }, [darkMode]);

  // Update GeoJSON sources whenever telemetry, events, or BYOD data changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const stSrc = map.getSource('sa-stations') as GeoJSONSource | undefined;
    if (stSrc) stSrc.setData(stationGeoJson as unknown as MapGeoJSONData);

    const eoSrc = map.getSource('sa-eonet') as GeoJSONSource | undefined;
    if (eoSrc) eoSrc.setData(eonetGeoJson as unknown as MapGeoJSONData);

    const bySrc = map.getSource('sa-byod') as GeoJSONSource | undefined;
    if (bySrc) bySrc.setData(byodGeoJson as unknown as MapGeoJSONData);
  }, [stationGeoJson, eonetGeoJson, byodGeoJson]);

  // Highlight selected province & flyTo when changed externally
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getSource('sa-provinces')) return;

    for (const p of PROVINCE_LIST) {
      map.setFeatureState(
        { source: 'sa-provinces', id: p.code },
        { selected: p.code === selectedProvince }
      );
    }
    if (selectedProvince) {
      const profile = PROVINCE_BASELINES[selectedProvince];
      setIsZoomedIn(true);
      map.flyTo({
        center: profile.center,
        zoom: profile.zoomLevel,
        duration: 850,
        essential: true,
      });
    }
  }, [selectedProvince]);

  // Sync scientific layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    syncLayerVisibilities(map, activeLayers);
  }, [activeLayers]);

  const handleResetNationalOverview = () => {
    const map = mapRef.current;
    if (!map) return;
    setHoverInfo(null);
    setIsZoomedIn(false);
    map.flyTo({
      center: SA_CENTER,
      zoom: SA_OVERVIEW_ZOOM,
      duration: 750,
      essential: true,
    });
  };

  // Pointer-safe reset: only auto-reset on mouse leave for devices with true hover pointers
  const handlePointerSafeMouseLeave = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
      handleResetNationalOverview();
    }
  };

  // Keyboard shortcut 'R' to reset national view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        handleResetNationalOverview();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Temporal playback loop through persisted historical snapshots
  useEffect(() => {
    if (!isPlaying || snapshotHistory.length <= 1) return;
    const timer = setInterval(() => {
      const current = activeSnapshotIndex ?? snapshotHistory.length - 1;
      const next = current + 1 >= snapshotHistory.length ? 0 : current + 1;
      // The final snapshot is the latest verified data — represent it as live (null)
      onSelectSnapshotIndex(next >= snapshotHistory.length - 1 ? null : next);
    }, 1100);
    return () => clearInterval(timer);
  }, [isPlaying, snapshotHistory.length, activeSnapshotIndex, onSelectSnapshotIndex]);

  useEffect(() => {
    if (isPlaying && snapshotHistory.length <= 1) setIsPlaying(false);
  }, [isPlaying, snapshotHistory.length]);

  const effectiveSliderIdx =
    snapshotHistory.length === 0
      ? 0
      : activeSnapshotIndex !== null
      ? Math.min(activeSnapshotIndex, snapshotHistory.length - 1)
      : snapshotHistory.length - 1;

  const activeSnap =
    snapshotHistory.length > 0 ? snapshotHistory[effectiveSliderIdx] : null;

  // Selecting the final snapshot means "latest" — clear the historical override
  // so the map shows live telemetry provenance instead of a cached-playback label.
  const selectSnapshotIdx = (idx: number) => {
    onSelectSnapshotIndex(idx >= snapshotHistory.length - 1 ? null : idx);
  };

  const hoveredTelemetry = hoverInfo ? provincesTelemetry[hoverInfo.code] : null;
  const hoveredBaseline = hoverInfo ? PROVINCE_BASELINES[hoverInfo.code] : null;

  return (
    <div
      className="relative h-[590px] w-full overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] lg:h-[650px]"
      onMouseLeave={handlePointerSafeMouseLeave}
    >
      {/* MapLibre WebGL Viewport */}
      <div ref={mapContainerRef} className="h-full w-full" />

      {mapBootError && (
        <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center p-6">
          <div className="max-w-md rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 p-4 text-center shadow-sm backdrop-blur-sm">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{mapBootError}</p>
          </div>
        </div>
      )}

      {/* Top-Left Scientific Layer Control Panel */}
      <div className="pointer-events-auto absolute left-3 top-3 z-10 w-64 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 shadow-sm backdrop-blur-sm">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-3 py-2">
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Scientific Layers
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPanelCollapsed((c) => !c)}
            className="font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {panelCollapsed ? 'Expand' : 'Collapse'}
          </button>
        </div>

        {!panelCollapsed && (
          <div className="max-h-[420px] divide-y divide-[var(--border-hairline)] overflow-y-auto">
            {LAYER_CONTROLS.map((layer) => {
              const Icon = layer.icon;
              const enabled = activeLayers[layer.id];
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => onToggleLayer(layer.id)}
                  className="flex w-full items-start gap-2.5 px-3 py-2 text-left transition hover:bg-[var(--surface-subtle)]"
                >
                  <input
                    id={`layer-toggle-${layer.id}`}
                    name={`layer-${layer.id}`}
                    type="checkbox"
                    checked={enabled}
                    readOnly
                    className="mt-0.5 h-3.5 w-3.5 accent-emerald-700 dark:accent-sky-400"
                    aria-label={`Toggle ${layer.label}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${layer.accent}`} />
                      <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {layer.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-tight text-[var(--text-muted)]">
                      {layer.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {!panelCollapsed && (
          <div className="space-y-1.5 border-t border-[var(--border-hairline)] px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Telemetry
              </span>
              <ProvenanceBadge provenance={telemetryProvenance} compact />
            </div>
            {telemetryProvenance.status === 'awaiting' &&
              (activeLayers['thermal-heat'] ||
                activeLayers['cloud-atmospheric'] ||
                activeLayers['ground-stations']) && (
                <p className="text-[10px] leading-tight text-[var(--text-muted)]">
                  Thermal, cloud &amp; station layers await verified telemetry — no live values to render yet.
                </p>
              )}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                NASA EONET
              </span>
              <ProvenanceBadge provenance={eventsProvenance} compact />
            </div>
            {events.length === 0 &&
              eventsProvenance.status !== 'awaiting' &&
              (activeLayers['ground-stations'] || activeLayers['high-risk-zones']) && (
                <p className="text-[10px] leading-tight text-[var(--text-muted)]">
                  EONET: no active events in the region right now.
                </p>
              )}
          </div>
        )}
      </div>

      {/* Top-Right Map Controls: Explicit Reset View (R) */}
      <div className="pointer-events-auto absolute right-3 top-3 z-10 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleResetNationalOverview}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition hover:bg-[var(--surface-subtle)]"
          title="Reset to South Africa national overview (Shortcut: R)"
        >
          <Compass className={`h-3.5 w-3.5 ${isZoomedIn ? 'text-emerald-700 dark:text-sky-400' : 'text-[var(--text-muted)]'}`} />
          Reset View
          <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1 text-[9px] text-[var(--text-muted)]">
            R
          </kbd>
        </button>

      </div>

      {/* Bottom-Center Temporal Playback Scrubber + Provenance */}
      <div className="pointer-events-auto absolute bottom-16 left-1/2 z-10 flex w-[94%] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 px-3 py-1.5 shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            disabled={snapshotHistory.length <= 1}
            className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1 text-[var(--text-primary)] transition hover:bg-[var(--surface-base)] disabled:opacity-45"
            title={snapshotHistory.length <= 1 ? 'Single snapshot — no history yet; playback activates with 2+ snapshots' : isPlaying ? 'Pause temporal playback' : 'Play persisted snapshots'}
            aria-label={isPlaying ? 'Pause temporal playback' : 'Play temporal playback'}
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              selectSnapshotIdx(Math.max(0, effectiveSliderIdx - 1));
            }}
            disabled={snapshotHistory.length <= 1 || effectiveSliderIdx <= 0}
            className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1 text-[var(--text-secondary)] disabled:opacity-40"
            aria-label="Previous snapshot"
          >
            <ChevronLeft className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              selectSnapshotIdx(Math.min(snapshotHistory.length - 1, effectiveSliderIdx + 1));
            }}
            disabled={
              snapshotHistory.length <= 1 || effectiveSliderIdx >= snapshotHistory.length - 1
            }
            className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1 text-[var(--text-secondary)] disabled:opacity-40"
            aria-label="Next snapshot"
          >
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>

        <div className="flex min-w-[140px] flex-1 items-center gap-2">
          <input
            id="snapshot-scrubber"
            name="snapshot-scrubber"
            type="range"
            min={0}
            max={Math.max(0, snapshotHistory.length - 1)}
            value={effectiveSliderIdx}
            disabled={snapshotHistory.length <= 1}
            onChange={(e) => {
              setIsPlaying(false);
              selectSnapshotIdx(Number(e.target.value));
            }}
            title={
              snapshotHistory.length <= 1
                ? 'Single snapshot — no history yet; playback activates with 2+ snapshots'
                : 'Scrub persisted snapshots'
            }
            className="w-full accent-emerald-700 disabled:opacity-50 dark:accent-sky-400"
            aria-label="Temporal snapshot scrubber"
          />
        </div>

        <div className="flex items-center gap-2">
          {activeSnap ? (
            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
              {snapshotHistory.length === 1 ? (
                <>
                  Single snapshot — no history yet · {activeSnap.verifiedAtSast.slice(5, 16)}
                </>
              ) : (
                <>
                  Snap {effectiveSliderIdx + 1}/{snapshotHistory.length} ·{' '}
                  {activeSnap.verifiedAtSast.slice(5, 16)}
                </>
              )}
            </span>
          ) : (
            <>
              <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                No snapshots yet
              </span>
              <ProvenanceBadge provenance={telemetryProvenance} compact />
            </>
          )}

          {activeSnapshotIndex !== null && (
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onSelectSnapshotIndex(null);
              }}
              className="inline-flex items-center gap-1 rounded border border-emerald-600/35 bg-emerald-600/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-800 dark:border-sky-400/35 dark:bg-sky-400/10 dark:text-sky-300"
              title="Return to latest telemetry"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Latest
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Provincial Hover Tooltip */}
      {hoverInfo && hoveredBaseline && (
        <div
          className="pointer-events-none absolute z-20 w-60 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 p-2.5 shadow-lg backdrop-blur-sm"
          style={{
            left: Math.min(hoverInfo.x + 14, 520),
            top: Math.max(hoverInfo.y - 12, 12),
          }}
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {hoveredBaseline.name} ({hoveredBaseline.code})
            </span>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              {hoveredBaseline.capital}
            </span>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[10px]">
            <div className="text-[var(--text-muted)]">Temp (2m):</div>
            <div className="text-right font-medium text-[var(--text-primary)]">
              {hoveredTelemetry?.temperatureC !== null && hoveredTelemetry?.temperatureC !== undefined
                ? `${hoveredTelemetry.temperatureC.toFixed(1)} °C`
                : 'Awaiting'}
            </div>
            <div className="text-[var(--text-muted)]">24h Precip:</div>
            <div className="text-right font-medium text-[var(--text-primary)]">
              {hoveredTelemetry?.precipitationMm24h !== null &&
              hoveredTelemetry?.precipitationMm24h !== undefined
                ? `${hoveredTelemetry.precipitationMm24h.toFixed(1)} mm`
                : 'Awaiting'}
            </div>
            <div className="text-[var(--text-muted)]">Cloud Cover:</div>
            <div className="text-right font-medium text-[var(--text-primary)]">
              {hoveredTelemetry?.cloudCoverPct !== null && hoveredTelemetry?.cloudCoverPct !== undefined
                ? `${hoveredTelemetry.cloudCoverPct}%`
                : 'Awaiting'}
            </div>
            <div className="text-[var(--text-muted)]">GDP Share:</div>
            <div className="text-right font-medium text-[var(--text-primary)]">
              {hoveredBaseline.gdpSharePercent.toFixed(1)}%
            </div>
          </div>
          <div className="mt-1.5 border-t border-[var(--border-hairline)] pt-1 font-mono text-[9px] text-emerald-700 dark:text-sky-400">
            Click to flyTo & open Regional Dossier →
          </div>
        </div>
      )}
    </div>
  );
};

function syncLayerVisibilities(
  map: MapLibreMap,
  layers: Record<MapLayerId, boolean>
) {
  const setVis = (id: string, visible: boolean) => {
    if (map.getLayer(id)) {
      map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    }
  };

  setVis('layer-risk-fill', layers['high-risk-zones']);
  setVis('layer-risk-outline', layers['high-risk-zones']);
  setVis('layer-thermal-heat', layers['thermal-heat']);
  setVis('layer-hydrology-line', layers['flood-hydrology']);
  setVis('layer-economic-fill', layers['economic-impact']);
  setVis('layer-economic-line', layers['economic-impact']);
  setVis('layer-cloud-cover', layers['cloud-atmospheric']);
  setVis('layer-stations-pins', layers['ground-stations']);
  setVis('layer-eonet-pins', layers['ground-stations'] || layers['high-risk-zones']);
  setVis('layer-water-commons-pins', layers['water-commons']);
  setVis('layer-food-sovereignty-fill', layers['food-sovereignty']);
  setVis('layer-food-sovereignty-outline', layers['food-sovereignty']);
  setVis('layer-just-transition-fill', layers['just-transition']);
  setVis('layer-just-transition-pins', layers['just-transition']);
}
