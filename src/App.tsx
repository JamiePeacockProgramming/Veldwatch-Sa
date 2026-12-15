import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Database,
  ExternalLink,
  FlaskConical,
  Globe,
  Map as MapIcon,
  Moon,
  Quote,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { AboutIntegrityPanel } from './components/AboutIntegrityPanel';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { CiteViewModal } from './components/CiteViewModal';
import { DataLabPanel } from './components/DataLabPanel';
import { GlossaryPanel } from './components/GlossaryPanel';
import { ObservatoryMap } from './components/ObservatoryMap';
import { ProvenanceBadge } from './components/ProvenanceBadge';
import { RegionalDossierDrawer } from './components/RegionalDossierDrawer';
import { SimulationLab } from './components/SimulationLab';
import { VeldwatchLogo } from './components/VeldwatchLogo';
import { PROVINCE_LIST } from './data/provincesBaseline';
import { usePersistentTelemetry } from './hooks/usePersistentTelemetry';
import type {
  ActiveTab,
  ByodDataset,
  CustomSimulationParams,
  DataProvenance,
  MapLayerId,
  ProvinceCode,
  ProvinceLiveTelemetry,
} from './types';
import { parseUrlViewState, syncUrlViewState } from './utils/urlState';

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'observatory', label: 'Observatory Map', icon: MapIcon },
  { id: 'analytics', label: 'Visual Analytics', icon: BarChart3 },
  { id: 'simulation', label: 'Simulation Lab', icon: FlaskConical },
  { id: 'glossary', label: 'Equations & Glossary', icon: BookOpen },
  { id: 'datalab', label: 'Data Lab (BYOD)', icon: Database },
  { id: 'about', label: 'About & Integrity', icon: ShieldCheck },
];

