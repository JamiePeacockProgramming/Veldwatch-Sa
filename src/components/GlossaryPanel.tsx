import React, { useMemo, useState } from 'react';
import { BookMarked, ExternalLink, Languages, Search } from 'lucide-react';
import { GLOSSARY_ENTRIES } from '../data/glossaryData';
import type { GlossaryEntry, GlossaryLanguageCode } from '../types';
import { KatexFormula } from './KatexFormula';

const CATEGORIES: Array<'All' | GlossaryEntry['category']> = [
  'All',
  'Hydrology',
  'Climatology',
  'Remote Sensing',
  'Socio-Economic Risk',
  'Statistical Methods',
];

const LANGUAGES: Array<{ code: GlossaryLanguageCode; label: string }> = [
  { code: 'en', label: 'Plain English' },
  { code: 'zu', label: 'isiZulu' },
  { code: 'xh', label: 'isiXhosa' },
  { code: 'af', label: 'Afrikaans' },
  { code: 'st', label: 'Sesotho' },
];

export const GlossaryPanel: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | GlossaryEntry['category']>('All');
  const [communityLang, setCommunityLang] = useState<GlossaryLanguageCode>('en');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      const catMatch = category === 'All' || entry.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.southAfricanContext.toLowerCase().includes(q) ||
        Object.values(entry.plainLanguageSummaries).some((s) =>
          s.toLowerCase().includes(q)
        ) ||
        (entry.symbol?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, category]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3.5">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
            Scientific Equations &amp; Multilingual Reference Glossary
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Peer-reviewed KaTeX formulations paired with plain-language South African community summaries.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            id="glossary-search"
            name="glossary-search"
            type="text"
            aria-label="Search glossary formulas, symbols, or terms"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search formula, symbol, or term..."
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* Category & Multilingual Accessibility Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition ${
                category === cat
                  ? 'border-emerald-700 bg-emerald-700/10 font-semibold text-emerald-900 dark:border-sky-400 dark:bg-sky-400/15 dark:text-sky-200'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1">
          <Languages className="h-3.5 w-3.5 text-emerald-700 dark:text-sky-400" />
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            Community Summary:
          </span>
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setCommunityLang(lang.code)}
              className={`rounded px-2 py-0.5 font-mono text-[10px] transition ${
                communityLang === lang.code
                  ? 'bg-emerald-800 font-semibold text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      {/* Glossary Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((entry) => {
          const activeLangObj = LANGUAGES.find((l) => l.code === communityLang)!;
          return (
            <article
              key={entry.id}
              className="flex flex-col justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {entry.category}
                    </span>
                    <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
                      {entry.term}
                    </h3>
                  </div>
                  {entry.symbol && (
                    <span className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                      {entry.symbol}
                    </span>
                  )}
                </div>

                {entry.latexEquation && (
                  <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2">
                    <KatexFormula latex={entry.latexEquation} />
                  </div>
                )}

                {/* Plain-Language Multilingual Community Summary */}
                <div className="rounded-md border border-emerald-700/25 bg-emerald-600/5 px-3 py-2 dark:border-sky-400/25 dark:bg-sky-400/5">
                  <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-sky-300">
                    <span>Community Plain-Language Summary</span>
                    <span>{activeLangObj.label}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                    {entry.plainLanguageSummaries[communityLang]}
                  </p>
                </div>

                {entry.variables && entry.variables.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead className="border-b border-[var(--border-hairline)] text-[10px] text-[var(--text-muted)]">
                        <tr>
                          <th className="py-1 pr-2">Symbol</th>
                          <th className="py-1 pr-2">Definition</th>
                          <th className="py-1">Unit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {entry.variables.map((v) => (
                          <tr key={v.symbol}>
                            <td className="py-1 pr-2 font-semibold text-[var(--text-primary)]">
                              <KatexFormula latex={v.symbol} displayMode={false} />
                            </td>
                            <td className="py-1 pr-2 font-sans text-[11px] text-[var(--text-secondary)]">
                              {v.definition}
                            </td>
                            <td className="py-1 text-[var(--text-muted)]">{v.unit}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {entry.definition}
                </p>

                <div className="rounded border-l-2 border-emerald-700 bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)] dark:border-sky-400">
                  <strong className="text-[var(--text-primary)]">South African Context: </strong>
                  {entry.southAfricanContext}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
                <div className="flex items-start gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <BookMarked className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{entry.citation}</span>
                </div>
                <a
                  href={entry.citationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 inline-flex items-center gap-1 font-mono text-[10px] text-emerald-700 hover:underline dark:text-sky-400"
                >
                  Ref <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-lg border border-dashed border-[var(--border-hairline)] p-8 text-center text-xs text-[var(--text-muted)]">
          No equations or terms matched "{query}". Try searching "SPI", "Runoff", "NDVI", or "Clausius".
        </div>
      )}
    </div>
  );
};
