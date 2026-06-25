import { useMemo, useState } from 'react';
import { type Note, deleteNote } from '@/lib/storage';
import { EmptyState } from '../components/EmptyState';
import { NoteRow } from '../components/NoteRow';
import { SearchInput } from '../components/SearchInput';

interface AllNotesViewProps {
  readonly notes: readonly Note[];
}

export function AllNotesView({ notes }: AllNotesViewProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => filterNotes(notes, search), [notes, search]);

  const openNote = (url: string): void => {
    void browser.tabs.create({ url });
  };

  const handleDelete = async (url: string): Promise<void> => {
    await deleteNote(url);
  };

  return (
    <main className="main">
      <SearchInput
        value={search}
        onChange={setSearch}
        disabled={notes.length === 0}
        placeholder={
          notes.length === 0
            ? 'No notes yet'
            : `Search ${notes.length} note${notes.length === 1 ? '' : 's'}…`
        }
      />

      {notes.length === 0 ? (
        <EmptyState title="Nothing saved yet">
          Open any page and start typing, or right-click a selection →
          <em> Add to Franotes</em>.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState>No matches for “{search}”.</EmptyState>
      ) : (
        <ul className="notelist">
          {filtered.map((note) => (
            <NoteRow
              key={note.url}
              note={note}
              onOpen={() => openNote(note.url)}
              onDelete={() => {
                void handleDelete(note.url);
              }}
            />
          ))}
        </ul>
      )}
    </main>
  );
}

function filterNotes(
  notes: readonly Note[],
  search: string,
): readonly Note[] {
  const query = search.trim().toLowerCase();
  if (!query) return notes;
  return notes.filter((n) => matches(n, query));
}

function matches(note: Note, query: string): boolean {
  return (
    note.url.toLowerCase().includes(query) ||
    note.body.toLowerCase().includes(query) ||
    note.clippings.some((c) => c.text.toLowerCase().includes(query))
  );
}
