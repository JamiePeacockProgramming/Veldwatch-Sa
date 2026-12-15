import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Building2,
  Cloud,
  Droplets,
  Factory,
  MapPin,
  Sprout,
  Thermometer,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { PROVINCE_BASELINES } from '../data/provincesBaseline';
import type { ProvinceCode, ProvinceLiveTelemetry } from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';
import { ScientificChart } from './ScientificChart';

interface RegionalDossierDrawerProps {
  provinceCode: ProvinceCode | null;
  telemetry: ProvinceLiveTelemetry | null;
  darkMode: boolean;
  onClose: () => void;
}

export const RegionalDossierDrawer: React.FC<RegionalDossierDrawerProps> = ({
  provinceCode,
  telemetry,
  darkMode,
  onClose,
}) => {
  const baseline = provinceCode ? PROVINCE_BASELINES[provinceCode] : null;

  const chartOption = useMemo(() => {
    if (!telemetry || telemetry.hourlyForecast.length === 0) return null;
    const labels = telemetry.hourlyForecast.map((h) => h.timeIso.slice(11, 16));
    const temps = telemetry.hourlyForecast.map((h) => h.tempC);
    const precips = telemetry.hourlyForecast.map((h) => h.precipMm);

    return {
      grid: { left: 42, right: 42, top: 28, bottom: 28 },
      legend: {
        top: 0,
        textStyle: { color: darkMode ? '#a6b0ba' : '#4a5159', fontSize: 11 },
      },
      xAxis: {
        type: 'category' as const,
        data: labels,
        axisLabel: { fontSize: 10, fontFamily: '"JetBrains Mono", monospace' },
      },
      yAxis: [
        {
          type: 'value' as const,
          name: '°C',
          nameTextStyle: { fontSize: 10 },
          axisLabel: { fontSize: 10 },
          splitLine: { lineStyle: { color: darkMode ? '#1e2730' : '#ece9e1' } },
        },
        {
          type: 'value' as const,
          name: 'mm',
          nameTextStyle: { fontSize: 10 },
          axisLabel: { fontSize: 10 },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: '2m Temp (°C)',
          type: 'line' as const,
          smooth: true,
          data: temps,
          itemStyle: { color: darkMode ? '#f59e0b' : '#d97706' },
        },
        {
          name: 'Hourly Precip (mm)',
          type: 'bar' as const,
          yAxisIndex: 1,
          data: precips,
          itemStyle: { color: darkMode ? '#38bdf8' : '#0284c7' },
        },
      ],
    };
  }, [telemetry, darkMode]);

  if (!provinceCode || !baseline) return null;

  const fmtVal = (v: number | null | undefined, unit: string, digits = 1) =>
    v !== null && v !== undefined ? `${v.toFixed(digits)} ${unit}` : 'Awaiting Telemetry';

  return (
    <aside
      aria-label="Regional Dossier Drawer"
      className="flex h-full flex-col overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]"
    >
      {/* Dossier Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)]">
              {baseline.code}
            </span>
            <h2 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
              {baseline.name} Dossier
            </h2>
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            Capital: {baseline.capital} · Station {baseline.referenceStationId}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[var(--border-hairline)] p-1 text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
          aria-label="Close regional dossier"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Telemetry Provenance Strip */}
      <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <ProvenanceBadge provenance={telemetry?.provenance} />
      </div>

      <div className="space-y-4 p-4">
        {/* Live / Persisted Sensor Grid */}
        <section>
          <h3 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Station Telemetry ({baseline.referenceStationName})
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <MetricCell
              icon={Thermometer}
              label="Air Temp (2m)"
              value={fmtVal(telemetry?.temperatureC, '°C')}
            />
            <MetricCell
              icon={Droplets}
              label="24h Precip"
              value={fmtVal(telemetry?.precipitationMm24h, 'mm')}
            />
            <MetricCell
              icon={Cloud}
              label="Cloud Cover"
              value={
                telemetry?.cloudCoverPct !== null && telemetry?.cloudCoverPct !== undefined
                  ? `${telemetry.cloudCoverPct}%`
                  : 'Awaiting Telemetry'
              }
            />
            <MetricCell
              icon={Wind}
              label="10m Wind"
              value={fmtVal(telemetry?.windSpeedKmh, 'km/h')}
            />
            <MetricCell
              icon={Droplets}
              label="River Discharge"
              value={fmtVal(telemetry?.riverDischargeM3s, 'm³/s')}
            />
            <MetricCell
              icon={Droplets}
              label="Daily River Discharge Max"
              value={fmtVal(telemetry?.riverDischargeMaxM3s, 'm³/s')}
            />
            <MetricCell
              icon={MapPin}
              label="Soil Moisture"
              value={
                telemetry?.soilMoistureM3m3 !== null && telemetry?.soilMoistureM3m3 !== undefined
                  ? `${telemetry.soilMoistureM3m3.toFixed(3)} m³/m³`
                  : 'Awaiting Telemetry'
              }
            />
          </div>
        </section>

        {/* CJCM Socio-Ecological Provincial Cards */}
        <section className="space-y-2">
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            CJCM Socio-Ecological Indicators
          </h3>
          <div className="space-y-2">
            <div className="rounded-md border border-cyan-600/25 bg-cyan-500/5 p-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Waves className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
                  Water Commons &amp; Dam Storage
                </span>
                <span className="font-mono text-xs font-semibold text-cyan-800 dark:text-cyan-300">
                  {baseline.baselineDamStoragePct !== undefined
                    ? `${baseline.baselineDamStoragePct}%`
                    : '—'}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] text-[var(--text-secondary)]">
                {baseline.waterStressTier} · {baseline.baselineDroughtClassification}
              </p>
            </div>

            <div className="rounded-md border border-lime-600/25 bg-lime-500/5 p-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Sprout className="h-3.5 w-3.5 text-lime-700 dark:text-lime-400" />
                  Food Sovereignty &amp; Soil Stress
                </span>
                <span className="font-mono text-[11px] font-semibold text-lime-800 dark:text-lime-300">
                  {telemetry?.soilMoistureM3m3 !== null && telemetry?.soilMoistureM3m3 !== undefined
                    ? `${telemetry.soilMoistureM3m3.toFixed(3)} m³/m³`
                    : `Agri ${baseline.agriculturalIntensityIndex}/100`}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] text-[var(--text-secondary)]">
                {baseline.foodBasketRisk}
              </p>
            </div>

            <div className="rounded-md border border-fuchsia-600/25 bg-fuchsia-500/5 p-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Factory className="h-3.5 w-3.5 text-fuchsia-700 dark:text-fuchsia-400" />
                  Just Transition &amp; Emissions
                </span>
                <span className="text-right font-mono text-[10px] font-semibold text-fuchsia-800 dark:text-fuchsia-300">
                  {telemetry?.pm25UgM3 !== null && telemetry?.pm25UgM3 !== undefined ? (
                    <>
                      PM2.5 {telemetry.pm25UgM3.toFixed(1)} · PM10 {telemetry.pm10UgM3?.toFixed(1) ?? '—'} µg/m³
                      <br />
                      SO₂ {telemetry.so2UgM3?.toFixed(1) ?? '—'} · NO₂ {telemetry.no2UgM3?.toFixed(1) ?? '—'} µg/m³
                    </>
                  ) : 'Air Quality Awaiting'}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] text-[var(--text-secondary)]">
                {baseline.transitionProfile} · {baseline.renewableNodeNote}
              </p>
            </div>
          </div>
        </section>

        {/* 24-Hour Verified Forecast / Observation Curve */}
        {chartOption && telemetry && (
          <ScientificChart
            title="24-Hour Station Trajectory"
            subtitle={`Open-Meteo hourly profile at [${baseline.stationCoords[1].toFixed(2)}, ${baseline.stationCoords[0].toFixed(2)}]`}
            option={chartOption}
            darkMode={darkMode}
            height={215}
            provenance={telemetry.provenance}
            csvRows={telemetry.hourlyForecast.map((h) => ({
              time_sast: h.timeIso,
              province: baseline.name,
              station_id: baseline.referenceStationId,
              temp_c: h.tempC,
              precip_mm: h.precipMm,
              cloud_cover_pct: h.cloudCoverPct,
            }))}
            csvFilename={`veldwatch-${baseline.code.toLowerCase()}-24h-telemetry.csv`}
            citationText={`Open-Meteo Weather API (${telemetry.provenance.verifiedAtSast ?? 'Cached'}). Station ${baseline.referenceStationId} (${baseline.name}). https://open-meteo.com/en/docs`}
          />
        )}

        {/* Documented Socio-Economic & Hydrological Baseline */}
        <section className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Building2 className="h-3.5 w-3.5" />
              Documented Provincial Baseline
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">StatsSA / DWS</span>
          </div>

          <dl className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div>
              <dt className="text-[10px] text-[var(--text-muted)]">Population (Census 2022)</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {baseline.population2022Census.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-[var(--text-muted)]">National GDP Share</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {baseline.gdpSharePercent.toFixed(1)}% (R{baseline.economicExposureZarBillions}B)
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-[var(--text-muted)]">Mean Annual Rain</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {baseline.meanAnnualRainfallMm} mm/yr
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-[var(--text-muted)]">Baseline Dam Storage</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {baseline.baselineDamStoragePct ? `${baseline.baselineDamStoragePct}%` : '—'}
              </dd>
            </div>
          </dl>

          <div className="mt-2.5 border-t border-[var(--border-hairline)] pt-2">
            <div className="text-[10px] font-mono text-[var(--text-muted)]">Primary Catchments</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {baseline.primaryCatchments.map((c) => (
                <span
                  key={c}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Key Regional Vulnerabilities */}
        <section>
          <h3 className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            Documented Risk Vectors
          </h3>
          <ul className="space-y-1.5">
            {baseline.keyVulnerabilities.map((v) => (
              <li
                key={v}
                className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs leading-snug text-[var(--text-secondary)]"
              >
                {v}
              </li>
            ))}
          </ul>
          <p className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">
            Sources: {baseline.populationCitation}; {baseline.gdpCitation}.
          </p>
        </section>
      </div>
    </aside>
  );
};

const MetricCell: React.FC<{
  icon: React.FC<{ className?: string }>;
  label: string;
  value: string;
}> = ({ icon: Icon, label, value }) => (
  <div className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-2">
    <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
      <Icon className="h-3 w-3" />
      <span>{label}</span>
    </div>
    <div className="mt-0.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
      {value}
    </div>
  </div>
);
