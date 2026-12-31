import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas-pro';
import {
  AlignmentType,
  BorderStyle,
  Document as DocxDocument,
  HeadingLevel,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
} from 'docx';
import {
  ACCENT_OPTIONS,
  AppMode,
  FONT_OPTIONS,
  FontId,
  PAPER_DIMENSIONS,
  PaperSize,
  ResumeData,
  TEMPLATE_CATALOG,
  TemplateId,
} from '../types/resume';
import { buildDownloadFilename, isPortfolioTemplate } from './resumeTemplates';
import { generateVectorResumePdf } from './pdfVectorGenerator';

export interface ExportContext {
  data: ResumeData;
  mode: AppMode;
  template: TemplateId;
  accentId: string;
  customColor: string;
  fontId: FontId;
  paperSize: PaperSize;
  htmlDocument: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  mode: AppMode;
  template: TemplateId;
  accentId: string;
  customColor: string;
  fontId: FontId;
  paperSize: PaperSize;
  data: ResumeData;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function resolveAccentHex(accentId: string, customColor: string, template: TemplateId): string {
  if (template === 'ats') return '111111';
  if (accentId === 'custom' && /^#[0-9a-f]{6}$/i.test(customColor.trim())) {
    return customColor.trim().slice(1).toUpperCase();
  }
  const preset = ACCENT_OPTIONS.find((a) => a.id === accentId) ?? ACCENT_OPTIONS[0];
  return preset.hex.slice(1).toUpperCase();
}

interface CaptureResult {
  canvas: HTMLCanvasElement;
  safeBreakPointsPx: number[];
  rootWidthPx: number;
  rootHeightPx: number;
  backgroundColor: string;
}

async function waitForImages(doc: Document): Promise<void> {
  const images = Array.from(doc.images);
  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        window.setTimeout(done, 2500);
      });
    })
  );
}

function sanitizeColorMixInStyles(doc: Document, fallbackHex: string) {
  // Ensure body and key containers resolve to explicit hex/rgb colors for PDF/PNG rendering
  const win = doc.defaultView;
  if (!win) return;
  const header = doc.querySelector('.site-header') as HTMLElement | null;
  if (header) {
    const isDark = doc.documentElement.getAttribute('data-theme') === 'dark';
    header.style.backgroundColor = isDark ? '#0c0d10' : '#fafafa';
    header.style.backdropFilter = 'none';
  }
  // Remove sticky positioning during offscreen full-page snapshot so headers stay at top
  doc.querySelectorAll('.site-header, .glass-rail').forEach((el) => {
    const htmlEl = el as HTMLElement;
    if (win.getComputedStyle(htmlEl).position === 'sticky') {
      htmlEl.style.position = 'static';
    }
  });
  // Ensure root has concrete background
  if (!doc.body.style.backgroundColor) {
    const computedBg = win.getComputedStyle(doc.body).backgroundColor;
    if (!computedBg || computedBg === 'rgba(0, 0, 0, 0)') {
      doc.body.style.backgroundColor = fallbackHex;
    }
  }
}

