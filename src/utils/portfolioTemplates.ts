import {
  FontOption,
  ProjectItem,
  ResumeData,
  TemplateId,
} from '../types/resume';

export interface PortfolioRenderOptions {
  data: ResumeData;
  template: TemplateId;
  accentHex: string;
  accentTint: string;
  font: FontOption;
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

function extractProjectTags(projects: ProjectItem[]): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const pr of projects) {
    const raw = pr.roleOrStack ?? '';
    const pieces = raw
      .split(/[·,|/]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 22);
    for (const p of pieces) {
      const key = p.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        tags.push(p);
      }
    }
  }
  return tags.slice(0, 6);
}

function getProjectTagDataAttr(pr: ProjectItem): string {
  const raw = pr.roleOrStack ?? '';
  return raw
    .split(/[·,|/]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .join('|');
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#1e3a5f';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function renderPhoto(data: ResumeData, cls = 'portrait'): string {
  if (!data.showPhoto) return '';
  const src = safeImageSrc(data.photoUrl);
  if (!src) return '';
  const shapeCls = data.photoShape === 'rounded' ? 'portrait--rounded' : 'portrait--circle';
  const alt = escapeHtml(data.fullName ? `${data.fullName} portrait` : 'Portrait');
  return `<img class="${cls} ${shapeCls}" src="${src}" alt="${alt}" />`;
}

function renderPortfolioSkills(data: ResumeData): string {
  const valid = data.skills.filter((s) => s.category.trim() || s.items.trim());
  if (valid.length === 0) return '';

  if (data.skillsFormat === 'tags') {
    const pills: string[] = [];
    for (const sk of valid) {
      const tokens = sk.items
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const lvl = sk.level?.trim() ? ` <span class="tag-level">${escapeHtml(sk.level.trim())}</span>` : '';
      if (tokens.length > 0) {
        for (const t of tokens) {
          pills.push(`<li class="tag">${escapeHtml(t)}${tokens.length === 1 ? lvl : ''}</li>`);
        }
      } else if (sk.category.trim()) {
        pills.push(`<li class="tag">${escapeHtml(sk.category.trim())}${lvl}</li>`);
      }
    }
    return `<ul class="tag-list">\n        ${pills.join('\n        ')}\n      </ul>`;
  }

  return `<div class="skills-grid">
        ${valid
          .map(
            (sk) => `<article class="skill-card">
          <h3>${escapeHtml(sk.category || 'Skills')}${
              sk.level?.trim() ? ` <span class="skill-lvl">(${escapeHtml(sk.level.trim())})</span>` : ''
            }</h3>
          <p>${escapeHtml(sk.items)}</p>
        </article>`
          )
          .join('\n        ')}
      </div>`;
}

function renderExperienceList(data: ResumeData): string {
  if (data.experience.length === 0) return '';
  return `<div class="timeline">
        ${data.experience
          .map((exp) => {
            const dates = [exp.startDate.trim(), exp.endDate.trim()].filter(Boolean).join(' – ');
            const meta = [exp.company.trim(), exp.location.trim()].filter(Boolean).join(' · ');
            const bullets = exp.highlights
              .map((h) => h.trim())
              .filter(Boolean)
              .map((h) => `<li>${escapeHtml(h)}</li>`)
              .join('\n            ');
            return `<article class="exp-item">
          <div class="exp-head">
            <div>
              <h3>${escapeHtml(exp.role || 'Role')}</h3>
              ${meta ? `<p class="exp-meta">${escapeHtml(meta)}</p>` : ''}
            </div>
            ${dates ? `<span class="exp-date">${escapeHtml(dates)}</span>` : ''}
          </div>
          ${bullets ? `<ul class="exp-bullets">\n            ${bullets}\n          </ul>` : ''}
        </article>`;
          })
          .join('\n        ')}
      </div>`;
}

function renderEducationList(data: ResumeData): string {
  if (data.education.length === 0) return '';
  return `<div class="edu-list">
        ${data.education
          .map((edu) => {
            const meta = [edu.school.trim(), edu.location.trim()].filter(Boolean).join(' · ');
            return `<article class="edu-item">
          <div class="exp-head">
            <div>
              <h3>${escapeHtml(edu.degree || 'Degree')}</h3>
              ${meta ? `<p class="exp-meta">${escapeHtml(meta)}</p>` : ''}
            </div>
            ${edu.period.trim() ? `<span class="exp-date">${escapeHtml(edu.period)}</span>` : ''}
          </div>
          ${edu.details.trim() ? `<p class="edu-note">${escapeHtml(edu.details)}</p>` : ''}
        </article>`;
          })
          .join('\n        ')}
      </div>`;
}

function renderCertsAndLangs(data: ResumeData): string {
  const hasCerts = data.certifications.some((c) => c.name.trim() || c.issuer.trim());
  const hasLangs = data.languages.some((l) => l.name.trim());
  if (!hasCerts && !hasLangs) return '';

  return `<div class="meta-split">
        ${
          hasCerts
            ? `<div class="meta-col">
          <h3 class="sub-heading">Certifications</h3>
          <ul class="clean-list">
            ${data.certifications
              .filter((c) => c.name.trim() || c.issuer.trim())
              .map(
                (c) => `<li>
              <div class="list-row">
                <strong>${escapeHtml(c.name || 'Certification')}</strong>
                ${c.year.trim() ? `<span class="mono-date">${escapeHtml(c.year)}</span>` : ''}
              </div>
              ${
                c.issuer.trim() || c.link?.trim()
                  ? `<span class="muted">${escapeHtml(c.issuer)}${
                      c.link?.trim()
                        ? ` · <a href="${safeHref(c.link, 'url')}" target="_blank" rel="noopener noreferrer">Credential</a>`
                        : ''
                    }</span>`
                  : ''
              }
            </li>`
              )
              .join('\n            ')}
          </ul>
        </div>`
            : ''
        }
        ${
          hasLangs
            ? `<div class="meta-col">
          <h3 class="sub-heading">Languages</h3>
          <ul class="clean-list">
            ${data.languages
              .filter((l) => l.name.trim())
              .map(
                (l) => `<li class="lang-row">
              <strong>${escapeHtml(l.name)}</strong>
              ${l.proficiency.trim() ? `<span class="muted">${escapeHtml(l.proficiency)}</span>` : ''}
            </li>`
              )
              .join('\n            ')}
          </ul>
        </div>`
            : ''
        }
      </div>`;
}

function renderContactLinks(data: ResumeData): string {
  const items: string[] = [];
  if (data.email.trim()) {
    items.push(
      `<a class="btn btn-primary" href="${safeHref(data.email, 'email')}">Email Me</a>`
    );
  }
  if (data.linkedin.trim()) {
    items.push(
      `<a class="btn btn-secondary" href="${safeHref(data.linkedin, 'url')}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`
    );
  }
  if (data.website.trim()) {
    items.push(
      `<a class="btn btn-secondary" href="${safeHref(data.website, 'url')}" target="_blank" rel="noopener noreferrer">Website</a>`
    );
  }
  return items.join('\n        ');
}

function renderDeveloperBody(data: ResumeData): string {
  const name = escapeHtml(data.fullName || 'Your Name');
  const title = escapeHtml(data.title || 'Software Engineer');
  const summary = escapeHtml(data.summary);
  const photo = renderPhoto(data);
  const filterTags = extractProjectTags(data.projects);

  const projectCards = data.projects
    .map((pr, idx) => {
      const link = pr.link.trim() ? safeHref(pr.link, 'url') : '';
      const roleStack = pr.roleOrStack?.trim() ?? '';
      return `<article
          class="project-card"
          data-tags="${escapeHtml(getProjectTagDataAttr(pr))}"
          data-title="${escapeHtml(pr.name || 'Project')}"
          data-stack="${escapeHtml(roleStack)}"
          data-year="${escapeHtml(pr.year)}"
          data-desc="${escapeHtml(pr.description)}"
          data-link="${escapeHtml(link)}"
        >
          <div class="card-top">
            <span class="card-index">${String(idx + 1).padStart(2, '0')}</span>
            ${pr.year.trim() ? `<span class="mono-date">${escapeHtml(pr.year)}</span>` : ''}
          </div>
          <h3 class="card-title">${escapeHtml(pr.name || 'Untitled Project')}</h3>
          ${roleStack ? `<p class="card-stack">${escapeHtml(roleStack)}</p>` : ''}
          ${pr.description.trim() ? `<p class="card-desc">${escapeHtml(pr.description)}</p>` : ''}
          <div class="card-actions">
            <button type="button" class="text-btn js-open-project">Details</button>
            ${
              link
                ? `<a class="text-link" href="${link}" target="_blank" rel="noopener noreferrer">Visit &rarr;</a>`
                : ''
            }
          </div>
        </article>`;
    })
    .join('\n        ');

  return `<!-- Portfolio Navigation -->
<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="#top">${name}</a>
    <nav class="nav" aria-label="Primary">
      ${data.projects.length > 0 ? '<a href="#projects">Projects</a>' : ''}
      ${data.experience.length > 0 ? '<a href="#experience">Experience</a>' : ''}
      ${data.skills.length > 0 ? '<a href="#skills">Skills</a>' : ''}
      <a href="#contact">Contact</a>
    </nav>
    <button type="button" class="theme-toggle" id="themeToggle" aria-label="Toggle color theme">
      <span id="themeLabel">Light</span>
    </button>
  </div>
</header>

<main id="top">
  <!-- Hero Section -->
  <section class="hero container">
    <div class="hero-content">
      <p class="eyebrow">${escapeHtml(data.location || 'Available for opportunities')}</p>
      <h1 class="hero-title">${name}</h1>
      <p class="hero-role">${title}</p>
      ${summary ? `<p class="hero-summary">${summary}</p>` : ''}
      <div class="hero-actions">
        ${data.projects.length > 0 ? '<a class="btn btn-primary" href="#projects">View Projects</a>' : ''}
        ${data.email.trim() ? `<a class="btn btn-secondary" href="${safeHref(data.email, 'email')}">Get in Touch</a>` : ''}
      </div>
    </div>
    ${photo ? `<div class="hero-media">${photo}</div>` : ''}
  </section>

  ${
    data.projects.length > 0
      ? `<!-- Projects Section -->
  <section class="section container" id="projects">
    <div class="section-head">
      <h2>Selected Projects</h2>
      ${
        filterTags.length > 0
          ? `<div class="filter-bar" role="group" aria-label="Filter projects">
        <button type="button" class="filter-btn is-active" data-filter="all">All</button>
        ${filterTags
          .map(
            (t) =>
              `<button type="button" class="filter-btn" data-filter="${escapeHtml(t.toLowerCase())}">${escapeHtml(t)}</button>`
          )
          .join('\n        ')}
      </div>`
          : ''
      }
    </div>
    <div class="project-grid">
        ${projectCards}
    </div>
  </section>`
      : ''
  }

  ${
    data.experience.length > 0
      ? `<!-- Work Experience Section -->
  <section class="section container" id="experience">
    <div class="section-head"><h2>Experience</h2></div>
    ${renderExperienceList(data)}
  </section>`
      : ''
  }

  ${
    data.skills.length > 0
      ? `<!-- Skills Section -->
  <section class="section container" id="skills">
    <div class="section-head"><h2>Technical Skills</h2></div>
    ${renderPortfolioSkills(data)}
  </section>`
      : ''
  }

  ${
    data.education.length > 0 ||
    data.certifications.length > 0 ||
    data.languages.length > 0
      ? `<!-- Education & Credentials -->
  <section class="section container" id="education">
    <div class="section-head"><h2>Education &amp; Credentials</h2></div>
    ${renderEducationList(data)}
    ${renderCertsAndLangs(data)}
  </section>`
      : ''
  }

  <!-- Contact Section -->
  <section class="section container" id="contact">
    <div class="contact-card">
      <div>
        <h2>Let&rsquo;s build something solid.</h2>
        <p class="contact-copy">${
          data.email.trim()
            ? `Reach out directly at ${escapeHtml(data.email)}${data.phone.trim() ? ` or ${escapeHtml(data.phone)}` : ''}.`
            : 'Open to freelance projects, consulting, and full-time roles.'
        }</p>
      </div>
      <div class="contact-actions">
        ${renderContactLinks(data)}
      </div>
    </div>
  </section>
</main>

<footer class="site-footer container">
  <span>&copy; ${new Date().getFullYear()} ${name}</span>
  <span>${escapeHtml(data.location)}</span>
</footer>

<!-- Project Detail Modal (zero-dependency vanilla JS) -->
<div class="modal-backdrop" id="projectModal" hidden>
  <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <button type="button" class="modal-close" id="modalClose" aria-label="Close details">&times;</button>
    <p class="mono-date" id="modalYear"></p>
    <h3 id="modalTitle"></h3>
    <p class="card-stack" id="modalStack"></p>
    <p class="modal-desc" id="modalDesc"></p>
    <a class="btn btn-primary" id="modalLink" href="#" target="_blank" rel="noopener noreferrer" hidden>Open Project &rarr;</a>
  </div>
</div>`;
}

function renderDesignerBody(data: ResumeData): string {
  const name = escapeHtml(data.fullName || 'Your Name');
  const title = escapeHtml(data.title || 'Creative Designer');
  const summary = escapeHtml(data.summary);
  const photo = renderPhoto(data);

  const cards = data.projects
    .map((pr, idx) => {
      const link = pr.link.trim() ? safeHref(pr.link, 'url') : '';
      const roleStack = pr.roleOrStack?.trim() ?? '';
      return `<article
          class="showcase-card${idx === 0 ? ' is-featured' : ''}"
          data-title="${escapeHtml(pr.name || 'Project')}"
          data-stack="${escapeHtml(roleStack)}"
          data-year="${escapeHtml(pr.year)}"
          data-desc="${escapeHtml(pr.description)}"
          data-link="${escapeHtml(link)}"
        >
          <div class="showcase-head">
            <span class="showcase-num">${String(idx + 1).padStart(2, '0')}</span>
            ${pr.year.trim() ? `<span class="mono-date">${escapeHtml(pr.year)}</span>` : ''}
          </div>
          <h3>${escapeHtml(pr.name || 'Project')}</h3>
          ${roleStack ? `<p class="card-stack">${escapeHtml(roleStack)}</p>` : ''}
          ${pr.description.trim() ? `<p class="card-desc">${escapeHtml(pr.description)}</p>` : ''}
          <div class="card-actions">
            <button type="button" class="text-btn js-open-project">Case Study</button>
            ${
              link
                ? `<a class="text-link" href="${link}" target="_blank" rel="noopener noreferrer">View Live &rarr;</a>`
                : ''
            }
          </div>
        </article>`;
    })
    .join('\n        ');

  return `<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="#top">${name}</a>
    <nav class="nav" aria-label="Primary">
      ${data.projects.length > 0 ? '<a href="#work">Work</a>' : ''}
      ${data.experience.length > 0 ? '<a href="#experience">Experience</a>' : ''}
      ${data.skills.length > 0 ? '<a href="#capabilities">Capabilities</a>' : ''}
      <a href="#contact">Contact</a>
    </nav>
    ${data.email.trim() ? `<a class="header-cta" href="${safeHref(data.email, 'email')}">Inquire</a>` : '<a class="header-cta" href="#contact">Contact</a>'}
  </div>
</header>

<main id="top">
  <section class="hero container">
    <div class="hero-left">
      <p class="eyebrow">${title}${data.location.trim() ? ` · ${escapeHtml(data.location)}` : ''}</p>
      <h1 class="display-title">${name}</h1>
      ${summary ? `<p class="hero-summary">${summary}</p>` : ''}
      <div class="hero-actions">
        ${data.projects.length > 0 ? '<a class="btn btn-primary" href="#work">Selected Work</a>' : ''}
        ${data.email.trim() ? `<a class="btn btn-secondary" href="${safeHref(data.email, 'email')}">Say Hello</a>` : ''}
      </div>
    </div>
    ${
      photo
        ? `<div class="hero-right">${photo}</div>`
        : `<div class="hero-monogram" aria-hidden="true"><span>${escapeHtml((data.fullName || 'Y').slice(0, 1).toUpperCase())}</span></div>`
    }
  </section>

  ${
    data.projects.length > 0
      ? `<section class="section container" id="work">
    <div class="section-head">
      <h2>Selected Work</h2>
      <span class="mono-date">${String(data.projects.length).padStart(2, '0')} projects</span>
    </div>
    <div class="showcase-grid">
        ${cards}
    </div>
  </section>`
      : ''
  }

  ${
    data.skills.length > 0
      ? `<section class="section container" id="capabilities">
    <div class="section-head"><h2>Capabilities</h2></div>
    ${renderPortfolioSkills(data)}
  </section>`
      : ''
  }

  ${
    data.experience.length > 0
      ? `<section class="section container" id="experience">
    <div class="section-head"><h2>Experience</h2></div>
    ${renderExperienceList(data)}
  </section>`
      : ''
  }

  ${
    data.education.length > 0 ||
    data.certifications.length > 0 ||
    data.languages.length > 0
      ? `<section class="section container" id="background">
    <div class="section-head"><h2>Background</h2></div>
    ${renderEducationList(data)}
    ${renderCertsAndLangs(data)}
  </section>`
      : ''
  }

  <section class="section container" id="contact">
    <div class="contact-banner">
      <p class="eyebrow">Start a conversation</p>
      <h2>Ready for the next project.</h2>
      <div class="contact-actions">
        ${renderContactLinks(data)}
      </div>
    </div>
  </section>
</main>

<footer class="site-footer container">
  <span>&copy; ${new Date().getFullYear()} ${name}</span>
  <span>${escapeHtml(data.website || data.email)}</span>
</footer>

<div class="modal-backdrop" id="projectModal" hidden>
  <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <button type="button" class="modal-close" id="modalClose" aria-label="Close details">&times;</button>
    <p class="mono-date" id="modalYear"></p>
    <h3 id="modalTitle"></h3>
    <p class="card-stack" id="modalStack"></p>
    <p class="modal-desc" id="modalDesc"></p>
    <a class="btn btn-primary" id="modalLink" href="#" target="_blank" rel="noopener noreferrer" hidden>Open Project &rarr;</a>
  </div>
</div>`;
}

function renderGlassBody(data: ResumeData): string {
  const name = escapeHtml(data.fullName || 'Your Name');
  const title = escapeHtml(data.title || 'Product Specialist');
  const summary = escapeHtml(data.summary);
  const photo = renderPhoto(data);

  const cards = data.projects
    .map((pr, idx) => {
      const link = pr.link.trim() ? safeHref(pr.link, 'url') : '';
      const roleStack = pr.roleOrStack?.trim() ?? '';
      return `<article
          class="glass-card project-card"
          data-title="${escapeHtml(pr.name || 'Project')}"
          data-stack="${escapeHtml(roleStack)}"
          data-year="${escapeHtml(pr.year)}"
          data-desc="${escapeHtml(pr.description)}"
          data-link="${escapeHtml(link)}"
        >
          <div class="card-top">
            <span class="mono-date">${String(idx + 1).padStart(2, '0')}</span>
            ${pr.year.trim() ? `<span class="mono-date">${escapeHtml(pr.year)}</span>` : ''}
          </div>
          <h3>${escapeHtml(pr.name || 'Project')}</h3>
          ${roleStack ? `<p class="card-stack">${escapeHtml(roleStack)}</p>` : ''}
          ${pr.description.trim() ? `<p class="card-desc">${escapeHtml(pr.description)}</p>` : ''}
          <div class="card-actions">
            <button type="button" class="text-btn js-open-project">View Details</button>
            ${
              link
                ? `<a class="text-link" href="${link}" target="_blank" rel="noopener noreferrer">Launch &rarr;</a>`
                : ''
            }
          </div>
        </article>`;
    })
    .join('\n        ');

  return `<div class="ambient" aria-hidden="true"></div>
<div class="split-layout">
  <!-- Sticky Frosted-Glass Identity Rail -->
  <aside class="glass-rail">
    <div class="rail-inner">
      ${photo ? `<div class="rail-photo">${photo}</div>` : ''}
      <h1 class="rail-name">${name}</h1>
      <p class="rail-role">${title}</p>
      ${summary ? `<p class="rail-summary">${summary}</p>` : ''}

      <nav class="rail-nav" aria-label="Sections">
        ${data.projects.length > 0 ? '<a href="#projects">Projects</a>' : ''}
        ${data.experience.length > 0 ? '<a href="#experience">Experience</a>' : ''}
        ${data.skills.length > 0 ? '<a href="#skills">Skills</a>' : ''}
        ${data.education.length > 0 ? '<a href="#education">Education</a>' : ''}
      </nav>

      <div class="rail-contact">
        ${data.location.trim() ? `<p class="rail-meta">${escapeHtml(data.location)}</p>` : ''}
        ${data.email.trim() ? `<a href="${safeHref(data.email, 'email')}">${escapeHtml(data.email)}</a>` : ''}
        ${data.phone.trim() ? `<a href="${safeHref(data.phone, 'phone')}">${escapeHtml(data.phone)}</a>` : ''}
        ${data.website.trim() ? `<a href="${safeHref(data.website, 'url')}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.website)}</a>` : ''}
        ${data.linkedin.trim() ? `<a href="${safeHref(data.linkedin, 'url')}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.linkedin)}</a>` : ''}
      </div>

      ${data.email.trim() ? `<a class="btn btn-primary rail-cta" href="${safeHref(data.email, 'email')}">Get in Touch</a>` : ''}
    </div>
  </aside>

  <!-- Scrollable Content Column -->
  <main class="split-main">
    ${
      data.projects.length > 0
        ? `<section class="panel-section" id="projects">
      <h2 class="section-label">Selected Projects</h2>
      <div class="glass-grid">
        ${cards}
      </div>
    </section>`
        : ''
    }

    ${
      data.experience.length > 0
        ? `<section class="panel-section" id="experience">
      <h2 class="section-label">Work Experience</h2>
      <div class="glass-card">${renderExperienceList(data)}</div>
    </section>`
        : ''
    }

    ${
      data.skills.length > 0
        ? `<section class="panel-section" id="skills">
      <h2 class="section-label">Skills</h2>
      <div class="glass-card">${renderPortfolioSkills(data)}</div>
    </section>`
        : ''
    }

    ${
      data.education.length > 0 ||
      data.certifications.length > 0 ||
      data.languages.length > 0
        ? `<section class="panel-section" id="education">
      <h2 class="section-label">Education &amp; Credentials</h2>
      <div class="glass-card">
        ${renderEducationList(data)}
        ${renderCertsAndLangs(data)}
      </div>
    </section>`
        : ''
    }

    <footer class="split-footer">
      <span>&copy; ${new Date().getFullYear()} ${name}</span>
      <span>Built with HTML &amp; CSS</span>
    </footer>
  </main>
</div>

<div class="modal-backdrop" id="projectModal" hidden>
  <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <button type="button" class="modal-close" id="modalClose" aria-label="Close details">&times;</button>
    <p class="mono-date" id="modalYear"></p>
    <h3 id="modalTitle"></h3>
    <p class="card-stack" id="modalStack"></p>
    <p class="modal-desc" id="modalDesc"></p>
    <a class="btn btn-primary" id="modalLink" href="#" target="_blank" rel="noopener noreferrer" hidden>Open Project &rarr;</a>
  </div>
</div>`;
}

export function generatePortfolioBodyHtml(data: ResumeData, template: TemplateId): string {
  if (template === 'designer') return renderDesignerBody(data);
  if (template === 'glass') return renderGlassBody(data);
  return renderDeveloperBody(data);
}

export function generatePortfolioCss(opts: PortfolioRenderOptions): string {
  const { template, accentHex, accentTint, font } = opts;
  const glowA = hexToRgba(accentHex, 0.16);
  const glowB = hexToRgba(accentHex, 0.09);

  const commonCss = `/* ==========================================================================
   FolioPress Standalone Portfolio Stylesheet
   Edit colors, fonts, and spacing inside :root to customize this template.
   Zero external runtime dependencies. Fully responsive & print-friendly.
   ========================================================================== */

:root {
  --accent: ${accentHex};
  --accent-tint: ${accentTint};
  --accent-soft: ${glowA};
  --accent-subtle: ${glowB};
  --bg: #fafafa;
  --surface: #ffffff;
  --ink: #18181b;
  --ink-secondary: #3f3f46;
  --muted: #52525b;
  --border: #e4e4e7;
  --font-heading: ${font.headingFamily};
  --font-body: ${font.bodyFamily};
  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;
  --radius: 12px;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 15px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3, p, ul {
  margin: 0;
}

a {
  color: inherit;
  text-decoration: none;
}

.portrait {
  display: block;
  object-fit: cover;
  object-position: center top;
  border: 1px solid var(--border);
}

.portrait--circle {
  border-radius: 9999px;
}

.portrait--rounded {
  border-radius: 18px;
}

.mono-date {
  font-family: var(--font-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
  white-space: nowrap;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 0.16s ease, opacity 0.16s ease, background-color 0.16s ease;
}

.btn:hover {
  transform: translateY(-1px);
}

.btn-primary {
  background: var(--accent);
  color: #ffffff;
}

.btn-primary:hover {
  opacity: 0.92;
}

.btn-secondary {
  background: var(--surface);
  color: var(--ink);
  border-color: var(--border);
}

.btn-secondary:hover {
  border-color: var(--accent);
}

.text-btn {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--accent);
  cursor: pointer;
}

.text-btn:hover,
.text-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.text-link {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-secondary);
}

.card-stack {
  font-size: 13px;
  color: var(--muted);
  margin-top: 4px;
}

.card-desc {
  font-size: 14px;
  color: var(--ink-secondary);
  margin-top: 10px;
  line-height: 1.58;
}

.card-actions {
  margin-top: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

/* Shared Experience / Education / Skills */
.timeline,
.edu-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.exp-item,
.edu-item {
  break-inside: avoid;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--border);
}

.exp-item:last-child,
.edu-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.exp-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  flex-wrap: wrap;
}

.exp-head h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
}

