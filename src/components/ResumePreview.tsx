import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Monitor, Scissors, Smartphone } from 'lucide-react';
import { AppMode, PAPER_DIMENSIONS, PaperSize } from '../types/resume';

interface ResumePreviewProps {
  mode: AppMode;
  htmlDocument: string;
  paperSize: PaperSize;
  templateLabel: string;
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
}

/**
 * Computes smart page-break Y positions (in unscaled iframe px) that sit cleanly
 * in whitespace between blocks so page guides never slice through text or headings.
 */
function computeSmartPageBreaks(doc: Document, paperHeightPx: number, totalHeightPx: number): number[] {
  const root = (doc.querySelector('.resume') as HTMLElement | null) ?? doc.body;
  const rootRect = root.getBoundingClientRect();

  const selectors = [
    '.entry',
    '.skill-row',
    '.cert-row',
    '.lang-item',
    '.split-bottom',
    '.sidebar-section',
    '.section-heading',
  ].join(',');

  const blocks: Array<{ top: number; bottom: number; isHeading: boolean }> = [];
  doc.querySelectorAll(selectors).forEach((el) => {
    const r = el.getBoundingClientRect();
    const top = Math.round(r.top - rootRect.top);
    const bottom = Math.round(r.bottom - rootRect.top);
    if (bottom > top + 2) {
      blocks.push({ top, bottom, isHeading: el.classList.contains('section-heading') });
    }
  });

  const breaks: number[] = [];
  let pageStart = 0;
  const minFill = Math.round(paperHeightPx * 0.4);
  const safeBottomMargin = 36;

  while (pageStart + paperHeightPx < totalHeightPx - 20) {
    const idealCut = pageStart + paperHeightPx - safeBottomMargin;
    let chosenCut = idealCut;

    // Push any block or section heading that crosses idealCut cleanly to the next page
    const crossing = blocks
      .filter((b) => b.top > pageStart + minFill && b.top < idealCut && (b.bottom > idealCut || (b.isHeading && b.bottom + 54 > idealCut)))
      .sort((a, b) => a.top - b.top);

    if (crossing.length > 0) {
      chosenCut = Math.max(pageStart + minFill, crossing[0].top - 6);
    }

    breaks.push(chosenCut);
    pageStart = chosenCut;
    if (breaks.length > 10) break;
  }

  return breaks;
}

