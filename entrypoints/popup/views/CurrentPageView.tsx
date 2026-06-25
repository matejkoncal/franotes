import { useCallback, useEffect, useRef } from 'react';
import type { Canonical } from '@/lib/url';
import type { Clipping } from '@/lib/storage';
import { ClippingsList } from '../components/ClippingsList';
import { Editor } from '../components/Editor';
import { EmptyState } from '../components/EmptyState';
import { SaveIndicator } from '../components/SaveIndicator';
import { SizeCounter } from '../components/SizeCounter';
import { UrlBar } from '../components/UrlBar';
import {
  type CurrentNote,
  isOverQuota,
} from '../hooks/useCurrentNote';
import { goToClipping } from '../util/goToClipping';

interface CurrentPageViewProps {
  readonly canonical: Canonical | null;
  readonly rawUrl: string;
  readonly tabId: number | null;
  readonly note: CurrentNote;
}

export function CurrentPageView({
  canonical,
  rawUrl,
  tabId,
  note,
}: CurrentPageViewProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (note.loaded && canonical) textareaRef.current?.focus();
  }, [note.loaded, canonical]);

  const onOpenClipping = useCallback(
    async (clipping: Clipping) => {
      if (!canonical) return;
      const target =
        tabId !== null ? { tabId, canonicalUrl: canonical.url } : null;
      await goToClipping(clipping, target);
      window.close();
    },
    [canonical, tabId],
  );

  if (!note.loaded) {
    return <EmptyState>Loading…</EmptyState>;
  }
  if (!canonical) {
    return (
      <EmptyState title="No notes here">
        Franotes only works on regular http(s) pages. This tab is{' '}
        <code>{rawUrl || 'untitled'}</code>.
      </EmptyState>
    );
  }

  const overLimit = isOverQuota(note);
  const hasContent = note.body.trim().length > 0 || note.clippings.length > 0;

  return (
    <main className="main">
      <UrlBar canonical={canonical} />
      <Editor
        ref={textareaRef}
        value={note.body}
        onChange={note.setBody}
        overLimit={overLimit}
      />
      <ClippingsList
        clippings={note.clippings}
        onOpen={onOpenClipping}
        onRemove={note.removeClipping}
      />
      <footer className="footer">
        <SaveIndicator state={note.saveState} hasContent={hasContent} />
        <div className="footer-right">
          <SizeCounter size={note.itemSize} overLimit={overLimit} />
          {note.body.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={note.clearBody}
              title="Clear free-text (highlights stay)"
            >
              Clear
            </button>
          )}
        </div>
      </footer>
    </main>
  );
}