.exp-meta {
  font-size: 13.5px;
  color: var(--muted);
  margin-top: 2px;
}

.exp-date {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}

.exp-bullets {
  margin-top: 10px;
  padding-left: 18px;
  color: var(--ink-secondary);
}

.exp-bullets li {
  margin-bottom: 6px;
  font-size: 14.5px;
}

.edu-note {
  margin-top: 6px;
  font-size: 14px;
  color: var(--ink-secondary);
}

.skills-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

.skill-card {
  padding: 18px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--surface);
  break-inside: avoid;
}

.skill-card h3 {
  font-size: 14.5px;
  font-weight: 600;
  margin-bottom: 6px;
}

.skill-lvl {
  font-weight: 400;
  font-size: 12.5px;
  color: var(--muted);
}

.skill-card p {
  font-size: 13.5px;
  color: var(--ink-secondary);
}

.tag-list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag {
  padding: 5px 12px;
  border-radius: 9999px;
  background: var(--accent-tint);
  border: 1px solid var(--border);
  color: var(--ink);
  font-size: 13px;
  font-weight: 500;
}

.tag-level {
  font-size: 11.5px;
  color: var(--muted);
}

.meta-split {
  margin-top: 28px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 24px;
  border-top: 1px solid var(--border);
  padding-top: 22px;
}

