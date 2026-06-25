export type ViewKey = 'current' | 'all';

interface TabsProps {
  readonly value: ViewKey;
  readonly onChange: (next: ViewKey) => void;
}

const TABS: readonly { readonly key: ViewKey; readonly label: string }[] = [
  { key: 'current', label: 'This page' },
  { key: 'all', label: 'All notes' },
];

export function Tabs({ value, onChange }: TabsProps) {
  return (
    <nav className="tabs" role="tablist">
      {TABS.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            className={active ? 'tab tab-active' : 'tab'}
            onClick={() => onChange(tab.key)}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
