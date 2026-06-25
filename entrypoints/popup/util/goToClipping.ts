import { canonicalize } from '@/lib/url';
import type { Clipping } from '@/lib/storage';
import { scrollToText } from '../inject/scrollToText';

export interface GoToClippingTarget {
  readonly tabId: number;
  readonly canonicalUrl: string;
}

// Decide between in-page scrolling (active tab is already on the note's page)
// and opening a fresh tab. Text-fragment directives only fire reliably on
// cross-document navigation, so for in-page we inject a scroller instead.
export async function goToClipping(
  clipping: Clipping,
  target: GoToClippingTarget | null,
): Promise<void> {
  const openCrossDoc = (): Promise<unknown> =>
    browser.tabs.create({ url: clipping.href });

  if (!target) {
    await openCrossDoc();
    return;
  }

  let activeUrl: string | undefined;
  try {
    const tab = await browser.tabs.get(target.tabId);
    activeUrl = tab.url;
  } catch {
    activeUrl = undefined;
  }

  const activeCanonical = activeUrl ? canonicalize(activeUrl) : null;
  const samePage = activeCanonical?.url === target.canonicalUrl;

  if (samePage) {
    try {
      await browser.scripting.executeScript({
        target: { tabId: target.tabId },
        func: scrollToText,
        args: [clipping.text],
      });
      return;
    } catch {
      // scripting unavailable (e.g. chrome:// page) — fall through
    }
  }

  await openCrossDoc();
}