.sub-heading {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 12px;
}

.clean-list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.list-row,
.lang-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
}

.muted {
  display: block;
  font-size: 13px;
  color: var(--muted);
}

.lang-row .muted {
  display: inline;
}

/* Interactive Project Detail Modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(10, 10, 12, 0.58);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.modal-backdrop[hidden] {
  display: none;
}

.modal-dialog {
  position: relative;
  width: 100%;
  max-width: 520px;
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 28px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.25);
}

.modal-dialog h3 {
  font-family: var(--font-heading);
  font-size: 24px;
  margin-top: 6px;
}

.modal-desc {
  margin: 14px 0 20px;
  font-size: 14.5px;
  color: var(--ink-secondary);
  line-height: 1.65;
}

.modal-close {
  position: absolute;
  top: 14px;
  right: 16px;
  background: none;
  border: none;
  font-size: 24px;
  line-height: 1;
  color: var(--muted);
  cursor: pointer;
}

.modal-close:hover {
  color: var(--ink);
}`;

  const specificCss =
    template === 'designer'
      ? `
/* --- Creative Designer Portfolio --- */
.container {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 28px;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: rgba(250, 250, 250, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
}

.header-inner {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  font-family: var(--font-heading);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.nav {
  display: flex;
  gap: 24px;
  font-size: 14px;
  color: var(--muted);
}

.nav a:hover {
  color: var(--ink);
}

.header-cta {
  padding: 8px 16px;
  border-radius: 9999px;
  background: var(--ink);
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.hero {
  display: grid;
  grid-template-columns: 1.35fr 0.65fr;
  align-items: center;
  gap: 48px;
  padding: 84px 28px 68px;
}

.eyebrow {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
}

.display-title {
  font-family: var(--font-heading);
  font-size: clamp(2.8rem, 6vw, 4.9rem);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.03em;
  margin-top: 12px;
  margin-bottom: 8px;
}

.hero-summary {
  margin-top: 12px;
  max-width: 56ch;
  font-size: 16.5px;
  color: var(--ink-secondary);
}

.hero-actions {
  margin-top: 26px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.hero-right .portrait {
  width: 100%;
  max-width: 300px;
  aspect-ratio: 1 / 1;
  margin-left: auto;
}

.hero-monogram {
  width: 100%;
  max-width: 260px;
  aspect-ratio: 1 / 1;
  margin-left: auto;
  border-radius: 24px;
  background: var(--accent-tint);
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-heading);
  font-size: 112px;
  font-weight: 700;
  color: var(--accent);
}

.section {
  padding: 58px 28px;
  border-top: 1px solid var(--border);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  margin-bottom: 28px;
}

.section-head h2 {
  font-family: var(--font-heading);
  font-size: clamp(1.75rem, 3vw, 2.3rem);
  font-weight: 600;
  letter-spacing: -0.025em;
}

.showcase-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.showcase-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 28px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.showcase-card.is-featured {
  grid-column: span 2;
  background: var(--accent-tint);
}

.showcase-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}

.showcase-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.showcase-num {
  font-family: var(--font-heading);
  font-size: 20px;
  color: var(--accent);
}

.showcase-card h3 {
  font-family: var(--font-heading);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.contact-banner {
  background: var(--ink);
  color: #ffffff;
  border-radius: 20px;
  padding: 48px;
}

.contact-banner .eyebrow {
  color: rgba(255, 255, 255, 0.72);
}

.contact-banner h2 {
  font-family: var(--font-heading);
  font-size: clamp(2rem, 4vw, 3rem);
  margin-top: 8px;
}

.contact-actions {
  margin-top: 24px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.contact-banner .btn-secondary {
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.28);
}

.site-footer {
  padding: 28px;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 13px;
  color: var(--muted);
  border-top: 1px solid var(--border);
}

@media (max-width: 780px) {
  .nav { display: none; }
  .hero { grid-template-columns: 1fr; padding-top: 52px; }
  .hero-right .portrait,
  .hero-monogram { margin-left: 0; max-width: 180px; font-size: 76px; }
  .showcase-grid { grid-template-columns: 1fr; }
  .showcase-card.is-featured { grid-column: auto; }
  .contact-banner { padding: 32px 24px; }
}`
      : template === 'glass'
        ? `
/* --- Split Glassmorphism Portfolio --- */
body {
  background: #f2f4f7;
  min-height: 100vh;
}

.ambient {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(circle at 14% 18%, var(--accent-soft), transparent 42%),
    radial-gradient(circle at 86% 82%, var(--accent-subtle), transparent 46%);
}

.split-layout {
  position: relative;
  z-index: 1;
  max-width: 1220px;
  margin: 0 auto;
  padding: 36px 28px;
  display: grid;
  grid-template-columns: 330px minmax(0, 1fr);
  gap: 28px;
  align-items: start;
}

.glass-rail {
  position: sticky;
  top: 28px;
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 18px 42px -20px rgba(24, 24, 27, 0.16);
  border-radius: 20px;
  padding: 30px 26px;
}

.rail-photo .portrait {
  width: 96px;
  height: 96px;
  margin-bottom: 18px;
}

.rail-name {
  font-family: var(--font-heading);
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.25;
  margin-bottom: 8px;
}

.rail-role {
  margin-top: 0;
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--accent);
}

.rail-summary {
  margin-top: 14px;
  font-size: 14px;
  color: var(--ink-secondary);
  line-height: 1.6;
}

.rail-nav {
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid rgba(24, 24, 27, 0.08);
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--ink-secondary);
}

.rail-nav a:hover {
  color: var(--accent);
}

.rail-contact {
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid rgba(24, 24, 27, 0.08);
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--muted);
  word-break: break-word;
}