export const App: React.FC = () => {
  const initialUrlState = useMemo(() => parseUrlViewState(), []);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('veldwatch_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>(initialUrlState.tab);
  const [selectedProvince, setSelectedProvince] = useState<ProvinceCode | null>(
    initialUrlState.selectedProvince
  );

  const [activeLayers, setActiveLayers] = useState<Record<MapLayerId, boolean>>(
    initialUrlState.layers
  );

  const [simMode, setSimMode] = useState<'historical' | 'custom'>(initialUrlState.simMode);
  const [selectedEventId, setSelectedEventId] = useState<string>(initialUrlState.eventId);
  const [simParams, setSimParams] = useState<CustomSimulationParams>(
    initialUrlState.simParams
  );
  const [activeSnapshotIndex, setActiveSnapshotIndex] = useState<number | null>(
    initialUrlState.snapshotIdx
  );
  const [citeModalOpen, setCiteModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.href : ''
  );

  const [byodDatasets, setByodDatasets] = useState<ByodDataset[]>([]);

  const telemetry = usePersistentTelemetry();

  useEffect(() => {
    const nextUrl = syncUrlViewState({
      tab: activeTab,
      selectedProvince,
      layers: activeLayers,
      simMode,
      eventId: selectedEventId,
      simParams,
      snapshotIdx: activeSnapshotIndex,
    });
    if (nextUrl) setShareUrl(nextUrl);
  }, [
    activeTab,
    selectedProvince,
    activeLayers,
    simMode,
    selectedEventId,
    simParams,
    activeSnapshotIndex,
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('veldwatch_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [darkMode]);

  const handleToggleTheme = () => setDarkMode((d) => !d);

  const handleToggleLayer = (id: MapLayerId) => {
    setActiveLayers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Resolve active telemetry slice (either latest or historical playback snapshot)
  const activeHistoricalSnap =
    activeSnapshotIndex !== null && telemetry.snapshotHistory[activeSnapshotIndex]
      ? telemetry.snapshotHistory[activeSnapshotIndex]
      : null;

  const displayedProvenance: DataProvenance = useMemo(() => {
    if (!activeHistoricalSnap) return telemetry.telemetryProvenance;
    return {
      status: 'cached',
      sourceName: activeHistoricalSnap.sourceName,
      sourceUrl: activeHistoricalSnap.sourceUrl,
      verifiedAtUtc: activeHistoricalSnap.verifiedAtUtc,
      verifiedAtSast: activeHistoricalSnap.verifiedAtSast,
      cacheReason: `Temporal Playback Snapshot (${activeSnapshotIndex! + 1}/${telemetry.snapshotHistory.length}) — Last verified recording: ${activeHistoricalSnap.verifiedAtSast}`,
    };
  }, [
    activeHistoricalSnap,
    activeSnapshotIndex,
    telemetry.snapshotHistory.length,
    telemetry.telemetryProvenance,
  ]);

  const displayedProvinces: Record<ProvinceCode, ProvinceLiveTelemetry> = useMemo(() => {
    if (!activeHistoricalSnap) return telemetry.provinces;
    const mapped = { ...telemetry.provinces };
    for (const row of activeHistoricalSnap.provinces) {
      mapped[row.provinceCode] = {
        ...row,
        pm25UgM3: row.pm25UgM3 ?? null,
        so2UgM3: row.so2UgM3 ?? null,
        provenance: displayedProvenance,
      };
    }
    return mapped;
  }, [activeHistoricalSnap, telemetry.provinces, displayedProvenance]);

  // National summary calculations strictly from verified/cached readings (never fabricated)
  const nationalSummary = useMemo(() => {
    const vals = Object.values(displayedProvinces);
    const validTemps = vals
      .map((v) => v.temperatureC)
      .filter((t): t is number => typeof t === 'number');
    const validPrecips = vals
      .map((v) => v.precipitationMm24h)
      .filter((p): p is number => typeof p === 'number');

    const meanTemp =
      validTemps.length > 0
        ? validTemps.reduce((a, b) => a + b, 0) / validTemps.length
        : null;
    const maxPrecip = validPrecips.length > 0 ? Math.max(...validPrecips) : null;

    return {
      reportingStations: validTemps.length,
      totalStations: PROVINCE_LIST.length,
      meanTemp,
      maxPrecip,
      activeEonetCount: telemetry.events.length,
    };
  }, [displayedProvinces, telemetry.events]);

  return (
    <div className="min-h-screen bg-[var(--surface-base)] text-[var(--text-primary)]">
      {/* Institutional Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-card)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <VeldwatchLogo size={36} />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold tracking-wider text-[var(--text-primary)]">
                  VELDWATCH
                </span>
                <span className="hidden rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)] sm:inline-block">
                  SOUTH AFRICA · ZAF
                </span>
              </div>
              <p
                className="text-[11px] text-[var(--text-muted)]"
                title="VELDWATCH is in no way affiliated with, sponsored by, or officially representing CJCM (cjcm.org.za); this is an independent tool built purely to aid and assist CJCM's endeavours."
              >
                Environmental &amp; Crisis Observatory · Independent tool supporting{' '}
                <a
                  href="https://cjcm.org.za"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-dotted underline-offset-2 hover:text-[var(--text-primary)]"
                >
                  CJCM
                </a>{' '}
                · Not affiliated with CJCM
              </p>
            </div>
          </div>

          {/* Telemetry Revalidate, Cite View & Theme Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden xl:block">
              <ProvenanceBadge provenance={displayedProvenance} compact />
            </div>

            <button
              type="button"
              onClick={() => setCiteModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--surface-base)]"
              title="Copy shareable URL or APA / BibTeX citation for current view"
            >
              <Quote className="h-3.5 w-3.5 text-emerald-700 dark:text-sky-400" />
              Cite View
            </button>

            <button
              type="button"
              onClick={() => void telemetry.refreshAll(true)}
              disabled={telemetry.isFetching || telemetry.cooldownRemainingSec > 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:opacity-55"
              title="Quota-preserving manual telemetry check (60s cooldown)"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${telemetry.isFetching ? 'animate-spin' : ''}`} />
              {telemetry.cooldownRemainingSec > 0
                ? `Cooldown ${telemetry.cooldownRemainingSec}s`
                : telemetry.isFetching
                ? 'Syncing...'
                : 'Sync Telemetry'}
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--surface-base)]"
              aria-label="Toggle Light/Dark theme"
            >
              {darkMode ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub-Nav Tabs */}
        <nav
          aria-label="Primary observatory modules"
          className="mx-auto flex max-w-[1480px] items-center gap-1 overflow-x-auto border-t border-[var(--border-hairline)] px-4 sm:px-6"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
                  active
                    ? 'border-emerald-700 text-[var(--text-primary)] dark:border-sky-400'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1480px] px-4 py-5 sm:px-6">
        {activeTab === 'observatory' && (
          <div className="space-y-4">
            {/* Telemetry Provenance & National KPI Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2.5">
              <ProvenanceBadge provenance={displayedProvenance} />
              <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                <div>
                  <span className="text-[var(--text-muted)]">Stations: </span>
                  <strong>
                    {nationalSummary.reportingStations}/{nationalSummary.totalStations}
                  </strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">National Mean Temp: </span>
                  <strong>
                    {nationalSummary.meanTemp !== null
                      ? `${nationalSummary.meanTemp.toFixed(1)} °C`
                      : 'Awaiting'}
                  </strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Peak 24h Precip: </span>
                  <strong>
                    {nationalSummary.maxPrecip !== null
                      ? `${nationalSummary.maxPrecip.toFixed(1)} mm`
                      : 'Awaiting'}
                  </strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">EONET Alerts: </span>
                  <strong>
                    {telemetry.eventsProvenance.status === 'awaiting'
                      ? 'Awaiting'
                      : nationalSummary.activeEonetCount}
                  </strong>
                </div>
              </div>
            </div>

            {/* Map + Regional Dossier Drawer Grid */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className={selectedProvince ? 'lg:col-span-8' : 'lg:col-span-12'}>
                <ObservatoryMap
                  darkMode={darkMode}
                  selectedProvince={selectedProvince}
                  onSelectProvince={(code) => setSelectedProvince(code)}
                  provincesTelemetry={displayedProvinces}
                  telemetryProvenance={displayedProvenance}
                  eventsProvenance={telemetry.eventsProvenance}
                  snapshotHistory={telemetry.snapshotHistory}
                  activeSnapshotIndex={activeSnapshotIndex}
                  onSelectSnapshotIndex={setActiveSnapshotIndex}
                  events={telemetry.events}
                  byodDatasets={byodDatasets}
                  activeLayers={activeLayers}
                  onToggleLayer={handleToggleLayer}
                />
              </div>

              {selectedProvince && (
                <div className="lg:col-span-4 lg:h-[650px]">
                  <RegionalDossierDrawer
                    provinceCode={selectedProvince}
                    telemetry={displayedProvinces[selectedProvince]}
                    darkMode={darkMode}
                    onClose={() => setSelectedProvince(null)}
                  />
                </div>
              )}
            </div>

            {/* Provincial Quick-Inspect Matrix */}
            <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-700 dark:text-sky-400" />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Provincial Reference Telemetry Matrix (9 Provinces)
                  </h2>
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Click any province card to flyTo &amp; inspect full dossier
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
                {PROVINCE_LIST.map((p) => {
                  const t = displayedProvinces[p.code];
                  const isSel = selectedProvince === p.code;
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => setSelectedProvince(p.code)}
                      className={`rounded-md border p-2.5 text-left transition ${
                        isSel
                          ? 'border-emerald-700 bg-emerald-700/10 dark:border-sky-400 dark:bg-sky-400/10'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-base)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                          {p.code}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          {p.gdpSharePercent.toFixed(0)}% GDP
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] font-medium text-[var(--text-secondary)]">
                        {p.name}
                      </div>
                      <div className="mt-2 font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {t?.temperatureC !== null && t?.temperatureC !== undefined
                          ? `${t.temperatureC.toFixed(1)} °C`
                          : 'Awaiting'}
                      </div>
                      <div className="font-mono text-[10px] text-[var(--text-muted)]">
                        {t?.precipitationMm24h !== null && t?.precipitationMm24h !== undefined
                          ? `${t.precipitationMm24h.toFixed(1)} mm/24h`
                          : 'No feed'}
                      </div>
                      <div className="mt-1 flex items-center justify-between border-t border-[var(--border-hairline)] pt-1 font-mono text-[9px] text-[var(--text-muted)]">
                        <span>Dam {p.baselineDamStoragePct ?? '—'}%</span>
                        <span>
                          {t?.pm25UgM3 !== null && t?.pm25UgM3 !== undefined
                            ? `PM ${t.pm25UgM3.toFixed(0)}`
                            : 'PM —'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsPanel
            darkMode={darkMode}
            provincesTelemetry={displayedProvinces}
            telemetryProvenance={displayedProvenance}
            indicators={telemetry.indicators}
            indicatorsProvenance={telemetry.indicatorsProvenance}
            byodDatasets={byodDatasets}
          />
        )}

        {activeTab === 'simulation' && (
          <SimulationLab
            darkMode={darkMode}
            mode={simMode}
            onChangeMode={setSimMode}
            selectedEventId={selectedEventId}
            onChangeEventId={setSelectedEventId}
            params={simParams}
            onChangeParams={setSimParams}
          />
        )}

        {activeTab === 'glossary' && <GlossaryPanel />}

        {activeTab === 'datalab' && (
          <DataLabPanel
            provincesTelemetry={displayedProvinces}
            telemetryProvenance={displayedProvenance}
            byodDatasets={byodDatasets}
            onAddByodDataset={(ds) => setByodDatasets((prev) => [...prev, ds])}
            onToggleByodVisibility={(id) =>
              setByodDatasets((prev) =>
                prev.map((d) => (d.id === id ? { ...d, visibleOnMap: !d.visibleOnMap } : d))
              )
            }
            onChangeByodMetric={(id, col) =>
              setByodDatasets((prev) =>
                prev.map((d) => (d.id === id ? { ...d, selectedMetricColumn: col } : d))
              )
            }
            onRemoveByodDataset={(id) =>
              setByodDatasets((prev) => prev.filter((d) => d.id !== id))
            }
          />
        )}

        {activeTab === 'about' && <AboutIntegrityPanel />}
      </main>

      {/* Institutional Footer */}
      <footer className="mt-8 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] py-5">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 font-mono text-[11px] text-[var(--text-muted)] sm:px-6">
          <div className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5" />
            <span>
              VELDWATCH SA · Open-Source Public-Interest Observatory · Zero-Fabrication Policy
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://cjcm.org.za"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
            >
              CJCM (cjcm.org.za) <ExternalLink className="h-3 w-3" />
            </a>
            <span>Cloudflare Pages + KV Ready</span>
          </div>
          <p className="basis-full text-[10px] leading-relaxed text-[var(--text-muted)]">
            Independent open-source project — VELDWATCH is in no way affiliated with, sponsored by, or
            officially representing CJCM (cjcm.org.za); built purely as an independent tool to aid and assist
            CJCM&rsquo;s endeavours.
          </p>
        </div>
      </footer>

      <CiteViewModal
        open={citeModalOpen}
        onClose={() => setCiteModalOpen(false)}
        shareUrl={shareUrl}
        activeTab={activeTab}
        selectedProvince={selectedProvince}
        activeLayers={activeLayers}
        telemetryProvenance={displayedProvenance}
        simMode={simMode}
        simParams={simParams}
      />
    </div>
  );
};

export default App;
