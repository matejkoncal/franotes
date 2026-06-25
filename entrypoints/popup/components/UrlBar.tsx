import type { Canonical } from '@/lib/url';

interface UrlBarProps {
  readonly canonical: Canonical;
}

export function UrlBar({ canonical }: UrlBarProps) {
  return (
    <div className="urlbar" title={canonical.url}>
      <span className="urlbar-host">{canonical.host}</span>
      {canonical.path !== '/' && (
        <span className="urlbar-path">{canonical.path}</span>
      )}
    </div>
  );
}