export function ResumePreview({
  mode,
  htmlDocument,
  paperSize,
  templateLabel,
  iframeRef,
}: ResumePreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fitMode, setFitMode] = useState<'fit' | 'actual'>('fit');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [showPageGuides, setShowPageGuides] = useState<boolean>(false);
  const [scale, setScale] = useState<number>(0.85);
  const [contentHeight, setContentHeight] = useState<number>(PAPER_DIMENSIONS[paperSize].heightPx);
  const [smartBreaks, setSmartBreaks] = useState<number[]>([]);

  const paper = PAPER_DIMENSIONS[paperSize];

  useEffect(() => {
    if (mode !== 'resume') return;
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      if (fitMode === 'actual') {
        setScale(1);
        return;
      }
      const availableWidth = el.clientWidth - 48;
      const computed = Math.min(1, Math.max(0.38, availableWidth / paper.widthPx));
      setScale(computed);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fitMode, paper.widthPx, mode]);

  const handleLoad = useCallback(() => {
    if (mode !== 'resume') return;
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const measured = Math.max(
      paper.heightPx,
      doc.documentElement?.scrollHeight ?? paper.heightPx
    );
    setContentHeight(measured);
    setSmartBreaks(computeSmartPageBreaks(doc, paper.heightPx, measured));
  }, [iframeRef, mode, paper.heightPx]);

  useEffect(() => {
    if (mode !== 'resume') return;
    const timer = window.setTimeout(handleLoad, 180);
    return () => window.clearTimeout(timer);
  }, [htmlDocument, handleLoad, mode]);

  if (mode === 'portfolio') {
    return (
      <div className="studio-grid-bg flex h-[74vh] min-h-[540px] flex-col px-4 pb-5 pt-4 lg:h-full lg:px-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-zinc-600">
            <span className="font-medium text-zinc-900">{templateLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Interactive Portfolio Preview</span>
          </div>

          <div
            role="group"
            aria-label="Preview viewport"
            className="inline-flex items-center gap-0.5 rounded-lg bg-zinc-200/80 p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              aria-pressed={viewport === 'desktop'}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                viewport === 'desktop'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              aria-pressed={viewport === 'mobile'}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                viewport === 'mobile'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mobile</span>
            </button>
          </div>
        </div>

        <div className="flex flex-1 min-h-0 justify-center overflow-hidden">
          <div
            className={`h-full overflow-hidden rounded-lg bg-white shadow-[0_18px_48px_-16px_rgba(24,24,27,0.22),0_2px_8px_rgba(24,24,27,0.06)] ring-1 ring-zinc-900/10 transition-[width] duration-200 ${
              viewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
            }`}
          >
            <iframe
              ref={iframeRef}
              title="Portfolio website preview"
              srcDoc={htmlDocument}
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
              className="block h-full w-full border-0 bg-white"
            />
          </div>
        </div>
      </div>
    );
  }

  const pageCount = Math.max(1, smartBreaks.length + 1);
  const exceedsOnePage = pageCount > 1;
  const scaledWidth = Math.round(paper.widthPx * scale);
  const scaledHeight = Math.round(contentHeight * scale);

  return (
    <div
      ref={containerRef}
      className="studio-grid-bg studio-scroll flex h-full min-h-[540px] flex-col items-center overflow-auto px-6 pb-12 pt-5"
    >
      <div className="mb-4 flex w-full max-w-[820px] flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-zinc-600">
          <span className="font-medium text-zinc-900">{templateLabel}</span>
          <span aria-hidden="true">·</span>
          <span>
            {paper.label} ({paper.widthLabel})
          </span>
          {exceedsOnePage && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-zinc-700">
                {pageCount} pages when printed
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {exceedsOnePage && (
            <button
              type="button"
              onClick={() => setShowPageGuides((prev) => !prev)}
              aria-pressed={showPageGuides}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                showPageGuides
                  ? 'border-amber-500 bg-amber-50 text-amber-900'
                  : 'border-zinc-300/80 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-900'
              }`}
            >
              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showPageGuides ? 'Hide Page Guides' : 'Show Page Guides'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setFitMode((prev) => (prev === 'fit' ? 'actual' : 'fit'))}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300/80 bg-white px-2.5 py-1.5 text-[12px] font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-900 whitespace-nowrap shrink-0"
          >
            {fitMode === 'fit' ? (
              <>
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>100% ({Math.round(scale * 100)}%)</span>
              </>
            ) : (
              <>
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fit width</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
        }}
        className="relative shrink-0 bg-white shadow-[0_18px_48px_-16px_rgba(24,24,27,0.22),0_2px_8px_rgba(24,24,27,0.06)] ring-1 ring-zinc-900/5 transition-[width,height] duration-150"
      >
        <iframe
          ref={iframeRef}
          title="Resume preview"
          srcDoc={htmlDocument}
          sandbox="allow-same-origin"
          onLoad={handleLoad}
          style={{
            width: `${paper.widthPx}px`,
            height: `${contentHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="block border-0 bg-white"
        />

        {/* Optional smart page guides — hidden by default and aligned strictly to whitespace between blocks */}
        {showPageGuides &&
          smartBreaks.map((breakY, idx) => (
            <div
              key={`${breakY}-${idx}`}
              style={{ top: `${Math.round(breakY * scale)}px` }}
              className="pointer-events-none absolute inset-x-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="h-[1px] w-full bg-amber-400/80" />
              <span className="absolute rounded-full border border-amber-300 bg-amber-50/95 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-900 shadow-sm whitespace-nowrap">
                Page {idx + 1} · Page {idx + 2}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}
