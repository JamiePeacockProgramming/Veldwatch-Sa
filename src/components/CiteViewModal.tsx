import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, Link2, X } from 'lucide-react';
import { PROVINCE_BASELINES } from '../data/provincesBaseline';
import type {
  ActiveTab,
  CustomSimulationParams,
  DataProvenance,
  MapLayerId,
  ProvinceCode,
} from '../types';

interface CiteViewModalProps {
  open: boolean;
  onClose: () => void;
  shareUrl: string;
  activeTab: ActiveTab;
  selectedProvince: ProvinceCode | null;
  activeLayers: Record<MapLayerId, boolean>;
  telemetryProvenance: DataProvenance;
  simMode: 'historical' | 'custom';
  simParams: CustomSimulationParams;
}

export const CiteViewModal: React.FC<CiteViewModalProps> = ({
  open,
  onClose,
  shareUrl,
  activeTab,
  selectedProvince,
  activeLayers,
  telemetryProvenance,
  simMode,
  simParams,
}) => {
  const [copiedKey, setCopiedKey] = useState<'url' | 'apa' | 'bib' | null>(null);

  const layerSummary = useMemo(() => {
    const active = Object.entries(activeLayers)
      .filter(([, v]) => v)
      .map(([k]) => k);
    return active.length > 0 ? active.join(', ') : 'none';
  }, [activeLayers]);

  const provinceLabel = selectedProvince
    ? `${PROVINCE_BASELINES[selectedProvince].name} (${selectedProvince})`
    : 'National Overview (All 9 Provinces)';

  const timestampLabel = telemetryProvenance.verifiedAtSast ?? 'Awaiting Initial Telemetry';
  const year = new Date().getUTCFullYear();

  const apaCitation = useMemo(() => {
    const simSuffix =
      activeTab === 'simulation' && simMode === 'custom'
        ? ` [Scenario parameters: ΔT=${simParams.tempAnomalyC.toFixed(1)}°C, Rain48h=${simParams.rainfallSurge48hMm}mm, Sat=${simParams.catchmentSaturationPct}%, Resilience=${simParams.infrastructureResilience.toFixed(2)}]`
        : '';
    return `VELDWATCH Observatory Contributors. (${year}). VELDWATCH: South African Environmental & Crisis Observatory — ${provinceLabel} (${activeTab} view; layers: ${layerSummary})${simSuffix} [Interactive geospatial dataset; telemetry status: ${telemetryProvenance.status.toUpperCase()} at ${timestampLabel}]. Aligned with CJCM (https://cjcm.org.za). Retrieved from ${shareUrl}`;
  }, [
    year,
    provinceLabel,
    activeTab,
    layerSummary,
    simMode,
    simParams,
    telemetryProvenance.status,
    timestampLabel,
    shareUrl,
  ]);

  const bibtexCitation = useMemo(() => {
    const keySuffix = selectedProvince ? selectedProvince.toLowerCase() : 'zaf';
    return `@misc{veldwatch_${keySuffix}_${year},
  title = {{VELDWATCH}: South African Environmental \\& Crisis Observatory — ${provinceLabel}},
  author = {{VELDWATCH Observatory Contributors}},
  year = {${year}},
  note = {View: ${activeTab}; Active layers: ${layerSummary}; Telemetry: ${telemetryProvenance.status.toUpperCase()} (${timestampLabel}); Source: ${telemetryProvenance.sourceName}},
  url = {${shareUrl}},
  howpublished = {CJCM-Aligned Open Observatory (https://cjcm.org.za)}
}`;
  }, [
    selectedProvince,
    year,
    provinceLabel,
    activeTab,
    layerSummary,
    telemetryProvenance.status,
    telemetryProvenance.sourceName,
    timestampLabel,
    shareUrl,
  ]);

  if (!open) return null;

  const copyText = async (key: 'url' | 'apa' | 'bib', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cite Reproducible View"
    >
      <div className="w-full max-w-2xl rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-700 dark:text-sky-400" />
            <h2 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
              Cite &amp; Share Reproducible View
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[var(--border-hairline)] p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            aria-label="Close citation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Deep-link URL */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[var(--text-secondary)]">
                <Link2 className="h-3.5 w-3.5" />
                Deep-Link State URL
              </span>
              <button
                type="button"
                onClick={() => void copyText('url', shareUrl)}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-primary)]"
              >
                {copiedKey === 'url' ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedKey === 'url' ? 'Copied URL' : 'Copy URL'}
              </button>
            </div>
            <div className="break-all rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
              {shareUrl}
            </div>
          </div>

          {/* APA 7th Citation */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase text-[var(--text-secondary)]">
                APA 7th Edition Citation
              </span>
              <button
                type="button"
                onClick={() => void copyText('apa', apaCitation)}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-primary)]"
              >
                {copiedKey === 'apa' ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedKey === 'apa' ? 'Copied APA' : 'Copy APA'}
              </button>
            </div>
            <p className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {apaCitation}
            </p>
          </div>

          {/* BibTeX */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase text-[var(--text-secondary)]">
                BibTeX Record
              </span>
              <button
                type="button"
                onClick={() => void copyText('bib', bibtexCitation)}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-primary)]"
              >
                {copiedKey === 'bib' ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedKey === 'bib' ? 'Copied BibTeX' : 'Copy BibTeX'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {bibtexCitation}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
