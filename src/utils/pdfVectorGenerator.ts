import { jsPDF } from 'jspdf';
import {
  ACCENT_OPTIONS,
  FontId,
  PaperSize,
  ResumeData,
  TemplateId,
} from '../types/resume';
import { buildDownloadFilename } from './resumeTemplates';

export interface VectorPdfInput {
  data: ResumeData;
  template: TemplateId;
  accentId: string;
  customColor: string;
  fontId: FontId;
  paperSize: PaperSize;
}

type RgbTuple = [number, number, number];

function hexToRgb(hex: string, fallback: RgbTuple = [30, 58, 95]): RgbTuple {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return fallback;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixWithWhite(rgb: RgbTuple, whiteRatio = 0.92): RgbTuple {
  const mix = (c: number) => Math.round(c * (1 - whiteRatio) + 255 * whiteRatio);
  return [mix(rgb[0]), mix(rgb[1]), mix(rgb[2])];
}

function resolveAccentRgb(
  accentId: string,
  customColor: string,
  template: TemplateId
): { hex: string; rgb: RgbTuple; tintRgb: RgbTuple } {
  if (template === 'ats') {
    return { hex: '#111111', rgb: [17, 17, 17], tintRgb: [244, 244, 245] };
  }
  const hex =
    accentId === 'custom' && /^#[0-9a-f]{6}$/i.test(customColor.trim())
      ? customColor.trim()
      : (ACCENT_OPTIONS.find((a) => a.id === accentId) ?? ACCENT_OPTIONS[0]).hex;
  const rgb = hexToRgb(hex);
  return { hex, rgb, tintRgb: mixWithWhite(rgb, 0.92) };
}

function normalizeUrl(raw: string, type: 'url' | 'email' | 'phone'): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (type === 'email') return `mailto:${trimmed.replace(/^mailto:/i, '')}`;
  if (type === 'phone') {
    const clean = trimmed.replace(/[^\d+()-]/g, '');
    return clean ? `tel:${clean}` : null;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

/**
 * Normalizes typography so built-in jsPDF WinAnsi fonts render punctuation cleanly
 * without missing glyph boxes.
 */
function safePdfText(raw: string): string {
  return (raw || '')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, ' | ')
    .replace(/\u2022/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
}

async function preparePhotoDataUrl(
  photoUrl: string,
  shape: 'circle' | 'rounded'
): Promise<string | null> {
  const src = photoUrl.trim();
  if (!src) return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 2500);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);

        ctx.save();
        ctx.beginPath();
        if (shape === 'rounded') {
          const r = 34;
          ctx.moveTo(r, 0);
          ctx.lineTo(size - r, 0);
          ctx.quadraticCurveTo(size, 0, size, r);
          ctx.lineTo(size, size - r);
          ctx.quadraticCurveTo(size, size, size - r, size);
          ctx.lineTo(r, size);
          ctx.quadraticCurveTo(0, size, 0, size - r);
          ctx.lineTo(0, r);
          ctx.quadraticCurveTo(0, 0, r, 0);
        } else {
          ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        }
        ctx.closePath();
        ctx.clip();

        // Object-fit cover aligned to top-center for portraits
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        let drawW = size;
        let drawH = size;
        let dx = 0;
        let dy = 0;
        if (aspect > 1) {
          drawW = size * aspect;
          dx = -(drawW - size) / 2;
        } else {
          drawH = size / Math.max(0.01, aspect);
          dy = -(drawH - size) * 0.15;
        }
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();

        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };

    img.src = src;
  });
}

function getFontPair(fontId: FontId, template: TemplateId): {
  heading: 'times' | 'helvetica';
  body: 'times' | 'helvetica';
} {
  if (template === 'ats' || template === 'minimalist') {
    return { heading: 'helvetica', body: 'helvetica' };
  }
  if (template === 'executive' || template === 'editorial') {
    if (fontId === 'inter' || fontId === 'roboto') {
      return { heading: 'helvetica', body: 'helvetica' };
    }
    return { heading: 'times', body: fontId === 'georgia' || fontId === 'merriweather' ? 'times' : 'helvetica' };
  }
  if (fontId === 'georgia' || fontId === 'merriweather') {
    return { heading: 'times', body: 'times' };
  }
  if (fontId === 'fraunces' || fontId === 'playfair') {
    return { heading: 'times', body: 'helvetica' };
  }
  return { heading: 'helvetica', body: 'helvetica' };
}

