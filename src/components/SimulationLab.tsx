import React, { useMemo, useState } from 'react';
import { Activity, History, Sliders } from 'lucide-react';
import { HISTORICAL_EVENT_CASES } from '../data/historicalEvents';
import { PROVINCE_BASELINES, PROVINCE_LIST } from '../data/provincesBaseline';
import type {
  CustomSimulationParams,
  ProvinceCode,
  SimulatedProvinceOutput,
} from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';
import { ScientificChart } from './ScientificChart';

interface SimulationLabProps {
  darkMode: boolean;
  mode: 'historical' | 'custom';
  onChangeMode: (mode: 'historical' | 'custom') => void;
  selectedEventId: string;
  onChangeEventId: (id: string) => void;
  params: CustomSimulationParams;
  onChangeParams: React.Dispatch<React.SetStateAction<CustomSimulationParams>>;
}

function classifyTier(score: number): SimulatedProvinceOutput['riskTier'] {
  if (score >= 80) return 'Critical';
  if (score >= 62) return 'Severe';
  if (score >= 42) return 'Elevated';
  if (score >= 22) return 'Moderate';
  return 'Low';
}

export const SimulationLab: React.FC<SimulationLabProps> = ({
  darkMode,
  mode,
  onChangeMode: setMode,
  selectedEventId,
  onChangeEventId: setSelectedEventId,
  params,
  onChangeParams: setParams,
}) => {
  const [timelineIndex, setTimelineIndex] = useState<number>(2);

  const activeEvent = useMemo(
    () =>
      HISTORICAL_EVENT_CASES.find((e) => e.id === selectedEventId) ?? HISTORICAL_EVENT_CASES[0],
    [selectedEventId]
  );

  const clampedTimelineIdx = Math.min(timelineIndex, activeEvent.timeline.length - 1);
  const activeStep = activeEvent.timeline[clampedTimelineIdx];

  const historicalChartOption = useMemo(() => {
    return {
      grid: { left: 48, right: 56, top: 34, bottom: 32 },
      legend: {
        top: 0,
        textStyle: { color: darkMode ? '#a6b0ba' : '#4a5159', fontSize: 11 },
      },
      xAxis: {
        type: 'category' as const,
        data: activeEvent.timeline.map((t) => `${t.stepLabel} (${t.dateLabel})`),
        axisLabel: { fontSize: 10, fontFamily: '"JetBrains Mono", monospace' },
      },
      yAxis: [
        {
          type: 'value' as const,
          name: 'Rain (mm) / Sat (%)',
          nameTextStyle: { fontSize: 10 },
          splitLine: { lineStyle: { color: darkMode ? '#1e2730' : '#ece9e1' } },
        },
        {
          type: 'value' as const,
          name: 'Loss (ZAR M)',
          nameTextStyle: { fontSize: 10 },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'Rainfall (mm)',
          type: 'bar' as const,
          data: activeEvent.timeline.map((t) => t.rainfallMm),
          barMaxWidth: 32,
          itemStyle: { color: darkMode ? '#38bdf8' : '#0284c7', borderRadius: [3, 3, 0, 0] },
        },
        {
          name: 'Catchment Saturation (%)',
          type: 'line' as const,
          smooth: true,
          data: activeEvent.timeline.map((t) => t.catchmentSaturationPct),
          itemStyle: { color: '#10b981' },
        },
        {
          name: 'Cumulative Loss (ZAR M)',
          type: 'line' as const,
          yAxisIndex: 1,
          smooth: true,
          data: activeEvent.timeline.map((t) => t.cumulativeEconomicLossZarM),
          itemStyle: { color: '#e11d48' },
        },
      ],
    };
  }, [activeEvent, darkMode]);

  // Deterministic scenario model grounded in Rational Method & Clausius-Clapeyron moisture amplification
  const simulationOutputs = useMemo<SimulatedProvinceOutput[]>(() => {
    const targets =
      params.targetProvince === 'NATIONAL'
        ? PROVINCE_LIST
        : [PROVINCE_BASELINES[params.targetProvince]];

    return targets.map((p) => {
      // Clausius-Clapeyron thermodynamic amplification (~7% moisture capacity per °C)
      const ccMultiplier = 1 + Math.max(0, params.tempAnomalyC) * 0.07;
      const effectiveRainfallMm = params.rainfallSurge48hMm * ccMultiplier;

      // Runoff coefficient C scales with baseline urban/slope exposure & catchment saturation
      const saturationFactor = params.catchmentSaturationPct / 100;
      const baseRunoffC = p.code === 'KZN' || p.code === 'GP' ? 0.42 : 0.26;
      const effectiveC = Math.min(0.95, baseRunoffC + saturationFactor * 0.48);
      const estimatedRunoffVolumeMm = Number((effectiveRainfallMm * effectiveC).toFixed(1));

      const floodHazard = Math.min(
        100,
        (estimatedRunoffVolumeMm / 185) * 78 + saturationFactor * 22
      );

      // Thermal stress combines baseline annual temp + anomaly + agricultural/arid sensitivity
      const projectedTemp = p.meanAnnualTempC + params.tempAnomalyC;
      const heatStress = Math.min(
        100,
        Math.max(0, (projectedTemp - 15.0) * 10.5 + (p.code === 'NC' || p.code === 'LP' ? 14 : 4))
      );

      // Infrastructure resilience attenuates direct hazard translation into systemic risk
      const rawComposite = floodHazard * 0.58 + heatStress * 0.42;
      const resilienceAttenuation = 1 - 0.55 * params.infrastructureResilience;
      const projectedRiskScore = Number(
        Math.min(100, rawComposite * (0.65 + resilienceAttenuation * 0.7)).toFixed(1)
      );

      // First-order economic shock estimate (ZAR Millions)
      const shockFraction = (projectedRiskScore / 100) * 0.022 * resilienceAttenuation;
      const estimatedEconomicExposureZarM = Number(
        (p.economicExposureZarBillions * 1000 * shockFraction).toFixed(1)
      );

      return {
        provinceCode: p.code,
        provinceName: p.name,
        projectedRiskScore,
        projectedFloodHazardIndex: Number(floodHazard.toFixed(1)),
        projectedHeatStressIndex: Number(heatStress.toFixed(1)),
        estimatedEconomicExposureZarM,
        estimatedRunoffVolumeMm,
        riskTier: classifyTier(projectedRiskScore),
      };
    });
  }, [params]);

  const simChartOption = useMemo(() => {
    return {
      grid: { left: 48, right: 24, top: 34, bottom: 32 },
      legend: {
        top: 0,
        textStyle: { color: darkMode ? '#a6b0ba' : '#4a5159', fontSize: 11 },
      },
      xAxis: {
        type: 'category' as const,
        data: simulationOutputs.map((o) => o.provinceCode),
        axisLabel: { fontFamily: '"JetBrains Mono", monospace', fontSize: 11 },
      },
      yAxis: {
        type: 'value' as const,
        name: 'Index (0–100)',
        max: 100,
        splitLine: { lineStyle: { color: darkMode ? '#1e2730' : '#ece9e1' } },
      },
      series: [
        {
          name: 'Composite Risk Score',
          type: 'bar' as const,
          data: simulationOutputs.map((o) => o.projectedRiskScore),
          itemStyle: { color: '#7c3aed', borderRadius: [3, 3, 0, 0] },
        },
        {
          name: 'Flood Hazard Index',
          type: 'line' as const,
          smooth: true,
          data: simulationOutputs.map((o) => o.projectedFloodHazardIndex),
          itemStyle: { color: '#0284c7' },
        },
        {
          name: 'Heat Stress Index',
          type: 'line' as const,
          smooth: true,
          data: simulationOutputs.map((o) => o.projectedHeatStressIndex),
          itemStyle: { color: '#ea580c' },
        },
      ],
    };
  }, [simulationOutputs, darkMode]);

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
            Event Simulation & Scenario Sandbox
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Reconstruct documented South African disasters or run stress-test models with explicit empirical vs. modelled separation.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5">
          <button
            type="button"
            onClick={() => setMode('historical')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs transition ${
              mode === 'historical'
                ? 'bg-[var(--surface-card)] font-semibold text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Historical Re-Creation
          </button>
          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs transition ${
              mode === 'custom'
                ? 'bg-[var(--surface-card)] font-semibold text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            Custom Scenario Model
          </button>
        </div>
      </div>

      {mode === 'historical' ? (
        <div className="space-y-4">
          {/* Case Selector */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {HISTORICAL_EVENT_CASES.map((ev) => {
              const selected = ev.id === activeEvent.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    setSelectedEventId(ev.id);
                    setTimelineIndex(Math.min(2, ev.timeline.length - 1));
                  }}
                  className={`rounded-lg border p-3.5 text-left transition ${
                    selected
                      ? 'border-sky-600 bg-sky-600/5 dark:border-sky-400 dark:bg-sky-400/10'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      {ev.period}
                    </span>
                    <span className="font-mono text-[10px] text-sky-700 dark:text-sky-300">
                      {ev.provincesAffected.join(', ')}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {ev.title}
                  </div>
                  <div className="mt-2 flex items-center gap-3 font-mono text-[11px] text-[var(--text-secondary)]">
                    <span>Peak Rain: {ev.peakRainfallMm}mm</span>
                    <span>Loss: R{ev.documentedEconomicLossZarBillions}B</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Historical Event Dossier & Timeline Scrubber */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ProvenanceBadge kind="historical" />
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {activeEvent.period}
                </span>
              </div>

              <div>
                <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
                  {activeEvent.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {activeEvent.methodologyNote}
                </p>
              </div>

              {/* Interactive Timeline Scrubber */}
              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Phase: {activeStep.stepLabel} · {activeStep.dateLabel}
                  </span>
                  <span className="text-[var(--text-muted)]">
                    Step {clampedTimelineIdx + 1} / {activeEvent.timeline.length}
                  </span>
                </div>
                <input
                  id="simulation-timeline-step"
                  name="simulation-timeline-step"
                  type="range"
                  min={0}
                  max={activeEvent.timeline.length - 1}
                  value={clampedTimelineIdx}
                  onChange={(e) => setTimelineIndex(Number(e.target.value))}
                  className="mt-2 w-full accent-sky-600 dark:accent-sky-400"
                  aria-label="Historical event timeline step"
                />
                <p className="mt-2 text-xs text-[var(--text-secondary)]">{activeStep.summary}</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)]">Rainfall:</span>{' '}
                    <strong>{activeStep.rainfallMm} mm</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)]">Saturation:</span>{' '}
                    <strong>{activeStep.catchmentSaturationPct}%</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)]">Temp Anom:</span>{' '}
                    <strong>
                      {activeStep.tempAnomalyC >= 0 ? '+' : ''}
                      {activeStep.tempAnomalyC.toFixed(1)} °C
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)]">Cum. Loss:</span>{' '}
                    <strong>R{activeStep.cumulativeEconomicLossZarM.toLocaleString()}M</strong>
                  </div>
                </div>
              </div>

              <div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Primary Citations
                </div>
                <ul className="mt-1.5 space-y-1">
                  {activeEvent.citations.map((c) => (
                    <li key={c.label}>
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-sky-700 underline-offset-2 hover:underline dark:text-sky-400"
                      >
                        {c.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ScientificChart
                title="Event Progression & Cumulative Socio-Economic Impact"
                subtitle={`Documented archive reconstruction — ${activeEvent.title}`}
                option={historicalChartOption}
                darkMode={darkMode}
                height={380}
                badgeKind="historical"
                csvRows={activeEvent.timeline.map((t) => ({
                  event_id: activeEvent.id,
                  phase: t.stepLabel,
                  date: t.dateLabel,
                  rainfall_mm: t.rainfallMm,
                  temp_anomaly_c: t.tempAnomalyC,
                  catchment_saturation_pct: t.catchmentSaturationPct,
                  affected_population_est: t.affectedPopulationEstimate,
                  cumulative_loss_zar_m: t.cumulativeEconomicLossZarM,
                }))}
                csvFilename={`veldwatch-${activeEvent.id}-timeline.csv`}
                citationText={`${activeEvent.title} (${activeEvent.period}). ${activeEvent.citations.map((c) => c.label).join('; ')}`}
              />
            </div>
          </div>
        </div>
      ) : (
        /* Mode 2: Custom Scenario Sandbox */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <ProvenanceBadge kind="simulation" />
              <Activity className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            </div>

            <div>
              <label
                htmlFor="simulation-target-scope"
                className="block font-mono text-[11px] font-semibold text-[var(--text-secondary)]"
              >
                Target Scope
              </label>
              <select
                id="simulation-target-scope"
                name="simulation-target-scope"
                value={params.targetProvince}
                onChange={(e) =>
                  setParams((p) => ({
                    ...p,
                    targetProvince: e.target.value as ProvinceCode | 'NATIONAL',
                  }))
                }
                className="mt-1 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
              >
                <option value="NATIONAL">National (All 9 Provinces)</option>
                {PROVINCE_LIST.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <SliderControl
              label="Temperature Anomaly"
              valueDisplay={`${params.tempAnomalyC >= 0 ? '+' : ''}${params.tempAnomalyC.toFixed(1)} °C`}
              min={-1.0}
              max={5.0}
              step={0.1}
              value={params.tempAnomalyC}
              onChange={(v) => setParams((p) => ({ ...p, tempAnomalyC: v }))}
              hint="Applies Clausius–Clapeyron (+7%/°C moisture scaling) & heat stress curve."
            />

            <SliderControl
              label="48-Hour Rainfall Surge"
              valueDisplay={`${params.rainfallSurge48hMm} mm`}
              min={0}
              max={350}
              step={5}
              value={params.rainfallSurge48hMm}
              onChange={(v) => setParams((p) => ({ ...p, rainfallSurge48hMm: v }))}
              hint="Synoptic convective or cut-off low storm accumulation."
            />

            <SliderControl
              label="Antecedent Catchment Saturation"
              valueDisplay={`${params.catchmentSaturationPct}%`}
              min={10}
              max={100}
              step={2}
              value={params.catchmentSaturationPct}
              onChange={(v) => setParams((p) => ({ ...p, catchmentSaturationPct: v }))}
              hint="Raises Rational Runoff Coefficient C as soils approach saturation."
            />

            <SliderControl
              label="Infrastructure Resilience Factor"
              valueDisplay={params.infrastructureResilience.toFixed(2)}
              min={0.2}
              max={1.0}
              step={0.05}
              value={params.infrastructureResilience}
              onChange={(v) => setParams((p) => ({ ...p, infrastructureResilience: v }))}
              hint="1.00 = hardened stormwater & grid; 0.20 = deferred maintenance."
            />

            <div className="rounded border border-violet-500/30 bg-violet-500/5 p-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              <strong>Disclosure:</strong> Outputs above are deterministic scenario projections intended for comparative stress-testing, distinct from empirical sensor telemetry.
            </div>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <ScientificChart
              title="Simulated Provincial Risk & Hazard Indices"
              subtitle={`Scenario: ΔT ${params.tempAnomalyC >= 0 ? '+' : ''}${params.tempAnomalyC.toFixed(1)}°C · ${params.rainfallSurge48hMm}mm/48h · Saturation ${params.catchmentSaturationPct}% · Resilience ${params.infrastructureResilience.toFixed(2)}`}
              option={simChartOption}
              darkMode={darkMode}
              height={295}
              badgeKind="simulation"
              csvRows={simulationOutputs.map((o) => ({
                province_code: o.provinceCode,
                province_name: o.provinceName,
                risk_score: o.projectedRiskScore,
                risk_tier: o.riskTier,
                flood_hazard_index: o.projectedFloodHazardIndex,
                heat_stress_index: o.projectedHeatStressIndex,
                est_runoff_mm: o.estimatedRunoffVolumeMm,
                est_economic_exposure_zar_m: o.estimatedEconomicExposureZarM,
              }))}
              csvFilename="veldwatch-scenario-simulation.csv"
              citationText={`VELDWATCH SA Simulation Lab (MODELLED SIMULATION OUTPUT). Parameters: dT=${params.tempAnomalyC}C, Rain48h=${params.rainfallSurge48hMm}mm, Sat=${params.catchmentSaturationPct}%, Resilience=${params.infrastructureResilience}.`}
            />

            <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[10px] uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-2">Province</th>
                    <th className="px-3 py-2">Risk Score</th>
                    <th className="px-3 py-2">Tier</th>
                    <th className="px-3 py-2">Est. Runoff</th>
                    <th className="px-3 py-2">Est. Exposure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {simulationOutputs.map((row) => (
                    <tr key={row.provinceCode} className="hover:bg-[var(--surface-subtle)]/60">
                      <td className="px-3 py-2 font-sans font-medium text-[var(--text-primary)]">
                        {row.provinceName} ({row.provinceCode})
                      </td>
                      <td className="px-3 py-2 font-semibold">{row.projectedRiskScore}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] ${
                            row.riskTier === 'Critical'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : row.riskTier === 'Severe'
                              ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                              : row.riskTier === 'Elevated'
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                          }`}
                        >
                          {row.riskTier}
                        </span>
                      </td>
                      <td className="px-3 py-2">{row.estimatedRunoffVolumeMm} mm</td>
                      <td className="px-3 py-2">
                        R{row.estimatedEconomicExposureZarM.toLocaleString()}M
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SliderControl: React.FC<{
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  hint: string;
}> = ({ label, valueDisplay, min, max, step, value, onChange, hint }) => {
  const controlId = `sim-${label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}`;
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[11px]">
        <label htmlFor={controlId} className="font-medium text-[var(--text-primary)]">
          {label}
        </label>
        <span className="font-semibold text-violet-700 dark:text-violet-300">{valueDisplay}</span>
      </div>
      <input
        id={controlId}
        name={controlId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-describedby={`${controlId}-hint`}
        className="mt-1 w-full accent-violet-600 dark:accent-violet-400"
      />
      <p id={`${controlId}-hint`} className="mt-0.5 text-[10px] text-[var(--text-muted)]">
        {hint}
      </p>
    </div>
  );
};