.rail-contact a:hover {
  color: var(--accent);
}

.rail-cta {
  margin-top: 20px;
  width: 100%;
}

.split-main {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.section-label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 14px;
}

.glass-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.glass-card {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 12px 32px -18px rgba(24, 24, 27, 0.14);
  border-radius: 18px;
  padding: 24px;
}

.project-card {
  transition: transform 0.18s ease, border-color 0.18s ease;
}

.project-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}

.project-card h3 {
  font-family: var(--font-heading);
  font-size: 19px;
  font-weight: 600;
  margin-top: 8px;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.split-footer {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 13px;
  color: var(--muted);
  padding: 8px 4px 16px;
}

@media (max-width: 900px) {
  .split-layout {
    grid-template-columns: 1fr;
    padding: 20px 16px;
  }
  .glass-rail {
    position: static;
  }
  .glass-grid {
    grid-template-columns: 1fr;
  }
}`
        : `
/* --- Modern Tech Developer Portfolio (with Dark/Light Theme) --- */
html[data-theme="dark"] {
  --bg: #0c0d10;
  --surface: #14161b;
  --ink: #f4f4f5;
  --ink-secondary: #d4d4d8;
  --muted: #a1a1aa;
  --border: #27272f;
  --accent-tint: rgba(255, 255, 255, 0.06);
}

.container {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 24px;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
}

.header-inner {
  height: 62px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  font-family: var(--font-heading);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.nav {
  display: flex;
  align-items: center;
  gap: 24px;
  font-size: 14px;
  color: var(--muted);
}

.nav a:hover {
  color: var(--ink);
}

.theme-toggle {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}

.theme-toggle:hover {
  border-color: var(--accent);
}

.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 40px;
  padding: 76px 24px 60px;
}

.hero-content {
  max-width: 650px;
}

.eyebrow {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--muted);
}

