import { Children, isValidElement, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useCommonTranslation } from "../localization/common-translation-context";

interface QuoteGeometry {
  lines: number;
  firstThreeHeight: number;
}

const QUOTE_SAMPLES_PER_SLICE = 256;
const pendingQuoteSlices = new Set<() => void>();
let quoteFrame: number | undefined;

// Share a frame budget across quotes. Continuations go to the back of the
// queue so one complicated quote cannot prevent other quotes from measuring.
function scheduleQuoteFrame() {
  if (quoteFrame !== undefined || !pendingQuoteSlices.size) return;
  quoteFrame = window.requestAnimationFrame(() => {
    quoteFrame = undefined;
    const started = performance.now();
    const count = Math.min(8, pendingQuoteSlices.size);
    try {
      for (let index = 0; index < count; index++) {
        const slice = pendingQuoteSlices.values().next().value;
        if (!slice) break;
        pendingQuoteSlices.delete(slice);
        slice();
        if (performance.now() - started >= 4) break;
      }
    } finally {
      scheduleQuoteFrame();
    }
  });
}

function cancelQuoteSlice(slice: () => void) {
  pendingQuoteSlices.delete(slice);
  if (!pendingQuoteSlices.size && quoteFrame !== undefined) {
    window.cancelAnimationFrame(quoteFrame);
    quoteFrame = undefined;
  }
}

type QuoteRow = { top: number; bottom: number; height: number };

// A control may be clipped by both an inner and an outer quote. Releasing
// either clip must not re-enable a control still hidden by the other one.
const clippedQuoteControls = new WeakMap<HTMLElement, { count: number; wasInert: boolean }>();

function setQuoteControlClipped(control: HTMLElement, clipped: boolean) {
  const current = clippedQuoteControls.get(control);
  if (clipped) {
    if (current) current.count++;
    else {
      clippedQuoteControls.set(control, { count: 1, wasInert: control.inert });
      control.inert = true;
    }
  } else if (current && --current.count === 0) {
    control.inert = current.wasInert;
    clippedQuoteControls.delete(control);
  }
}

/** Count rendered text rows, pausing between bounded slices, until the sixth row. */
function* measureVisibleQuoteLines(element: HTMLElement): Generator<void, QuoteGeometry | null> {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_ALL);
  const range = document.createRange();
  const rows: QuoteRow[] = [];
  const geometry = () => {
    if (!rows.length) return null;
    rows.sort((a, b) => a.top - b.top);
    return { lines: rows.length, firstThreeHeight: Math.max(0, (rows[2] ?? rows.at(-1)!).bottom + 2) };
  };
  let samples = 0;
  // Scroll and surrounding layout can move the quote between frames. Use
  // offsets relative to the quote, not mixed viewport coordinates.
  let top = element.getBoundingClientRect().top;
  try {
    if (typeof range.getClientRects !== "function") return null;
    let node: Node | null;
    while ((node = walker.nextNode())) {
      if (samples === QUOTE_SAMPLES_PER_SLICE) {
        yield;
        samples = 0;
        top = element.getBoundingClientRect().top;
      }
      samples++;
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const text = node as Text;
      for (let start = 0; start < Math.max(1, text.length); start += 256) {
        if (samples === QUOTE_SAMPLES_PER_SLICE) {
          yield;
          samples = 0;
          top = element.getBoundingClientRect().top;
        }
        samples++;
        const length = Math.min(256, text.length - start);
        if (!text.substringData(start, length).trim()) continue;
        range.setStart(text, start);
        range.setEnd(text, start + length);
        for (const rect of range.getClientRects()) {
          if (rect.width <= 0 || rect.height <= 0) continue;
          const row = { top: rect.top - top, bottom: rect.bottom - top, height: rect.height };
          if (!rows.some((existing) => Math.min(existing.bottom, row.bottom) - Math.max(existing.top, row.top)
             >= Math.min(existing.height, row.height) * 0.6)) rows.push(row);
          if (rows.length >= 6) return geometry();
        }
      }
    }
    return geometry();
  } finally { range.detach(); }
}

