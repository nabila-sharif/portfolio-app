interface PrintGuideProps {
  onOpenStudio: () => void;
  onDownloadHtml: () => void;
}

export function PrintGuide({ onOpenStudio, onDownloadHtml }: PrintGuideProps) {
  return (
    <div className="mx-auto w-full max-w-[920px] px-6 py-12">
      <header className="border-b border-zinc-200 pb-8">
        <h1 className="font-display text-[32px] font-semibold tracking-tight text-zinc-900">
          Printing and editing guide
        </h1>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-zinc-600">
          Every resume exported from FolioPress is a self-contained HTML and CSS file. You can open it in any browser, edit it directly in a code editor, or save a crisp vector PDF for applications.
        </p>
      </header>

      <div className="divide-y divide-zinc-200">
        <section className="grid grid-cols-1 gap-4 py-8 md:grid-cols-3 md:gap-8">
          <h2 className="text-[15px] font-semibold text-zinc-900">
            01. Save as PDF
          </h2>
          <div className="space-y-3 text-[14.5px] leading-relaxed text-zinc-600 md:col-span-2">
            <p>
              Click <strong className="font-semibold text-zinc-900">Print / PDF</strong> in the editor toolbar, or open your downloaded <code className="font-mono text-[13px] text-zinc-800">.html</code> file in Chrome, Safari, Firefox, or Edge and press <code className="font-mono text-[13px] text-zinc-800">Ctrl+P</code> / <code className="font-mono text-[13px] text-zinc-800">Cmd+P</code>.
            </p>
            <p>
              Set <strong className="font-semibold text-zinc-900">Destination</strong> to Save as PDF, <strong className="font-semibold text-zinc-900">Margins</strong> to None, and turn off <strong className="font-semibold text-zinc-900">Headers and footers</strong> so browser timestamps stay off the page. Enable <strong className="font-semibold text-zinc-900">Background graphics</strong> when using the Sidebar template.
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 py-8 md:grid-cols-3 md:gap-8">
          <h2 className="text-[15px] font-semibold text-zinc-900">
            02. Customize with CSS variables
          </h2>
          <div className="space-y-3 text-[14.5px] leading-relaxed text-zinc-600 md:col-span-2">
            <p>
              The top of the generated stylesheet defines color and font tokens inside <code className="font-mono text-[13px] text-zinc-800">:root</code>. Change <code className="font-mono text-[13px] text-zinc-800">--accent</code>, <code className="font-mono text-[13px] text-zinc-800">--ink</code>, or <code className="font-mono text-[13px] text-zinc-800">--font-heading</code> once and the entire document updates consistently.
            </p>
            <pre className="overflow-x-auto rounded-md bg-[#141417] p-4 font-mono text-[12.5px] leading-relaxed text-zinc-200">
{`:root {
  --accent: #1e3a5f;
  --accent-tint: #f0f4f8;
  --ink: #18181b;
  --font-heading: "Fraunces", Georgia, serif;
  --font-body: "Plus Jakarta Sans", system-ui, sans-serif;
}`}
            </pre>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 py-8 md:grid-cols-3 md:gap-8">
          <h2 className="text-[15px] font-semibold text-zinc-900">
            03. Export, share, or host on Netlify
          </h2>
          <div className="space-y-3 text-[14.5px] leading-relaxed text-zinc-600 md:col-span-2">
            <p>
              Use <strong className="font-semibold text-zinc-900">Download HTML</strong> for a single self-contained file that works offline immediately. Use <strong className="font-semibold text-zinc-900">Download ZIP</strong> to bundle <code className="font-mono text-[13px] text-zinc-800">index.html</code>, <code className="font-mono text-[13px] text-zinc-800">style.css</code>, and <code className="font-mono text-[13px] text-zinc-800">README.txt</code> together—ready to hand off to clients or drag-and-drop directly onto Netlify Drop.
            </p>
            <p>
              In <strong className="font-semibold text-zinc-900">Portfolio Website</strong> mode, every exported file is fully responsive with zero external runtime dependencies. The Modern Tech Developer template includes a dark/light mode toggle and interactive tag-filtered project cards powered by pure vanilla JavaScript.
            </p>
          </div>
        </section>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-zinc-200 pt-8">
        <button
          type="button"
          onClick={onDownloadHtml}
          className="rounded-md bg-zinc-900 px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-zinc-800 whitespace-nowrap"
        >
          Download HTML resume
        </button>
        <button
          type="button"
          onClick={onOpenStudio}
          className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-[13.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
        >
          Back to editor
        </button>
      </div>
    </div>
  );
}