.hero-title {
  font-family: var(--font-heading);
  font-size: clamp(2.4rem, 5vw, 4rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.25;
  margin-top: 10px;
  margin-bottom: 8px;
}

.hero-role {
  margin-top: 0;
  font-size: 19px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--accent);
}

html[data-theme="dark"] .hero-role {
  color: #e4e4e7;
}

.hero-summary {
  margin-top: 14px;
  font-size: 15.5px;
  color: var(--ink-secondary);
  line-height: 1.65;
}

.hero-actions {
  margin-top: 24px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.hero-media .portrait {
  width: 190px;
  height: 190px;
}

.section {
  padding: 52px 24px;
  border-top: 1px solid var(--border);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 24px;
}

.section-head h2 {
  font-family: var(--font-heading);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-btn {
  padding: 5px 11px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.filter-btn.is-active,
.filter-btn:hover {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 18px;
}

.project-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform 0.16s ease, border-color 0.16s ease;
}

.project-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}

.project-card[hidden] {
  display: none;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.card-index {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--accent);
}

html[data-theme="dark"] .card-index {
  color: var(--muted);
}

.card-title {
  font-family: var(--font-heading);
  font-size: 18px;
  font-weight: 600;
}

.contact-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
}

.contact-card h2 {
  font-family: var(--font-heading);
  font-size: 24px;
}

