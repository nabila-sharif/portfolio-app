import { useState, type ReactNode } from 'react';
import { Check, Copy, Download, FolderArchive } from 'lucide-react';

interface CodeInspectorProps {
  templateLabel: string;
  combinedHtml: string;
  standaloneHtml: string;
  cssCode: string;
  readmeText: string;
  isZipping: boolean;
  onDownloadCombined: () => void;
  onDownloadHtml: () => void;
  onDownloadCss: () => void;
  onDownloadReadme: () => void;
  onDownloadZip: () => void;
}

type CodeTab = 'combined' | 'html' | 'css' | 'readme';

function highlightCssLine(line: string): ReactNode {
  const trimmed = line.trim();
  if (!trimmed) return ' ';
  if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('=')) {
    return <span className="text-zinc-500">{line}</span>;
  }
  const propMatch = line.match(/^(\s*)([a-z-]+)(\s*:\s*)(.+?)(;?)$/i);
  if (propMatch && !trimmed.startsWith('@') && !trimmed.includes('{')) {
    const [, indent, prop, colon, value, semi] = propMatch;
    return (
      <>
        {indent}
        <span className="text-sky-300">{prop}</span>
        <span className="text-zinc-400">{colon}</span>
        <span className="text-emerald-300">{value}</span>
        <span className="text-zinc-400">{semi}</span>
      </>
    );
  }
  if (trimmed.startsWith('@')) {
    return <span className="text-amber-300">{line}</span>;
  }
  if (trimmed.endsWith('{')) {
    const idx = line.lastIndexOf('{');
    return (
      <>
        <span className="text-zinc-100">{line.slice(0, idx)}</span>
        <span className="text-zinc-500">{'{'}</span>
      </>
    );
  }
  return <span className="text-zinc-300">{line}</span>;
}

function highlightHtmlLine(line: string): ReactNode {
  if (!line.trim()) return ' ';
  if (line.trim().startsWith('<!--')) {
    return <span className="text-zinc-500">{line}</span>;
  }
  const parts = line.split(/(<[^>]+>)/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('<!--')) {
      return (
        <span key={idx} className="text-zinc-500">
          {part}
        </span>
      );
    }
    if (part.startsWith('<') && part.endsWith('>')) {
      const tagMatch = part.match(/^(<\/?)([a-zA-Z0-9!-]+)([\s\S]*?)(\/?>)$/);
      if (!tagMatch) {
        return (
          <span key={idx} className="text-zinc-400">
            {part}
          </span>
        );
      }
      const [, open, name, attrs, close] = tagMatch;
      return (
        <span key={idx}>
          <span className="text-zinc-500">{open}</span>
          <span className="text-sky-300">{name}</span>
          {attrs && <span className="text-amber-200/90">{attrs}</span>}
          <span className="text-zinc-500">{close}</span>
        </span>
      );
    }
    return (
      <span key={idx} className="text-zinc-100">
        {part}
      </span>
    );
  });
}

export function CodeInspector({
  templateLabel,
  combinedHtml,
  standaloneHtml,
  cssCode,
  readmeText,
  isZipping,
  onDownloadCombined,
  onDownloadHtml,
  onDownloadCss,
  onDownloadReadme,
  onDownloadZip,
}: CodeInspectorProps) {
  const [tab, setTab] = useState<CodeTab>('combined');
  const [copied, setCopied] = useState(false);

  const activeCode =
    tab === 'combined'
      ? combinedHtml
      : tab === 'html'
        ? standaloneHtml
        : tab === 'css'
          ? cssCode
          : readmeText;
  const activeLines = activeCode.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = activeCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadActive = () => {
    if (tab === 'css') onDownloadCss();
    else if (tab === 'html') onDownloadHtml();
    else if (tab === 'readme') onDownloadReadme();
    else onDownloadCombined();
  };

  const downloadLabel =
    tab === 'css'
      ? 'Download style.css'
      : tab === 'html'
        ? 'Download index.html'
        : tab === 'readme'
          ? 'Download README.txt'
          : 'Download .html';

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-6 py-8">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-zinc-900">
            {templateLabel} — Source files
          </h1>
          <p className="mt-1 text-[14px] text-zinc-600">
            Well-commented, responsive HTML &amp; CSS with Google Fonts linked and zero external dependencies—ready to host on Netlify or deliver to a client.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-2 text-[13px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadActive}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-2 text-[13px] font-medium text-zinc-900 transition-colors hover:border-zinc-500 hover:bg-zinc-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{downloadLabel}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isZipping}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <FolderArchive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isZipping ? 'Creating ZIP...' : 'Download ZIP'}</span>
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="studio-scroll -mx-1 max-w-full overflow-x-auto px-1">
          <div
            role="tablist"
            aria-label="Export file tab"
            className="inline-flex min-w-max items-center gap-1 rounded-lg bg-zinc-200/70 p-1"
          >
            {(
              [
                { id: 'combined', label: 'Combined (.html)' },
                { id: 'html', label: 'index.html' },
                { id: 'css', label: 'style.css' },
                { id: 'readme', label: 'README.txt' },
              ] as { id: CodeTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <p className="font-mono text-[12px] tabular-nums text-zinc-500">
          {activeLines.length} lines · {(new Blob([activeCode]).size / 1024).toFixed(1)} KB
        </p>
      </div>

      <div className="overflow-hidden rounded-lg bg-[#141417] text-zinc-100 shadow-sm">
        <div className="studio-scroll max-h-[620px] overflow-auto py-4 font-mono text-[12.5px] leading-[1.65]">
          <table className="w-full border-collapse">
            <tbody>
              {activeLines.map((line, index) => (
                <tr key={index} className="hover:bg-white/[0.03]">
                  <td className="w-12 select-none px-4 text-right align-top font-mono text-[11.5px] tabular-nums text-zinc-600">
                    {index + 1}
                  </td>
                  <td className="whitespace-pre pr-6 align-top">
                    {tab === 'css'
                      ? highlightCssLine(line)
                      : tab === 'readme'
                        ? <span className="text-zinc-200">{line || ' '}</span>
                        : highlightHtmlLine(line)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