function drawSidebarTemplate(
  pdf: jsPDF,
  data: ResumeData,
  accentRgb: RgbTuple,
  tintRgb: RgbTuple,
  fonts: { heading: 'times' | 'helvetica'; body: 'times' | 'helvetica' },
  photoDataUrl: string | null,
  pageW: number,
  pageH: number
) {
  const sidebarW = Math.round(pageW * 0.315 * 10) / 10;
  const sidePadX = 11;
  const sideTextW = sidebarW - sidePadX * 2;
  const mainX = sidebarW + 13;
  const mainPadR = 14;
  const mainW = pageW - mainX - mainPadR;
  const topY = 16;
  const bottomLimit = pageH - 14;

  const paintPageBackground = () => {
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageW, pageH, 'F');
    pdf.setFillColor(tintRgb[0], tintRgb[1], tintRgb[2]);
    pdf.rect(0, 0, sidebarW, pageH, 'F');
    pdf.setDrawColor(220, 224, 230);
    pdf.setLineWidth(0.3);
    pdf.line(sidebarW, 0, sidebarW, pageH);
    // Subtle top accent bar across the sidebar
    pdf.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    pdf.rect(0, 0, sidebarW, 2.2, 'F');
  };

  paintPageBackground();

  // --- LEFT SIDEBAR CONTENT (Page 1, flows down safely) ---
  let sy = topY;

  if (photoDataUrl) {
    const imgSize = 25;
    pdf.addImage(photoDataUrl, 'PNG', sidePadX, sy, imgSize, imgSize);
    sy += imgSize + 6;
  }

  // Name & Role inside sidebar
  const fullName = safePdfText(data.fullName.trim() || 'Your Name');
  pdf.setFont(fonts.heading, 'bold');
  pdf.setFontSize(17);
  pdf.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  const nameLines = pdf.splitTextToSize(fullName, sideTextW) as string[];
  sy += 5.0;
  let lastSideNameBaseline = sy;
  for (let i = 0; i < nameLines.length; i++) {
    pdf.text(nameLines[i], sidePadX, sy);
    lastSideNameBaseline = sy;
    if (i < nameLines.length - 1) sy += 6.8;
  }

  if (data.title.trim()) {
    // Clear visual gap between name baseline and role title top (~3.2mm whitespace)
    sy = lastSideNameBaseline + 5.6;
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.2);
    pdf.setTextColor(63, 63, 70);
    const titleLines = pdf.splitTextToSize(safePdfText(data.title.trim()), sideTextW) as string[];
    for (let i = 0; i < titleLines.length; i++) {
      pdf.text(titleLines[i], sidePadX, sy);
      if (i < titleLines.length - 1) sy += 4.2;
    }
  }

  sy += 8.0;

  const drawSideHeading = (title: string) => {
    sy += 2;
    pdf.setFont(fonts.body, 'bold');
    pdf.setFontSize(7.8);
    pdf.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    pdf.text(safePdfText(title.toUpperCase()), sidePadX, sy);
    sy += 1.8;
    pdf.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    pdf.setLineWidth(0.3);
    pdf.line(sidePadX, sy, sidePadX + sideTextW, sy);
    sy += 4.2;
  };

  // Contact
  const contactEntries: Array<{ label: string; value: string; url: string | null }> = [];
  if (data.email.trim()) contactEntries.push({ label: 'EMAIL', value: data.email.trim(), url: normalizeUrl(data.email, 'email') });
  if (data.phone.trim()) contactEntries.push({ label: 'PHONE', value: data.phone.trim(), url: normalizeUrl(data.phone, 'phone') });
  if (data.location.trim()) contactEntries.push({ label: 'LOCATION', value: data.location.trim(), url: null });
  if (data.website.trim()) contactEntries.push({ label: 'WEBSITE', value: data.website.trim(), url: normalizeUrl(data.website, 'url') });
  if (data.linkedin.trim()) contactEntries.push({ label: 'LINKEDIN', value: data.linkedin.trim(), url: normalizeUrl(data.linkedin, 'url') });

  if (contactEntries.length > 0) {
    drawSideHeading('Contact');
    for (const item of contactEntries) {
      if (sy > bottomLimit - 8) break;
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(6.5);
      pdf.setTextColor(113, 113, 122);
      pdf.text(item.label, sidePadX, sy);
      sy += 3.2;

      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(8.2);
      pdf.setTextColor(39, 39, 42);
      const valLines = pdf.splitTextToSize(safePdfText(item.value), sideTextW) as string[];
      for (const line of valLines) {
        if (sy > bottomLimit) break;
        if (item.url) {
          pdf.textWithLink(line, sidePadX, sy, { url: item.url });
        } else {
          pdf.text(line, sidePadX, sy);
        }
        sy += 3.5;
      }
      sy += 2;
    }
    sy += 2;
  }

  // Skills
  const validSkills = data.skills.filter((s) => s.category.trim() || s.items.trim());
  if (validSkills.length > 0 && sy < bottomLimit - 14) {
    drawSideHeading('Skills');
    for (const sk of validSkills) {
      if (sy > bottomLimit - 6) break;
      const cat = safePdfText(
        sk.category.trim() + (sk.level?.trim() ? ` (${sk.level.trim()})` : '')
      );
      if (cat) {
        pdf.setFont(fonts.body, 'bold');
        pdf.setFontSize(8.2);
        pdf.setTextColor(24, 24, 27);
        const catLines = pdf.splitTextToSize(cat, sideTextW) as string[];
        for (const line of catLines) {
          pdf.text(line, sidePadX, sy);
          sy += 3.4;
        }
      }
      if (sk.items.trim()) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(7.9);
        pdf.setTextColor(63, 63, 70);
        const itemLines = pdf.splitTextToSize(safePdfText(sk.items.trim()), sideTextW) as string[];
        for (const line of itemLines) {
          if (sy > bottomLimit) break;
          pdf.text(line, sidePadX, sy);
          sy += 3.3;
        }
      }
      sy += 2.2;
    }
    sy += 2;
  }

  // Certifications
  const validCerts = data.certifications.filter((c) => c.name.trim() || c.issuer.trim());
  if (validCerts.length > 0 && sy < bottomLimit - 14) {
    drawSideHeading('Certifications');
    for (const cert of validCerts) {
      if (sy > bottomLimit - 6) break;
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(8.1);
      pdf.setTextColor(24, 24, 27);
      const certLines = pdf.splitTextToSize(safePdfText(cert.name || 'Certification'), sideTextW) as string[];
      for (const line of certLines) {
        pdf.text(line, sidePadX, sy);
        sy += 3.3;
      }
      const meta = safePdfText([cert.issuer.trim(), cert.year.trim()].filter(Boolean).join(' · '));
      if (meta) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(7.7);
        pdf.setTextColor(82, 82, 91);
        const metaLines = pdf.splitTextToSize(meta, sideTextW) as string[];
        for (const line of metaLines) {
          if (sy > bottomLimit) break;
          pdf.text(line, sidePadX, sy);
          sy += 3.2;
        }
      }
      sy += 2;
    }
    sy += 2;
  }

  // Languages
  const validLangs = data.languages.filter((l) => l.name.trim());
  if (validLangs.length > 0 && sy < bottomLimit - 12) {
    drawSideHeading('Languages');
    for (const lang of validLangs) {
      if (sy > bottomLimit - 4) break;
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(8.2);
      pdf.setTextColor(24, 24, 27);
      const label = safePdfText(lang.name.trim());
      pdf.text(label, sidePadX, sy);
      if (lang.proficiency.trim()) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setTextColor(82, 82, 91);
        const prof = safePdfText(lang.proficiency.trim());
        pdf.text(prof, sidePadX + sideTextW, sy, { align: 'right' });
      }
      sy += 4.2;
    }
  }

  // --- RIGHT MAIN COLUMN (Multi-page safe!) ---
  let my = topY + 2;
  const ensureMainSpace = (neededMm: number) => {
    if (my + neededMm > bottomLimit) {
      pdf.addPage();
      paintPageBackground();
      my = topY + 2;
    }
  };

  const drawMainHeading = (title: string, minFirstBlockMm = 12) => {
    ensureMainSpace(11 + minFirstBlockMm);
    my += 1;
    pdf.setFont(fonts.body, 'bold');
    pdf.setFontSize(8.6);
    pdf.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    pdf.text(safePdfText(title.toUpperCase()), mainX, my);
    my += 1.9;
    pdf.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    pdf.setLineWidth(0.35);
    pdf.line(mainX, my, mainX + mainW, my);
    my += 5;
  };

  const measureSideExpMm = (exp: ResumeData['experience'][number]) => {
    const dateStr = safePdfText([exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' – '));
    const meta = safePdfText([exp.company.trim(), exp.location.trim()].filter(Boolean).join(' · '));
    const bullets = exp.highlights.map((h) => safePdfText(h.trim())).filter(Boolean);
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(8.2);
    const dateW = dateStr ? pdf.getTextWidth(dateStr) + 4 : 0;
    pdf.setFont(fonts.body, 'bold');
    pdf.setFontSize(10.2);
    const roleLines = pdf.splitTextToSize(safePdfText(exp.role || 'Role'), mainW - dateW) as string[];
    let h = roleLines.length * 4.3 + (meta ? 4.2 : 0) + 3.8;
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.1);
    for (const b of bullets) {
      const bLines = pdf.splitTextToSize(b, mainW - 4.5) as string[];
      h += bLines.length * 4.05 + 0.6;
    }
    return h;
  };

  const measureSideProjMm = (pr: ResumeData['projects'][number]) => {
    const yearStr = safePdfText(pr.year.trim());
    pdf.setFont(fonts.body, 'bold');
    pdf.setFontSize(10);
    const prLines = pdf.splitTextToSize(safePdfText(pr.name || 'Project'), mainW - (yearStr ? 18 : 0)) as string[];
    let h = prLines.length * 4.2 + 3.5;
    const sub = safePdfText([pr.roleOrStack?.trim(), pr.link.trim()].filter(Boolean).join(' · '));
    if (sub) {
      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(8.4);
      h += (pdf.splitTextToSize(sub, mainW) as string[]).length * 3.6;
    }
    if (pr.description.trim()) {
      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(9.1);
      h += (pdf.splitTextToSize(safePdfText(pr.description.trim()), mainW) as string[]).length * 4.05;
    }
    return h;
  };

  const measureSideEduMm = (edu: ResumeData['education'][number]) => {
    const periodStr = safePdfText(edu.period.trim());
    pdf.setFont(fonts.body, 'bold');
    pdf.setFontSize(10);
    const degLines = pdf.splitTextToSize(safePdfText(edu.degree || 'Degree'), mainW - (periodStr ? 24 : 0)) as string[];
    let h = degLines.length * 4.2 + (edu.school.trim() || edu.location.trim() ? 3.9 : 0) + 3.2;
    if (edu.details.trim()) {
      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(8.8);
      h += (pdf.splitTextToSize(safePdfText(edu.details.trim()), mainW) as string[]).length * 3.9;
    }
    return h;
  };

  const usableMainH = bottomLimit - (topY + 2);

  // Summary
  if (data.summary.trim()) {
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.4);
    const lines = pdf.splitTextToSize(safePdfText(data.summary.trim()), mainW) as string[];
    drawMainHeading('Profile', Math.min(usableMainH * 0.75, lines.length * 4.3 + 4));
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.4);
    pdf.setTextColor(39, 39, 42);
    for (const line of lines) {
      ensureMainSpace(4.5);
      pdf.text(line, mainX, my);
      my += 4.3;
    }
    my += 4;
  }

  // Experience
  if (data.experience.length > 0) {
    const firstExpH = measureSideExpMm(data.experience[0]);
    drawMainHeading('Work Experience', Math.min(usableMainH * 0.65, firstExpH));
    for (const exp of data.experience) {
      const dateStr = safePdfText([exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' – '));
      const meta = safePdfText([exp.company.trim(), exp.location.trim()].filter(Boolean).join(' · '));
      const bullets = exp.highlights.map((h) => safePdfText(h.trim())).filter(Boolean);
      const blockH = measureSideExpMm(exp);
      // Push entire experience entry to next page if it would cross the bottom margin
      ensureMainSpace(blockH <= usableMainH * 0.8 ? blockH : 18);

      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(10.2);
      pdf.setTextColor(24, 24, 27);
      const dateW = dateStr ? pdf.getTextWidth(dateStr) + 4 : 0;
      const roleLines = pdf.splitTextToSize(safePdfText(exp.role || 'Role'), mainW - dateW) as string[];
      if (dateStr) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.2);
        pdf.setTextColor(82, 82, 91);
        pdf.text(dateStr, mainX + mainW, my, { align: 'right' });
      }
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(10.2);
      pdf.setTextColor(24, 24, 27);
      for (const line of roleLines) {
        pdf.text(line, mainX, my);
        my += 4.3;
      }

      if (meta) {
        pdf.setFont(fonts.body, 'italic');
        pdf.setFontSize(8.9);
        pdf.setTextColor(82, 82, 91);
        pdf.text(meta, mainX, my);
        my += 4.2;
      }

      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(9.1);
      pdf.setTextColor(39, 39, 42);
      for (const b of bullets) {
        const bLines = pdf.splitTextToSize(b, mainW - 4.5) as string[];
        ensureMainSpace(bLines.length * 4.05 + 1);
        pdf.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        pdf.circle(mainX + 1.2, my - 1.1, 0.55, 'F');
        for (const line of bLines) {
          pdf.text(line, mainX + 3.8, my);
          my += 4.05;
        }
        my += 0.6;
      }
      my += 3.8;
    }
  }

  // Projects
  if (data.projects.length > 0) {
    drawMainHeading('Projects', Math.min(usableMainH * 0.65, measureSideProjMm(data.projects[0])));
    for (const pr of data.projects) {
      const blockH = measureSideProjMm(pr);
      ensureMainSpace(blockH <= usableMainH * 0.8 ? blockH : 16);
      const yearStr = safePdfText(pr.year.trim());
      if (yearStr) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.2);
        pdf.setTextColor(82, 82, 91);
        pdf.text(yearStr, mainX + mainW, my, { align: 'right' });
      }
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(24, 24, 27);
      const prLines = pdf.splitTextToSize(
        safePdfText(pr.name || 'Project'),
        mainW - (yearStr ? 18 : 0)
      ) as string[];
      for (const line of prLines) {
        pdf.text(line, mainX, my);
        my += 4.2;
      }
      const sub = safePdfText([pr.roleOrStack?.trim(), pr.link.trim()].filter(Boolean).join(' · '));
      if (sub) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.4);
        pdf.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        const subUrl = normalizeUrl(pr.link, 'url');
        const subLines = pdf.splitTextToSize(sub, mainW) as string[];
        for (const line of subLines) {
          if (subUrl && pr.link.trim() && line.includes(safePdfText(pr.link.trim()))) {
            pdf.textWithLink(line, mainX, my, { url: subUrl });
          } else {
            pdf.text(line, mainX, my);
          }
          my += 3.6;
        }
      }
      if (pr.description.trim()) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(9.1);
        pdf.setTextColor(39, 39, 42);
        const dLines = pdf.splitTextToSize(safePdfText(pr.description.trim()), mainW) as string[];
        for (const line of dLines) {
          ensureMainSpace(4.2);
          pdf.text(line, mainX, my);
          my += 4.05;
        }
      }
      my += 3.5;
    }
  }

  // Education
  if (data.education.length > 0) {
    drawMainHeading('Education', Math.min(usableMainH * 0.65, measureSideEduMm(data.education[0])));
    for (const edu of data.education) {
      const blockH = measureSideEduMm(edu);
      ensureMainSpace(blockH <= usableMainH * 0.8 ? blockH : 14);
      const periodStr = safePdfText(edu.period.trim());
      if (periodStr) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.2);
        pdf.setTextColor(82, 82, 91);
        pdf.text(periodStr, mainX + mainW, my, { align: 'right' });
      }
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(24, 24, 27);
      const degLines = pdf.splitTextToSize(
        safePdfText(edu.degree || 'Degree'),
        mainW - (periodStr ? 24 : 0)
      ) as string[];
      for (const line of degLines) {
        pdf.text(line, mainX, my);
        my += 4.2;
      }
      const meta = safePdfText([edu.school.trim(), edu.location.trim()].filter(Boolean).join(' · '));
      if (meta) {
        pdf.setFont(fonts.body, 'italic');
        pdf.setFontSize(8.8);
        pdf.setTextColor(82, 82, 91);
        pdf.text(meta, mainX, my);
        my += 3.9;
      }
      if (edu.details.trim()) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.8);
        pdf.setTextColor(63, 63, 70);
        const detLines = pdf.splitTextToSize(safePdfText(edu.details.trim()), mainW) as string[];
        for (const line of detLines) {
          ensureMainSpace(4);
          pdf.text(line, mainX, my);
          my += 3.9;
        }
      }
      my += 3.2;
    }
  }
}

