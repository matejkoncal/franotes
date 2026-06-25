import { canonicalize } from '@/lib/url';
import { buildTextFragmentUrl } from '@/lib/textFragment';
import { QuotaExceededError, addClipping } from '@/lib/storage';

const MENU_ID = 'franotes.add-selection';
const BADGE_TTL_MS = 1500;

interface BadgeColors {
  readonly ok: string;
  readonly warn: string;
  readonly err: string;
}
const BADGE: BadgeColors = {
  ok: '#10b981',
  warn: '#f59e0b',
  err: '#ef4444',
};

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    browser.contextMenus.create({
      id: MENU_ID,
      title: 'Add to Franotes',
      contexts: ['selection'],
    });
  });

  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== MENU_ID) return;
    const selection = (info.selectionText ?? '').trim();
    if (!selection) return;

    const rawUrl = tab?.url ?? info.pageUrl;
    if (!rawUrl) return;

    const canonical = canonicalize(rawUrl);
    if (!canonical) {
      await flashBadge('—', BADGE.warn);
      return;
    }

    try {
      const href = buildTextFragmentUrl(rawUrl, selection);
      await addClipping(canonical.url, selection, href);
      await flashBadge('+', BADGE.ok);
    } catch (err) {
      if (err instanceof QuotaExceededError) {
        await flashBadge('FULL', BADGE.err);
      } else {
        await flashBadge('!', BADGE.err);
      }
    }
  });
});

let badgeTimer: ReturnType<typeof setTimeout> | null = null;

async function flashBadge(text: string, color: string): Promise<void> {
  try {
    await browser.action.setBadgeBackgroundColor({ color });
    await browser.action.setBadgeText({ text });
    if (badgeTimer !== null) clearTimeout(badgeTimer);
    badgeTimer = setTimeout(() => {
      browser.action.setBadgeText({ text: '' }).catch(() => {
        /* ignore — tab may be gone */
      });
    }, BADGE_TTL_MS);
  } catch {
    // action API may be unavailable in some contexts; ignore
  }
}
