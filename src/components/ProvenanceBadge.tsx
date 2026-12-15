import React from 'react';
import { ExternalLink } from 'lucide-react';
import type { DataProvenance } from '../types';

interface ProvenanceBadgeProps {
  provenance?: DataProvenance;
  kind?: 'telemetry' | 'simulation' | 'historical' | 'byod';
  compact?: boolean;
  labelOverride?: string;
}

export const ProvenanceBadge: React.FC<ProvenanceBadgeProps> = ({
  provenance,
  kind = 'telemetry',
  compact = false,
  labelOverride,
}) => {
  if (kind === 'simulation') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded border border-violet-500/35 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-violet-800 dark:border-violet-400/35 dark:bg-violet-400/10 dark:text-violet-300"
        title="Algorithmic scenario output — not an empirical sensor measurement"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-violet-600 dark:bg-violet-400" />
        {labelOverride || 'MODELLED SIMULATION OUTPUT'}
      </span>
    );
  }

  if (kind === 'historical') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded border border-sky-600/30 bg-sky-600/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-sky-900 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-300"
        title="Peer-reviewed / archival historical event dataset"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-sky-600 dark:bg-sky-400" />
        {labelOverride || 'DOCUMENTED HISTORICAL RECORD'}
      </span>
    );
  }

  if (kind === 'byod') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded border border-amber-600/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
        {labelOverride || 'RESEARCHER UPLOADED LAYER'}
      </span>
    );
  }

  if (!provenance) return null;

  if (provenance.status === 'live') {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <span
          className="inline-flex items-center gap-1.5 rounded border border-emerald-700/30 bg-emerald-600/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-400/10 dark:text-emerald-300"
          title={`Verified from ${provenance.sourceName} at ${provenance.verifiedAtSast ?? ''} (${provenance.verifiedAtUtc ?? ''})`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          LIVE VERIFIED
          {provenance.verifiedAtSast && (
            <span className="opacity-80">
              · {compact ? `${provenance.verifiedAtSast.slice(5, 16)} SAST` : provenance.verifiedAtSast}
            </span>
          )}
        </span>
        {!compact && (
          <a
            href={provenance.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
          >
            {provenance.sourceName}
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        )}
      </div>
    );
  }

  if (provenance.status === 'cached') {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <span
          className="inline-flex items-center gap-1.5 rounded border border-amber-700/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-300"
          title={
            provenance.cacheReason ||
            `Last verified recording: ${provenance.verifiedAtSast ?? 'Unknown'} — Serving persisted telemetry to preserve API rate limits`
          }
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
          CACHED SNAPSHOT
          {compact && provenance.verifiedAtSast && (
            <span className="normal-case opacity-90">
              · Last verified {provenance.verifiedAtSast.slice(5, 16)} SAST
            </span>
          )}
          {!compact && provenance.verifiedAtSast && (
            <span className="normal-case opacity-90">
              · Last verified recording: {provenance.verifiedAtSast} — Serving persisted telemetry to preserve API rate limits
            </span>
          )}
        </span>
        {!compact && (
          <a
            href={provenance.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
          >
            Source
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className="inline-flex items-center gap-1.5 rounded border border-stone-500/35 bg-stone-500/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-stone-700 dark:border-slate-500/40 dark:bg-slate-500/10 dark:text-slate-300"
        title={provenance.cacheReason || 'Awaiting Initial Verified Telemetry'}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-stone-500 dark:bg-slate-400" />
        Awaiting Initial Verified Telemetry
      </span>
      <a
        href={provenance.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
      >
        {provenance.sourceName}
        <ExternalLink className="h-2.5 w-2.5" />
      </a>
    </div>
  );
};