function drawSingleColumnTemplate(
  pdf: jsPDF,
  data: ResumeData,
  template: TemplateId,
  accentRgb: RgbTuple,
  fonts: { heading: 'times' | 'helvetica'; body: 'times' | 'helvetica' },
  photoDataUrl: string | null,
  pageW: number,
  pageH: number
) {
  const isAts = template === 'ats';
  const isExec = template === 'executive';
  const isMinimal = template === 'minimalist';
  const marginX = isAts ? 14 : 16;
  const contentW = pageW - marginX * 2;
  const topStart = isAts ? 14 : 17;
  const bottomLimit = pageH - 14;

  const paintWhitePage = () => {
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageW, pageH, 'F');
    if (template === 'editorial') {
      pdf.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      pdf.rect(0, 0, pageW, 2.4, 'F');
    } else if (isExec) {
      pdf.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      pdf.rect(0, 0, pageW, 3, 'F');
    }
  };

  paintWhitePage();
  let y = topStart;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      pdf.addPage();
      paintWhitePage();
      y = isAts ? 14 : 16;
    }
  };

  // --- HEADER ---
  const showPhotoInHeader = !isAts && !isExec && photoDataUrl !== null;
  const photoSize = 22;
  const headerTextW = showPhotoInHeader ? contentW - photoSize - 8 : contentW;

  if (showPhotoInHeader && photoDataUrl) {
    pdf.addImage(photoDataUrl, 'PNG', pageW - marginX - photoSize, y - 2, photoSize, photoSize);
  }

  const fullName = safePdfText(data.fullName.trim() || 'Your Name');
  const nameFontSize = isAts ? 20 : isExec ? 24 : isMinimal ? 22 : 25;
  pdf.setFont(fonts.heading, 'bold');
  pdf.setFontSize(nameFontSize);
  pdf.setTextColor(isAts ? 17 : accentRgb[0], isAts ? 17 : accentRgb[1], isAts ? 17 : accentRgb[2]);

  // Explicit baseline math (jsPDF draws text at the baseline, not the top edge)
  const nameBaselineStart = y + nameFontSize * 0.28;
  const nameLineStep = nameFontSize * 0.38;
  const nameLines = pdf.splitTextToSize(fullName, isExec ? contentW : headerTextW) as string[];
  let lastNameBaseline = nameBaselineStart;
  for (let i = 0; i < nameLines.length; i++) {
    const lineY = nameBaselineStart + i * nameLineStep;
    if (isExec) {
      pdf.text(nameLines[i], pageW / 2, lineY, { align: 'center' });
    } else {
      pdf.text(nameLines[i], marginX, lineY);
    }
    lastNameBaseline = lineY;
  }

  // Advance with generous breathing room below the name (~3.8mm clear gap above title)
  y = lastNameBaseline + (isAts ? 6.0 : 6.8);

  if (data.title.trim()) {
    pdf.setFont(fonts.body, isExec ? 'normal' : 'bold');
    pdf.setFontSize(isAts ? 10.5 : 11);
    pdf.setTextColor(63, 63, 70);
    const titleLines = pdf.splitTextToSize(
      safePdfText(data.title.trim()),
      isExec ? contentW : headerTextW
    ) as string[];
    for (let i = 0; i < titleLines.length; i++) {
      if (isExec) {
        pdf.text(titleLines[i], pageW / 2, y, { align: 'center' });
      } else {
        pdf.text(titleLines[i], marginX, y);
      }
      if (i < titleLines.length - 1) y += 4.8;
    }
    y += 6.2;
  }

  const contactItems: Array<{ text: string; url: string | null }> = [];
  if (data.location.trim()) contactItems.push({ text: data.location.trim(), url: null });
  if (data.email.trim()) contactItems.push({ text: data.email.trim(), url: normalizeUrl(data.email, 'email') });
  if (data.phone.trim()) contactItems.push({ text: data.phone.trim(), url: normalizeUrl(data.phone, 'phone') });
  if (data.website.trim()) contactItems.push({ text: data.website.trim(), url: normalizeUrl(data.website, 'url') });
  if (data.linkedin.trim()) contactItems.push({ text: data.linkedin.trim(), url: normalizeUrl(data.linkedin, 'url') });

  if (contactItems.length > 0) {
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(8.4);
    pdf.setTextColor(82, 82, 91);
    const lineStr = safePdfText(contactItems.map((c) => c.text).join('   |   '));
    const cLines = pdf.splitTextToSize(lineStr, isExec ? contentW : headerTextW) as string[];
    for (const line of cLines) {
      if (isExec) {
        pdf.text(line, pageW / 2, y, { align: 'center' });
      } else {
        pdf.text(line, marginX, y);
      }
      y += 4.4;
    }
  }

  if (showPhotoInHeader) {
    y = Math.max(y, topStart + photoSize + 1.5);
  }

  // Header divider
  y += 2;
  if (isExec) {
    pdf.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    pdf.setLineWidth(0.55);
    pdf.line(marginX, y, pageW - marginX, y);
    pdf.setLineWidth(0.18);
    pdf.line(marginX, y + 1.1, pageW - marginX, y + 1.1);
    y += 7;
  } else if (isAts) {
    pdf.setDrawColor(24, 24, 27);
    pdf.setLineWidth(0.45);
    pdf.line(marginX, y, pageW - marginX, y);
    y += 6.5;
  } else if (isMinimal) {
    pdf.setDrawColor(228, 228, 231);
    pdf.setLineWidth(0.35);
    pdf.line(marginX, y, pageW - marginX, y);
    y += 7;
  } else {
    pdf.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    pdf.setLineWidth(0.5);
    pdf.line(marginX, y, pageW - marginX, y);
    y += 7;
  }

  const usableSingleH = bottomLimit - (isAts ? 14 : 16);

  const drawSectionHeading = (title: string, minFirstBlockMm = 12) => {
    ensureSpace(11 + minFirstBlockMm);
    y += 1.5;
    pdf.setFont(isAts || isMinimal ? fonts.body : fonts.heading, 'bold');
    pdf.setFontSize(isAts ? 10 : 9.4);
    pdf.setTextColor(
      isAts ? 17 : accentRgb[0],
      isAts ? 17 : accentRgb[1],
      isAts ? 17 : accentRgb[2]
    );
    pdf.text(safePdfText(title.toUpperCase()), marginX, y);
    y += 1.8;
    pdf.setDrawColor(
      isAts ? 160 : isMinimal ? 212 : accentRgb[0],
      isAts ? 160 : isMinimal ? 212 : accentRgb[1],
      isAts ? 160 : isMinimal ? 216 : accentRgb[2]
    );
    pdf.setLineWidth(isAts ? 0.35 : 0.3);
    pdf.line(marginX, y, pageW - marginX, y);
    y += 5;
  };

  const measureExpMm = (exp: ResumeData['experience'][number]) => {
    const dateStr = safePdfText([exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' – '));
    const meta = safePdfText([exp.company.trim(), exp.location.trim()].filter(Boolean).join(' · '));
    const bullets = exp.highlights.map((h) => safePdfText(h.trim())).filter(Boolean);
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(8.6);
    const roleMaxW = dateStr ? contentW - pdf.getTextWidth(dateStr) - 6 : contentW;
    pdf.setFont(fonts.body, 'bold');
    pdf.setFontSize(10.5);
    const roleLines = pdf.splitTextToSize(safePdfText(exp.role || 'Role'), roleMaxW) as string[];
    let h = roleLines.length * 4.4 + (meta ? 4.3 : 0) + 3.8;
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.3);
    for (const b of bullets) {
      h += (pdf.splitTextToSize(b, contentW - 5.5) as string[]).length * 4.15 + 0.7;
    }
    return h;
  };

  const measureProjMm = (pr: ResumeData['projects'][number]) => {
    const yearStr = safePdfText(pr.year.trim());
    pdf.setFont(fonts.body, 'bold');
    pdf.setFontSize(10.3);
    const prLines = pdf.splitTextToSize(safePdfText(pr.name || 'Project'), contentW - (yearStr ? 20 : 0)) as string[];
    let h = prLines.length * 4.3 + 3.6;
    const sub = safePdfText([pr.roleOrStack?.trim(), pr.link.trim()].filter(Boolean).join(' · '));
    if (sub) {
      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(8.7);
      h += (pdf.splitTextToSize(sub, contentW) as string[]).length * 3.8;
    }
    if (pr.description.trim()) {
      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(9.3);
      h += (pdf.splitTextToSize(safePdfText(pr.description.trim()), contentW) as string[]).length * 4.15;
    }
    return h;
  };

  const measureEduMm = (edu: ResumeData['education'][number]) => {
    const periodStr = safePdfText(edu.period.trim());
    pdf.setFont(fonts.body, 'bold');
    pdf.setFontSize(10.3);
    const degLines = pdf.splitTextToSize(safePdfText(edu.degree || 'Degree'), contentW - (periodStr ? 26 : 0)) as string[];
    let h = degLines.length * 4.3 + (edu.school.trim() || edu.location.trim() ? 4.0 : 0) + 3.2;
    if (edu.details.trim()) {
      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(9);
      h += (pdf.splitTextToSize(safePdfText(edu.details.trim()), contentW) as string[]).length * 4.0;
    }
    return h;
  };

  // --- SUMMARY ---
  if (data.summary.trim()) {
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.6);
    const lines = pdf.splitTextToSize(safePdfText(data.summary.trim()), contentW) as string[];
    drawSectionHeading('Summary', Math.min(usableSingleH * 0.75, lines.length * 4.4 + 4));
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.6);
    pdf.setTextColor(39, 39, 42);
    for (const line of lines) {
      ensureSpace(4.6);
      pdf.text(line, marginX, y);
      y += 4.4;
    }
    y += 4;
  }

  // --- WORK EXPERIENCE ---
  if (data.experience.length > 0) {
    drawSectionHeading('Work Experience', Math.min(usableSingleH * 0.65, measureExpMm(data.experience[0])));
    for (const exp of data.experience) {
      const dateStr = safePdfText(
        [exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' – ')
      );
      const meta = safePdfText([exp.company.trim(), exp.location.trim()].filter(Boolean).join(' · '));
      const bullets = exp.highlights.map((h) => safePdfText(h.trim())).filter(Boolean);
      const blockH = measureExpMm(exp);
      // Keep entire experience entry together on one page whenever it fits within a page
      ensureSpace(blockH <= usableSingleH * 0.8 ? blockH : 18);

      if (dateStr) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.6);
        pdf.setTextColor(82, 82, 91);
        pdf.text(dateStr, pageW - marginX, y, { align: 'right' });
      }
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(10.5);
      pdf.setTextColor(24, 24, 27);
      const roleMaxW = dateStr ? contentW - pdf.getTextWidth(dateStr) - 6 : contentW;
      const roleLines = pdf.splitTextToSize(safePdfText(exp.role || 'Role'), roleMaxW) as string[];
      for (const line of roleLines) {
        pdf.text(line, marginX, y);
        y += 4.4;
      }

      if (meta) {
        pdf.setFont(fonts.body, isAts ? 'normal' : 'italic');
        pdf.setFontSize(9.1);
        pdf.setTextColor(82, 82, 91);
        pdf.text(meta, marginX, y);
        y += 4.3;
      }

      pdf.setFont(fonts.body, 'normal');
      pdf.setFontSize(9.3);
      pdf.setTextColor(39, 39, 42);
      for (const b of bullets) {
        const bLines = pdf.splitTextToSize(b, contentW - 5.5) as string[];
        ensureSpace(bLines.length * 4.2 + 1);
        if (isAts) {
          pdf.text('-', marginX + 1.2, y);
        } else {
          pdf.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
          pdf.circle(marginX + 1.5, y - 1.1, 0.55, 'F');
        }
        for (const line of bLines) {
          pdf.text(line, marginX + 4.8, y);
          y += 4.15;
        }
        y += 0.7;
      }
      y += 3.8;
    }
  }

  // --- PROJECTS ---
  if (data.projects.length > 0) {
    drawSectionHeading('Projects', Math.min(usableSingleH * 0.65, measureProjMm(data.projects[0])));
    for (const pr of data.projects) {
      const blockH = measureProjMm(pr);
      ensureSpace(blockH <= usableSingleH * 0.8 ? blockH : 16);
      const yearStr = safePdfText(pr.year.trim());
      if (yearStr) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.6);
        pdf.setTextColor(82, 82, 91);
        pdf.text(yearStr, pageW - marginX, y, { align: 'right' });
      }
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(10.3);
      pdf.setTextColor(24, 24, 27);
      const prLines = pdf.splitTextToSize(
        safePdfText(pr.name || 'Project'),
        contentW - (yearStr ? 20 : 0)
      ) as string[];
      for (const line of prLines) {
        pdf.text(line, marginX, y);
        y += 4.3;
      }
      const sub = safePdfText([pr.roleOrStack?.trim(), pr.link.trim()].filter(Boolean).join(' · '));
      if (sub) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.7);
        pdf.setTextColor(isAts ? 82 : accentRgb[0], isAts ? 82 : accentRgb[1], isAts ? 91 : accentRgb[2]);
        const url = normalizeUrl(pr.link, 'url');
        const subLines = pdf.splitTextToSize(sub, contentW) as string[];
        for (const line of subLines) {
          if (url && pr.link.trim() && line.includes(safePdfText(pr.link.trim()))) {
            pdf.textWithLink(line, marginX, y, { url });
          } else {
            pdf.text(line, marginX, y);
          }
          y += 3.8;
        }
      }
      if (pr.description.trim()) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(9.3);
        pdf.setTextColor(39, 39, 42);
        const dLines = pdf.splitTextToSize(safePdfText(pr.description.trim()), contentW) as string[];
        for (const line of dLines) {
          ensureSpace(4.2);
          pdf.text(line, marginX, y);
          y += 4.15;
        }
      }
      y += 3.6;
    }
  }

  // --- EDUCATION ---
  if (data.education.length > 0) {
    drawSectionHeading('Education', Math.min(usableSingleH * 0.65, measureEduMm(data.education[0])));
    for (const edu of data.education) {
      const blockH = measureEduMm(edu);
      ensureSpace(blockH <= usableSingleH * 0.8 ? blockH : 14);
      const periodStr = safePdfText(edu.period.trim());
      if (periodStr) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.6);
        pdf.setTextColor(82, 82, 91);
        pdf.text(periodStr, pageW - marginX, y, { align: 'right' });
      }
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(10.3);
      pdf.setTextColor(24, 24, 27);
      const degLines = pdf.splitTextToSize(
        safePdfText(edu.degree || 'Degree'),
        contentW - (periodStr ? 26 : 0)
      ) as string[];
      for (const line of degLines) {
        pdf.text(line, marginX, y);
        y += 4.3;
      }
      const meta = safePdfText([edu.school.trim(), edu.location.trim()].filter(Boolean).join(' · '));
      if (meta) {
        pdf.setFont(fonts.body, isAts ? 'normal' : 'italic');
        pdf.setFontSize(9);
        pdf.setTextColor(82, 82, 91);
        pdf.text(meta, marginX, y);
        y += 4;
      }
      if (edu.details.trim()) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(9);
        pdf.setTextColor(63, 63, 70);
        const detLines = pdf.splitTextToSize(safePdfText(edu.details.trim()), contentW) as string[];
        for (const line of detLines) {
          ensureSpace(4.1);
          pdf.text(line, marginX, y);
          y += 4;
        }
      }
      y += 3.2;
    }
  }

  // --- SKILLS ---
  const validSkills = data.skills.filter((s) => s.category.trim() || s.items.trim());
  if (validSkills.length > 0) {
    drawSectionHeading('Skills');
    for (const sk of validSkills) {
      const cat = safePdfText(
        sk.category.trim() + (sk.level?.trim() ? ` (${sk.level.trim()})` : '')
      );
      const prefix = cat ? `${cat}: ` : '';
      const fullLine = `${prefix}${safePdfText(sk.items.trim())}`;
      const wrapped = pdf.splitTextToSize(fullLine, contentW) as string[];
      ensureSpace(wrapped.length * 4.2 + 1);

      if (prefix && wrapped.length > 0) {
        pdf.setFont(fonts.body, 'bold');
        pdf.setFontSize(9.3);
        pdf.setTextColor(24, 24, 27);
        const prefixW = pdf.getTextWidth(prefix);
        if (wrapped[0].startsWith(prefix)) {
          pdf.text(prefix, marginX, y);
          pdf.setFont(fonts.body, 'normal');
          pdf.setTextColor(39, 39, 42);
          pdf.text(wrapped[0].slice(prefix.length), marginX + prefixW, y);
          y += 4.2;
          for (let i = 1; i < wrapped.length; i++) {
            pdf.text(wrapped[i], marginX, y);
            y += 4.1;
          }
        } else {
          pdf.setFont(fonts.body, 'normal');
          pdf.setTextColor(39, 39, 42);
          for (const line of wrapped) {
            pdf.text(line, marginX, y);
            y += 4.1;
          }
        }
      } else {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(9.3);
        pdf.setTextColor(39, 39, 42);
        for (const line of wrapped) {
          pdf.text(line, marginX, y);
          y += 4.1;
        }
      }
      y += 1.2;
    }
    y += 2.5;
  }

  // --- CERTIFICATIONS ---
  const validCerts = data.certifications.filter((c) => c.name.trim() || c.issuer.trim());
  if (validCerts.length > 0) {
    drawSectionHeading('Certifications', 10);
    for (const cert of validCerts) {
      const yearStr = safePdfText(cert.year.trim());
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(9.5);
      const certLabel = safePdfText(
        cert.name + (cert.issuer.trim() ? ` - ${cert.issuer.trim()}` : '')
      );
      const cLines = pdf.splitTextToSize(certLabel, contentW - (yearStr ? 18 : 0)) as string[];
      ensureSpace(cLines.length * 4.1 + 1.5);
      if (yearStr) {
        pdf.setFont(fonts.body, 'normal');
        pdf.setFontSize(8.6);
        pdf.setTextColor(82, 82, 91);
        pdf.text(yearStr, pageW - marginX, y, { align: 'right' });
      }
      pdf.setFont(fonts.body, 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(24, 24, 27);
      const url = cert.link ? normalizeUrl(cert.link, 'url') : null;
      for (const line of cLines) {
        if (url) {
          pdf.textWithLink(line, marginX, y, { url });
        } else {
          pdf.text(line, marginX, y);
        }
        y += 4.1;
      }
      y += 1;
    }
    y += 2.2;
  }

  // --- LANGUAGES ---
  const validLangs = data.languages.filter((l) => l.name.trim());
  if (validLangs.length > 0) {
    const langStr = safePdfText(
      validLangs
        .map((l) => (l.proficiency.trim() ? `${l.name.trim()} (${l.proficiency.trim()})` : l.name.trim()))
        .join('   |   ')
    );
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.3);
    const lLines = pdf.splitTextToSize(langStr, contentW) as string[];
    drawSectionHeading('Languages', lLines.length * 4.2 + 2);
    pdf.setFont(fonts.body, 'normal');
    pdf.setFontSize(9.3);
    pdf.setTextColor(39, 39, 42);
    for (const line of lLines) {
      ensureSpace(4.2);
      pdf.text(line, marginX, y);
      y += 4.2;
    }
  }
}

