import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileCode,
  FileSpreadsheet,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { PROVINCE_LIST } from '../data/provincesBaseline';
import { SA_PROVINCES_GEOJSON } from '../data/saProvincesGeoJson';
import type {
  ByodDataset,
  DataProvenance,
  ProvinceCode,
  ProvinceLiveTelemetry,
} from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';

interface DataLabPanelProps {
  provincesTelemetry: Record<ProvinceCode, ProvinceLiveTelemetry>;
  telemetryProvenance: DataProvenance;
  byodDatasets: ByodDataset[];
  onAddByodDataset: (ds: ByodDataset) => void;
  onToggleByodVisibility: (id: string) => void;
  onChangeByodMetric: (id: string, col: string) => void;
  onRemoveByodDataset: (id: string) => void;
}

type ExportScope = 'provincial-telemetry' | 'provincial-baselines' | 'sa-geojson';
type ExportFormat = 'csv' | 'json' | 'geojson';

function parseCsvText(raw: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitCsvLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const cols = splitCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = cols[i] ?? '';
    });
    return obj;
  });

  return { headers, rows };
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const DataLabPanel: React.FC<DataLabPanelProps> = ({
  provincesTelemetry,
  telemetryProvenance,
  byodDatasets,
  onAddByodDataset,
  onToggleByodVisibility,
  onChangeByodMetric,
  onRemoveByodDataset,
}) => {
  const [exportScope, setExportScope] = useState<ExportScope>('provincial-telemetry');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv');
  const [includeProvenanceBundle, setIncludeProvenanceBundle] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const bibtexText = useMemo(() => {
    const year = new Date().getUTCFullYear();
    const dateStamp = telemetryProvenance.verifiedAtSast ?? 'Unverified / Offline';
    return `@misc{veldwatch_sa_${year},
  title = {{VELDWATCH}: South African Environmental \\& Crisis Observatory Dataset Export},
  author = {{VELDWATCH Observatory Contributors} and {Centre for Justice, Climate \\& Mitigation (CJCM) Aligned Research}},
  year = {${year}},
  note = {Telemetry status: ${telemetryProvenance.status.toUpperCase()}; Last verified: ${dateStamp}; Source: ${telemetryProvenance.sourceName}},
  url = {${telemetryProvenance.sourceUrl}},
  howpublished = {https://cjcm.org.za}
}`;
  }, [telemetryProvenance]);

  const readmeProvenanceText = useMemo(() => {
    return [
      'VELDWATCH: SOUTH AFRICAN ENVIRONMENTAL & CRISIS OBSERVATORY',
      'PROVENANCE & ANTI-FABRICATION METADATA HEADER',
      '=================================================================',
      `Export Scope       : ${exportScope}`,
      `Telemetry Status   : ${telemetryProvenance.status.toUpperCase()}`,
      `Verified At (SAST) : ${telemetryProvenance.verifiedAtSast ?? 'N/A (Awaiting Initial Verified Telemetry)'}`,
      `Verified At (UTC)  : ${telemetryProvenance.verifiedAtUtc ?? 'N/A'}`,
      `Primary Upstream   : ${telemetryProvenance.sourceName} (${telemetryProvenance.sourceUrl})`,
      `Baseline Sources   : StatsSA Census 2022 (P0301.4), StatsSA GDP (P0441), SAWS Normals`,
      `Institutional Align: CJCM (https://cjcm.org.za)`,
      'Policy             : Zero fabricated telemetry. Missing upstream readings remain null.',
      '=================================================================',
    ].join('\n');
  }, [exportScope, telemetryProvenance]);

  const handleExport = () => {
    const rows = PROVINCE_LIST.map((base) => {
      const tel = provincesTelemetry[base.code];
      return {
        province_code: base.code,
        province_name: base.name,
        capital: base.capital,
        station_id: base.referenceStationId,
        lat: base.stationCoords[1],
        lng: base.stationCoords[0],
        temperature_c: tel?.temperatureC ?? null,
        apparent_temp_c: tel?.apparentTemperatureC ?? null,
        precip_24h_mm: tel?.precipitationMm24h ?? null,
        cloud_cover_pct: tel?.cloudCoverPct ?? null,
        river_discharge_m3s: tel?.riverDischargeM3s ?? null,
        population_2022_census: base.population2022Census,
        gdp_share_pct: base.gdpSharePercent,
        gdp_exposure_zar_billions: base.economicExposureZarBillions,
        mean_annual_rainfall_mm: base.meanAnnualRainfallMm,
        telemetry_status: telemetryProvenance.status,
        verified_at_sast: telemetryProvenance.verifiedAtSast ?? 'Awaiting',
      };
    });

    if (exportScope === 'sa-geojson' || exportFormat === 'geojson') {
      const enrichedGeoJson = {
        type: 'FeatureCollection',
        metadata: {
          provenance: telemetryProvenance,
          citationBibtex: bibtexText,
        },
        features: SA_PROVINCES_GEOJSON.features.map((feat) => {
          const row = rows.find((r) => r.province_code === feat.properties.code);
          return {
            ...feat,
            properties: {
              ...feat.properties,
              ...row,
            },
          };
        }),
      };
      downloadBlob(
        JSON.stringify(enrichedGeoJson, null, 2),
        `veldwatch-${exportScope}.geojson`,
        'application/geo+json;charset=utf-8'
      );
    } else if (exportFormat === 'json') {
      const payload = {
        provenance: telemetryProvenance,
        readme: readmeProvenanceText,
        citationBibtex: bibtexText,
        records:
          exportScope === 'provincial-baselines'
            ? PROVINCE_LIST
            : rows,
      };
      downloadBlob(
        JSON.stringify(payload, null, 2),
        `veldwatch-${exportScope}.json`,
        'application/json;charset=utf-8'
      );
    } else {
      const targetRows: Array<Record<string, string | number | null>> =
        exportScope === 'provincial-baselines'
          ? PROVINCE_LIST.map((p) => ({
              code: p.code,
              name: p.name,
              capital: p.capital,
              area_km2: p.areaKm2,
              population_2022: p.population2022Census,
              gdp_share_pct: p.gdpSharePercent,
              gdp_exposure_zar_b: p.economicExposureZarBillions,
              mean_annual_rainfall_mm: p.meanAnnualRainfallMm,
              mean_annual_temp_c: p.meanAnnualTempC,
              drought_classification: p.baselineDroughtClassification,
            }))
          : rows;

      const headers = Object.keys(targetRows[0]);
      const commentHeader = readmeProvenanceText
        .split('\n')
        .map((l) => `# ${l}`)
        .join('\n');

      const csvBody = [
        commentHeader,
        headers.join(','),
        ...targetRows.map((r) =>
          headers
            .map((h) => {
              const v = r[h];
              if (v === null || v === undefined) return '';
              const s = String(v);
              return s.includes(',') ? `"${s.replace(/"/g, '""')}"` : s;
            })
            .join(',')
        ),
      ].join('\n');

      downloadBlob(csvBody, `veldwatch-${exportScope}.csv`, 'text/csv;charset=utf-8');
    }

    if (includeProvenanceBundle) {
      downloadBlob(bibtexText, 'CITATION.bib', 'application/x-bibtex;charset=utf-8');
      downloadBlob(readmeProvenanceText, 'README_PROVENANCE.txt', 'text/plain;charset=utf-8');
    }
  };

  const processFile = async (file: File) => {
    setUploadStatus(null);
    const ext = file.name.toLowerCase().endsWith('.geojson') || file.name.toLowerCase().endsWith('.json')
      ? 'geojson'
      : file.name.toLowerCase().endsWith('.csv')
      ? 'csv'
      : null;

    if (!ext) {
      setUploadStatus({
        type: 'error',
        message: 'Unsupported file extension. Please upload a valid .csv or .geojson file.',
      });
      return;
    }

    try {
      const text = await file.text();
      if (ext === 'csv') {
        const { headers, rows } = parseCsvText(text);
        const lowerHeaders = headers.map((h) => h.toLowerCase());
        const latKey =
          headers[lowerHeaders.findIndex((h) => h === 'lat' || h === 'latitude' || h === 'y')];
        const lngKey =
          headers[
            lowerHeaders.findIndex(
              (h) => h === 'lng' || h === 'lon' || h === 'longitude' || h === 'x'
            )
          ];

        if (!latKey || !lngKey) {
          throw new Error(
            'Schema validation failed: CSV must contain coordinate columns named lat/latitude and lng/lon/longitude.'
          );
        }

        const labelKey =
          headers[
            lowerHeaders.findIndex((h) =>
              ['name', 'station', 'site', 'label', 'id', 'municipality'].includes(h)
            )
          ] ?? headers[0];

        const numericCols = headers.filter((h) => {
          if (h === latKey || h === lngKey) return false;
          return rows.some((r) => r[h] !== '' && !Number.isNaN(Number(r[h])));
        });

        const features = rows
          .map((r, idx) => {
            const latRaw = r[latKey];
            const lngRaw = r[lngKey];
            if (String(latRaw ?? '').trim() === '' || String(lngRaw ?? '').trim() === '') {
              return null;
            }
            const lat = Number(latRaw);
            const lng = Number(lngRaw);
            if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
              return null;
            }
            const props: Record<string, string | number | null> = {};
            for (const h of headers) {
              const num = Number(r[h]);
              props[h] = r[h] !== '' && !Number.isNaN(num) ? num : r[h] || null;
            }
            return {
              id: `row-${idx}`,
              label: r[labelKey] || `Site ${idx + 1}`,
              lng,
              lat,
              properties: props,
            };
          })
          .filter((f): f is NonNullable<typeof f> => f !== null);

        if (features.length === 0) {
          throw new Error('No valid WGS84 coordinate rows found in CSV.');
        }

        const ds: ByodDataset = {
          id: `byod-${Date.now()}`,
          fileName: file.name,
          format: 'csv',
          uploadedAtIso: new Date().toISOString(),
          rowCount: features.length,
          numericColumns: numericCols,
          selectedMetricColumn: numericCols[0] ?? null,
          features,
          visibleOnMap: true,
        };

        onAddByodDataset(ds);
        setUploadStatus({
          type: 'success',
          message: `Validated ${features.length} geospatial records from ${file.name}. Plotted onto Observatory Map & Visual Analytics.`,
        });
      } else {
        const parsed = JSON.parse(text) as {
          type?: string;
          features?: Array<{
            properties?: Record<string, unknown>;
            geometry?: { type?: string; coordinates?: unknown };
          }>;
        };

        if (parsed.type !== 'FeatureCollection' || !Array.isArray(parsed.features)) {
          throw new Error('GeoJSON must be a valid FeatureCollection.');
        }

        const allNumericKeys = new Set<string>();
        const features = parsed.features
          .map((feat, idx) => {
            const geom = feat.geometry;
            if (!geom) return null;
            const toValidPair = (a: unknown, b: unknown): [number, number] | null => {
              if (a === null || a === undefined || a === '' || b === null || b === undefined || b === '') {
                return null;
              }
              const lng = Number(a);
              const lat = Number(b);
              return Number.isFinite(lng) &&
                Number.isFinite(lat) &&
                lng >= -180 &&
                lng <= 180 &&
                lat >= -90 &&
                lat <= 90
                ? [lng, lat]
                : null;
            };
            let coords: [number, number] | null = null;
            if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
              coords = toValidPair(geom.coordinates[0], geom.coordinates[1]);
            } else if (
              geom.type === 'Polygon' &&
              Array.isArray(geom.coordinates) &&
              Array.isArray(geom.coordinates[0]) &&
              Array.isArray(geom.coordinates[0][0])
            ) {
              const firstPt = geom.coordinates[0][0] as number[];
              coords = toValidPair(firstPt[0], firstPt[1]);
            }
            if (!coords) return null;

            const props: Record<string, string | number | null> = {};
            for (const [k, v] of Object.entries(feat.properties ?? {})) {
              if (typeof v === 'number') {
                props[k] = v;
                allNumericKeys.add(k);
              } else if (typeof v === 'string') {
                props[k] = v;
              } else {
                props[k] = v !== null && v !== undefined ? String(v) : null;
              }
            }

            const label =
              String(props.name ?? props.site ?? props.station ?? props.id ?? `Feature ${idx + 1}`);

            return {
              id: `geo-${idx}`,
              label,
              lng: coords[0],
              lat: coords[1],
              properties: props,
            };
          })
          .filter((f): f is NonNullable<typeof f> => f !== null);

        if (features.length === 0) {
          throw new Error('GeoJSON FeatureCollection contained zero valid Point/Polygon coordinates.');
        }

        const numericCols = Array.from(allNumericKeys);
        const ds: ByodDataset = {
          id: `byod-${Date.now()}`,
          fileName: file.name,
          format: 'geojson',
          uploadedAtIso: new Date().toISOString(),
          rowCount: features.length,
          numericColumns: numericCols,
          selectedMetricColumn: numericCols[0] ?? null,
          features,
          visibleOnMap: true,
        };

        onAddByodDataset(ds);
        setUploadStatus({
          type: 'success',
          message: `Validated ${features.length} GeoJSON features from ${file.name}. Overlay active on Observatory Map.`,
        });
      }
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to parse uploaded dataset.',
      });
    }
  };

  const handleLoadSchemaExample = () => {
    const csvSample = [
      'site,lat,lng,borehole_depth_m,ec_ms_m',
      'Umgeni Weir Sample,-29.78,30.92,14.2,48.5',
      'Midmar Catchment Point,-29.49,30.19,9.8,31.2',
      'Hazelmere Basin Gauge,-29.59,31.04,18.6,64.0',
      'Mooi River Station,-29.21,30.00,11.4,27.8',
    ].join('\n');
    const file = new File([csvSample], 'sample_byod_schema_template.csv', {
      type: 'text/csv',
    });
    void processFile(file);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3.5">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
            Researcher Data Lab · Import, Export & Citation Engine
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Export verified telemetry with bundled BibTeX citations, or overlay private CSV/GeoJSON field datasets client-side.
          </p>
        </div>
        <ProvenanceBadge provenance={telemetryProvenance} compact />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Export & Citation Bundler */}
        <section className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Download className="h-4 w-4 text-emerald-700 dark:text-sky-400" />
              Structured Dataset & Citation Exporter
            </h3>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              Auto-bundles CITATION.bib
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="dataset-scope"
                className="block font-mono text-[11px] font-medium text-[var(--text-secondary)]"
              >
                Dataset Scope
              </label>
              <select
                id="dataset-scope"
                name="dataset-scope"
                value={exportScope}
                onChange={(e) => setExportScope(e.target.value as ExportScope)}
                className="mt-1 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
              >
                <option value="provincial-telemetry">Provincial Live/Cached Telemetry</option>
                <option value="provincial-baselines">Provincial Baselines (StatsSA/SAWS)</option>
                <option value="sa-geojson">All 9 Provinces GeoJSON + Telemetry</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="output-format"
                className="block font-mono text-[11px] font-medium text-[var(--text-secondary)]"
              >
                Output Format
              </label>
              <select
                id="output-format"
                name="output-format"
                value={exportScope === 'sa-geojson' ? 'geojson' : exportFormat}
                onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
                disabled={exportScope === 'sa-geojson'}
                className="mt-1 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] disabled:opacity-60"
              >
                <option value="csv">CSV (with Provenance Header)</option>
                <option value="json">JSON (Structured + Metadata)</option>
                <option value="geojson">GeoJSON (FeatureCollection)</option>
              </select>
            </div>
          </div>

          <label
            htmlFor="include-citation-bundle"
            className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"
          >
            <input
              id="include-citation-bundle"
              name="include-citation-bundle"
              type="checkbox"
              checked={includeProvenanceBundle}
              onChange={(e) => setIncludeProvenanceBundle(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-700 dark:accent-sky-400"
            />
            Also download standalone <code>CITATION.bib</code> &amp;{' '}
            <code>README_PROVENANCE.txt</code>
          </label>

          <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
            <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
              <FileCode className="h-3 w-3" />
              CITATION.bib Preview
            </div>
            <pre className="overflow-x-auto font-mono text-[10px] leading-relaxed text-[var(--text-secondary)]">
              {bibtexText}
            </pre>
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-800 px-4 py-2 font-mono text-xs font-semibold text-white transition hover:bg-emerald-900 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export {exportScope === 'sa-geojson' ? 'GEOJSON' : exportFormat.toUpperCase()} + Provenance Metadata
          </button>
        </section>

        {/* Right: BYOD Drag-and-Drop Parser */}
        <section className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <UploadCloud className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Bring Your Own Data (BYOD) Private Overlay
            </h3>
            <button
              type="button"
              onClick={handleLoadSchemaExample}
              className="font-mono text-[10px] text-emerald-700 underline-offset-2 hover:underline dark:text-sky-400"
            >
              Test Schema Template CSV
            </button>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void processFile(file);
            }}
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition ${
              isDragging
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]'
            }`}
          >
            <UploadCloud className="h-7 w-7 text-[var(--text-muted)]" />
            <p className="mt-2 text-xs font-medium text-[var(--text-primary)]">
              Drag &amp; drop a <code>.csv</code> or <code>.geojson</code> file here
            </p>
            <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
              CSV requires <code>lat</code> / <code>latitude</code> and <code>lng</code> /{' '}
              <code>longitude</code> columns. Processed 100% locally in browser memory.
            </p>
            <label
              htmlFor="byod-file-upload"
              className="mt-3 cursor-pointer rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]"
            >
              Select Local File
              <input
                id="byod-file-upload"
                name="byod-file-upload"
                type="file"
                accept=".csv,.geojson,.json"
                aria-label="Upload BYOD dataset file (.csv or .geojson)"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void processFile(file);
                }}
              />
            </label>
          </div>

          {uploadStatus && (
            <div
              className={`flex items-start gap-2 rounded-md border p-2.5 text-xs ${
                uploadStatus.type === 'success'
                  ? 'border-emerald-600/30 bg-emerald-600/10 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-600/30 bg-rose-600/10 text-rose-900 dark:text-rose-200'
              }`}
            >
              {uploadStatus.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{uploadStatus.message}</span>
            </div>
          )}

          {/* Active Private Overlays List */}
          <div className="space-y-2">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Active Private Overlays ({byodDatasets.length})
            </div>

            {byodDatasets.length === 0 ? (
              <p className="rounded border border-[var(--border-hairline)] px-3 py-3 text-xs text-[var(--text-muted)]">
                No researcher datasets uploaded yet. Uploaded points render on the Observatory Map and merge into Visual Analytics without altering baseline telemetry.
              </p>
            ) : (
              byodDatasets.map((ds) => (
                <div
                  key={ds.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {ds.fileName}
                      </span>
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-800 dark:text-amber-300">
                        {ds.rowCount} pts
                      </span>
                    </div>
                    {ds.numericColumns.length > 0 && (
                      <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                        <label htmlFor={`byod-chart-metric-${ds.id}`}>Chart Metric:</label>
                        <select
                          id={`byod-chart-metric-${ds.id}`}
                          name="byod-chart-metric"
                          aria-label={`Chart metric column for ${ds.fileName}`}
                          value={ds.selectedMetricColumn ?? ''}
                          onChange={(e) => onChangeByodMetric(ds.id, e.target.value)}
                          className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)]"
                        >
                          {ds.numericColumns.map((col) => (
                            <option key={col} value={col}>
                              {col}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleByodVisibility(ds.id)}
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 py-1 font-mono text-[10px] text-[var(--text-secondary)]"
                    >
                      {ds.visibleOnMap ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {ds.visibleOnMap ? 'Mapped' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveByodDataset(ds.id)}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] p-1 text-rose-600 hover:bg-rose-500/10"
                      aria-label={`Remove ${ds.fileName}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
