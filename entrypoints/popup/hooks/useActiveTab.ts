import { useEffect, useState } from 'react';
import { type Canonical, canonicalize } from '@/lib/url';

export interface ActiveTab {
  readonly tabId: number | null;
  readonly rawUrl: string;
  readonly canonical: Canonical | null;
  readonly loaded: boolean;
}

const INITIAL: ActiveTab = {
  tabId: null,
  rawUrl: '',
  canonical: null,
  loaded: false,
};

export function useActiveTab(): ActiveTab {
  const [state, setState] = useState<ActiveTab>(INITIAL);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [tab] = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (cancelled) return;
      const rawUrl = tab?.url ?? '';
      setState({
        tabId: tab?.id ?? null,
        rawUrl,
        canonical: rawUrl ? canonicalize(rawUrl) : null,
        loaded: true,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
