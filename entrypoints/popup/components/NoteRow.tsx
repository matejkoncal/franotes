import type { Note } from '@/lib/storage';
import { canonicalize, prettyLabel } from '@/lib/url';
import { formatRelative } from '../util/formatRelative';

const PREVIEW_MAX_CHARS = 90;
const EM_DASH_PLACEHOLDER = '—';

interface NoteRowProps {
  readonly note: Note;
  readonly onOpen: () => void;
  readonly onDelete: () => void;
}

export function NoteRow({
  note,
  onOpen,
  onDelete,
}: NoteRowProps) {
  const canonical = canonicalize(note.url);
  const label = canonical ? prettyLabel(canonical) : note.url;
  const preview = buildPreview(note);

  return (
    <li className="noterow">
      <button
        type="button"
        className="noterow-main"
        onClick={onOpen}
        title={note.url}
      >
        <span className="noterow-label">{label}</span>
        <span className="noterow-preview">{preview}</span>
        <span className="noterow-meta">
          {note.clippings.length > 0 && (
            <span className="noterow-chip">¶ {note.clippings.length}</span>
          )}
          <span>{formatRelative(note.updatedAt)}</span>
        </span>
      </button>
      <button
        type="button"
        className="noterow-delete"
        onClick={onDelete}
        title="Delete note"
        aria-label="Delete note"
      >
        ×
      </button>
    </li>
  );
}

function buildPreview(note: Note): string {
  const fromBody = note.body.trim();
  const source =
    fromBody || note.clippings.map((c) => c.text).join(' · ').trim();
  const compact = source.replace(/\s+/g, ' ').slice(0, PREVIEW_MAX_CHARS);
  return compact || EM_DASH_PLACEHOLDER;
}