function hexToRgbBytes(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return [255, 255, 255];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/**
 * Samples a grid across the canvas to verify actual content was painted
 * (prevents silently downloading blank white/dark PDF or PNG files).
 */
function isCanvasBlank(canvas: HTMLCanvasElement, bgHex: string): boolean {
  if (canvas.width === 0 || canvas.height === 0) return true;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return true;

  const [bgR, bgG, bgB] = hexToRgbBytes(bgHex);
  const cols = 28;
  const rows = 40;
  const stepX = Math.max(1, Math.floor(canvas.width / cols));
  const stepY = Math.max(1, Math.floor(canvas.height / rows));

  let total = 0;
  let nonBg = 0;
  try {
    for (let y = Math.floor(stepY / 2); y < canvas.height; y += stepY) {
      for (let x = Math.floor(stepX / 2); x < canvas.width; x += stepX) {
        const d = ctx.getImageData(x, y, 1, 1).data;
        total += 1;
        if (d[3] === 0) continue;
        const diff =
          Math.abs(d[0] - bgR) + Math.abs(d[1] - bgG) + Math.abs(d[2] - bgB);
        if (diff > 24) {
          nonBg += 1;
          if (nonBg >= 4) return false;
        }
      }
    }
  } catch {
    return true;
  }
  return total === 0 || nonBg < 4;
}

/**
 * Clean 2D canvas fallback for PNG export if html2canvas is blocked or blank
 * inside a strict mobile/sandboxed browser context.
 */
function renderFallbackPngCanvas(ctx: ExportContext): HTMLCanvasElement {
  const { data, template, accentId, customColor } = ctx;
  const accentHex = `#${resolveAccentHex(accentId, customColor, template)}`;
  const isDark = template === 'developer';
  const bg = isDark ? '#0c0d10' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#18181b';
  const muted = isDark ? '#a1a1aa' : '#52525b';
  const rule = isDark ? '#27272a' : '#e4e4e7';

  const width = 1200;
  const padX = 88;
  const maxTextW = width - padX * 2;
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = width;
  tempCanvas.height = 100;
  const measureCtx = tempCanvas.getContext('2d')!;

  const wrap = (text: string, font: string, maxW: number): string[] => {
    measureCtx.font = font;
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureCtx.measureText(candidate).width <= maxW) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  type DrawCmd = () => void;
  const commands: DrawCmd[] = [];
  let y = 76;

  // Name
  const nameFont = '700 48px Georgia, serif';
  const nameLines = wrap(data.fullName.trim() || 'Your Name', nameFont, maxTextW);
  for (const line of nameLines) {
    const yy = y;
    commands.push(() => {
      c.font = nameFont;
      c.fillStyle = isDark ? '#ffffff' : accentHex;
      c.fillText(line, padX, yy);
    });
    y += 60;
  }
  y += 8;

  if (data.title.trim()) {
    const titleFont = '500 24px system-ui, -apple-system, sans-serif';
    const tLines = wrap(data.title.trim(), titleFont, maxTextW);
    for (const line of tLines) {
      const yy = y;
      commands.push(() => {
        c.font = titleFont;
        c.fillStyle = muted;
        c.fillText(line, padX, yy);
      });
      y += 34;
    }
  }

  const contacts = [
    data.location.trim(),
    data.email.trim(),
    data.phone.trim(),
    data.website.trim(),
    data.linkedin.trim(),
  ]
    .filter(Boolean)
    .join('   |   ');
  if (contacts) {
    y += 12;
    const cFont = '400 18px system-ui, -apple-system, sans-serif';
    const cLines = wrap(contacts, cFont, maxTextW);
    for (const line of cLines) {
      const yy = y;
      commands.push(() => {
        c.font = cFont;
        c.fillStyle = muted;
        c.fillText(line, padX, yy);
      });
      y += 26;
    }
  }

  y += 16;
  const ruleY = y;
  commands.push(() => {
    c.fillStyle = accentHex;
    c.fillRect(padX, ruleY, maxTextW, 3);
  });
  y += 40;

  const addSection = (title: string) => {
    y += 12;
    const hy = y;
    commands.push(() => {
      c.font = '700 16px system-ui, -apple-system, sans-serif';
      c.fillStyle = accentHex;
      c.fillText(title.toUpperCase(), padX, hy);
      c.fillStyle = rule;
      c.fillRect(padX, hy + 10, maxTextW, 1.5);
    });
    y += 38;
  };

  if (data.summary.trim()) {
    addSection('Summary');
    const f = '400 19px system-ui, -apple-system, sans-serif';
    for (const line of wrap(data.summary.trim(), f, maxTextW)) {
      const yy = y;
      commands.push(() => {
        c.font = f;
        c.fillStyle = ink;
        c.fillText(line, padX, yy);
      });
      y += 29;
    }
    y += 16;
  }

  if (data.experience.length > 0) {
    addSection('Work Experience');
    for (const exp of data.experience) {
      const ry = y;
      const dates = [exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' – ');
      commands.push(() => {
        c.font = '700 21px system-ui, -apple-system, sans-serif';
        c.fillStyle = ink;
        c.fillText(exp.role || 'Role', padX, ry);
        if (dates) {
          c.font = '400 17px system-ui, -apple-system, sans-serif';
          c.fillStyle = muted;
          const dw = c.measureText(dates).width;
          c.fillText(dates, width - padX - dw, ry);
        }
      });
      y += 26;
      const meta = [exp.company.trim(), exp.location.trim()].filter(Boolean).join(' · ');
      if (meta) {
        const my = y;
        commands.push(() => {
          c.font = 'italic 18px system-ui, -apple-system, sans-serif';
          c.fillStyle = muted;
          c.fillText(meta, padX, my);
        });
        y += 26;
      }
      const bf = '400 18px system-ui, -apple-system, sans-serif';
      for (const b of exp.highlights.map((h) => h.trim()).filter(Boolean)) {
        const lines = wrap(b, bf, maxTextW - 26);
        lines.forEach((line, idx) => {
          const yy = y;
          commands.push(() => {
            c.font = bf;
            c.fillStyle = ink;
            if (idx === 0) {
              c.fillStyle = accentHex;
              c.fillText('•', padX + 4, yy);
              c.fillStyle = ink;
            }
            c.fillText(line, padX + 24, yy);
          });
          y += 26;
        });
      }
      y += 18;
    }
  }

  if (data.projects.length > 0) {
    addSection('Projects');
    for (const pr of data.projects) {
      const py = y;
      commands.push(() => {
        c.font = '700 20px system-ui, -apple-system, sans-serif';
        c.fillStyle = ink;
        c.fillText(pr.name || 'Project', padX, py);
        if (pr.year.trim()) {
          c.font = '400 17px system-ui, -apple-system, sans-serif';
          c.fillStyle = muted;
          c.fillText(pr.year.trim(), width - padX - c.measureText(pr.year.trim()).width, py);
        }
      });
      y += 26;
      if (pr.roleOrStack?.trim()) {
        const sy = y;
        commands.push(() => {
          c.font = '500 17px system-ui, -apple-system, sans-serif';
          c.fillStyle = accentHex;
          c.fillText(pr.roleOrStack!, padX, sy);
        });
        y += 24;
      }
      if (pr.description.trim()) {
        const df = '400 18px system-ui, -apple-system, sans-serif';
        for (const line of wrap(pr.description.trim(), df, maxTextW)) {
          const yy = y;
          commands.push(() => {
            c.font = df;
            c.fillStyle = ink;
            c.fillText(line, padX, yy);
          });
          y += 25;
        }
      }
      y += 14;
    }
  }

  if (data.education.length > 0) {
    addSection('Education');
    for (const edu of data.education) {
      const ey = y;
      commands.push(() => {
        c.font = '700 20px system-ui, -apple-system, sans-serif';
        c.fillStyle = ink;
        c.fillText(edu.degree || 'Degree', padX, ey);
        if (edu.period.trim()) {
          c.font = '400 17px system-ui, -apple-system, sans-serif';
          c.fillStyle = muted;
          c.fillText(edu.period.trim(), width - padX - c.measureText(edu.period.trim()).width, ey);
        }
      });
      y += 26;
      const meta = [edu.school.trim(), edu.location.trim()].filter(Boolean).join(' · ');
      if (meta) {
        const my = y;
        commands.push(() => {
          c.font = '400 18px system-ui, -apple-system, sans-serif';
          c.fillStyle = muted;
          c.fillText(meta, padX, my);
        });
        y += 26;
      }
      y += 10;
    }
  }

  const validSkills = data.skills.filter((s) => s.category.trim() || s.items.trim());
  if (validSkills.length > 0) {
    addSection('Skills');
    const sf = '400 18px system-ui, -apple-system, sans-serif';
    for (const sk of validSkills) {
      const txt = `${sk.category ? `${sk.category}: ` : ''}${sk.items}`;
      for (const line of wrap(txt, sf, maxTextW)) {
        const yy = y;
        commands.push(() => {
          c.font = sf;
          c.fillStyle = ink;
          c.fillText(line, padX, yy);
        });
        y += 26;
      }
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.max(1500, y + 72);
  const c = canvas.getContext('2d')!;
  c.fillStyle = bg;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = accentHex;
  c.fillRect(0, 0, canvas.width, 8);
  commands.forEach((fn) => fn());
  return canvas;
}

async function captureDocumentToCanvas(ctx: ExportContext): Promise<CaptureResult> {
  const isPortfolio = isPortfolioTemplate(ctx.template);
  const targetWidth = isPortfolio ? 1160 : PAPER_DIMENSIONS[ctx.paperSize].widthPx;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  // Keep opacity: 1 and inside viewport behind the opaque app shell so Chromium paints all pixels
  iframe.style.position = 'fixed';
  iframe.style.left = '0';
  iframe.style.top = '0';
  iframe.style.width = `${targetWidth}px`;
  iframe.style.height = '1200px';
  iframe.style.border = '0';
  iframe.style.zIndex = '-1';
  iframe.style.opacity = '1';
  iframe.style.visibility = 'visible';
  iframe.style.pointerEvents = 'none';

  // Strip <script> tags and inline event handlers for safe static rendering
  const staticHtml = ctx.htmlDocument
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, '');

  document.body.appendChild(iframe);

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => resolve(), 3500);
      iframe.onload = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      iframe.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Preview frame failed to load'));
      };
      iframe.srcdoc = staticHtml;
    });

    const doc = iframe.contentDocument;
    if (!doc || !doc.body) {
      throw new Error('Could not access document frame for rendering');
    }

    if (ctx.template === 'developer') {
      doc.documentElement.setAttribute('data-theme', 'dark');
    }

    if (doc.fonts && doc.fonts.ready) {
      await Promise.race([
        doc.fonts.ready,
        new Promise<void>((resolve) => window.setTimeout(resolve, 2500)),
      ]);
    }
    await waitForImages(doc);

    const bgHex =
      ctx.template === 'developer'
        ? '#0c0d10'
        : ctx.template === 'glass'
          ? '#f2f4f7'
          : '#ffffff';

    const rootEl = (isPortfolio
      ? doc.body
      : (doc.querySelector('.resume') as HTMLElement | null) ?? doc.body) as HTMLElement;

    // Force full target width with zero outer centering offset so capture coordinates start at (0, 0)
    doc.documentElement.style.backgroundColor = bgHex;
    doc.body.style.backgroundColor = bgHex;
    doc.body.style.margin = '0';
    doc.body.style.padding = '0';
    if (!isPortfolio) {
      rootEl.style.width = `${targetWidth}px`;
      rootEl.style.maxWidth = 'none';
      rootEl.style.margin = '0';
      rootEl.style.boxShadow = 'none';
    }

    sanitizeColorMixInStyles(doc, bgHex);

    const measuredHeight = Math.max(
      doc.documentElement.scrollHeight,
      doc.body.scrollHeight,
      rootEl.scrollHeight,
      isPortfolio ? 900 : PAPER_DIMENSIONS[ctx.paperSize].heightPx
    );
    iframe.style.height = `${measuredHeight}px`;

    // Let layout settle across two animation frames
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => window.setTimeout(resolve, 60))
      )
    );

    const rootRect = rootEl.getBoundingClientRect();
    const blockSelectors = [
      '.header',
      '.entry',
      '.skill-row',
      '.skill-tag',
      '.cert-row',
      '.lang-item',
      '.exp-item',
      '.edu-item',
      '.project-card',
      '.showcase-card',
      '.skill-card',
      '.contact-card',
      '.contact-banner',
      '.section-head',
      '.section-label',
      '.split-bottom',
      '.sidebar-section',
    ].join(',');

    // Collect top edges of blocks as safe cut points AND record full block spans so no cut slices inside a block
    const safeBreaksSet = new Set<number>();
    const protectedRanges: Array<{ top: number; bottom: number; isHeading: boolean }> = [];
    doc.querySelectorAll(blockSelectors).forEach((node) => {
      const rect = node.getBoundingClientRect();
      const top = Math.round(rect.top - rootRect.top);
      const bottom = Math.round(rect.bottom - rootRect.top);
      if (bottom <= top + 2) return;
      const isHeading = node.classList.contains('section-head') || node.classList.contains('section-label');
      if (top > 12) safeBreaksSet.add(top);
      if (bottom > 12 && !isHeading) safeBreaksSet.add(bottom);
      protectedRanges.push({ top, bottom, isHeading });
    });

    // Exclude break points that fall strictly inside a non-heading block or right after a heading
    const filteredBreaks = Array.from(safeBreaksSet)
      .filter((bp) => {
        for (const r of protectedRanges) {
          if (r.isHeading && bp >= r.top && bp <= r.bottom + 48) return false;
          if (!r.isHeading && r.bottom - r.top < 720 && bp > r.top + 2 && bp < r.bottom - 2) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => a - b);

    const scale = 2;
    const canvas = await html2canvas(rootEl, {
      scale,
      useCORS: true,
      allowTaint: false,
      backgroundColor: bgHex,
      x: 0,
      y: 0,
      scrollX: 0,
      scrollY: 0,
      width: targetWidth,
      height: measuredHeight,
      windowWidth: targetWidth,
      windowHeight: measuredHeight,
      foreignObjectRendering: false,
      logging: false,
    });

    return {
      canvas,
      safeBreakPointsPx: filteredBreaks,
      rootWidthPx: targetWidth,
      rootHeightPx: Math.round(canvas.height / scale),
      backgroundColor: bgHex,
    };
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}

export async function exportToPdf(ctx: ExportContext): Promise<string> {
  // Always use the native vector PDF engine for Printable Resumes:
  // real selectable text, crisp vectors, zero blank pages, exact A4/Letter sizing.
  if (!isPortfolioTemplate(ctx.template)) {
    return generateVectorResumePdf(ctx);
  }

  // For Portfolio Website templates, try high-res visual capture first;
  // automatically fall back to the vector PDF if capture throws or returns blank.
  try {
    const { canvas, safeBreakPointsPx, rootWidthPx, backgroundColor } =
      await captureDocumentToCanvas(ctx);

    if (isCanvasBlank(canvas, backgroundColor)) {
      return generateVectorResumePdf(ctx);
    }

    const isLetter = ctx.paperSize === 'letter';
    const pageWidthMm = isLetter ? 215.9 : 210;
    const pageHeightMm = isLetter ? 279.4 : 297;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: isLetter ? 'letter' : 'a4',
      compress: true,
    });

    const scale = canvas.width / rootWidthPx;
    const pxPerMm = canvas.width / pageWidthMm;
    const pageHeightCanvasPx = Math.floor(pageHeightMm * pxPerMm);
    const totalHeightPx = canvas.height;

    if (totalHeightPx <= pageHeightCanvasPx * 1.02) {
      const renderHeightMm = Math.min(pageHeightMm, totalHeightPx / pxPerMm);
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      pdf.setFillColor(backgroundColor);
      pdf.rect(0, 0, pageWidthMm, pageHeightMm, 'F');
      pdf.addImage(imgData, 'JPEG', 0, 0, pageWidthMm, renderHeightMm, undefined, 'FAST');
    } else {
      const safeBreaksCanvasPx = safeBreakPointsPx.map((bp) => Math.round(bp * scale));
      const marginTopMm = 10;
      const marginBottomMm = 10;
      const usableHeightPx = Math.floor((pageHeightMm - marginTopMm - marginBottomMm) * pxPerMm);
      const firstPageUsablePx = Math.floor((pageHeightMm - marginBottomMm) * pxPerMm);
      let currentY = 0;
      let pageIndex = 0;
      const minSlicePx = Math.floor(usableHeightPx * 0.35);

      while (currentY < totalHeightPx - 8) {
        if (pageIndex > 0) {
          pdf.addPage(isLetter ? 'letter' : 'a4', 'portrait');
        }
        const maxSliceEnd = Math.min(
          totalHeightPx,
          currentY + (pageIndex === 0 ? firstPageUsablePx : usableHeightPx)
        );
        let sliceEnd = maxSliceEnd;
        if (maxSliceEnd < totalHeightPx) {
          const candidates = safeBreaksCanvasPx.filter(
            (bp) => bp > currentY + minSlicePx && bp <= maxSliceEnd
          );
          if (candidates.length > 0) {
            sliceEnd = candidates[candidates.length - 1];
          }
        }
        const sliceHeightPx = Math.max(1, sliceEnd - currentY);
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = sliceHeightPx;
        const sliceCtx = sliceCanvas.getContext('2d');
        if (sliceCtx) {
          sliceCtx.fillStyle = backgroundColor;
          sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          sliceCtx.drawImage(
            canvas,
            0,
            currentY,
            canvas.width,
            sliceHeightPx,
            0,
            0,
            canvas.width,
            sliceHeightPx
          );
        }
        pdf.setFillColor(backgroundColor);
        pdf.rect(0, 0, pageWidthMm, pageHeightMm, 'F');
        const offsetTopMm = pageIndex === 0 ? 0 : marginTopMm;
        pdf.addImage(
          sliceCanvas.toDataURL('image/jpeg', 0.94),
          'JPEG',
          0,
          offsetTopMm,
          pageWidthMm,
          sliceHeightPx / pxPerMm,
          undefined,
          'FAST'
        );
        currentY = sliceEnd;
        pageIndex += 1;
        if (pageIndex > 12) break;
      }
    }

    const filename = buildDownloadFilename(ctx.data.fullName, ctx.template, 'html').replace(
      /\.html$/,
      '.pdf'
    );
    pdf.save(filename);
    return filename;
  } catch {
    return generateVectorResumePdf(ctx);
  }
}