export function ForumQuotedBlock({
  children,
  attributed,
}: {
  children: ReactNode;
  attributed: boolean;
}) {
  const { t } = useCommonTranslation();
  const contentId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const refreshControls = useRef<(() => void) | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [geometry, setGeometry] = useState<QuoteGeometry | null>(null);
  const rendered = Children.toArray(children);
  const firstElement = rendered.findIndex((child) => isValidElement(child));
  const header = attributed && firstElement >= 0 ? rendered[firstElement] : null;
  const body = header ? rendered.filter((_, index) => index !== firstElement) : rendered;
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    let scan: ReturnType<typeof measureVisibleQuoteLines> | undefined;
    const setMeasuredGeometry = (next: QuoteGeometry | null) => {
      setGeometry((previous) =>
        previous?.lines === next?.lines && previous?.firstThreeHeight === next?.firstThreeHeight
          ? previous : next);
    };
    const step = () => {
      const result = scan?.next();
      if (!result) return;
      if (!result.done) {
        pendingQuoteSlices.add(step);
        return;
      }
      scan = undefined;
      setMeasuredGeometry(result.value);
      // The set of visible controls can change even if the row count and
      // three-line height have not (for example, if a link wraps differently).
      refreshControls.current?.();
    };
    const stop = () => {
      cancelQuoteSlice(step);
      scan?.return(null);
      scan = undefined;
    };
    const update = () => {
      stop();
      scan = measureVisibleQuoteLines(content);
      pendingQuoteSlices.add(step);
      scheduleQuoteFrame();
    };
    update();
    // Observe the unclipped contents: a nested code block can reflow even
    // when the three-line outer clipping box keeps the same dimensions.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(content);
    // Hold no stale Text/Range position across edits between frame slices.
    const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
    mutations?.observe(content, { childList: true, characterData: true, subtree: true });
    window.addEventListener("resize", update);
    return () => {
      stop();
      observer?.disconnect();
      mutations?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [children, attributed]);

  const collapsible = geometry !== null && geometry.lines >= 6;
  const collapsed = collapsible && !expanded;
  useLayoutEffect(() => {
    const clip = clipRef.current;
    if (!collapsed || !clip) return;
    let hidden = new Set<HTMLElement>();
    function updateControls() {
      if (!clip) return;
      const bounds = clip.getBoundingClientRect();
      const nextHidden = new Set<HTMLElement>();
      for (const control of clip.querySelectorAll<HTMLElement>("a[href], button, summary, [tabindex]")) {
        const rects = Array.from(control.getClientRects());
        // Use the inline fragments rather than the link's bounding box. A
        // wrapping link with any actually visible part remains operable.
        if (!rects.some((rect) => rect.width > 0 && rect.height > 0
          && rect.top < bounds.bottom && rect.bottom > bounds.top
          && rect.left < bounds.right && rect.right > bounds.left)) nextHidden.add(control);
      }
      for (const control of nextHidden) {
        if (hidden.has(control)) continue;
        if (control.contains(document.activeElement)) toggleRef.current?.focus({ preventScroll: true });
        setQuoteControlClipped(control, true);
      }
      for (const control of hidden) if (!nextHidden.has(control)) setQuoteControlClipped(control, false);
      hidden = nextHidden;
    }
    refreshControls.current = updateControls;
    updateControls();
    return () => {
      refreshControls.current = null;
      for (const control of hidden) setQuoteControlClipped(control, false);
    };
  }, [collapsed, geometry?.firstThreeHeight]);
  return (
    <blockquote className="forum-quoted-block">
      {header && <div className="forum-quote-attribution">{header}</div>}
      <div
        className="forum-quote-content"
        ref={clipRef}
        id={contentId}
        data-quote-clipped={collapsed ? "" : undefined}
        style={collapsed ? { maxHeight: geometry.firstThreeHeight, overflow: "clip" } : undefined}
      >
        <div className="forum-quote-measure" ref={contentRef}>{body}</div>
      </div>
      {collapsible && (
        <button
          type="button"
          ref={toggleRef}
          className="forum-quote-toggle"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((open) => !open)}
        >
          {t(expanded ? "quoteCollapse" : "quoteExpand")}
        </button>
      )}
    </blockquote>
  );
}
