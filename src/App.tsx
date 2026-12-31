import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Printer,
  RotateCcw,
  Download,
  Eraser,
  Pipette,
  FolderArchive,
  FileText,
  Globe,
  FileDown,
  Loader2,
  Upload,
} from 'lucide-react';
import {
  ACCENT_OPTIONS,
  AppMode,
  DEFAULT_RESUME,
  EMPTY_RESUME,
  FONT_OPTIONS,
  FontId,
  PAPER_DIMENSIONS,
  PaperSize,
  ResumeData,
  TEMPLATE_CATALOG,
  TemplateId,
  WorkspaceView,
  getTemplateMeta,
  getTemplatesByMode,
} from './types/resume';
import {
  buildDownloadFilename,
  downloadTemplateZip,
  generateFullHtmlDocument,
  generateReadmeTxt,
  generateResumeCss,
  generateStandaloneHtmlWithLink,
} from './utils/resumeTemplates';
import { ResumeEditor } from './components/ResumeEditor';
import { ResumePreview } from './components/ResumePreview';
import { CodeInspector } from './components/CodeInspector';
import { PrintGuide } from './components/PrintGuide';
import { InfoModal, InfoModalType } from './components/InfoModal';
import { SiteFooter } from './components/SiteFooter';
import { ExportMenu, ExportBusyState } from './components/ExportMenu';
import { PrintOnlyResume } from './components/PrintOnlyResume';
import {
  exportToDocx,
  exportToJsonBackup,
  exportToPdf,
  exportToPlainText,
  exportToPng,
  openPrintableStandaloneTab,
  parseJsonBackup,
} from './utils/exportUtils';

const STORAGE_KEY = 'foliopress_resume_state_v1';

interface StoredState {
  data: ResumeData;
  mode: AppMode;
  template: TemplateId;
  accentId: string;
  customColor: string;
  fontId: FontId;
  paperSize: PaperSize;
}

function hydrateResume(raw?: Partial<ResumeData>): ResumeData {
  return {
    fullName: typeof raw?.fullName === 'string' ? raw.fullName : DEFAULT_RESUME.fullName,
    title: typeof raw?.title === 'string' ? raw.title : DEFAULT_RESUME.title,
    email: typeof raw?.email === 'string' ? raw.email : DEFAULT_RESUME.email,
    phone: typeof raw?.phone === 'string' ? raw.phone : DEFAULT_RESUME.phone,
    location: typeof raw?.location === 'string' ? raw.location : DEFAULT_RESUME.location,
    website: typeof raw?.website === 'string' ? raw.website : DEFAULT_RESUME.website,
    linkedin: typeof raw?.linkedin === 'string' ? raw.linkedin : DEFAULT_RESUME.linkedin,
    summary: typeof raw?.summary === 'string' ? raw.summary : DEFAULT_RESUME.summary,
    photoUrl: typeof raw?.photoUrl === 'string' ? raw.photoUrl : '',
    showPhoto: typeof raw?.showPhoto === 'boolean' ? raw.showPhoto : false,
    photoShape: raw?.photoShape === 'rounded' ? 'rounded' : 'circle',
    skillsFormat: raw?.skillsFormat === 'tags' ? 'tags' : 'categorized',
    experience: Array.isArray(raw?.experience) ? raw.experience : DEFAULT_RESUME.experience,
    education: Array.isArray(raw?.education) ? raw.education : DEFAULT_RESUME.education,
    skills: Array.isArray(raw?.skills) ? raw.skills : DEFAULT_RESUME.skills,
    projects: Array.isArray(raw?.projects) ? raw.projects : DEFAULT_RESUME.projects,
    certifications: Array.isArray(raw?.certifications)
      ? raw.certifications
      : DEFAULT_RESUME.certifications,
    languages: Array.isArray(raw?.languages) ? raw.languages : DEFAULT_RESUME.languages,
  };
}