export async function exportToPng(ctx: ExportContext): Promise<string> {
  let finalCanvas: HTMLCanvasElement;
  try {
    const { canvas, backgroundColor } = await captureDocumentToCanvas(ctx);
    finalCanvas = isCanvasBlank(canvas, backgroundColor) ? renderFallbackPngCanvas(ctx) : canvas;
  } catch {
    finalCanvas = renderFallbackPngCanvas(ctx);
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    finalCanvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) {
    throw new Error('Could not generate PNG image');
  }
  const baseName = buildDownloadFilename(ctx.data.fullName, ctx.template, 'html').replace(
    /\.html$/,
    ''
  );
  const filename = `${baseName}.png`;
  downloadBlob(blob, filename);
  return filename;
}

export async function exportToDocx(ctx: ExportContext): Promise<string> {
  const { data, template, accentId, customColor } = ctx;
  const accentHex = resolveAccentHex(accentId, customColor, template);
  const fontFamily =
    template === 'ats'
      ? 'Arial'
      : ctx.fontId === 'georgia' || ctx.fontId === 'merriweather'
        ? 'Georgia'
        : ctx.fontId === 'roboto'
          ? 'Roboto'
          : 'Calibri';

  const makeSectionHeading = (text: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 260, after: 110 },
      border: {
        bottom: {
          color: accentHex,
          space: 4,
          style: BorderStyle.SINGLE,
          size: 8,
        },
      },
      keepNext: true,
      children: [
        new TextRun({
          text: text.toUpperCase(),
          bold: true,
          size: 20,
          color: accentHex,
          font: fontFamily,
        }),
      ],
    });

  const makeRightAlignedHeader = (leftTitle: string, rightDate: string, subtitle?: string) => {
    const out: Paragraph[] = [
      new Paragraph({
        tabStops: [{ type: TabStopType.RIGHT, position: 9800 }],
        spacing: { before: 120, after: subtitle ? 20 : 60 },
        keepNext: true,
        children: [
          new TextRun({
            text: leftTitle,
            bold: true,
            size: 22,
            color: '18181B',
            font: fontFamily,
          }),
          ...(rightDate
            ? [
                new TextRun({
                  text: `\t${rightDate}`,
                  size: 19,
                  color: '52525B',
                  font: fontFamily,
                }),
              ]
            : []),
        ],
      }),
    ];
    if (subtitle) {
      out.push(
        new Paragraph({
          spacing: { after: 60 },
          keepNext: true,
          children: [
            new TextRun({
              text: subtitle,
              italics: true,
              size: 19,
              color: '52525B',
              font: fontFamily,
            }),
          ],
        })
      );
    }
    return out;
  };

  const contactParts = [
    data.location.trim(),
    data.email.trim(),
    data.phone.trim(),
    data.website.trim(),
    data.linkedin.trim(),
  ].filter(Boolean);

  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: data.fullName.trim() || 'Your Name',
          bold: true,
          size: 40,
          color: accentHex,
          font: fontFamily,
        }),
      ],
    }),
  ];

  if (data.title.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: data.title.trim(),
            bold: true,
            size: 23,
            color: '3F3F46',
            font: fontFamily,
          }),
        ],
      })
    );
  }

  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        border: {
          bottom: {
            color: 'D4D4D8',
            space: 6,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
        children: [
          new TextRun({
            text: contactParts.join('  |  '),
            size: 19,
            color: '52525B',
            font: fontFamily,
          }),
        ],
      })
    );
  }

  if (data.summary.trim()) {
    children.push(makeSectionHeading('Summary'));
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: data.summary.trim(),
            size: 20,
            color: '27272A',
            font: fontFamily,
          }),
        ],
      })
    );
  }

  if (data.experience.length > 0) {
    children.push(makeSectionHeading('Work Experience'));
    for (const exp of data.experience) {
      const dateStr = [exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' – ');
      const sub = [exp.company.trim(), exp.location.trim()].filter(Boolean).join(' · ');
      children.push(...makeRightAlignedHeader(exp.role || 'Role', dateStr, sub));
      for (const bullet of exp.highlights.map((b) => b.trim()).filter(Boolean)) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: bullet,
                size: 20,
                color: '27272A',
                font: fontFamily,
              }),
            ],
          })
        );
      }
    }
  }

  if (data.projects.length > 0) {
    children.push(makeSectionHeading('Projects'));
    for (const pr of data.projects) {
      const sub = [pr.roleOrStack?.trim(), pr.link.trim()].filter(Boolean).join(' · ');
      children.push(...makeRightAlignedHeader(pr.name || 'Project', pr.year.trim(), sub));
      if (pr.description.trim()) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: pr.description.trim(),
                size: 20,
                color: '27272A',
                font: fontFamily,
              }),
            ],
          })
        );
      }
    }
  }

  if (data.education.length > 0) {
    children.push(makeSectionHeading('Education'));
    for (const edu of data.education) {
      const sub = [edu.school.trim(), edu.location.trim()].filter(Boolean).join(' · ');
      children.push(...makeRightAlignedHeader(edu.degree || 'Degree', edu.period.trim(), sub));
      if (edu.details.trim()) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: edu.details.trim(),
                size: 20,
                color: '3F3F46',
                font: fontFamily,
              }),
            ],
          })
        );
      }
    }
  }

  if (data.skills.length > 0) {
    children.push(makeSectionHeading('Skills'));
    for (const sk of data.skills.filter((s) => s.category.trim() || s.items.trim())) {
      const levelStr = sk.level?.trim() ? ` (${sk.level.trim()})` : '';
      children.push(
        new Paragraph({
          spacing: { after: 55 },
          children: [
            ...(sk.category.trim()
              ? [
                  new TextRun({
                    text: `${sk.category.trim()}${levelStr}: `,
                    bold: true,
                    size: 20,
                    color: '18181B',
                    font: fontFamily,
                  }),
                ]
              : []),
            new TextRun({
              text: sk.items.trim(),
              size: 20,
              color: '27272A',
              font: fontFamily,
            }),
          ],
        })
      );
    }
  }

  if (data.certifications.length > 0) {
    children.push(makeSectionHeading('Certifications'));
    for (const cert of data.certifications.filter((c) => c.name.trim() || c.issuer.trim())) {
      const sub = [cert.issuer.trim(), cert.link?.trim()].filter(Boolean).join(' · ');
      children.push(...makeRightAlignedHeader(cert.name || 'Certification', cert.year.trim(), sub));
    }
  }

  if (data.languages.length > 0) {
    children.push(makeSectionHeading('Languages'));
    const langLine = data.languages
      .filter((l) => l.name.trim())
      .map((l) => (l.proficiency.trim() ? `${l.name.trim()} (${l.proficiency.trim()})` : l.name.trim()))
      .join('   ·   ');
    if (langLine) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: langLine,
              size: 20,
              color: '27272A',
              font: fontFamily,
            }),
          ],
        })
      );
    }
  }

  const wordDoc = new DocxDocument({
    creator: data.fullName || 'FolioPress',
    title: [data.fullName || 'Resume', data.title].filter(Boolean).join(' — '),
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              bottom: 720,
              left: 780,
              right: 780,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  const filename = buildDownloadFilename(data.fullName, template, 'html').replace(
    /\.html$/,
    '.docx'
  );
  downloadBlob(blob, filename);
  return filename;
}

export function exportToPlainText(data: ResumeData, template: TemplateId): string {
  const lines: string[] = [];
  const rule = '----------------------------------------------------------------';

  lines.push((data.fullName.trim() || 'YOUR NAME').toUpperCase());
  if (data.title.trim()) lines.push(data.title.trim());

  const contacts = [
    data.location.trim(),
    data.email.trim(),
    data.phone.trim(),
    data.website.trim(),
    data.linkedin.trim(),
  ].filter(Boolean);
  if (contacts.length > 0) {
    lines.push(contacts.join(' | '));
  }

  if (data.summary.trim()) {
    lines.push('', 'SUMMARY', rule, data.summary.trim());
  }

  if (data.experience.length > 0) {
    lines.push('', 'WORK EXPERIENCE', rule);
    for (const exp of data.experience) {
      const dates = [exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' - ');
      const header = [exp.role.trim(), dates ? `(${dates})` : ''].filter(Boolean).join(' ');
      const meta = [exp.company.trim(), exp.location.trim()].filter(Boolean).join(' | ');
      lines.push(header);
      if (meta) lines.push(meta);
      for (const b of exp.highlights.map((h) => h.trim()).filter(Boolean)) {
        lines.push(`  - ${b}`);
      }
      lines.push('');
    }
  }

  if (data.projects.length > 0) {
    lines.push('PROJECTS', rule);
    for (const pr of data.projects) {
      const head = [pr.name.trim(), pr.year.trim() ? `(${pr.year.trim()})` : '']
        .filter(Boolean)
        .join(' ');
      lines.push(head);
      if (pr.roleOrStack?.trim()) lines.push(`  Role/Stack: ${pr.roleOrStack.trim()}`);
      if (pr.link.trim()) lines.push(`  Link: ${pr.link.trim()}`);
      if (pr.description.trim()) lines.push(`  ${pr.description.trim()}`);
      lines.push('');
    }
  }

  if (data.education.length > 0) {
    lines.push('EDUCATION', rule);
    for (const edu of data.education) {
      const head = [edu.degree.trim(), edu.period.trim() ? `(${edu.period.trim()})` : '']
        .filter(Boolean)
        .join(' ');
      lines.push(head);
      const meta = [edu.school.trim(), edu.location.trim()].filter(Boolean).join(' | ');
      if (meta) lines.push(`  ${meta}`);
      if (edu.details.trim()) lines.push(`  ${edu.details.trim()}`);
      lines.push('');
    }
  }

  if (data.skills.length > 0) {
    lines.push('SKILLS', rule);
    for (const sk of data.skills.filter((s) => s.category.trim() || s.items.trim())) {
      const lvl = sk.level?.trim() ? ` (${sk.level.trim()})` : '';
      lines.push(`  ${sk.category.trim() || 'Skills'}${lvl}: ${sk.items.trim()}`);
    }
    lines.push('');
  }

  if (data.certifications.length > 0) {
    lines.push('CERTIFICATIONS', rule);
    for (const cert of data.certifications.filter((c) => c.name.trim() || c.issuer.trim())) {
      const parts = [cert.name.trim(), cert.issuer.trim(), cert.year.trim()].filter(Boolean);
      lines.push(`  - ${parts.join(' | ')}`);
      if (cert.link?.trim()) lines.push(`    ${cert.link.trim()}`);
    }
    lines.push('');
  }

  if (data.languages.length > 0) {
    lines.push('LANGUAGES', rule);
    for (const lang of data.languages.filter((l) => l.name.trim())) {
      lines.push(
        `  - ${lang.name.trim()}${lang.proficiency.trim() ? `: ${lang.proficiency.trim()}` : ''}`
      );
    }
    lines.push('');
  }

  const content = lines.join('\n').trim() + '\n';
  const filename = buildDownloadFilename(data.fullName, template, 'html').replace(
    /\.html$/,
    '-ats.txt'
  );
  downloadBlob(new Blob([content], { type: 'text/plain;charset=utf-8' }), filename);
  return filename;
}

export function exportToJsonBackup(ctx: Omit<ExportContext, 'htmlDocument'>): string {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    mode: ctx.mode,
    template: ctx.template,
    accentId: ctx.accentId,
    customColor: ctx.customColor,
    fontId: ctx.fontId,
    paperSize: ctx.paperSize,
    data: ctx.data,
  };
  const filename = buildDownloadFilename(ctx.data.fullName, ctx.template, 'html').replace(
    /\.html$/,
    '-backup.json'
  );
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }),
    filename
  );
  return filename;
}

