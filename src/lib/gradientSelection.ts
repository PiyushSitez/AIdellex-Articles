const LAYER_ID = 'aidellex-gradient-selection-layer';
const MAX_RECTS = 240;

function isEditableSelection(selection: Selection): boolean {
  const anchor = selection.anchorNode;
  const el = anchor?.nodeType === Node.ELEMENT_NODE
    ? (anchor as Element)
    : anchor?.parentElement;
  if (!el) return false;
  return Boolean(el.closest('input, textarea, [contenteditable="true"], [contenteditable=""]'));
}

function getExactSelectionRects(range: Range): DOMRect[] {
  const rects: DOMRect[] = [];
  const root = range.commonAncestorContainer;

  if (root.nodeType === Node.TEXT_NODE) {
    return Array.from(range.getClientRects());
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const subRange = document.createRange();
  let node = walker.nextNode();

  while (node && rects.length < MAX_RECTS) {
    const text = node.nodeValue || '';
    if (text.trim().length > 0 && range.intersectsNode(node)) {
      const start = node === range.startContainer ? range.startOffset : 0;
      const end = node === range.endContainer ? range.endOffset : text.length;
      if (end > start) {
        subRange.setStart(node, start);
        subRange.setEnd(node, end);
        const nodeRects = subRange.getClientRects();
        for (let i = 0; i < nodeRects.length && rects.length < MAX_RECTS; i++) {
          rects.push(nodeRects[i]);
        }
      }
    }
    node = walker.nextNode();
  }

  return rects.length > 0 ? rects : Array.from(range.getClientRects());
}

function dedupeAndFilterRects(rawRects: DOMRect[]): Array<{ left: number; top: number; width: number; height: number }> {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const seen = new Set<string>();
  const out: Array<{ left: number; top: number; width: number; height: number }> = [];

  for (let i = 0; i < rawRects.length; i++) {
    const r = rawRects[i];
    if (r.width < 1 || r.height < 1) continue;
    if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;

    const top = Math.round(r.top);
    const left = Math.round(r.left);
    const width = Math.round(r.width);
    const height = Math.round(r.height);
    const key = `${top}:${left}:${width}:${height}`;
    if (seen.has(key)) continue;
    seen.add(key);

    out.push({ left, top, width, height });
  }

  return out;
}

/**
 * Initializes the lightweight animated bluish-purple gradient text selection overlay.
 * Safe to call multiple times (idempotent) and uses pointer-events: none so copy/link clicks work natively.
 */
export function initGradientSelection(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const w = window as Window & { __aidellexSelectionInit?: () => void };
  if (w.__aidellexSelectionInit) {
    return w.__aidellexSelectionInit;
  }

  let layer = document.getElementById(LAYER_ID) as HTMLDivElement | null;
  if (!layer) {
    layer = document.createElement('div');
    layer.id = LAYER_ID;
    layer.className = 'aidellex-selection-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }

  let rafId: number | null = null;

  const clearBoxes = () => {
    if (layer && layer.firstChild) {
      layer.textContent = '';
    }
  };

  const renderSelection = () => {
    rafId = null;
    if (!layer || !document.body.contains(layer)) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0 || isEditableSelection(selection)) {
      clearBoxes();
      return;
    }

    const rawRects: DOMRect[] = [];
    for (let i = 0; i < selection.rangeCount; i++) {
      const range = selection.getRangeAt(i);
      if (range.collapsed) continue;
      const rangeRects = getExactSelectionRects(range);
      for (let j = 0; j < rangeRects.length && rawRects.length < MAX_RECTS; j++) {
        rawRects.push(rangeRects[j]);
      }
    }

    const rects = dedupeAndFilterRects(rawRects);
    if (rects.length === 0) {
      clearBoxes();
      return;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < rects.length; i++) {
      const rect = rects[i];
      const box = document.createElement('div');
      box.className = 'aidellex-selection-rect';
      box.style.left = `${rect.left}px`;
      box.style.top = `${rect.top}px`;
      box.style.width = `${rect.width}px`;
      box.style.height = `${rect.height}px`;
      frag.appendChild(box);
    }

    layer.textContent = '';
    layer.appendChild(frag);
  };

  const scheduleUpdate = () => {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(renderSelection);
  };

  const handleClear = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearBoxes();
  };

  document.addEventListener('selectionchange', scheduleUpdate);
  document.addEventListener('touchend', scheduleUpdate, { passive: true });
  document.addEventListener('touchcancel', scheduleUpdate, { passive: true });
  window.addEventListener('scroll', scheduleUpdate, { passive: true, capture: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('blur', handleClear);

  const cleanup = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    document.removeEventListener('selectionchange', scheduleUpdate);
    document.removeEventListener('touchend', scheduleUpdate);
    document.removeEventListener('touchcancel', scheduleUpdate);
    window.removeEventListener('scroll', scheduleUpdate, true);
    window.removeEventListener('resize', scheduleUpdate);
    window.removeEventListener('blur', handleClear);
    layer?.remove();
    delete w.__aidellexSelectionInit;
  };

  w.__aidellexSelectionInit = cleanup;
  return cleanup;
}
