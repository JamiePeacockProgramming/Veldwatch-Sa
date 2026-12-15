import React from 'react';
import {
  CheckSquare,
  ExternalLink,
  Globe2,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { VeldwatchLogo } from './VeldwatchLogo';

const BENEFICIARIES = [
  {
    role: 'Academic & University Researchers',
    detail:
      'Access provincial meteorological, GloFAS discharge, and macro-environmental series with instant BibTeX citation bundles and reproducible PNG/CSV exports.',
  },
  {
    role: 'Climate & Hydrological Scientists',
    detail:
      'Inspect catchment-level runoff equations, SPI/PDSI indices, and river-basin overlays across South Africa’s 9 provinces with zero synthetic gap-filling.',
  },
  {
    role: 'Disaster Risk Reduction (DRR) Planners',
    detail:
      'Stress-test municipal resilience against cut-off low rainfall surges and multi-year droughts in the Simulation Lab while reviewing documented historical events.',
  },
  {
    role: 'Public-Interest Policy Analysts',
    detail:
      'Cross-reference provincial GDP exposure, Census 2022 demographics, and critical corridor vulnerabilities aligned with CJCM justice and mitigation priorities.',
  },
  {
    role: 'Environmental Journalists',
    detail:
      'Verify exact SAST timestamps, primary upstream source URLs, and documented event attribution studies before publishing public climate reporting.',
  },
  {
    role: 'Civic Technologists & Field NGOs',
    detail:
      'Drag-and-drop community water-quality or borehole CSV/GeoJSON measurements privately in the browser to visualize local findings alongside national baselines.',
  },
];

const CITATION_REGISTRY = [
  {
    name: 'CJCM — Centre for Justice, Climate & Mitigation',
    scope:
      'Independent public-interest mission alignment (not an institutional affiliation — see independence notice above), climate justice & public-interest research standards',
    url: 'https://cjcm.org.za',
  },
  {
    name: 'Open-Meteo Weather & GloFAS Flood API',
    scope: 'High-resolution synoptic weather, soil moisture, cloud cover & river discharge telemetry',
    url: 'https://open-meteo.com/en/docs',
  },
  {
    name: 'NASA EONET v3 (Earth Observatory Natural Event Tracker)',
    scope: 'Near-real-time Southern African wildfire, flood, and severe storm event coordinates',
    url: 'https://eonet.gsfc.nasa.gov/api/v3/events',
  },
  {
    name: 'World Bank Open Data API (ZAF)',
    scope: 'Longitudinal national precipitation depth, arable land, renewable share & GDP records',
    url: 'https://data.worldbank.org/country/south-africa',
  },
  {
    name: 'Statistics South Africa (StatsSA Census 2022 P0301.4 & GDP P0441)',
    scope: 'Official provincial population counts and regional economic exposure baselines',
    url: 'https://www.statssa.gov.za/',
  },
  {
    name: 'World Weather Attribution & SAWS Archives',
    scope: '2022 KZN Floods and 2015–2018 Cape Town Day Zero attribution & synoptic case data',
    url: 'https://www.worldweatherattribution.org/',
  },
];

export const AboutIntegrityPanel: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Editorial Hero */}
      <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <VeldwatchLogo size={48} className="shrink-0" />
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-emerald-700 dark:text-sky-400">
                Open-Source Public-Interest Observatory
              </span>
              <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                VELDWATCH Scientific Integrity Charter
              </h2>
            </div>
          </div>
          <a
            href="https://cjcm.org.za"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--surface-base)]"
          >
            <Globe2 className="h-3.5 w-3.5 text-emerald-700 dark:text-sky-400" />
            cjcm.org.za
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <p className="mt-4 max-w-4xl font-serif text-base leading-relaxed text-[var(--text-secondary)]">
          VELDWATCH is built to uphold the scientific mission, evidentiary transparency, and public-interest accountability championed by{' '}
          <strong className="text-[var(--text-primary)]">CJCM (cjcm.org.za)</strong>. Climate and hydrological risks in South Africa disproportionately burden vulnerable communities; rigorous, open, and tamper-evident data infrastructure is a prerequisite for equitable adaptation and disaster risk reduction.
        </p>

        <div className="mt-4 max-w-4xl rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Independence notice —</strong>{' '}
            VELDWATCH is in no way affiliated with, sponsored by, or officially representing CJCM (Centre
            for Justice, Climate &amp; Mitigation, cjcm.org.za). This open-source application is built purely
            as an independent tool to aid and assist CJCM&rsquo;s endeavours. References to alignment with CJCM
            denote shared public-interest aims only — not institutional affiliation, sponsorship, endorsement,
            or representation.
          </p>
        </div>
      </section>

      {/* Zero-Fabrication Manifesto */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
          <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
          <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
            Zero-Fabrication Mandate
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            VELDWATCH never invents, interpolates, or disguises synthetic numbers as empirical measurements. When an external API hits a rate limit or network failure, the platform serves its last verified snapshot—or explicitly reports <em>Awaiting Initial Verified Telemetry</em>.
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
          <Scale className="h-5 w-5 text-sky-700 dark:text-sky-400" />
          <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
            Strict Epistemic Separation
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Every surface separates <strong>LIVE VERIFIED</strong> and{' '}
            <strong>CACHED SNAPSHOT</strong> sensor feeds from{' '}
            <strong>DOCUMENTED HISTORICAL RECORDS</strong> and{' '}
            <strong>MODELLED SIMULATION OUTPUTS</strong> via colour-coded provenance badges.
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
          <CheckSquare className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
            Quota-Respecting Persistence
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Edge Cloudflare KV caching combined with browser IndexedDB / localStorage stale-while-revalidate (45-minute cadence) ensures uninterrupted availability without exhausting free open-science API quotas.
          </p>
        </div>
      </section>

      {/* Who Benefits Most */}
      <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5">
        <div className="mb-3 flex items-center gap-2">
          <Users className="h-4 w-4 text-[var(--text-secondary)]" />
          <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
            Who Benefits Most from VELDWATCH SA
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {BENEFICIARIES.map((b) => (
            <div
              key={b.role}
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5"
            >
              <div className="text-xs font-semibold text-[var(--text-primary)]">{b.role}</div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {b.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Live Citation Registry */}
      <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5">
        <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
          Primary Open-Science Citation Registry
        </h3>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
          Every dataset, boundary, and methodology integrated into VELDWATCH traces directly to the primary repositories below.
        </p>

        <div className="mt-3 divide-y divide-[var(--border-hairline)] rounded-md border border-[var(--border-hairline)]">
          {CITATION_REGISTRY.map((c) => (
            <div
              key={c.name}
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
            >
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">{c.name}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">{c.scope}</div>
              </div>
              <a
                href={c.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700 hover:underline dark:text-sky-400"
              >
                {c.url.replace(/^https?:\/\//, '')}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
