import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  FileText,
  FileType,
  Image as ImageIcon,
  AlignLeft,
  FileJson,
  Upload,
  FolderArchive,
  Code2,
  Loader2,
} from 'lucide-react';

export type ExportBusyState = null | 'pdf' | 'png' | 'docx' | 'zip';

interface ExportMenuProps {
  busy: ExportBusyState;
  onExportPdf: () => void;
  onExportDocx: () => void;
  onExportPng: () => void;
  onExportTxt: () => void;
  onExportJson: () => void;
  onImportJson: () => void;
  onDownloadHtml: () => void;
  onDownloadZip: () => void;
}

export function ExportMenu({
  busy,
  onExportPdf,
  onExportDocx,
  onExportPng,
  onExportTxt,
  onExportJson,
  onImportJson,
  onDownloadHtml,
  onDownloadZip,
}: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [alignLeft, setAlignLeft] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const toggleMenu = () => {
    if (!open && menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      setAlignLeft(rect.right < 272);
    }
    setOpen((prev) => !prev);
  };

  const runAction = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  const isBusy = busy !== null;

  return (
    <div ref={menuRef} className="relative inline-block">
      <button
        type="button"
        onClick={toggleMenu}
        disabled={isBusy}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[12px] font-medium text-zinc-900 transition-colors hover:border-zinc-500 hover:bg-zinc-50 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
      >
        {isBusy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        )}
        <span>{isBusy ? `Exporting ${busy.toUpperCase()}...` : 'Export As...'}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Export format options"
          className={`absolute z-40 mt-1.5 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-zinc-200 bg-white py-1.5 shadow-xl ring-1 ring-zinc-900/5 ${
            alignLeft ? 'left-0 origin-top-left' : 'right-0 origin-top-right'
          }`}
        >
          <p className="px-3 pb-1 pt-1 text-[11px] font-medium text-zinc-400">
            Document &amp; Image
          </p>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onExportPdf)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            <FileText className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex-1 font-medium">PDF Document</span>
            <span className="font-mono text-[11px] text-zinc-400">.pdf</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onExportDocx)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            <FileType className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex-1 font-medium">Word Document</span>
            <span className="font-mono text-[11px] text-zinc-400">.docx</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onExportPng)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            <ImageIcon className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex-1 font-medium">High-Res Image</span>
            <span className="font-mono text-[11px] text-zinc-400">.png</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onExportTxt)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            <AlignLeft className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex-1 font-medium">Plain Text (ATS)</span>
            <span className="font-mono text-[11px] text-zinc-400">.txt</span>
          </button>

          <div className="my-1.5 border-t border-zinc-100" />
          <p className="px-3 pb-1 pt-0.5 text-[11px] font-medium text-zinc-400">
            Web &amp; Template Files
          </p>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onDownloadHtml)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            <Code2 className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex-1 font-medium">Standalone Web File</span>
            <span className="font-mono text-[11px] text-zinc-400">.html</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onDownloadZip)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            <FolderArchive className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex-1 font-medium">Netlify ZIP Bundle</span>
            <span className="font-mono text-[11px] text-zinc-400">.zip</span>
          </button>

          <div className="my-1.5 border-t border-zinc-100" />
          <p className="px-3 pb-1 pt-0.5 text-[11px] font-medium text-zinc-400">
            Client Backup
          </p>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onExportJson)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            <FileJson className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex-1 font-medium">Backup Data</span>
            <span className="font-mono text-[11px] text-zinc-400">.json</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onImportJson)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            <Upload className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex-1 font-medium">Import JSON Backup</span>
          </button>
        </div>
      )}
    </div>
  );
}
