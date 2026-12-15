export interface EdgeEnv {
  VELDWATCH_KV?: KVNamespace;
  DEFAULT_CACHE_TTL_SECONDS?: string;
  NASA_FIRMS_MAP_KEY?: string;
  SAWS_API_TOKEN?: string;
}

export interface KvEnvelope<T> {
  payload: T;
  verifiedAtUtc: string;
  verifiedAtSast: string;
  fetchedEpochMs: number;
  sourceName: string;
  sourceUrl: string;
}

export function pointFeatureCollection<T>(
  points: Array<{ id: string; coordinates: [number, number]; properties: T }>
) {
  return {
    type: 'FeatureCollection' as const,
    features: points.map(({ id, coordinates, properties }) => ({
      type: 'Feature' as const,
      id,
      properties,
      geometry: {
        type: 'Point' as const,
        coordinates,
      },
    })),
  };
}

export function formatSastTimestamp(date: Date): string {
  // South Africa Standard Time is fixed UTC+2 year-round (no DST)
  const sastMs = date.getTime() + 2 * 60 * 60 * 1000;
  const d = new Date(sastMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(
    d.getUTCHours()
  )}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} SAST`;
}

export function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=300, stale-while-revalidate=2700',
      'access-control-allow-origin': '*',
      ...extraHeaders,
    },
  });
}

export async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        accept: 'application/json',
        'user-agent': 'VELDWATCH-SA-Observatory/1.0 (https://cjcm.org.za)',
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Upstream request timed out after ${timeoutMs}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function describeUpstreamError(err: unknown): string {
  const message = err instanceof Error ? err.message : 'Upstream timeout or quota limit';
  if (/timed out/i.test(message)) return `upstream timeout (${message})`;
  if (/429/.test(message)) return `upstream rate-limited (HTTP 429)`;
  return message;
}

function isUsableEnvelope<T>(value: KvEnvelope<T> | null): value is KvEnvelope<T> {
  return (
    value !== null &&
    typeof value === 'object' &&
    'payload' in value &&
    value.payload !== null &&
    value.payload !== undefined &&
    Number.isFinite(value.fetchedEpochMs) &&
    typeof value.verifiedAtSast === 'string' &&
    value.verifiedAtSast.length > 0
  );
}

export async function runEdgeSWR<T>(
  env: EdgeEnv,
  kvKey: string,
  sourceName: string,
  sourceUrl: string,
  fetcher: () => Promise<T>,
  forceRefresh = false
): Promise<{
  status: 'live' | 'cached' | 'awaiting';
  data: T | null;
  verifiedAtUtc: string | null;
  verifiedAtSast: string | null;
  sourceName: string;
  sourceUrl: string;
  cacheReason?: string;
}> {
  const ttlSecondsRaw = Number(env.DEFAULT_CACHE_TTL_SECONDS || '2700');
  const ttlSeconds =
    Number.isFinite(ttlSecondsRaw) && ttlSecondsRaw > 0 ? ttlSecondsRaw : 2700;
  const ttlMs = ttlSeconds * 1000;

  let existing: KvEnvelope<T> | null = null;
  if (env.VELDWATCH_KV) {
    try {
      const stored = await env.VELDWATCH_KV.get<KvEnvelope<T>>(kvKey, 'json');
      existing = isUsableEnvelope(stored) ? stored : null;
    } catch {
      existing = null;
    }
  }

  const now = Date.now();
  if (!forceRefresh && existing && now - existing.fetchedEpochMs < ttlMs) {
    return {
      status: 'cached',
      data: existing.payload,
      verifiedAtUtc: existing.verifiedAtUtc,
      verifiedAtSast: existing.verifiedAtSast,
      sourceName: existing.sourceName,
      sourceUrl: existing.sourceUrl,
      cacheReason: `Last verified recording: ${existing.verifiedAtSast} — Serving persisted edge telemetry to preserve API rate limits.`,
    };
  }

  try {
    const freshPayload = await fetcher();
    const nowDate = new Date();
    const envelope: KvEnvelope<T> = {
      payload: freshPayload,
      verifiedAtUtc: nowDate.toISOString(),
      verifiedAtSast: formatSastTimestamp(nowDate),
      fetchedEpochMs: now,
      sourceName,
      sourceUrl,
    };

    let cacheReason: string | undefined;
    if (env.VELDWATCH_KV) {
      try {
        // Persist for 30 days as Last-Known-Good snapshot
        await env.VELDWATCH_KV.put(kvKey, JSON.stringify(envelope), {
          expirationTtl: 60 * 60 * 24 * 30,
        });
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'Unknown KV write failure';
        cacheReason = `Fresh upstream data retrieved, but edge cache persistence failed (${detail}).`;
      }
    }

    return {
      status: 'live',
      data: freshPayload,
      verifiedAtUtc: envelope.verifiedAtUtc,
      verifiedAtSast: envelope.verifiedAtSast,
      sourceName,
      sourceUrl,
      cacheReason,
    };
  } catch (err) {
    const reasonDetail = describeUpstreamError(err);
    if (existing) {
      return {
        status: 'cached',
        data: existing.payload,
        verifiedAtUtc: existing.verifiedAtUtc,
        verifiedAtSast: existing.verifiedAtSast,
        sourceName: existing.sourceName,
        sourceUrl: existing.sourceUrl,
        cacheReason: `Last verified recording: ${existing.verifiedAtSast} — Serving persisted edge snapshot after upstream fallback (${reasonDetail}).`,
      };
    }

    return {
      status: 'awaiting',
      data: null,
      verifiedAtUtc: null,
      verifiedAtSast: null,
      sourceName,
      sourceUrl,
      cacheReason: 'Awaiting Initial Verified Telemetry — upstream unavailable and no prior snapshot cached.',
    };
  }
}
