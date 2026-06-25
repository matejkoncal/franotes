// chrome.storage.sync quotas:
//   8 KB per item, 100 KB total, 512 items.
// We key one item per canonical URL: `n:<canonical-url>`.

const KEY_PREFIX = 'n:';
export const QUOTA_BYTES_PER_ITEM = 8192;

export interface Clipping {
  readonly id: string;
  readonly text: string;
  readonly href: string;
  readonly createdAt: number;
}

export interface Note {
  readonly url: string;
  readonly body: string;
  readonly clippings: readonly Clipping[];
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface NoteChange {
  readonly url: string;
  readonly before: Note | null;
  readonly after: Note | null;
}

// ---------- low-level helpers ----------------------------------------------

const keyFor = (canonicalUrl: string): string => `${KEY_PREFIX}${canonicalUrl}`;

const urlFromKey = (key: string): string | null =>
  key.startsWith(KEY_PREFIX) ? key.slice(KEY_PREFIX.length) : null;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null;

const isValidClipping = (v: unknown): v is Clipping =>
  isRecord(v) &&
  typeof v.id === 'string' &&
  typeof v.text === 'string' &&
  typeof v.href === 'string' &&
  typeof v.createdAt === 'number';

function normalize(raw: unknown, fallbackUrl: string): Note {
  const r = isRecord(raw) ? raw : {};
  const now = Date.now();
  return {
    url: typeof r.url === 'string' ? r.url : fallbackUrl,
    body: typeof r.body === 'string' ? r.body : '',
    clippings: Array.isArray(r.clippings)
      ? r.clippings.filter(isValidClipping)
      : [],
    createdAt: typeof r.createdAt === 'number' ? r.createdAt : now,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : now,
  };
}

const sizeOf = (canonicalUrl: string, note: Note): number =>
  keyFor(canonicalUrl).length + JSON.stringify(note).length;

const newClippingId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

async function readNote(canonicalUrl: string): Promise<Note | null> {
  const key = keyFor(canonicalUrl);
  const result = await browser.storage.sync.get(key);
  const value = result[key];
  return value === undefined ? null : normalize(value, canonicalUrl);
}

async function writeNote(canonicalUrl: string, note: Note): Promise<void> {
  await browser.storage.sync.set({ [keyFor(canonicalUrl)]: note });
}

// ---------- public API -----------------------------------------------------

export const getNote = readNote;

export async function saveNoteBody(
  canonicalUrl: string,
  body: string,
): Promise<Note> {
  const existing = await readNote(canonicalUrl);
  const now = Date.now();
  const note: Note = {
    url: canonicalUrl,
    body,
    clippings: existing?.clippings ?? [],
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const size = sizeOf(canonicalUrl, note);
  if (size > QUOTA_BYTES_PER_ITEM) {
    throw new QuotaExceededError(size);
  }
  await writeNote(canonicalUrl, note);
  return note;
}

export async function deleteNote(canonicalUrl: string): Promise<void> {
  await browser.storage.sync.remove(keyFor(canonicalUrl));
}

export async function addClipping(
  canonicalUrl: string,
  text: string,
  href: string,
): Promise<Note> {
  const existing = await readNote(canonicalUrl);
  const now = Date.now();
  const clipping: Clipping = {
    id: newClippingId(),
    text,
    href,
    createdAt: now,
  };
  const base: Note = existing ?? {
    url: canonicalUrl,
    body: '',
    clippings: [],
    createdAt: now,
    updatedAt: now,
  };
  const note: Note = {
    ...base,
    clippings: [...base.clippings, clipping],
    updatedAt: now,
  };
  const size = sizeOf(canonicalUrl, note);
  if (size > QUOTA_BYTES_PER_ITEM) {
    throw new QuotaExceededError(size);
  }
  await writeNote(canonicalUrl, note);
  return note;
}

export async function removeClipping(
  canonicalUrl: string,
  clippingId: string,
): Promise<Note | null> {
  const existing = await readNote(canonicalUrl);
  if (!existing) return null;

  const next = existing.clippings.filter((c) => c.id !== clippingId);
  if (next.length === existing.clippings.length) return existing;

  if (existing.body.trim() === '' && next.length === 0) {
    await deleteNote(canonicalUrl);
    return null;
  }

  const note: Note = {
    ...existing,
    clippings: next,
    updatedAt: Date.now(),
  };
  await writeNote(canonicalUrl, note);
  return note;
}

export async function listNotes(): Promise<readonly Note[]> {
  const all = await browser.storage.sync.get(null);
  const notes: Note[] = [];
  for (const [key, value] of Object.entries(all)) {
    const url = urlFromKey(key);
    if (url === null) continue;
    notes.push(normalize(value, url));
  }
  notes.sort((a, b) => b.updatedAt - a.updatedAt);
  return notes;
}

export function estimateItemSize(
  canonicalUrl: string,
  body: string,
  clippings: readonly Clipping[] = [],
): number {
  const now = Date.now();
  const note: Note = {
    url: canonicalUrl,
    body,
    clippings,
    createdAt: now,
    updatedAt: now,
  };
  return sizeOf(canonicalUrl, note);
}

// ---------- change subscription -------------------------------------------

interface RawStorageChange {
  readonly oldValue?: unknown;
  readonly newValue?: unknown;
}
type RawStorageChanges = Readonly<Record<string, RawStorageChange>>;

export function subscribeToNoteChanges(
  cb: (changes: readonly NoteChange[]) => void,
): () => void {
  const handler = (changes: RawStorageChanges, area: string): void => {
    if (area !== 'sync') return;
    const noteChanges: NoteChange[] = [];
    for (const [key, change] of Object.entries(changes)) {
      const url = urlFromKey(key);
      if (url === null) continue;
      noteChanges.push({
        url,
        before:
          change.oldValue === undefined ? null : normalize(change.oldValue, url),
        after:
          change.newValue === undefined ? null : normalize(change.newValue, url),
      });
    }
    if (noteChanges.length > 0) cb(noteChanges);
  };
  browser.storage.onChanged.addListener(handler);
  return () => browser.storage.onChanged.removeListener(handler);
}

// ---------- errors ---------------------------------------------------------

export class QuotaExceededError extends Error {
  readonly size: number;
  readonly limit: number;
  constructor(size: number) {
    super(`Note too large to sync (${size}/${QUOTA_BYTES_PER_ITEM} bytes)`);
    this.name = 'QuotaExceededError';
    this.size = size;
    this.limit = QUOTA_BYTES_PER_ITEM;
  }
}
