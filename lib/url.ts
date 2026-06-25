// Strip query params that identify the *visit* rather than the *resource*, so
// a Wolt restaurant opened from search/email/share still maps to the same note.
const TRACKING_PARAM_PATTERNS: readonly RegExp[] = [
  /^utm_/i,
  /^fbclid$/i,
  /^gclid$/i,
  /^gbraid$/i,
  /^wbraid$/i,
  /^dclid$/i,
  /^msclkid$/i,
  /^mc_(eid|cid)$/i,
  /^_ga$/i,
  /^_gl$/i,
  /^igshid$/i,
  /^yclid$/i,
  /^ref$/i,
  /^ref_(src|url)$/i,
  /^referrer$/i,
  /^source$/i,
  /^trk$/i,
  /^trk_/i,
  /^vero_(id|conv)$/i,
  /^hsa_/i,
  /^hsCtaTracking$/i,
];

const isTrackingParam = (name: string): boolean =>
  TRACKING_PARAM_PATTERNS.some((rx) => rx.test(name));

const isDefaultPort = (protocol: string, port: string): boolean =>
  (protocol === 'http:' && port === '80') ||
  (protocol === 'https:' && port === '443');

export interface Canonical {
  readonly url: string;
  readonly host: string;
  readonly path: string;
}

export function canonicalize(rawUrl: string): Canonical | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

  const cleanedQuery = new URLSearchParams();
  const kept = [...parsed.searchParams.entries()]
    .filter(([k]) => !isTrackingParam(k))
    .sort(([a], [b]) => a.localeCompare(b));
  for (const [k, v] of kept) cleanedQuery.append(k, v);

  let path = parsed.pathname || '/';
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);

  const port =
    parsed.port && !isDefaultPort(parsed.protocol, parsed.port)
      ? `:${parsed.port}`
      : '';
  const queryString = cleanedQuery.toString();
  const url = `${parsed.protocol}//${host}${port}${path}${
    queryString ? `?${queryString}` : ''
  }`;

  return { url, host, path };
}

export function prettyLabel(c: Canonical): string {
  return c.path === '/' ? c.host : `${c.host}${c.path}`;
}
