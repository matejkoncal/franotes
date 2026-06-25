import { useCallback, useEffect, useState } from 'react';
import {
  type Clipping,
  type Note,
  QUOTA_BYTES_PER_ITEM,
  QuotaExceededError,
  deleteNote,
  estimateItemSize,
  getNote,
  removeClipping as removeClippingStorage,
  saveNoteBody,
  subscribeToNoteChanges,
} from '@/lib/storage';
import { useDebouncedCallback } from './useDebouncedCallback';

export type SaveState =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; at: number }
  | { kind: 'error'; message: string };

const AUTOSAVE_DELAY_MS = 500;

export interface CurrentNote {
  readonly loaded: boolean;
  readonly body: string;
  readonly clippings: readonly Clipping[];
  readonly saveState: SaveState;
  readonly itemSize: number;
  setBody(next: string): void;
  clearBody(): void;
  removeClipping(clippingId: string): Promise<void>;
}

const IDLE: SaveState = { kind: 'idle' };

export function useCurrentNote(canonicalUrl: string | null): CurrentNote {
  const [loaded, setLoaded] = useState(false);
  const [body, setBodyState] = useState('');
  const [clippings, setClippings] = useState<readonly Clipping[]>([]);
  const [saveState, setSaveState] = useState<SaveState>(IDLE);

  // Initial load whenever the canonical URL changes.
  useEffect(() => {
    if (!canonicalUrl) {
      setLoaded(false);
      setBodyState('');
      setClippings([]);
      setSaveState(IDLE);
      return;
    }
    let cancelled = false;
    setLoaded(false);
    (async () => {
      const note = await getNote(canonicalUrl);
      if (cancelled) return;
      setBodyState(note?.body ?? '');
      setClippings(note?.clippings ?? []);
      setSaveState(
        note?.updatedAt ? { kind: 'saved', at: note.updatedAt } : IDLE,
      );
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [canonicalUrl]);

  // Live updates from elsewhere (context menu adding a clipping, sync from
  // another device, etc.). We deliberately do not overwrite the in-progress
  // body — the local edit wins and will be persisted by autosave.
  useEffect(() => {
    if (!canonicalUrl) return;
    return subscribeToNoteChanges((changes) => {
      const change = changes.find((c) => c.url === canonicalUrl);
      if (!change) return;
      if (change.after === null) {
        setClippings([]);
        setSaveState(IDLE);
      } else {
        setClippings(change.after.clippings);
        setSaveState({ kind: 'saved', at: change.after.updatedAt });
      }
    });
  }, [canonicalUrl]);

  const persist = useCallback(
    async (nextBody: string): Promise<void> => {
      if (!canonicalUrl) return;
      setSaveState({ kind: 'saving' });
      try {
        if (nextBody.trim() === '' && clippings.length === 0) {
          await deleteNote(canonicalUrl);
          setSaveState(IDLE);
          return;
        }
        const note = await saveNoteBody(canonicalUrl, nextBody);
        setSaveState({ kind: 'saved', at: note.updatedAt });
      } catch (err) {
        const message =
          err instanceof QuotaExceededError
            ? err.message
            : err instanceof Error
              ? err.message
              : String(err);
        setSaveState({ kind: 'error', message });
      }
    },
    [canonicalUrl, clippings.length],
  );

  const schedulePersist = useDebouncedCallback(persist, AUTOSAVE_DELAY_MS);

  const setBody = useCallback(
    (next: string): void => {
      setBodyState(next);
      schedulePersist(next);
    },
    [schedulePersist],
  );

  const clearBody = useCallback((): void => {
    setBodyState('');
    schedulePersist('');
  }, [schedulePersist]);

  const removeClipping = useCallback(
    async (clippingId: string): Promise<void> => {
      if (!canonicalUrl) return;
      setClippings((prev) => prev.filter((c) => c.id !== clippingId));
      await removeClippingStorage(canonicalUrl, clippingId);
    },
    [canonicalUrl],
  );

  const itemSize = canonicalUrl
    ? estimateItemSize(canonicalUrl, body, clippings)
    : 0;

  return {
    loaded: loaded || !canonicalUrl,
    body,
    clippings,
    saveState,
    itemSize,
    setBody,
    clearBody,
    removeClipping,
  };
}

export function isOverQuota(note: Pick<CurrentNote, 'itemSize'>): boolean {
  return note.itemSize > QUOTA_BYTES_PER_ITEM;
}