export function parseJsonBackup(rawText: string): Partial<BackupPayload> {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure');
  }

  // Support both wrapped FolioPress backups ({ data: {...} }) and raw ResumeData JSON
  const dataCandidate =
    parsed.data && typeof parsed.data === 'object'
      ? (parsed.data as ResumeData)
      : (parsed as unknown as ResumeData);

  if (
    typeof dataCandidate.fullName !== 'string' &&
    typeof dataCandidate.title !== 'string' &&
    !Array.isArray(dataCandidate.experience)
  ) {
    throw new Error('File does not look like a FolioPress resume backup');
  }

  const template =
    typeof parsed.template === 'string' &&
    TEMPLATE_CATALOG.some((t) => t.id === parsed.template)
      ? (parsed.template as TemplateId)
      : undefined;

  const fontId =
    typeof parsed.fontId === 'string' && FONT_OPTIONS.some((f) => f.id === parsed.fontId)
      ? (parsed.fontId as FontId)
      : undefined;

  const mode: AppMode | undefined =
    parsed.mode === 'resume' || parsed.mode === 'portfolio' ? parsed.mode : undefined;

  const paperSize: PaperSize | undefined =
    parsed.paperSize === 'letter' || parsed.paperSize === 'a4' ? parsed.paperSize : undefined;

  const accentId =
    typeof parsed.accentId === 'string' &&
    (parsed.accentId === 'custom' || ACCENT_OPTIONS.some((a) => a.id === parsed.accentId))
      ? parsed.accentId
      : undefined;

  const customColor =
    typeof parsed.customColor === 'string' && /^#[0-9a-f]{6}$/i.test(parsed.customColor)
      ? parsed.customColor
      : undefined;

  return {
    mode,
    template,
    fontId,
    paperSize,
    accentId,
    customColor,
    data: dataCandidate,
  };
}

export function openPrintableStandaloneTab(htmlDocument: string): boolean {
  try {
    // Inject a small non-blocking print hint script strictly for the standalone print view tab
    const withPrintReady = htmlDocument.replace(
      '</body>',
      `    <script>
      window.addEventListener('load', function () {
        setTimeout(function () {
          try { window.print(); } catch (e) {}
        }, 350);
      });
    </script>
  </body>`
    );
    const blob = new Blob([withPrintReady], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  } catch {
    return false;
  }
}