.contact-copy {
  margin-top: 6px;
  color: var(--muted);
  font-size: 14.5px;
}

.contact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.site-footer {
  padding: 26px 24px 36px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 720px) {
  .nav { display: none; }
  .hero { flex-direction: column-reverse; align-items: flex-start; padding-top: 48px; }
  .hero-media .portrait { width: 120px; height: 120px; }
  .contact-card { padding: 24px; }
}`;

  const printCss = `
@page {
  margin: 0.45in;
}

@media print {
  .site-header,
  .filter-bar,
  .theme-toggle,
  .modal-backdrop,
  .ambient {
    display: none !important;
  }
  body {
    background: #ffffff !important;
    color: #18181b !important;
  }
  h2,
  .section-head,
  .section-label {
    break-after: avoid;
    page-break-after: avoid;
  }
  .hero,
  .glass-rail,
  .glass-card,
  .exp-item,
  .edu-item,
  .project-card,
  .showcase-card,
  .skill-card,
  .contact-banner,
  .contact-card,
  .cert-row,
  .lang-item {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}`;

  return `${commonCss}\n${specificCss}\n${printCss}`;
}

export function generatePortfolioScript(template: TemplateId): string {
  const themeJs =
    template === 'developer'
      ? `  // Dark / Light theme toggle (saved in localStorage)
  var root = document.documentElement;
  var toggleBtn = document.getElementById('themeToggle');
  var labelEl = document.getElementById('themeLabel');
  function applyTheme(next) {
    root.setAttribute('data-theme', next);
    if (labelEl) labelEl.textContent = next === 'dark' ? 'Dark' : 'Light';
    try { localStorage.setItem('fp_portfolio_theme', next); } catch (e) {}
  }
  var saved = 'dark';
  try { saved = localStorage.getItem('fp_portfolio_theme') || 'dark'; } catch (e) {}
  applyTheme(saved);
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var current = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(current);
    });
  }

  // Interactive project filtering by tech/role tag
  var filterBtns = document.querySelectorAll('.filter-btn');
  var projectCards = document.querySelectorAll('.project-card');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-filter') || 'all';
      filterBtns.forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      projectCards.forEach(function (card) {
        if (target === 'all') {
          card.hidden = false;
          return;
        }
        var tags = (card.getAttribute('data-tags') || '').split('|');
        var matched = tags.some(function (t) { return t.indexOf(target) !== -1; });
        card.hidden = !matched;
      });
    });
  });

`
      : '';

  return `(function () {
${themeJs}  // Interactive project details modal
  var modal = document.getElementById('projectModal');
  var modalClose = document.getElementById('modalClose');
  var modalTitle = document.getElementById('modalTitle');
  var modalYear = document.getElementById('modalYear');
  var modalStack = document.getElementById('modalStack');
  var modalDesc = document.getElementById('modalDesc');
  var modalLink = document.getElementById('modalLink');

  function closeModal() {
    if (modal) modal.hidden = true;
  }

  document.querySelectorAll('.js-open-project').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('article');
      if (!card || !modal) return;
      if (modalTitle) modalTitle.textContent = card.getAttribute('data-title') || '';
      if (modalYear) modalYear.textContent = card.getAttribute('data-year') || '';
      if (modalStack) modalStack.textContent = card.getAttribute('data-stack') || '';
      if (modalDesc) modalDesc.textContent = card.getAttribute('data-desc') || '';
      var href = card.getAttribute('data-link') || '';
      if (modalLink) {
        if (href && href !== '#') {
          modalLink.setAttribute('href', href);
          modalLink.hidden = false;
        } else {
          modalLink.hidden = true;
        }
      }
      modal.hidden = false;
    });
  });

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });
})();`;
}
