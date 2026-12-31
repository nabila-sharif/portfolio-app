import {
  ACCENT_OPTIONS,
  FONT_OPTIONS,
  FontId,
  PAPER_DIMENSIONS,
  PaperSize,
  ResumeData,
  TemplateId,
  getTemplateMeta,
} from '../types/resume';
import {
  generatePortfolioBodyHtml,
  generatePortfolioCss,
  generatePortfolioScript,
} from './portfolioTemplates';

declare global {
  interface Window {
    JSZip?: new () => {
      file: (name: string, content: string) => void;
      generateAsync: (options: { type: 'blob' }) => Promise<Blob>;
    };
  }
}

export function isPortfolioTemplate(template: TemplateId): boolean {
  return getTemplateMeta(template).mode === 'portfolio';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(raw: string, type: 'url' | 'email' | 'phone'): string {
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  if (type === 'email') {
    return `mailto:${escapeHtml(trimmed.replace(/^mailto:/i, ''))}`;
  }
  if (type === 'phone') {
    const clean = trimmed.replace(/[^\d+()-]/g, '');
    return `tel:${escapeHtml(clean)}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(trimmed)) {
    return `https://${escapeHtml(trimmed)}`;
  }
  return '#';
}

function safeImageSrc(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return '';
}

function normalizeHex(hex: string): string {
  const cleaned = hex.trim();
  if (/^#[0-9a-f]{6}$/i.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  return '#1e3a5f';
}

function mixHexWithWhite(hex: string, whiteRatio = 0.93): string {
  const safe = normalizeHex(hex);
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  const mix = (c: number) => Math.round(c * (1 - whiteRatio) + 255 * whiteRatio);
  const toHex = (c: number) => c.toString(16).padStart(2, '0');
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

function resolveColor(accentId: string, customColor?: string): { hex: string; tint: string } {
  if (accentId === 'custom' && customColor) {
    const hex = normalizeHex(customColor);
    return { hex, tint: mixHexWithWhite(hex, 0.93) };
  }
  const preset = ACCENT_OPTIONS.find((a) => a.id === accentId) ?? ACCENT_OPTIONS[0];
  return { hex: preset.hex, tint: preset.tint };
}

function resolveFont(fontId?: FontId) {
  return FONT_OPTIONS.find((f) => f.id === fontId) ?? FONT_OPTIONS[0];
}

function renderPhoto(data: ResumeData, className = 'avatar'): string {
  if (!data.showPhoto) return '';
  const src = safeImageSrc(data.photoUrl);
  if (!src) return '';
  const shapeClass = data.photoShape === 'rounded' ? 'avatar--rounded' : 'avatar--circle';
  const alt = escapeHtml(data.fullName ? `${data.fullName} portrait` : 'Profile portrait');
  return `<img class="${className} ${shapeClass}" src="${src}" alt="${alt}" />`;
}

function renderContactItems(data: ResumeData, separator = ' &middot; '): string {
  const items: string[] = [];
  if (data.location.trim()) {
    items.push(`<span>${escapeHtml(data.location)}</span>`);
  }
  if (data.email.trim()) {
    items.push(`<a href="${safeHref(data.email, 'email')}">${escapeHtml(data.email)}</a>`);
  }
  if (data.phone.trim()) {
    items.push(`<a href="${safeHref(data.phone, 'phone')}">${escapeHtml(data.phone)}</a>`);
  }
  if (data.website.trim()) {
    items.push(
      `<a href="${safeHref(data.website, 'url')}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.website)}</a>`
    );
  }
  if (data.linkedin.trim()) {
    items.push(
      `<a href="${safeHref(data.linkedin, 'url')}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.linkedin)}</a>`
    );
  }
  return items.join(`<span class="sep" aria-hidden="true">${separator}</span>`);
}

function renderContactList(data: ResumeData): string {
  const rows: string[] = [];
  if (data.email.trim()) {
    rows.push(
      `<li><span class="label">Email</span><a href="${safeHref(data.email, 'email')}">${escapeHtml(data.email)}</a></li>`
    );
  }
  if (data.phone.trim()) {
    rows.push(
      `<li><span class="label">Phone</span><a href="${safeHref(data.phone, 'phone')}">${escapeHtml(data.phone)}</a></li>`
    );
  }
  if (data.location.trim()) {
    rows.push(
      `<li><span class="label">Location</span><span>${escapeHtml(data.location)}</span></li>`
    );
  }
  if (data.website.trim()) {
    rows.push(
      `<li><span class="label">Website</span><a href="${safeHref(data.website, 'url')}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.website)}</a></li>`
    );
  }
  if (data.linkedin.trim()) {
    rows.push(
      `<li><span class="label">LinkedIn</span><a href="${safeHref(data.linkedin, 'url')}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.linkedin)}</a></li>`
    );
  }
  if (rows.length === 0) return '';
  return `<ul class="contact-list">\n          ${rows.join('\n          ')}\n        </ul>`;
}

function renderExperienceArticles(data: ResumeData, indent = '        '): string {
  if (data.experience.length === 0) return '';
  return data.experience
    .map((exp) => {
      const dateRange = [exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' – ');
      const meta = [exp.company.trim(), exp.location.trim()].filter(Boolean).join(' · ');
      const bullets = exp.highlights
        .map((h) => h.trim())
        .filter(Boolean)
        .map((h) => `${indent}    <li>${escapeHtml(h)}</li>`)
        .join('\n');

      return `${indent}<article class="entry">
${indent}  <div class="entry-header">
${indent}    <div>
${indent}      <h3 class="entry-title">${escapeHtml(exp.role || 'Role Title')}</h3>
${meta ? `${indent}      <p class="entry-subtitle">${escapeHtml(meta)}</p>` : ''}
${indent}    </div>
${dateRange ? `${indent}    <span class="entry-date">${escapeHtml(dateRange)}</span>` : ''}
${indent}  </div>
${bullets ? `${indent}  <ul class="entry-list">\n${bullets}\n${indent}  </ul>` : ''}
${indent}</article>`;
    })
    .join('\n\n');
}

function renderEducationArticles(data: ResumeData, indent = '        '): string {
  if (data.education.length === 0) return '';
  return data.education
    .map((edu) => {
      const meta = [edu.school.trim(), edu.location.trim()].filter(Boolean).join(' · ');
      return `${indent}<article class="entry compact">
${indent}  <div class="entry-header">
${indent}    <div>
${indent}      <h3 class="entry-title">${escapeHtml(edu.degree || 'Degree')}</h3>
${meta ? `${indent}      <p class="entry-subtitle">${escapeHtml(meta)}</p>` : ''}
${indent}    </div>
${edu.period.trim() ? `${indent}    <span class="entry-date">${escapeHtml(edu.period)}</span>` : ''}
${indent}  </div>
${edu.details.trim() ? `${indent}  <p class="entry-note">${escapeHtml(edu.details)}</p>` : ''}
${indent}</article>`;
    })
    .join('\n\n');
}

function renderSkillsMarkup(
  data: ResumeData,
  indent = '        ',
  forcePlainText = false
): string {
  const validSkills = data.skills.filter((sk) => sk.category.trim() || sk.items.trim());
  if (validSkills.length === 0) return '';

  if (data.skillsFormat === 'tags' && !forcePlainText) {
    const tagNodes: string[] = [];
    for (const sk of validSkills) {
      const tokens = sk.items
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const levelLabel = sk.level?.trim()
        ? ` <span class="skill-tag-level">${escapeHtml(sk.level.trim())}</span>`
        : '';
      if (tokens.length > 0) {
        for (const token of tokens) {
          tagNodes.push(
            `${indent}  <li class="skill-tag">${escapeHtml(token)}${tokens.length === 1 ? levelLabel : ''}</li>`
          );
        }
      } else if (sk.category.trim()) {
        tagNodes.push(
          `${indent}  <li class="skill-tag">${escapeHtml(sk.category.trim())}${levelLabel}</li>`
        );
      }
    }
    return `${indent}<ul class="skill-tags">\n${tagNodes.join('\n')}\n${indent}</ul>`;
  }

  return validSkills
    .map((sk) => {
      const levelBadge = sk.level?.trim()
        ? ` <span class="skill-level">(${escapeHtml(sk.level.trim())})</span>`
        : '';
      return `${indent}<div class="skill-row">
${sk.category.trim() ? `${indent}  <h3 class="skill-category">${escapeHtml(sk.category)}${levelBadge}</h3>` : ''}
${sk.items.trim() ? `${indent}  <p class="skill-items">${escapeHtml(sk.items)}</p>` : ''}
${indent}</div>`;
    })
    .join('\n');
}

function renderProjectsArticles(data: ResumeData, indent = '        '): string {
  if (data.projects.length === 0) return '';
  return data.projects
    .map((pr) => {
      const roleStack = pr.roleOrStack?.trim()
        ? `<p class="entry-subtitle">${escapeHtml(pr.roleOrStack.trim())}</p>`
        : '';
      const linkMarkup = pr.link.trim()
        ? `<a class="entry-link" href="${safeHref(pr.link, 'url')}" target="_blank" rel="noopener noreferrer">${escapeHtml(pr.link)}</a>`
        : '';
      return `${indent}<article class="entry compact">
${indent}  <div class="entry-header">
${indent}    <div>
${indent}      <h3 class="entry-title">${escapeHtml(pr.name || 'Project Name')}</h3>
${roleStack ? `${indent}      ${roleStack}` : ''}
${linkMarkup ? `${indent}      ${linkMarkup}` : ''}
${indent}    </div>
${pr.year.trim() ? `${indent}    <span class="entry-date">${escapeHtml(pr.year)}</span>` : ''}
${indent}  </div>
${pr.description.trim() ? `${indent}  <p class="entry-note">${escapeHtml(pr.description)}</p>` : ''}
${indent}</article>`;
    })
    .join('\n\n');
}

function renderCertificationsMarkup(data: ResumeData, indent = '        '): string {
  const certs = data.certifications.filter((c) => c.name.trim() || c.issuer.trim());
  if (certs.length === 0) return '';
  return certs
    .map((cert) => {
      const linkHtml = cert.link?.trim()
        ? ` · <a class="entry-link-inline" href="${safeHref(cert.link, 'url')}" target="_blank" rel="noopener noreferrer">Credential</a>`
        : '';
      return `${indent}<article class="entry cert-row">
${indent}  <div class="entry-header">
${indent}    <div>
${indent}      <h3 class="entry-title">${escapeHtml(cert.name || 'Certification')}</h3>
${cert.issuer.trim() || linkHtml ? `${indent}      <p class="entry-subtitle">${escapeHtml(cert.issuer)}${linkHtml}</p>` : ''}
${indent}    </div>
${cert.year.trim() ? `${indent}    <span class="entry-date">${escapeHtml(cert.year)}</span>` : ''}
${indent}  </div>
${indent}</article>`;
    })
    .join('\n');
}

function renderLanguagesMarkup(data: ResumeData, indent = '        '): string {
  const langs = data.languages.filter((l) => l.name.trim());
  if (langs.length === 0) return '';
  const items = langs
    .map(
      (lang) =>
        `${indent}  <li class="lang-item"><span class="lang-name">${escapeHtml(lang.name)}</span>${
          lang.proficiency.trim()
            ? `<span class="lang-level">${escapeHtml(lang.proficiency)}</span>`
            : ''
        }</li>`
    )
    .join('\n');
  return `${indent}<ul class="lang-list">\n${items}\n${indent}</ul>`;
}

export function generateResumeBodyHtml(data: ResumeData, template: TemplateId): string {
  if (isPortfolioTemplate(template)) {
    return generatePortfolioBodyHtml(data, template);
  }

  const name = escapeHtml(data.fullName || 'Your Name');
  const title = escapeHtml(data.title);
  const summary = escapeHtml(data.summary);
  const photo = renderPhoto(data);
  const hasContact = Boolean(
    data.email.trim() ||
      data.phone.trim() ||
      data.location.trim() ||
      data.website.trim() ||
      data.linkedin.trim()
  );

  // ATS-Friendly Simple: strict single-column plain semantic structure
  if (template === 'ats') {
    return `<main class="resume resume--ats">
  <!-- Header -->
  <header class="header">
    <h1 class="name">${name}</h1>
    ${title ? `<p class="role">${title}</p>` : ''}
    ${
      hasContact
        ? `<address class="contact">
      ${renderContactItems(data, ' | ')}
    </address>`
        : ''
    }
  </header>

  ${
    summary
      ? `<!-- Summary -->
  <section class="section">
    <h2 class="section-heading">Summary</h2>
    <p class="summary">${summary}</p>
  </section>`
      : ''
  }

  ${
    data.experience.length > 0
      ? `<!-- Work Experience -->
  <section class="section">
    <h2 class="section-heading">Work Experience</h2>
    <div class="entries">
${renderExperienceArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.skills.length > 0
      ? `<!-- Skills -->
  <section class="section">
    <h2 class="section-heading">Skills</h2>
    <div class="skills-list">
${renderSkillsMarkup(data, '      ', true)}
    </div>
  </section>`
      : ''
  }

  ${
    data.projects.length > 0
      ? `<!-- Projects -->
  <section class="section">
    <h2 class="section-heading">Projects</h2>
    <div class="entries">
${renderProjectsArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.education.length > 0
      ? `<!-- Education -->
  <section class="section">
    <h2 class="section-heading">Education</h2>
    <div class="entries">
${renderEducationArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.certifications.length > 0
      ? `<!-- Certifications -->
  <section class="section">
    <h2 class="section-heading">Certifications</h2>
    <div class="entries">
${renderCertificationsMarkup(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.languages.length > 0
      ? `<!-- Languages -->
  <section class="section">
    <h2 class="section-heading">Languages</h2>
${renderLanguagesMarkup(data, '    ')}
  </section>`
      : ''
  }
</main>`;
  }

  // Executive Classic: refined corporate double-ruled masthead
  if (template === 'executive') {
    return `<main class="resume resume--executive">
  <!-- Executive Masthead -->
  <header class="header${photo ? ' header--with-photo' : ''}">
    <div class="header-text">
      <h1 class="name">${name}</h1>
      ${title ? `<p class="role">${title}</p>` : ''}
      ${
        hasContact
          ? `<address class="contact">
        ${renderContactItems(data, ' &nbsp;|&nbsp; ')}
      </address>`
          : ''
      }
    </div>
    ${photo ? `<div class="photo-wrap">${photo}</div>` : ''}
  </header>

  ${
    summary
      ? `<section class="section">
    <h2 class="section-heading">Executive Summary</h2>
    <p class="summary">${summary}</p>
  </section>`
      : ''
  }

  ${
    data.experience.length > 0
      ? `<section class="section">
    <h2 class="section-heading">Professional Experience</h2>
    <div class="entries">
${renderExperienceArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.education.length > 0
      ? `<section class="section">
    <h2 class="section-heading">Education</h2>
    <div class="entries">
${renderEducationArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.skills.length > 0
      ? `<section class="section">
    <h2 class="section-heading">Core Competencies</h2>
    <div class="skills-list">
${renderSkillsMarkup(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.projects.length > 0
      ? `<section class="section">
    <h2 class="section-heading">Key Initiatives &amp; Projects</h2>
    <div class="entries">
${renderProjectsArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.certifications.length > 0 || data.languages.length > 0
      ? `<div class="split-bottom">
    ${
      data.certifications.length > 0
        ? `<section class="section">
      <h2 class="section-heading">Certifications</h2>
      <div class="entries">
${renderCertificationsMarkup(data, '        ')}
      </div>
    </section>`
        : ''
    }
    ${
      data.languages.length > 0
        ? `<section class="section">
      <h2 class="section-heading">Languages</h2>
${renderLanguagesMarkup(data, '      ')}
    </section>`
        : ''
    }
  </div>`
      : ''
  }
</main>`;
  }

  // Sidebar
  if (template === 'sidebar') {
    return `<main class="resume resume--sidebar">
  <aside class="sidebar">
    <header class="sidebar-header">
      ${photo ? `<div class="photo-wrap">${photo}</div>` : ''}
      <h1 class="name">${name}</h1>
      ${title ? `<p class="role">${title}</p>` : ''}
    </header>

    ${
      hasContact
        ? `<section class="sidebar-section">
      <h2 class="section-heading">Contact</h2>
      ${renderContactList(data)}
    </section>`
        : ''
    }

    ${
      data.skills.length > 0
        ? `<section class="sidebar-section">
      <h2 class="section-heading">Skills</h2>
      <div class="skills-stack">
${renderSkillsMarkup(data, '        ')}
      </div>
    </section>`
        : ''
    }

    ${
      data.languages.length > 0
        ? `<section class="sidebar-section">
      <h2 class="section-heading">Languages</h2>
${renderLanguagesMarkup(data, '      ')}
    </section>`
        : ''
    }

    ${
      data.education.length > 0
        ? `<section class="sidebar-section">
      <h2 class="section-heading">Education</h2>
      <div class="edu-stack">
${renderEducationArticles(data, '        ')}
      </div>
    </section>`
        : ''
    }
  </aside>

  <div class="main-column">
    ${
      summary
        ? `<section class="section">
      <h2 class="section-heading">Profile</h2>
      <p class="summary">${summary}</p>
    </section>`
        : ''
    }

    ${
      data.experience.length > 0
        ? `<section class="section">
      <h2 class="section-heading">Work Experience</h2>
      <div class="entries">
${renderExperienceArticles(data, '        ')}
      </div>
    </section>`
        : ''
    }

    ${
      data.projects.length > 0
        ? `<section class="section">
      <h2 class="section-heading">Projects</h2>
      <div class="entries">
${renderProjectsArticles(data, '        ')}
      </div>
    </section>`
        : ''
    }

    ${
      data.certifications.length > 0
        ? `<section class="section">
      <h2 class="section-heading">Certifications</h2>
      <div class="entries">
${renderCertificationsMarkup(data, '        ')}
      </div>
    </section>`
        : ''
    }
  </div>
</main>`;
  }

  // Minimalist
  if (template === 'minimalist') {
    return `<main class="resume resume--minimalist">
  <header class="header${photo ? ' header--with-photo' : ''}">
    <div class="header-text">
      <div class="header-main">
        <h1 class="name">${name}</h1>
        ${title ? `<p class="role">${title}</p>` : ''}
      </div>
      ${
        hasContact
          ? `<address class="contact">
        ${renderContactItems(data)}
      </address>`
          : ''
      }
    </div>
    ${photo ? `<div class="photo-wrap">${photo}</div>` : ''}
  </header>

  ${
    summary
      ? `<section class="grid-section">
    <h2 class="section-heading">Summary</h2>
    <div class="section-body">
      <p class="summary">${summary}</p>
    </div>
  </section>`
      : ''
  }

  ${
    data.experience.length > 0
      ? `<section class="grid-section">
    <h2 class="section-heading">Experience</h2>
    <div class="section-body entries">
${renderExperienceArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.projects.length > 0
      ? `<section class="grid-section">
    <h2 class="section-heading">Projects</h2>
    <div class="section-body entries">
${renderProjectsArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.education.length > 0
      ? `<section class="grid-section">
    <h2 class="section-heading">Education</h2>
    <div class="section-body entries">
${renderEducationArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.skills.length > 0
      ? `<section class="grid-section">
    <h2 class="section-heading">Skills</h2>
    <div class="section-body skills-grid">
${renderSkillsMarkup(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.certifications.length > 0
      ? `<section class="grid-section">
    <h2 class="section-heading">Certifications</h2>
    <div class="section-body entries">
${renderCertificationsMarkup(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.languages.length > 0
      ? `<section class="grid-section">
    <h2 class="section-heading">Languages</h2>
    <div class="section-body">
${renderLanguagesMarkup(data, '      ')}
    </div>
  </section>`
      : ''
  }
</main>`;
  }

  // Editorial (default)
  return `<main class="resume resume--editorial">
  <header class="header${photo ? ' header--with-photo' : ''}">
    ${photo ? `<div class="photo-wrap">${photo}</div>` : ''}
    <div class="header-text">
      <h1 class="name">${name}</h1>
      ${title ? `<p class="role">${title}</p>` : ''}
      ${
        hasContact
          ? `<address class="contact">
        ${renderContactItems(data)}
      </address>`
          : ''
      }
    </div>
  </header>

  ${
    summary
      ? `<section class="section">
    <h2 class="section-heading">Summary</h2>
    <p class="summary">${summary}</p>
  </section>`
      : ''
  }

  ${
    data.experience.length > 0
      ? `<section class="section">
    <h2 class="section-heading">Work Experience</h2>
    <div class="entries">
${renderExperienceArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.projects.length > 0
      ? `<section class="section">
    <h2 class="section-heading">Projects</h2>
    <div class="entries">
${renderProjectsArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.education.length > 0
      ? `<section class="section">
    <h2 class="section-heading">Education</h2>
    <div class="entries">
${renderEducationArticles(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.skills.length > 0
      ? `<section class="section">
    <h2 class="section-heading">Skills</h2>
    <div class="skills-list">
${renderSkillsMarkup(data, '      ')}
    </div>
  </section>`
      : ''
  }

  ${
    data.certifications.length > 0 || data.languages.length > 0
      ? `<div class="split-bottom">
    ${
      data.certifications.length > 0
        ? `<section class="section">
      <h2 class="section-heading">Certifications</h2>
      <div class="entries">
${renderCertificationsMarkup(data, '        ')}
      </div>
    </section>`
        : ''
    }
    ${
      data.languages.length > 0
        ? `<section class="section">
      <h2 class="section-heading">Languages</h2>
${renderLanguagesMarkup(data, '      ')}
    </section>`
        : ''
    }
  </div>`
      : ''
  }
</main>`;
}

export function generateResumeCss(
  template: TemplateId,
  accentId: string,
  paperSize: PaperSize,
  fontId: FontId = 'fraunces',
  customColor?: string
): string {
  const accent = resolveColor(accentId, customColor);
  const font = resolveFont(fontId);

  if (isPortfolioTemplate(template)) {
    return generatePortfolioCss({
      data: {} as ResumeData,
      template,
      accentHex: accent.hex,
      accentTint: accent.tint,
      font,
    });
  }

  const paper = PAPER_DIMENSIONS[paperSize];
  const meta = getTemplateMeta(template);

  const baseCss = `/* ==========================================================================
   FolioPress — ${meta.label} Template
   Customize colors and fonts inside :root below.
   Print-ready & responsive. Zero external runtime dependencies.
   ========================================================================== */

:root {
  --accent: ${template === 'ats' ? '#111111' : accent.hex};
  --accent-tint: ${accent.tint};
  --ink: #18181b;
  --ink-secondary: #3f3f46;
  --muted: #52525b;
  --rule: #e4e4e7;
  --page-bg: #ffffff;
  --font-heading: ${template === 'ats' ? '"Arial", "Helvetica", sans-serif' : font.headingFamily};
  --font-body: ${template === 'ats' ? '"Arial", "Helvetica", sans-serif' : font.bodyFamily};
  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  background: var(--page-bg);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 13px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3, p, ul, address {
  margin: 0;
}

a {
  color: inherit;
  text-decoration: none;
}

a:hover {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.resume {
  width: 100%;
  max-width: ${paper.widthPx}px;
  min-height: ${paper.heightPx}px;
  background: var(--page-bg);
  color: var(--ink);
  margin: 0 auto;
}

.avatar {
  display: block;
  object-fit: cover;
  object-position: center top;
  flex-shrink: 0;
  border: 1px solid rgba(24, 24, 27, 0.12);
}

.avatar--circle {
  border-radius: 9999px;
}

.avatar--rounded {
  border-radius: 10px;
}

/* Pagination protection for multi-page printing */
.section-heading,
h2 {
  break-after: avoid;
  page-break-after: avoid;
}

.header,
.sidebar-header,
.entry,
.skill-row,
.skill-tag,
.cert-row,
.lang-item,
.sidebar-section,
.split-bottom {
  break-inside: avoid;
  page-break-inside: avoid;
}

.summary,
.entry-note,
.entry-list li {
  orphans: 3;
  widows: 3;
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
}

.entry-title {
  font-size: 13.4px;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.35;
}

.entry-subtitle {
  font-size: 12.1px;
  color: var(--muted);
  margin-top: 1px;
}

.entry-date {
  font-family: ${template === 'ats' ? 'inherit' : 'var(--font-mono)'};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.entry-list {
  margin-top: 6px;
  padding-left: 16px;
  color: var(--ink-secondary);
}

.entry-list li {
  margin-bottom: 3.5px;
  font-size: 12.3px;
  line-height: 1.5;
}

.entry-list li:last-child {
  margin-bottom: 0;
}

.entry-note {
  margin-top: 4px;
  font-size: 12.2px;
  color: var(--ink-secondary);
  line-height: 1.5;
}

.entry-link {
  display: inline-block;
  margin-top: 1px;
  font-size: 11.7px;
  color: var(--accent);
}

.entry-link-inline {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.skill-level {
  font-weight: 400;
  font-size: 11.2px;
  color: var(--muted);
}

.skill-tags {
  list-style: none;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.skill-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 9999px;
  background: var(--accent-tint);
  border: 1px solid rgba(24, 24, 27, 0.08);
  color: var(--ink);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.35;
}

.skill-tag-level {
  font-size: 10.2px;
  font-weight: 400;
  color: var(--muted);
}

.lang-list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.lang-item {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
  font-size: 12.2px;
}

.lang-name {
  font-weight: 600;
  color: var(--ink);
}

.lang-level {
  font-size: 11.5px;
  color: var(--muted);
}`;

  const templateCss =
    template === 'ats'
      ? `
/* --- ATS-Friendly Single-Column Format --- */
.resume--ats {
  padding: 44px 48px;
  color: #111111;
}

.header {
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid #111111;
}

.name {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.25;
  margin-bottom: 8px;
  color: #111111;
}

.role {
  margin-top: 0;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  color: #27272a;
}

.contact {
  font-style: normal;
  margin-top: 8px;
  font-size: 11.5px;
  line-height: 1.48;
  color: #27272a;
}

.contact .sep {
  margin: 0 5px;
  color: #52525b;
}

.section {
  margin-bottom: 16px;
}

.section-heading {
  font-size: 12.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #111111;
  padding-bottom: 3px;
  margin-bottom: 8px;
  border-bottom: 1px solid #a1a1aa;
}

.summary {
  font-size: 12.3px;
  color: #18181b;
  line-height: 1.52;
}

.entries {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.skills-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.skill-row {
  font-size: 12.2px;
  line-height: 1.45;
}

.skill-category {
  display: inline;
  font-size: 12.2px;
  font-weight: 700;
  color: #111111;
}

.skill-category::after {
  content: ": ";
}

.skill-items {
  display: inline;
  color: #18181b;
}

.lang-list {
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px 24px;
}

.lang-item {
  gap: 6px;
}`
      : template === 'executive'
        ? `
/* --- Executive Classic Corporate Resume --- */
.resume--executive {
  padding: 46px 54px 44px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  padding-bottom: 16px;
  margin-bottom: 22px;
  border-top: 3px solid var(--accent);
  border-bottom: 1px solid var(--accent);
  padding-top: 16px;
}

.header .avatar {
  width: 82px;
  height: 82px;
}

.header-text {
  flex: 1;
}

.name {
  font-family: var(--font-heading);
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.015em;
  line-height: 1.25;
  margin-bottom: 8px;
  color: var(--accent);
}

.role {
  margin-top: 0;
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 1.4;
  text-transform: uppercase;
  color: var(--ink-secondary);
}

.contact {
  font-style: normal;
  margin-top: 8px;
  font-size: 11.7px;
  line-height: 1.48;
  color: var(--muted);
}

.contact .sep {
  color: #a1a1aa;
}

.section {
  margin-bottom: 20px;
}

.section-heading {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--accent);
  background: var(--accent-tint);
  padding: 5px 10px;
  margin-bottom: 11px;
  border-bottom: 1px solid var(--accent);
}

.summary {
  font-size: 12.6px;
  color: var(--ink-secondary);
  line-height: 1.6;
}

.entries {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.skills-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 24px;
}

.skill-category {
  font-size: 12.2px;
  font-weight: 700;
  color: var(--ink);
  margin-bottom: 2px;
}

.skill-items {
  font-size: 12px;
  color: var(--ink-secondary);
  line-height: 1.48;
}

.split-bottom {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 24px;
  break-inside: avoid;
}`
        : template === 'sidebar'
          ? `
/* --- Sidebar Two-Column Resume --- */
.resume--sidebar {
  display: grid;
  grid-template-columns: 244px 1fr;
  min-height: ${paper.heightPx}px;
  background: linear-gradient(to right, var(--accent-tint) 0, var(--accent-tint) 244px, #ffffff 244px, #ffffff 100%);
}

.sidebar {
  padding: 44px 26px 40px 28px;
  border-right: 1px solid var(--rule);
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.sidebar-header .photo-wrap {
  margin-bottom: 14px;
}

.sidebar-header .avatar {
  width: 96px;
  height: 96px;
}

.sidebar-header .name {
  font-family: var(--font-heading);
  font-size: 26px;
  font-weight: 600;
  line-height: 1.25;
  margin-bottom: 8px;
  letter-spacing: -0.02em;
  color: var(--accent);
}

.sidebar-header .role {
  margin-top: 0;
  font-size: 12.4px;
  font-weight: 500;
  line-height: 1.42;
  color: var(--ink-secondary);
}

.section-heading {
  font-size: 10.4px;
  font-weight: 700;
  letter-spacing: 0.11em;
  text-transform: uppercase;
  color: var(--accent);
  padding-bottom: 5px;
  border-bottom: 1px solid rgba(24, 24, 27, 0.14);
  margin-bottom: 11px;
}

.contact-list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.contact-list li {
  display: flex;
  flex-direction: column;
  gap: 1px;
  font-size: 11.6px;
  color: var(--ink-secondary);
  word-break: break-word;
}

.contact-list .label {
  font-size: 9.8px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.skills-stack {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.skill-category {
  font-size: 11.6px;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 2px;
}

.skill-items {
  font-size: 11.4px;
  color: var(--ink-secondary);
  line-height: 1.46;
}

.sidebar .skill-tag {
  background: #ffffff;
  font-size: 11px;
  padding: 2.5px 8px;
}

.edu-stack {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.sidebar .entry-header {
  flex-direction: column;
  gap: 2px;
}

.sidebar .entry-title {
  font-size: 12.1px;
}

.sidebar .entry-subtitle,
.sidebar .entry-note {
  font-size: 11.4px;
}

.sidebar .entry-date {
  font-size: 10.6px;
}

.sidebar .lang-item {
  font-size: 11.6px;
}

.main-column {
  padding: 46px 42px 44px 38px;
  display: flex;
  flex-direction: column;
  gap: 25px;
}

.summary {
  font-size: 12.6px;
  color: var(--ink-secondary);
  line-height: 1.6;
}

.entries {
  display: flex;
  flex-direction: column;
  gap: 18px;
}`
          : template === 'minimalist'
            ? `
/* --- Minimalist Swiss-Grid Resume --- */
.resume--minimalist {
  padding: 48px 50px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.header {
  padding-bottom: 20px;
  border-bottom: 1.5px solid var(--accent);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
}

.header-text {
  display: flex;
  flex-direction: column;
  gap: 0;
  flex: 1;
}

.header .avatar {
  width: 82px;
  height: 82px;
}

.name {
  font-family: var(--font-heading);
  font-size: 31px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.25;
  margin-bottom: 8px;
  color: var(--ink);
}

.role {
  margin-top: 0;
  font-size: 13.8px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--accent);
}

.contact {
  font-style: normal;
  margin-top: 8px;
  font-size: 11.9px;
  line-height: 1.48;
  color: var(--muted);
  display: flex;
  flex-wrap: wrap;
  gap: 3px 0;
  align-items: center;
}

.contact .sep {
  margin: 0 7px;
  color: #a1a1aa;
}

.grid-section {
  display: grid;
  grid-template-columns: 124px 1fr;
  gap: 22px;
  padding-top: 2px;
}

.grid-section + .grid-section {
  border-top: 1px solid var(--rule);
  padding-top: 18px;
}

.section-heading {
  font-size: 10.8px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  padding-top: 2px;
}

.summary {
  font-size: 12.6px;
  color: var(--ink-secondary);
  line-height: 1.6;
}

.entries {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.skills-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 9px;
}

.skill-row {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 14px;
  align-items: baseline;
}

.skill-category {
  font-size: 12.1px;
  font-weight: 600;
  color: var(--ink);
}

.skill-items {
  font-size: 12.1px;
  color: var(--ink-secondary);
  line-height: 1.5;
}

.lang-list {
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8px 28px;
}

.lang-item {
  gap: 7px;
}`
            : `
/* --- Editorial Resume --- */
.resume--editorial {
  padding: 48px 54px 44px;
}

.header {
  text-align: center;
  padding-bottom: 20px;
  margin-bottom: 22px;
  border-bottom: 1px solid var(--rule);
}

.header--with-photo {
  display: flex;
  align-items: center;
  gap: 22px;
  text-align: left;
}

.header .avatar {
  width: 84px;
  height: 84px;
}

.header-text {
  flex: 1;
}

.name {
  font-family: var(--font-heading);
  font-size: 34px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.25;
  margin-bottom: 8px;
  color: var(--ink);
}

.role {
  margin-top: 0;
  font-size: 13.4px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--accent);
}

.contact {
  font-style: normal;
  margin-top: 8px;
  font-size: 11.8px;
  color: var(--muted);
  line-height: 1.5;
}

.contact .sep {
  margin: 0 7px;
  color: #a1a1aa;
}

.section {
  margin-bottom: 21px;
}

.section:last-child {
  margin-bottom: 0;
}

.section-heading {
  font-family: var(--font-heading);
  font-size: 13.5px;
  font-weight: 600;
  color: var(--accent);
  padding-bottom: 4px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--accent);
}

.summary {
  font-size: 12.6px;
  color: var(--ink-secondary);
  line-height: 1.6;
}

.entries {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.skills-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.skill-row {
  display: grid;
  grid-template-columns: 185px 1fr;
  gap: 14px;
  align-items: baseline;
}

.skill-category {
  font-size: 12.1px;
  font-weight: 600;
  color: var(--ink);
}

.skill-items {
  font-size: 12.1px;
  color: var(--ink-secondary);
  line-height: 1.5;
}

.split-bottom {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 28px;
  break-inside: avoid;
  page-break-inside: avoid;
}`;

  const responsiveCss = `
/* Responsive stacking on small screens */
@media screen and (max-width: 680px) {
  .resume--sidebar,
  .grid-section,
  .skills-list,
  .split-bottom,
  .skill-row {
    grid-template-columns: 1fr !important;
  }
  .resume--sidebar {
    background: #ffffff;
  }
  .sidebar {
    background: var(--accent-tint);
    border-right: none;
    border-bottom: 1px solid var(--rule);
  }
  .resume--editorial,
  .resume--minimalist,
  .resume--executive,
  .resume--ats,
  .main-column {
    padding: 28px 20px;
  }
  .entry-header,
  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
}`;

  const printCss =
    template === 'sidebar'
      ? `
@page {
  size: ${paper.cssSize};
  margin: 0;
}

@media print {
  html,
  body {
    background: linear-gradient(to right, var(--accent-tint) 0, var(--accent-tint) 244px, #ffffff 244px, #ffffff 100%);
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .resume {
    max-width: none;
    width: 100%;
    min-height: 100vh;
    margin: 0;
  }

  .sidebar {
    padding: 36px 24px 32px 26px;
  }

  .main-column {
    padding: 38px 38px 34px 34px;
  }
}`
      : `
@page {
  size: ${paper.cssSize};
  margin: 0.45in 0;
}

@media print {
  html,
  body {
    background: #ffffff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .resume {
    max-width: none;
    width: 100%;
    min-height: auto;
    margin: 0;
    padding-top: 0;
    padding-bottom: 0;
    padding-left: 0.5in;
    padding-right: 0.5in;
  }
}`;

  return `${baseCss}\n${templateCss}\n${responsiveCss}\n${printCss}`;
}

function buildFontLinkTags(fontId: FontId, template: TemplateId): string {
  if (template === 'ats') {
    return '    <!-- ATS-Friendly Simple intentionally uses clean system sans-serif fonts -->';
  }
  const font = resolveFont(fontId);
  const queries = ['family=IBM+Plex+Mono:wght@400;500'];
  if (font.googleFontsQuery) {
    queries.unshift(font.googleFontsQuery);
  }
  const href = `https://fonts.googleapis.com/css2?${queries.join('&')}&display=swap`;
  return `    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="${href}" rel="stylesheet" />`;
}

export function generateFullHtmlDocument(
  data: ResumeData,
  template: TemplateId,
  accentId: string,
  paperSize: PaperSize,
  fontId: FontId = 'fraunces',
  customColor?: string
): string {
  const meta = getTemplateMeta(template);
  const isPortfolio = meta.mode === 'portfolio';
  const titleText = escapeHtml(
    [data.fullName || (isPortfolio ? 'Portfolio' : 'Resume'), data.title]
      .filter(Boolean)
      .join(' — ')
  );
  const css = generateResumeCss(template, accentId, paperSize, fontId, customColor);
  const body = generateResumeBodyHtml(data, template);
  const fontLinks = buildFontLinkTags(fontId, template);
  const scriptTag = isPortfolio
    ? `\n    <script>\n${generatePortfolioScript(template)
        .split('\n')
        .map((line) => (line ? `      ${line}` : ''))
        .join('\n')}\n    </script>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${titleText}</title>
    <meta name="description" content="${escapeHtml(data.summary || `${data.fullName} — ${data.title}`)}" />
${fontLinks}
    <style>
${css
  .split('\n')
  .map((line) => (line ? `      ${line}` : ''))
  .join('\n')}
    </style>
  </head>
  <body>
${body
  .split('\n')
  .map((line) => (line ? `    ${line}` : ''))
  .join('\n')}${scriptTag}
  </body>
</html>
`;
}

export function generateStandaloneHtmlWithLink(
  data: ResumeData,
  template: TemplateId,
  fontId: FontId = 'fraunces'
): string {
  const meta = getTemplateMeta(template);
  const isPortfolio = meta.mode === 'portfolio';
  const titleText = escapeHtml(
    [data.fullName || (isPortfolio ? 'Portfolio' : 'Resume'), data.title]
      .filter(Boolean)
      .join(' — ')
  );
  const body = generateResumeBodyHtml(data, template);
  const fontLinks = buildFontLinkTags(fontId, template);
  const scriptTag = isPortfolio
    ? `\n    <script>\n${generatePortfolioScript(template)
        .split('\n')
        .map((line) => (line ? `      ${line}` : ''))
        .join('\n')}\n    </script>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${titleText}</title>
    <meta name="description" content="${escapeHtml(data.summary || `${data.fullName} — ${data.title}`)}" />
${fontLinks}
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
${body
  .split('\n')
  .map((line) => (line ? `    ${line}` : ''))
  .join('\n')}${scriptTag}
  </body>
</html>
`;
}

export function generateReadmeTxt(
  data: ResumeData,
  template: TemplateId,
  fontId: FontId
): string {
  const meta = getTemplateMeta(template);
  const font = FONT_OPTIONS.find((f) => f.id === fontId) ?? FONT_OPTIONS[0];
  const owner = data.fullName.trim() || 'Client';

  return `${owner} — ${meta.label} (${meta.mode === 'portfolio' ? 'Portfolio Website' : 'Printable Resume'})
Generated with FolioPress by Nabila Sharif
================================================================

INCLUDED FILES
- index.html   Complete semantic HTML markup${meta.mode === 'portfolio' ? ' + interactive vanilla JS' : ''}
- style.css    Responsive CSS styles${meta.mode === 'resume' ? ' + print @page rules' : ''}
- README.txt   This quick-start guide

HOW TO PREVIEW LOCALLY
1. Keep index.html and style.css in the same folder.
2. Double-click index.html to open it in any web browser.

HOW TO CUSTOMIZE
- Edit text, links, and sections directly in index.html.
- Change brand colors and typography inside the :root block at the top of style.css:
    --accent        Primary highlight color
    --accent-tint   Soft background tint
    --font-heading  Currently: ${meta.id === 'ats' ? 'System Arial / Helvetica' : font.label}
    --font-body     Body text typeface

${
  meta.mode === 'portfolio'
    ? `HOW TO HOST ON NETLIFY (FREE)
1. Go to https://app.netlify.com/drop
2. Drag this entire unzipped folder into the drop zone.
3. Your standalone portfolio website goes live immediately—no build step needed.

INTERACTIVE FEATURES
- Project detail modal works with pure vanilla JavaScript (zero dependencies).${
        template === 'developer'
          ? '\n- Light/Dark theme toggle saves preference in localStorage.\n- Project cards filter dynamically by role/tech tags.'
          : ''
      }`
    : `HOW TO SAVE AS A PDF
1. Open index.html in Chrome, Edge, Safari, or Firefox.
2. Press Ctrl+P (Windows) or Cmd+P (Mac).
3. Choose "Save as PDF".
4. Set Margins to "None" and uncheck "Headers and footers".
5. Enable "Background graphics" so subtle accents and tinted columns appear.`
}
`;
}

export function buildDownloadFilename(
  name: string,
  template: TemplateId,
  ext: 'html' | 'css' | 'zip'
): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${slug || 'foliopress'}-${template}.${ext}`;
}

let jsZipLoaderPromise: Promise<NonNullable<Window['JSZip']>> | null = null;

function loadJsZipFromCdn(): Promise<NonNullable<Window['JSZip']>> {
  if (window.JSZip) {
    return Promise.resolve(window.JSZip);
  }
  if (jsZipLoaderPromise) {
    return jsZipLoaderPromise;
  }

  jsZipLoaderPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      if (window.JSZip) {
        resolve(window.JSZip);
      } else {
        jsZipLoaderPromise = null;
        reject(new Error('JSZip failed to initialize'));
      }
    };
    script.onerror = () => {
      jsZipLoaderPromise = null;
      reject(new Error('Unable to load JSZip from CDN'));
    };
    document.head.appendChild(script);
  });

  return jsZipLoaderPromise;
}

export async function downloadTemplateZip(options: {
  data: ResumeData;
  template: TemplateId;
  accentId: string;
  paperSize: PaperSize;
  fontId: FontId;
  customColor: string;
}): Promise<string> {
  const JSZipCtor = await loadJsZipFromCdn();
  const zip = new JSZipCtor();

  const html = generateStandaloneHtmlWithLink(options.data, options.template, options.fontId);
  const css = generateResumeCss(
    options.template,
    options.accentId,
    options.paperSize,
    options.fontId,
    options.customColor
  );
  const readme = generateReadmeTxt(options.data, options.template, options.fontId);

  zip.file('index.html', html);
  zip.file('style.css', css);
  zip.file('README.txt', readme);

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = buildDownloadFilename(options.data.fullName, options.template, 'zip');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  return filename;
}
