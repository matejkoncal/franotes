// Build a Chrome "Scroll To Text Fragment" URL:
//   https://example.com/page#:~:text=<encoded-snippet>
// Spec: https://wicg.github.io/scroll-to-text-fragment/
//
// Short selections are encoded whole; longer ones use the start,end form so the
// resulting URL stays compact and the matcher remains robust.

const INLINE_THRESHOLD = 60;
const ANCHOR_CHARS = 30;

// Percent-encode a chunk for use in a `text=` directive. The fragment spec
// gives `-`, `&`, `,` special meaning so they must be escaped on top of the
// usual encodeURIComponent set.
function encodeChunk(s: string): string {
  return encodeURIComponent(s)
    .replace(/-/g, '%2D')
    .replace(/&/g, '%26')
    .replace(/,/g, '%2C');
}

function headAnchor(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const cut = text.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return lastSpace > maxLen / 2 ? cut.slice(0, lastSpace) : cut;
}

function tailAnchor(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const cut = text.slice(-maxLen);
  const firstSpace = cut.indexOf(' ');
  return firstSpace !== -1 && firstSpace < maxLen / 2
    ? cut.slice(firstSpace + 1)
    : cut;
}

function buildDirective(text: string): string {
  if (text.length <= INLINE_THRESHOLD) {
    return `text=${encodeChunk(text)}`;
  }
  const head = encodeChunk(headAnchor(text, ANCHOR_CHARS));
  const tail = encodeChunk(tailAnchor(text, ANCHOR_CHARS));
  return `text=${head},${tail}`;
}

export function buildTextFragmentUrl(
  rawUrl: string,
  selection: string,
): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return rawUrl;
  }

  const text = selection.trim().replace(/\s+/g, ' ');
  if (!text) return rawUrl;

  const directive = buildDirective(text);

  // Preserve a meaningful existing hash (e.g. SPA route) but never preserve a
  // prior fragment directive.
  const currentHash = parsed.hash;
  const preserved =
    currentHash && !currentHash.startsWith('#:~:') ? currentHash.slice(1) : '';
  parsed.hash = preserved ? `${preserved}:~:${directive}` : `:~:${directive}`;

  return parsed.toString();
}
