import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { BookOpen, Check, Download, FileSpreadsheet } from 'lucide-react';
import type { DataProvenance } from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';

interface ScientificChartProps {
  title: string;
  subtitle: string;
  option: echarts.EChartsOption;
  darkMode: boolean;
  height?: number;
  provenance?: DataProvenance;
  badgeKind?: 'telemetry' | 'simulation' | 'historical' | 'byod';
  badgeLabel?: string;
  csvRows?: Array<Record<string, string | number | null>>;
  csvFilename?: string;
  citationText: string;
}

export const ScientificChart: React.FC<ScientificChartProps> = ({
  title,
  subtitle,
  option,
  darkMode,
  height = 310,
  provenance,
  badgeKind = 'telemetry',
  badgeLabel,
  csvRows,
  csvFilename = 'veldwatch-chart-export.csv',
  citationText,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const [showCite, setShowCite] = useState(false);
  const [copied, setCopied] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    let instance: echarts.ECharts;
    try {
      instance = echarts.init(containerRef.current, undefined, {
        renderer: 'canvas',
      });
    } catch (err) {
      console.error('Chart init failed:', err);
      setChartError(
        'Chart could not start in this browser (canvas unavailable). The analytics panels remain usable.'
      );
      return;
    }
    chartRef.current = instance;

    const resizeObserver = new ResizeObserver(() => {
      instance.resize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      instance.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!chartRef.current) return;
    const textColor = darkMode ? '#a6b0ba' : '#4a5159';
    const borderColor = darkMode ? '#232d37' : '#e2dfd7';
    const bgTooltip = darkMode ? '#12171d' : '#ffffff';

    try {
      chartRef.current.setOption(
        {
          backgroundColor: 'transparent',
          textStyle: {
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            color: textColor,
          },
          tooltip: {
            backgroundColor: bgTooltip,
            borderColor,
            borderWidth: 1,
            textStyle: {
              color: darkMode ? '#f2efe9' : '#14171a',
              fontSize: 12,
              fontFamily: '"JetBrains Mono", monospace',
            },
          },
          ...option,
        },
        { notMerge: true }
      );
    } catch (err) {
      console.error('Chart render failed:', err);
    }
  }, [option, darkMode]);

  const handleDownloadPng = () => {
    if (!chartRef.current) return;
    const url = chartRef.current.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: darkMode ? '#12171d' : '#ffffff',
    });
    const a = document.createElement('a');
    a.href = url;
    a.download = `${csvFilename.replace(/\.csv$/i, '')}.png`;
    a.click();
  };

  const handleDownloadCsv = () => {
    if (!csvRows || csvRows.length === 0) return;
    const headers = Object.keys(csvRows[0]);
    const lines = [
      `# VELDWATCH SA Scientific Export — ${title}`,
      `# Citation: ${citationText.replace(/\n/g, ' ')}`,
      headers.join(','),
      ...csvRows.map((row) =>
        headers
          .map((h) => {
            const val = row[h];
            if (val === null || val === undefined) return '';
            const str = String(val);
            return str.includes(',') || str.includes('"')
              ? `"${str.replace(/"/g, '""')}"`
              : str;
          })
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = csvFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCite = async () => {
    try {
      await navigator.clipboard.writeText(citationText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h3>
            <ProvenanceBadge
              provenance={provenance}
              kind={badgeKind}
              labelOverride={badgeLabel}
              compact
            />
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{subtitle}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowCite((s) => !s)}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            <BookOpen className="h-3 w-3" />
            Cite
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            title="Download high-DPI PNG figure"
          >
            <Download className="h-3 w-3" />
            PNG
          </button>
          {csvRows && csvRows.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
              title="Download underlying CSV with citation header"
            >
              <FileSpreadsheet className="h-3 w-3" />
              CSV
            </button>
          )}
        </div>
      </div>

      {showCite && (
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5">
          <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {citationText}
          </pre>
          <button
            type="button"
            onClick={handleCopyCite}
            className="shrink-0 inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 py-1 font-mono text-[10px] text-[var(--text-primary)]"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600" /> : null}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}

      <div className="p-2">
        <div ref={containerRef} style={{ height: `${height}px`, width: '100%' }} />
        {chartError && (
          <p className="px-2 pb-2 font-mono text-[11px] text-amber-700 dark:text-amber-400">
            {chartError}
          </p>
        )}
      </div>
    </div>
  );
};
