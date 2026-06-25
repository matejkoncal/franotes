// Executed inside the active tab via chrome.scripting.executeScript, so it must
// be self-contained: no module-scope references, no imports, no closures.
// Returns true if the snippet was located and scrolled into view.

interface FindCapableWindow extends Window {
  find?(
    query: string,
    caseSensitive?: boolean,
    backwards?: boolean,
    wrap?: boolean,
    wholeWord?: boolean,
    searchInFrames?: boolean,
    showDialog?: boolean,
  ): boolean;
}

export function scrollToText(rawText: string): boolean {
  const target = rawText.trim().replace(/\s+/g, ' ');
  if (!target) return false;

  const scrollRangeIntoView = (range: Range): void => {
    const rect = range.getBoundingClientRect();
    window.scrollTo({
      top: window.scrollY + rect.top - window.innerHeight / 3,
      behavior: 'smooth',
    });
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
  };

  // 1) Try Window.find (legacy but well supported in Chromium/Gecko).
  const winFind = (window as FindCapableWindow).find;
  if (typeof winFind === 'function') {
    try {
      window.getSelection()?.removeAllRanges();
      const found = winFind.call(
        window,
        target,
        false,
        false,
        true,
        false,
        false,
        false,
      );
      if (found) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          scrollRangeIntoView(sel.getRangeAt(0));
        }
        return true;
      }
    } catch {
      // fall through to manual walk
    }
  }

  // 2) Manual fallback: walk text nodes for a contiguous (whitespace-normalised)
  //    substring match. Maps the normalised index back to a raw offset.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const raw = node.textContent ?? '';
    const norm = raw.replace(/\s+/g, ' ');
    const normIdx = norm.indexOf(target);
    if (normIdx < 0) continue;

    let rawIdx = 0;
    let normSeen = 0;
    let inWs = false;
    while (rawIdx < raw.length && normSeen < normIdx) {
      const isWs = /\s/.test(raw[rawIdx]);
      if (isWs) {
        if (!inWs) {
          normSeen += 1;
          inWs = true;
        }
      } else {
        normSeen += 1;
        inWs = false;
      }
      rawIdx += 1;
    }

    const range = document.createRange();
    try {
      range.setStart(node, Math.min(rawIdx, raw.length));
      range.setEnd(node, Math.min(rawIdx + target.length, raw.length));
      scrollRangeIntoView(range);
      return true;
    } catch {
      // try the next node
    }
  }

  return false;
}