function loadInitialState(): StoredState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (parsed.data && typeof parsed.data === 'object') {
        const validTemplate = TEMPLATE_CATALOG.some((t) => t.id === parsed.template)
          ? (parsed.template as TemplateId)
          : 'editorial';
        const derivedMode = getTemplateMeta(validTemplate).mode;
        const validAccent =
          parsed.accentId === 'custom' ||
          ACCENT_OPTIONS.some((a) => a.id === parsed.accentId);
        const validFont = FONT_OPTIONS.some((f) => f.id === parsed.fontId);
        const hydrated = hydrateResume(parsed.data);
        const isOldUntouchedSample =
          hydrated.fullName === 'Maya Linwood' &&
          hydrated.email === 'maya.linwood@example.com';
        return {
          data: isOldUntouchedSample ? DEFAULT_RESUME : hydrated,
          mode: parsed.mode === 'portfolio' ? 'portfolio' : derivedMode,
          template: validTemplate,
          accentId: validAccent && parsed.accentId ? parsed.accentId : 'navy',
          customColor:
            typeof parsed.customColor === 'string' &&
            /^#[0-9a-f]{6}$/i.test(parsed.customColor)
              ? parsed.customColor
              : '#0f766e',
          fontId: validFont && parsed.fontId ? parsed.fontId : 'fraunces',
          paperSize: parsed.paperSize === 'a4' ? 'a4' : 'letter',
        };
      }
    }
  } catch {
    // Ignore invalid storage entries and fall back to defaults
  }
  return {
    data: DEFAULT_RESUME,
    mode: 'resume',
    template: 'editorial',
    accentId: 'navy',
    customColor: '#0f766e',
    fontId: 'fraunces',
    paperSize: 'letter',
  };
}

