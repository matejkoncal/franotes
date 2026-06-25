import { forwardRef } from 'react';

interface EditorProps {
  readonly value: string;
  readonly onChange: (next: string) => void;
  readonly overLimit: boolean;
}

export const Editor = forwardRef<HTMLTextAreaElement, EditorProps>(
  function Editor({ value, onChange, overLimit }, ref) {
    return (
      <textarea
        ref={ref}
        className={overLimit ? 'editor editor-error' : 'editor'}
        placeholder="Write a note for this page…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck
      />
    );
  },
);
