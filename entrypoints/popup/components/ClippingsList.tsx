import { useMemo } from 'react';
import type { Clipping } from '@/lib/storage';

interface ClippingsListProps {
  readonly clippings: readonly Clipping[];
  readonly onOpen: (clipping: Clipping) => void;
  readonly onRemove: (id: string) => void;
}

export function ClippingsList({
  clippings,
  onOpen,
  onRemove,
}: ClippingsListProps) {
  const ordered = useMemo(
    () => [...clippings].sort((a, b) => b.createdAt - a.createdAt),
    [clippings],
  );

  if (ordered.length === 0) return null;

  return (
    <section className="clippings">
      <div className="clippings-header">
        <span className="clippings-title">Highlights</span>
        <span className="clippings-count">{ordered.length}</span>
      </div>
      <ul className="clippings-list">
        {ordered.map((clipping) => (
          <ClippingRow
            key={clipping.id}
            clipping={clipping}
            onOpen={onOpen}
            onRemove={onRemove}
          />
        ))}
      </ul>
    </section>
  );
}

interface ClippingRowProps {
  readonly clipping: Clipping;
  readonly onOpen: (clipping: Clipping) => void;
  readonly onRemove: (id: string) => void;
}

function ClippingRow({
  clipping,
  onOpen,
  onRemove,
}: ClippingRowProps) {
  return (
    <li className="clipping">
      <button
        type="button"
        className="clipping-main"
        onClick={() => onOpen(clipping)}
        title="Scroll to this text"
      >
        <span className="clipping-quote" aria-hidden="true">
          “
        </span>
        <span className="clipping-text">{clipping.text}</span>
        <span className="clipping-go" aria-hidden="true">
          ↗
        </span>
      </button>
      <button
        type="button"
        className="clipping-remove"
        onClick={() => onRemove(clipping.id)}
        aria-label="Remove highlight"
        title="Remove highlight"
      >
        ×
      </button>
    </li>
  );
}
