export type ProvinceCode =
  | 'GP'
  | 'WC'
  | 'KZN'
  | 'EC'
  | 'FS'
  | 'LP'
  | 'MP'
  | 'NW'
  | 'NC';

export type TelemetryStatus = 'live' | 'cached' | 'awaiting';

export interface DataProvenance {
  status: TelemetryStatus;
  sourceName: string;
  sourceUrl: string;
  verifiedAtUtc: string | null;
  verifiedAtSast: string | null;
  cacheReason?: string;
  methodNote?: string;
}

export interface ProvinceBaselineProfile {
  code: ProvinceCode;
  name: string;
  capital: string;
  center: [number, number]; // [lng, lat]
  zoomLevel: number;
  areaKm2: number;
  population2022Census: number;
  populationCitation: string;
  gdpSharePercent: number;
  gdpCitation: string;
  climateZone: string;
  primaryCatchments: string[];
  meanAnnualRainfallMm: number;
  meanAnnualTempC: number;
  keyVulnerabilities: string[];
  referenceStationId: string;
  referenceStationName: string;
  stationCoords: [number, number]; // [lng, lat]
  baselineDamStoragePct?: number;
  baselineDroughtClassification: string;
  waterStressTier: string;
  foodBasketRisk: string;
  transitionProfile: string;
  renewableNodeNote: string;
  economicExposureZarBillions: number;
  agriculturalIntensityIndex: number; // 0-100 documented baseline index
}

export interface ProvinceLiveTelemetry {
  provinceCode: ProvinceCode;
  stationId: string;
  stationName: string;
  coordinates: [number, number];
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  relativeHumidityPct: number | null;
  precipitationMm24h: number | null;
  precipitationProbPct: number | null;
  cloudCoverPct: number | null;
  windSpeedKmh: number | null;
  surfacePressureHpa: number | null;
  riverDischargeM3s: number | null;
  riverDischargeMeanM3s: number | null;
  riverDischargeMaxM3s: number | null;
  soilMoistureM3m3: number | null;
  pm25UgM3: number | null;
  pm10UgM3: number | null;
  so2UgM3: number | null;
  no2UgM3: number | null;
  hourlyForecast: Array<{
    timeIso: string;
    tempC: number;
    precipMm: number;
    cloudCoverPct: number;
  }>;
  provenance: DataProvenance;
}

export interface NaturalEventRecord {
  id: string;
  title: string;
  category: string;
  status: string;
  dateUtc: string;
  coordinates: [number, number]; // [lng, lat]
  sourceUrl: string;
  sourceName: string;
  magnitudeValue?: number;
  magnitudeUnit?: string;
}

export interface WorldBankIndicatorPoint {
  year: number;
  value: number | null;
}

export interface WorldBankIndicatorSeries {
  indicatorCode: string;
  indicatorName: string;
  unit: string;
  sourceUrl: string;
  points: WorldBankIndicatorPoint[];
  provenance: DataProvenance;
}

export interface TelemetrySnapshotRecord {
  snapshotId: string;
  verifiedAtUtc: string;
  verifiedAtSast: string;
  sourceName: string;
  sourceUrl: string;
  status: 'live' | 'cached';
  provinces: Omit<ProvinceLiveTelemetry, 'provenance'>[];
}

export type MapLayerId =
  | 'high-risk-zones'
  | 'thermal-heat'
  | 'flood-hydrology'
  | 'economic-impact'
  | 'cloud-atmospheric'
  | 'ground-stations'
  | 'water-commons'
  | 'food-sovereignty'
  | 'just-transition';

export type ActiveTab =
  | 'observatory'
  | 'analytics'
  | 'simulation'
  | 'glossary'
  | 'datalab'
  | 'about';

export interface HistoricalEventTimelinePoint {
  stepLabel: string;
  dateLabel: string;
  rainfallMm: number;
  tempAnomalyC: number;
  catchmentSaturationPct: number;
  affectedPopulationEstimate: number;
  cumulativeEconomicLossZarM: number;
  summary: string;
}

export interface HistoricalEventCase {
  id: string;
  title: string;
  period: string;
  provincesAffected: ProvinceCode[];
  primaryHazards: string[];
  documentedFatalities: number;
  documentedEconomicLossZarBillions: number;
  peakRainfallMm: number;
  citations: Array<{ label: string; url: string }>;
  methodologyNote: string;
  timeline: HistoricalEventTimelinePoint[];
}

export interface CustomSimulationParams {
  targetProvince: ProvinceCode | 'NATIONAL';
  tempAnomalyC: number; // -1.0 to +5.0
  rainfallSurge48hMm: number; // 0 to 350
  catchmentSaturationPct: number; // 10 to 100
  infrastructureResilience: number; // 0.2 to 1.0
}

export interface SimulatedProvinceOutput {
  provinceCode: ProvinceCode;
  provinceName: string;
  projectedRiskScore: number; // 0-100
  projectedFloodHazardIndex: number; // 0-100
  projectedHeatStressIndex: number; // 0-100
  estimatedEconomicExposureZarM: number;
  estimatedRunoffVolumeMm: number;
  riskTier: 'Low' | 'Moderate' | 'Elevated' | 'Severe' | 'Critical';
}

export type GlossaryLanguageCode = 'en' | 'zu' | 'xh' | 'af' | 'st';

export interface GlossaryEntry {
  id: string;
  term: string;
  symbol?: string;
  category: 'Hydrology' | 'Climatology' | 'Remote Sensing' | 'Socio-Economic Risk' | 'Statistical Methods';
  latexEquation?: string;
  variables?: Array<{ symbol: string; definition: string; unit: string }>;
  definition: string;
  southAfricanContext: string;
  plainLanguageSummaries: Record<GlossaryLanguageCode, string>;
  citation: string;
  citationUrl: string;
}

export interface ByodDataset {
  id: string;
  fileName: string;
  format: 'csv' | 'geojson';
  uploadedAtIso: string;
  rowCount: number;
  numericColumns: string[];
  selectedMetricColumn: string | null;
  features: Array<{
    id: string;
    label: string;
    lng: number;
    lat: number;
    properties: Record<string, string | number | null>;
  }>;
  visibleOnMap: boolean;
}