function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [resumeData, setResumeData] = useState<ResumeData>(initial.data);
  const [mode, setMode] = useState<AppMode>(initial.mode);
  const [template, setTemplate] = useState<TemplateId>(initial.template);
  const [accentId, setAccentId] = useState<string>(initial.accentId);
  const [customColor, setCustomColor] = useState<string>(initial.customColor);
  const [fontId, setFontId] = useState<FontId>(initial.fontId);
  const [paperSize, setPaperSize] = useState<PaperSize>(initial.paperSize);
  const [view, setView] = useState<WorkspaceView>('studio');
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [confirmClear, setConfirmClear] = useState(false);
  const [exportBusy, setExportBusy] = useState<ExportBusyState>(null);
  const [activeModal, setActiveModal] = useState<InfoModalType | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const lastTemplateByModeRef = useRef<Record<AppMode, TemplateId>>({
    resume: initial.mode === 'resume' ? initial.template : 'editorial',
    portfolio: initial.mode === 'portfolio' ? initial.template : 'developer',
  });

  // Dynamic canonical & og:url tags for SEO
  useEffect(() => {
    const currentUrl = window.location.origin + window.location.pathname;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', currentUrl);

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', currentUrl);
  }, []);

  useEffect(() => {
    lastTemplateByModeRef.current[mode] = template;
  }, [mode, template]);

  useEffect(() => {
    try {
      const payload: StoredState = {
        data: resumeData,
        mode,
        template,
        accentId,
        customColor,
        fontId,
        paperSize,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage quota or privacy mode fallback
    }
  }, [resumeData, mode, template, accentId, customColor, fontId, paperSize]);

  const showNotice = (message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 2600);
  };

  const handleModeChange = (nextMode: AppMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setTemplate(lastTemplateByModeRef.current[nextMode]);
  };

  const visibleTemplates = useMemo(() => getTemplatesByMode(mode), [mode]);
  const activeMeta = useMemo(() => getTemplateMeta(template), [template]);

  const combinedHtml = useMemo(
    () =>
      generateFullHtmlDocument(
        resumeData,
        template,
        accentId,
        paperSize,
        fontId,
        customColor
      ),
    [resumeData, template, accentId, paperSize, fontId, customColor]
  );

  const standaloneHtml = useMemo(
    () => generateStandaloneHtmlWithLink(resumeData, template, fontId),
    [resumeData, template, fontId]
  );

  const cssCode = useMemo(
    () => generateResumeCss(template, accentId, paperSize, fontId, customColor),
    [template, accentId, paperSize, fontId, customColor]
  );

  const readmeText = useMemo(
    () => generateReadmeTxt(resumeData, template, fontId),
    [resumeData, template, fontId]
  );

  const handleDownloadHtml = () => {
    const filename = buildDownloadFilename(resumeData.fullName, template, 'html');
    triggerFileDownload(combinedHtml, filename, 'text/html;charset=utf-8');
    showNotice(`Downloaded ${filename}`);
  };

  const handleDownloadSplitHtml = () => {
    triggerFileDownload(standaloneHtml, 'index.html', 'text/html;charset=utf-8');
    showNotice('Downloaded index.html');
  };

  const handleDownloadCss = () => {
    triggerFileDownload(cssCode, 'style.css', 'text/css;charset=utf-8');
    showNotice('Downloaded style.css');
  };

  const handleDownloadReadme = () => {
    triggerFileDownload(readmeText, 'README.txt', 'text/plain;charset=utf-8');
    showNotice('Downloaded README.txt');
  };

  const handleDownloadZip = async () => {
    setExportBusy('zip');
    try {
      const filename = await downloadTemplateZip({
        data: resumeData,
        template,
        accentId,
        paperSize,
        fontId,
        customColor,
      });
      showNotice(`Downloaded ${filename}`);
    } catch {
      showNotice('Could not load JSZip from CDN. Check connection or download files individually.');
    } finally {
      setExportBusy(null);
    }
  };

  const getExportContext = () => ({
    data: resumeData,
    mode,
    template,
    accentId,
    customColor,
    fontId,
    paperSize,
    htmlDocument: combinedHtml,
  });

  const handleExportPdf = async () => {
    setExportBusy('pdf');
    try {
      const filename = await exportToPdf(getExportContext());
      showNotice(`Downloaded ${filename}`);
    } catch {
      showNotice('Could not generate PDF. Try the Print button or Download HTML.');
    } finally {
      setExportBusy(null);
    }
  };

  const handleExportPng = async () => {
    setExportBusy('png');
    try {
      const filename = await exportToPng(getExportContext());
      showNotice(`Downloaded ${filename}`);
    } catch {
      showNotice('Could not export PNG image. Please try again.');
    } finally {
      setExportBusy(null);
    }
  };

  const handleExportDocx = async () => {
    setExportBusy('docx');
    try {
      const filename = await exportToDocx(getExportContext());
      showNotice(`Downloaded ${filename}`);
    } catch {
      showNotice('Could not generate Word document. Please try again.');
    } finally {
      setExportBusy(null);
    }
  };

  const handleExportTxt = () => {
    const filename = exportToPlainText(resumeData, template);
    showNotice(`Downloaded ${filename}`);
  };

  const handleExportJson = () => {
    const filename = exportToJsonBackup(getExportContext());
    showNotice(`Saved backup ${filename}`);
  };

  const handleTriggerImportJson = () => {
    jsonImportRef.current?.click();
  };

  const handleImportJsonChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseJsonBackup(text);
      if (restored.data) {
        setResumeData(hydrateResume(restored.data));
      }
      if (restored.template) {
        setTemplate(restored.template);
        setMode(restored.mode ?? getTemplateMeta(restored.template).mode);
      } else if (restored.mode) {
        setMode(restored.mode);
      }
      if (restored.fontId) setFontId(restored.fontId);
      if (restored.paperSize) setPaperSize(restored.paperSize);
      if (restored.customColor) setCustomColor(restored.customColor);
      if (restored.accentId) setAccentId(restored.accentId);
      setConfirmClear(false);
      showNotice(`Imported ${file.name}`);
    } catch {
      showNotice('Invalid JSON backup file. Please pick a FolioPress .json export.');
    }
  };

  const handlePrint = () => {
    // Check if running inside a nested preview iframe where window.print() may be restricted
    let isNestedIframe = false;
    try {
      isNestedIframe = window.self !== window.top;
    } catch {
      isNestedIframe = true;
    }

    if (isNestedIframe) {
      const opened = openPrintableStandaloneTab(combinedHtml);
      if (opened) {
        showNotice('Opened clean print view in a new tab');
        return;
      }
    }

    // Try printing the exact standalone preview iframe first
    if (view === 'studio' && iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.focus();
        iframeRef.current.contentWindow.print();
        return;
      } catch {
        // Fallback below
      }
    }

    // Try main window print using the dedicated hidden PrintOnlyResume container
    try {
      window.focus();
      window.print();
      return;
    } catch {
      // Final fallback: standalone print tab
    }

    if (openPrintableStandaloneTab(combinedHtml)) {
      showNotice('Opened clean print view in a new tab');
    } else {
      showNotice('Use Download PDF or Download HTML to print this resume.');
    }
  };

  const handleLoadSample = () => {
    setResumeData(DEFAULT_RESUME);
    setConfirmClear(false);
    showNotice('Sample data loaded');
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    setResumeData(EMPTY_RESUME);
    setConfirmClear(false);
    showNotice('All fields cleared');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f4f5] text-zinc-900">
      {/* Responsive 3-zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-sm sm:gap-8 sm:px-5 lg:px-6">
        <button
          type="button"
          onClick={() => setView('studio')}
          className="font-display text-[19px] font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 sm:text-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 rounded"
        >
          FolioPress
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-3.5 sm:gap-7"
        >
          {(
            [
              { id: 'studio', label: 'Editor' },
              { id: 'code', label: 'HTML & CSS', mobileLabel: 'Code' },
              { id: 'guide', label: 'Guide' },
            ] as { id: WorkspaceView; label: string; mobileLabel?: string }[]
          ).map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`relative py-1 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 sm:text-[13.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 rounded ${
                  active ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {item.mobileLabel ? (
                  <>
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="sm:hidden">{item.mobileLabel}</span>
                  </>
                ) : (
                  item.label
                )}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-zinc-900"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setActiveModal('services')}
            className="relative py-1 text-[13px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 whitespace-nowrap shrink-0 sm:text-[13.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 rounded"
          >
            Services
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-2 text-[12px] font-medium text-white transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0 sm:px-3.5 sm:text-[12.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Download HTML</span>
            <span className="sm:hidden">HTML</span>
          </button>
        </div>
      </header>

      {/* Top Mode & Template Bar (visible in Editor and HTML & CSS views) */}
      {(view === 'studio' || view === 'code') && (
        <div className="no-print border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 sm:px-5 lg:px-6">
          <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
            {/* Mode Toggle + Active Templates */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <div
                role="tablist"
                aria-label="Builder mode"
                className="inline-flex w-full items-center gap-0.5 rounded-lg bg-zinc-900 p-0.5 text-white sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'resume'}
                  onClick={() => handleModeChange('resume')}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 sm:flex-none ${
                    mode === 'resume'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Printable Resume</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'portfolio'}
                  onClick={() => handleModeChange('portfolio')}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 sm:flex-none ${
                    mode === 'portfolio'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Portfolio Website</span>
                </button>
              </div>

              <div className="studio-scroll -mx-1 overflow-x-auto px-1">
                <div
                  role="tablist"
                  aria-label="Template layout"
                  className="inline-flex min-w-max items-center gap-0.5 rounded-lg bg-zinc-200/75 p-0.5"
                >
                  {visibleTemplates.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      role="tab"
                      title={option.description}
                      aria-selected={template === option.id}
                      onClick={() => setTemplate(option.id)}
                      className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        template === option.id
                          ? 'bg-white text-zinc-900 shadow-sm'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {option.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Secondary Export & Utility Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={exportBusy !== null}
                className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-2.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {exportBusy === 'pdf' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{exportBusy === 'pdf' ? 'Creating PDF...' : 'Download PDF'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[12px] font-medium text-zinc-900 transition-colors hover:border-zinc-500 hover:bg-zinc-50 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={exportBusy !== null}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[12px] font-medium text-zinc-900 transition-colors hover:border-zinc-500 hover:bg-zinc-50 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {exportBusy === 'zip' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FolderArchive className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{exportBusy === 'zip' ? 'Zipping...' : 'Download ZIP'}</span>
              </button>

              <ExportMenu
                busy={exportBusy}
                onExportPdf={handleExportPdf}
                onExportDocx={handleExportDocx}
                onExportPng={handleExportPng}
                onExportTxt={handleExportTxt}
                onExportJson={handleExportJson}
                onImportJson={handleTriggerImportJson}
                onDownloadHtml={handleDownloadHtml}
                onDownloadZip={handleDownloadZip}
              />
            </div>
          </div>

          {/* Style Controls Row (only in Editor view) */}
          {view === 'studio' && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-200/80 pt-2.5">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                {/* Font Selector */}
                <label className="inline-flex items-center gap-1.5 text-[12px] text-zinc-500">
                  <span className="hidden sm:inline">Font</span>
                  <select
                    aria-label="Template font family"
                    value={fontId}
                    onChange={(e) => setFontId(e.target.value as FontId)}
                    disabled={template === 'ats'}
                    className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-zinc-900 focus:border-zinc-900 focus:outline-none disabled:opacity-50"
                  >
                    {FONT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Color Swatches + Custom Picker */}
                <div className="flex items-center gap-2" role="group" aria-label="Accent color">
                  <span className="hidden text-[12px] text-zinc-500 sm:inline">Color</span>
                  <div className="flex items-center gap-1.5">
                    {ACCENT_OPTIONS.map((swatch) => {
                      const selected = accentId === swatch.id;
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() => setAccentId(swatch.id)}
                          title={swatch.label}
                          aria-label={`Set accent color to ${swatch.label}`}
                          aria-pressed={selected}
                          style={{ backgroundColor: swatch.hex }}
                          className={`h-5 w-5 rounded-full transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 ${
                            selected
                              ? 'scale-110 ring-2 ring-zinc-900 ring-offset-2'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                        />
                      );
                    })}

                    <div className="relative flex items-center pl-1">
                      <input
                        ref={colorInputRef}
                        type="color"
                        aria-label="Pick custom accent color"
                        value={customColor}
                        onChange={(e) => {
                          setCustomColor(e.target.value);
                          setAccentId('custom');
                        }}
                        className="sr-only"
                      />
                      <button
                        type="button"
                        onClick={() => colorInputRef.current?.click()}
                        title={`Custom color (${customColor.toUpperCase()})`}
                        aria-label="Choose custom accent color"
                        aria-pressed={accentId === 'custom'}
                        style={
                          accentId === 'custom'
                            ? { backgroundColor: customColor }
                            : undefined
                        }
                        className={`inline-flex h-5 items-center justify-center rounded-full border px-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 ${
                          accentId === 'custom'
                            ? 'w-5 border-transparent text-white ring-2 ring-zinc-900 ring-offset-2'
                            : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500'
                        }`}
                      >
                        <Pipette className="h-3 w-3" aria-hidden="true" />
                      </button>
                      {accentId === 'custom' && (
                        <span className="ml-2 hidden font-mono text-[11px] tabular-nums text-zinc-600 sm:inline">
                          {customColor.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Paper Size Control (Resume Mode only) */}
                {mode === 'resume' && (
                  <div
                    role="group"
                    aria-label="Paper size"
                    className="inline-flex items-center gap-0.5 rounded-lg bg-zinc-200/75 p-0.5"
                  >
                    {(['letter', 'a4'] as PaperSize[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={paperSize === size}
                        onClick={() => setPaperSize(size)}
                        className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          paperSize === size
                            ? 'bg-white text-zinc-900 shadow-sm'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {PAPER_DIMENSIONS[size].label === 'US Letter' ? 'Letter' : 'A4'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTriggerImportJson}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[12px] font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-900 whitespace-nowrap shrink-0"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Import JSON</span>
                </button>

                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[12px] font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-900 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Load Sample Data</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearAll}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    confirmClear
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-red-300 hover:text-red-700'
                  }`}
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{confirmClear ? 'Confirm Clear' : 'Clear All'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      {view === 'studio' && (
        <main className="no-print flex flex-1 flex-col lg:min-h-[620px]">
          {/* Sticky Mobile / Tablet Pane Switcher */}
          <div className="no-print sticky top-14 z-20 flex border-b border-zinc-200 bg-white/95 backdrop-blur-sm lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePane('edit')}
              className={`flex-1 py-3 text-[13.5px] font-medium transition-colors ${
                mobilePane === 'edit'
                  ? 'border-b-2 border-zinc-900 text-zinc-900'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Edit content
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`flex-1 py-3 text-[13.5px] font-medium transition-colors ${
                mobilePane === 'preview'
                  ? 'border-b-2 border-zinc-900 text-zinc-900'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Live preview
            </button>
          </div>

          {/* Split Studio Grid */}
          <div className="grid flex-1 grid-cols-1 lg:h-[calc(100vh-11.5rem)] lg:min-h-[600px] lg:grid-cols-[440px_1fr]">
            <aside
              aria-label="Resume content editor"
              className={`studio-scroll border-zinc-200 bg-white lg:block lg:h-full lg:overflow-y-auto lg:border-r ${
                mobilePane === 'edit' ? 'block' : 'hidden'
              }`}
            >
              <ResumeEditor
                data={resumeData}
                onChange={setResumeData}
                onNotice={showNotice}
              />
            </aside>

            <section
              aria-label="Live template preview"
              className={`lg:block lg:h-full lg:min-h-0 lg:overflow-hidden ${
                mobilePane === 'preview' ? 'block' : 'hidden'
              }`}
            >
              <ResumePreview
                mode={mode}
                htmlDocument={combinedHtml}
                paperSize={paperSize}
                templateLabel={activeMeta.label}
                iframeRef={iframeRef}
              />
            </section>
          </div>
        </main>
      )}

      {view === 'code' && (
        <main className="no-print flex flex-1 flex-col bg-[#f4f4f5]">
          <CodeInspector
            templateLabel={activeMeta.label}
            combinedHtml={combinedHtml}
            standaloneHtml={standaloneHtml}
            cssCode={cssCode}
            readmeText={readmeText}
            isZipping={exportBusy === 'zip'}
            onDownloadCombined={handleDownloadHtml}
            onDownloadHtml={handleDownloadSplitHtml}
            onDownloadCss={handleDownloadCss}
            onDownloadReadme={handleDownloadReadme}
            onDownloadZip={handleDownloadZip}
          />
        </main>
      )}

      {view === 'guide' && (
        <main className="no-print flex-1 bg-white">
          <PrintGuide
            onOpenStudio={() => setView('studio')}
            onDownloadHtml={handleDownloadHtml}
          />
        </main>
      )}

      {/* Hidden JSON Backup File Picker */}
      <input
        ref={jsonImportRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportJsonChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Dedicated Hidden Print-Only Container (pure hex/rgb) */}
      <PrintOnlyResume
        data={resumeData}
        template={template}
        accentId={accentId}
        customColor={customColor}
        fontId={fontId}
      />

      {/* AdSense-Ready Minimal Footer */}
      <SiteFooter onOpenModal={setActiveModal} />

      {/* Legal, Services & Info Modal Popups */}
      <InfoModal
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        onOpenModal={(next) => setActiveModal(next)}
      />

      {/* Subtle transient confirmation notice */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 rounded-md bg-zinc-900 px-4 py-2.5 text-[13px] font-medium text-white shadow-lg"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
