interface SearchInputProps {
  readonly value: string;
  readonly onChange: (next: string) => void;
  readonly placeholder: string;
  readonly disabled?: boolean;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  disabled = false,
}: SearchInputProps) {
  return (
    <input
      type="search"
      className="search"
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