export async function generateVectorResumePdf(input: VectorPdfInput): Promise<string> {
  const { data, template, accentId, customColor, fontId, paperSize } = input;
  const isLetter = paperSize === 'letter';
  const pageW = isLetter ? 215.9 : 210;
  const pageH = isLetter ? 279.4 : 297;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: isLetter ? 'letter' : 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: [data.fullName || 'Resume', data.title].filter(Boolean).join(' - '),
    author: data.fullName || 'FolioPress',
    creator: 'FolioPress by Nabila Sharif',
  });

  const { rgb: accentRgb, tintRgb } = resolveAccentRgb(accentId, customColor, template);
  const fonts = getFontPair(fontId, template);

  const photoDataUrl =
    template !== 'ats' && data.showPhoto && data.photoUrl.trim()
      ? await preparePhotoDataUrl(data.photoUrl, data.photoShape)
      : null;

  if (template === 'sidebar') {
    drawSidebarTemplate(pdf, data, accentRgb, tintRgb, fonts, photoDataUrl, pageW, pageH);
  } else {
    drawSingleColumnTemplate(pdf, data, template, accentRgb, fonts, photoDataUrl, pageW, pageH);
  }

  const filename = buildDownloadFilename(data.fullName, template, 'html').replace(
    /\.html$/,
    '.pdf'
  );
  pdf.save(filename);
  return filename;
}
