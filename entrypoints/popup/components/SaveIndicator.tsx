import type { SaveState } from '../hooks/useCurrentNote';
import { formatRelative } from '../util/formatRelative';

interface SaveIndicatorProps {
  readonly state: SaveState;
  readonly hasContent: boolean;
}

export function SaveIndicator({
  state,
  hasContent,
}: SaveIndicatorProps) {
  switch (state.kind) {
    case 'error':
      return <span className="status status-error">{state.message}</span>;
    case 'saving':
      return <span className="status status-saving">Saving…</span>;
    case 'saved':
      return (
        <span
          className="status status-saved"
          title={new Date(state.at).toString()}
        >
          Saved {formatRelative(state.at)}
        </span>
      );
    case 'idle':
      return (
        <span className="status">
          {hasContent ? 'Ready' : 'Synced via Chrome storage'}
        </span>
      );
  }
}
