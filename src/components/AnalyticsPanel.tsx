import React, { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { PROVINCE_LIST } from '../data/provincesBaseline';
import type {
  ByodDataset,
  DataProvenance,
  ProvinceCode,
  ProvinceLiveTelemetry,
  WorldBankIndicatorSeries,
} from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';
import { ScientificChart } from './ScientificChart';

interface AnalyticsPanelProps {
  darkMode: boolean;
  provincesTelemetry: Record<ProvinceCode, ProvinceLiveTelemetry>;
  telemetryProvenance: DataProvenance;
  indicators: WorldBankIndicatorSeries[];
  indicatorsProvenance: DataProvenance;
  byodDatasets: ByodDataset[];
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  darkMode,
  provincesTelemetry,
  telemetryProvenance,
  indicators,
  indicatorsProvenance,
  byodDatasets,
}) => {
  const [selectedIndicatorCode, setSelectedIndicatorCode] = useState<string>('AG.LND.PRCP.MM');

  const hasTelemetryData = telemetryProvenance.status !== 'awaiting';

  // 1. Live / Persisted Provincial Temperature & Precipitation Matrix
  const telemetryOption = useMemo(() => {
    const names = PROVINCE_LIST.map((p) => p.code);
    const temps = PROVINCE_LIST.map((p) => provincesTelemetry[p.code]?.temperatureC ?? null);
    const apparents = PROVINCE_LIST.map(
      (p) => provincesTelemetry[p.code]?.apparentTemperatureC ?? null
    );
    const precips = PROVINCE_LIST.map(
      (p) => provincesTelemetry[p.code]?.precipitationMm24h ?? null
    );

    return {
      grid: { left: 48, right: 54, top: 38, bottom: 52 },
      legend: {
        top: 2,
        textStyle: { color: darkMode ? '#a6b0ba' : '#4a5159', fontSize: 11 },
      },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 6 }],
      xAxis: {
        type: 'category' as const,
        data: names,
        axisLabel: { fontFamily: '"JetBrains Mono", monospace', fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value' as const,
          name: 'Temp (°C)',
          nameTextStyle: { fontSize: 10 },
          splitLine: { lineStyle: { color: darkMode ? '#1e2730' : '#ece9e1' } },
        },
        {
          type: 'value' as const,
          name: '24h Precip (mm)',
          nameTextStyle: { fontSize: 10 },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'Air Temp (°C)',
          type: 'line' as const,
          smooth: true,
          data: temps,
          symbolSize: 7,
          itemStyle: { color: darkMode ? '#fbbf24' : '#d97706' },
        },
        {
          name: 'Apparent Heat (°C)',
          type: 'line' as const,
          smooth: true,
          lineStyle: { type: 'dashed' as const },
          data: apparents,
          itemStyle: { color: darkMode ? '#f87171' : '#dc2626' },
        },
        {
          name: '24h Precip (mm)',
          type: 'bar' as const,
          yAxisIndex: 1,
          data: precips,
          barMaxWidth: 26,
          itemStyle: { color: darkMode ? '#38bdf8' : '#0284c7', borderRadius: [3, 3, 0, 0] },
        },
      ],
    };
  }, [provincesTelemetry, darkMode]);

  // 2. Documented Baseline Rainfall vs Agricultural & GDP Exposure Scatter
  const scatterOption = useMemo(() => {
    const data = PROVINCE_LIST.map((p) => ({
      name: p.name,
      value: [
        p.meanAnnualRainfallMm,
        p.agriculturalIntensityIndex,
        p.economicExposureZarBillions,
        p.code,
      ],
    }));

    return {
      grid: { left: 54, right: 28, top: 36, bottom: 48 },
      xAxis: {
        type: 'value' as const,
        name: 'Mean Annual Rainfall (mm/yr)',
        nameLocation: 'middle' as const,
        nameGap: 28,
        splitLine: { lineStyle: { color: darkMode ? '#1e2730' : '#ece9e1' } },
      },
      yAxis: {
        type: 'value' as const,
        name: 'Agri Intensity Index (0–100)',
        nameTextStyle: { fontSize: 10 },
        min: 0,
        max: 100,
        splitLine: { lineStyle: { color: darkMode ? '#1e2730' : '#ece9e1' } },
      },
      tooltip: {
        trigger: 'item' as const,
        formatter: (params: unknown) => {
          const item = params as { name: string; value: [number, number, number, string] };
          return `${item.name} (${item.value[3]})<br/>Mean Rain: ${item.value[0]} mm/yr<br/>Agri Index: ${item.value[1]}/100<br/>GDP Exposure: R${item.value[2]}B`;
        },
      },
      series: [
        {
          type: 'scatter' as const,
          symbolSize: (val: number[]) => Math.max(14, Math.min(46, Math.sqrt(val[2]) * 0.95)),
          data,
          label: {
            show: true,
            position: 'top' as const,
            formatter: (params: unknown) => {
              const p = params as { value: [number, number, number, string] };
              return p.value[3];
            },
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 10,
            color: darkMode ? '#e2e8f0' : '#1e293b',
          },
          itemStyle: {
            color: darkMode ? 'rgba(56, 189, 248, 0.72)' : 'rgba(15, 118, 110, 0.72)',
            borderColor: darkMode ? '#bae6fd' : '#115e59',
            borderWidth: 1,
          },
        },
      ],
    };
  }, [darkMode]);

  // 3. World Bank Macro Indicator Series
  const activeIndicator = useMemo(
    () =>
      indicators.find((i) => i.indicatorCode === selectedIndicatorCode) ?? indicators[0] ?? null,
    [indicators, selectedIndicatorCode]
  );

  const wbOption = useMemo(() => {
    if (!activeIndicator) return null;
    return {
      grid: { left: 62, right: 24, top: 32, bottom: 52 },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 6 }],
      xAxis: {
        type: 'category' as const,
        data: activeIndicator.points.map((p) => String(p.year)),
        axisLabel: { fontFamily: '"JetBrains Mono", monospace', fontSize: 10 },
      },
      yAxis: {
        type: 'value' as const,
        name: activeIndicator.unit,
        nameTextStyle: { fontSize: 10 },
        splitLine: { lineStyle: { color: darkMode ? '#1e2730' : '#ece9e1' } },
      },
      series: [
        {
          name: activeIndicator.indicatorName,
          type: 'line' as const,
          smooth: true,
          areaStyle: {
            color: darkMode ? 'rgba(56, 189, 248, 0.14)' : 'rgba(15, 118, 110, 0.12)',
          },
          lineStyle: { width: 2.2, color: darkMode ? '#38bdf8' : '#0f766e' },
          itemStyle: { color: darkMode ? '#38bdf8' : '#0f766e' },
          data: activeIndicator.points.map((p) => p.value),
        },
      ],
    };
  }, [activeIndicator, darkMode]);

  // 4. BYOD Merged Chart (if user uploaded any custom dataset)
  const firstByodWithMetric = byodDatasets.find(
    (d) => d.selectedMetricColumn && d.features.length > 0
  );

  const byodOption = useMemo(() => {
    if (!firstByodWithMetric || !firstByodWithMetric.selectedMetricColumn) return null;
    const col = firstByodWithMetric.selectedMetricColumn;
    const slice = firstByodWithMetric.features.slice(0, 60);
    return {
      grid: { left: 52, right: 24, top: 28, bottom: 52 },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 6 }],
      xAxis: {
        type: 'category' as const,
        data: slice.map((f) => f.label),
        axisLabel: { fontSize: 10, rotate: 20 },
      },
      yAxis: {
        type: 'value' as const,
        name: col,
        splitLine: { lineStyle: { color: darkMode ? '#1e2730' : '#ece9e1' } },
      },
      series: [
        {
          name: col,
          type: 'bar' as const,
          data: slice.map((f) => {
            const v = f.properties[col];
            return typeof v === 'number' ? v : null;
          }),
          itemStyle: { color: '#d97706', borderRadius: [3, 3, 0, 0] },
        },
      ],
    };
  }, [firstByodWithMetric, darkMode]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
            Publication-Grade Visual Analytics
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Interactive zoomable figures with SI units, provenance stamps, PNG figure download, and citation-bundled CSV export.
          </p>
        </div>
        <ProvenanceBadge provenance={telemetryProvenance} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Chart 1: Provincial Meteorology & Hydrology */}
        {hasTelemetryData ? (
          <ScientificChart
            title="Provincial Thermal & 24h Precipitation Profile"
            subtitle="Open-Meteo verified reference stations across all 9 South African provinces (zoomable)"
            option={telemetryOption}
            darkMode={darkMode}
            height={320}
            provenance={telemetryProvenance}
            csvRows={PROVINCE_LIST.map((p) => {
              const t = provincesTelemetry[p.code];
              return {
                province_code: p.code,
                province_name: p.name,
                station_id: p.referenceStationId,
                air_temp_c: t?.temperatureC ?? null,
                apparent_temp_c: t?.apparentTemperatureC ?? null,
                precip_24h_mm: t?.precipitationMm24h ?? null,
                cloud_cover_pct: t?.cloudCoverPct ?? null,
                river_discharge_m3s: t?.riverDischargeM3s ?? null,
              };
            })}
            csvFilename="veldwatch-sa-provincial-telemetry.csv"
            citationText={`Open-Meteo Weather & GloFAS Hydrology API. Retrieved via VELDWATCH SA (${telemetryProvenance.verifiedAtSast ?? 'Cached'}). https://open-meteo.com/en/docs`}
          />
        ) : (
          <div className="flex flex-col justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5">
            <div>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Provincial Thermal & 24h Precipitation Profile
                </h3>
              </div>
              <p className="mt-2 font-mono text-xs text-[var(--text-secondary)]">
                Awaiting Initial Verified Telemetry — no cached snapshot exists locally yet and live upstream is currently unreachable.
              </p>
            </div>
            <div className="mt-4">
              <ProvenanceBadge provenance={telemetryProvenance} />
            </div>
          </div>
        )}

        {/* Chart 2: Documented Rainfall vs Agricultural & GDP Exposure */}
        <ScientificChart
          title="Climatological Rainfall vs. Agricultural & GDP Exposure"
          subtitle="Bubble area scales with provincial GDP exposure (ZAR Billions). Sources: StatsSA P0441 & SAWS Climatology."
          option={scatterOption}
          darkMode={darkMode}
          height={320}
          badgeKind="historical"
          badgeLabel="BASELINE REFERENCE · STATSSA / SAWS"
          csvRows={PROVINCE_LIST.map((p) => ({
            province_code: p.code,
            province_name: p.name,
            mean_annual_rainfall_mm: p.meanAnnualRainfallMm,
            agricultural_intensity_index: p.agriculturalIntensityIndex,
            gdp_exposure_zar_billions: p.economicExposureZarBillions,
            gdp_share_pct: p.gdpSharePercent,
          }))}
          csvFilename="veldwatch-sa-rainfall-gdp-baseline.csv"
          citationText="Statistics South Africa (StatsSA) Provincial GDP Estimates P0441 & Census 2022 P0301.4; South African Weather Service (SAWS) Long-Term Climatological Normals."
        />
      </div>

      {/* Chart 3: World Bank ZAF Open Indicators */}
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              National Macro-Environmental Indicators (World Bank ZAF)
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Long-term empirical indicators retrieved from the World Bank Open Data API.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ProvenanceBadge provenance={indicatorsProvenance} compact />
            {indicators.length > 0 && (
              <select
                id="world-bank-indicator"
                name="world-bank-indicator"
                value={activeIndicator?.indicatorCode ?? ''}
                onChange={(e) => setSelectedIndicatorCode(e.target.value)}
                className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
                aria-label="Select World Bank indicator"
              >
                {indicators.map((ind) => (
                  <option key={ind.indicatorCode} value={ind.indicatorCode}>
                    {ind.indicatorCode} · {ind.indicatorName}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {wbOption && activeIndicator ? (
          <ScientificChart
            title={`${activeIndicator.indicatorName} (${activeIndicator.indicatorCode})`}
            subtitle={`Unit: ${activeIndicator.unit} · South Africa (ZAF)`}
            option={wbOption}
            darkMode={darkMode}
            height={290}
            provenance={indicatorsProvenance}
            csvRows={activeIndicator.points.map((pt) => ({
              country: 'ZAF',
              indicator_code: activeIndicator.indicatorCode,
              year: pt.year,
              value: pt.value,
              unit: activeIndicator.unit,
            }))}
            csvFilename={`veldwatch-wb-${activeIndicator.indicatorCode.toLowerCase()}.csv`}
            citationText={`World Bank Open Data API. Indicator ${activeIndicator.indicatorCode}: ${activeIndicator.indicatorName} (South Africa). ${activeIndicator.sourceUrl}`}
          />
        ) : (
          <div className="rounded border border-dashed border-[var(--border-hairline)] p-6 text-center font-mono text-xs text-[var(--text-muted)]">
            Awaiting Initial Verified Telemetry from World Bank Open Data API (`https://data.worldbank.org/country/south-africa`).
          </div>
        )}
      </div>

      {/* Chart 4: BYOD Researcher Uploaded Series (if present) */}
      {firstByodWithMetric && byodOption && (
        <ScientificChart
          title={`Researcher Uploaded Series: ${firstByodWithMetric.fileName}`}
          subtitle={`Private client-side overlay · Plotted column: ${firstByodWithMetric.selectedMetricColumn} (${firstByodWithMetric.rowCount} records)`}
          option={byodOption}
          darkMode={darkMode}
          height={270}
          badgeKind="byod"
          csvRows={firstByodWithMetric.features.map((f) => ({
            label: f.label,
            lng: f.lng,
            lat: f.lat,
            [firstByodWithMetric.selectedMetricColumn!]:
              f.properties[firstByodWithMetric.selectedMetricColumn!] ?? null,
          }))}
          csvFilename={`byod-${firstByodWithMetric.fileName.replace(/\.[^.]+$/, '')}.csv`}
          citationText={`Researcher BYOD Private Dataset (${firstByodWithMetric.fileName}), uploaded ${firstByodWithMetric.uploadedAtIso} via VELDWATCH SA Data Lab.`}
        />
      )}
    </div>
  );
};
