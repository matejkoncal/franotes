import { useEffect, useState } from 'react';
import {
  type Note,
  listNotes,
  subscribeToNoteChanges,
} from '@/lib/storage';

export function useAllNotes(enabled: boolean): readonly Note[] {
  const [notes, setNotes] = useState<readonly Note[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const refresh = (): void => {
      listNotes().then((next) => {
        if (!cancelled) setNotes(next);
      });
    };

    refresh();
    const unsubscribe = subscribeToNoteChanges(refresh);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [enabled]);

  return notes;
}
