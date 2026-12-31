import { ACCENT_OPTIONS, FONT_OPTIONS, FontId, ResumeData, TemplateId } from '../types/resume';

interface PrintOnlyResumeProps {
  data: ResumeData;
  template: TemplateId;
  accentId: string;
  customColor: string;
  fontId: FontId;
}

/**
 * Dedicated hidden print-only container rendered with pure React JSX and
 * standard hex/rgb colors so pressing Ctrl+P / Cmd+P on the main page prints
 * ONLY the resume with zero FolioPress editor chrome.
 */
export function PrintOnlyResume({
  data,
  template,
  accentId,
  customColor,
  fontId,
}: PrintOnlyResumeProps) {
  const isAts = template === 'ats';
  const accentHex = isAts
    ? '#111111'
    : accentId === 'custom' && /^#[0-9a-f]{6}$/i.test(customColor)
      ? customColor
      : (ACCENT_OPTIONS.find((a) => a.id === accentId) ?? ACCENT_OPTIONS[0]).hex;

  const fontOption = FONT_OPTIONS.find((f) => f.id === fontId) ?? FONT_OPTIONS[0];
  const headingFont = isAts ? 'Arial, Helvetica, sans-serif' : fontOption.headingFamily;
  const bodyFont = isAts ? 'Arial, Helvetica, sans-serif' : fontOption.bodyFamily;

  const contactItems = [
    data.location.trim(),
    data.email.trim(),
    data.phone.trim(),
    data.website.trim(),
    data.linkedin.trim(),
  ].filter(Boolean);

  return (
    <div
      className="print-only hidden"
      style={{
        backgroundColor: '#ffffff',
        color: '#18181b',
        fontFamily: bodyFont,
        padding: '0.45in 0.5in',
        fontSize: '12.5px',
        lineHeight: 1.5,
      }}
    >
      <header
        style={{
          borderBottom: `1.5px solid ${accentHex}`,
          paddingBottom: '14px',
          marginBottom: '18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
          breakInside: 'avoid',
        }}
      >
        <div style={{ flex: 1 }}>
          <h1
            style={{
              fontFamily: headingFont,
              fontSize: '28px',
              fontWeight: 700,
              color: isAts ? '#111111' : accentHex,
              margin: '0 0 8px',
              lineHeight: 1.25,
            }}
          >
            {data.fullName || 'Your Name'}
          </h1>
          {data.title.trim() && (
            <p
              style={{
                fontSize: '13.5px',
                fontWeight: 600,
                color: '#3f3f46',
                margin: 0,
                lineHeight: 1.4,
              }}
            >
              {data.title}
            </p>
          )}
          {contactItems.length > 0 && (
            <p
              style={{
                fontSize: '11.5px',
                color: '#52525b',
                margin: '8px 0 0',
                lineHeight: 1.45,
              }}
            >
              {contactItems.join('  |  ')}
            </p>
          )}
        </div>
        {!isAts && data.showPhoto && data.photoUrl && (
          <img
            src={data.photoUrl}
            alt={data.fullName ? `${data.fullName} portrait` : 'Portrait'}
            style={{
              width: '78px',
              height: '78px',
              objectFit: 'cover',
              objectPosition: 'center top',
              borderRadius: data.photoShape === 'rounded' ? '10px' : '9999px',
              border: '1px solid #d4d4d8',
              flexShrink: 0,
            }}
          />
        )}
      </header>

      {data.summary.trim() && (
        <section style={{ marginBottom: '16px', breakInside: 'avoid' }}>
          <h2
            style={{
              fontFamily: headingFont,
              fontSize: '11.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: accentHex,
              borderBottom: `1px solid ${isAts ? '#a1a1aa' : accentHex}`,
              paddingBottom: '3px',
              margin: '0 0 8px',
              breakAfter: 'avoid',
            }}
          >
            Summary
          </h2>
          <p style={{ margin: 0, color: '#27272a' }}>{data.summary}</p>
        </section>
      )}

      {data.experience.length > 0 && (
        <section style={{ marginBottom: '16px' }}>
          <h2
            style={{
              fontFamily: headingFont,
              fontSize: '11.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: accentHex,
              borderBottom: `1px solid ${isAts ? '#a1a1aa' : accentHex}`,
              paddingBottom: '3px',
              margin: '0 0 10px',
              breakAfter: 'avoid',
            }}
          >
            Work Experience
          </h2>
          {data.experience.map((exp) => (
            <article
              key={exp.id}
              style={{ marginBottom: '12px', breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#18181b' }}>
                    {exp.role}
                  </h3>
                  <p style={{ margin: '1px 0 0', fontSize: '11.8px', color: '#52525b' }}>
                    {[exp.company, exp.location].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span style={{ fontSize: '11px', color: '#52525b', whiteSpace: 'nowrap' }}>
                  {[exp.startDate, exp.endDate].filter(Boolean).join(' – ')}
                </span>
              </div>
              {exp.highlights.some((h) => h.trim()) && (
                <ul style={{ margin: '5px 0 0', paddingLeft: '16px', color: '#27272a' }}>
                  {exp.highlights
                    .map((h) => h.trim())
                    .filter(Boolean)
                    .map((h, i) => (
                      <li key={i} style={{ marginBottom: '3px' }}>
                        {h}
                      </li>
                    ))}
                </ul>
              )}
            </article>
          ))}
        </section>
      )}

      {data.projects.length > 0 && (
        <section style={{ marginBottom: '16px' }}>
          <h2
            style={{
              fontFamily: headingFont,
              fontSize: '11.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: accentHex,
              borderBottom: `1px solid ${isAts ? '#a1a1aa' : accentHex}`,
              paddingBottom: '3px',
              margin: '0 0 10px',
              breakAfter: 'avoid',
            }}
          >
            Projects
          </h2>
          {data.projects.map((pr) => (
            <article
              key={pr.id}
              style={{ marginBottom: '10px', breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#18181b' }}>
                    {pr.name}
                  </h3>
                  {(pr.roleOrStack || pr.link) && (
                    <p style={{ margin: '1px 0 0', fontSize: '11.6px', color: '#52525b' }}>
                      {[pr.roleOrStack, pr.link].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <span style={{ fontSize: '11px', color: '#52525b', whiteSpace: 'nowrap' }}>
                  {pr.year}
                </span>
              </div>
              {pr.description.trim() && (
                <p style={{ margin: '3px 0 0', color: '#27272a' }}>{pr.description}</p>
              )}
            </article>
          ))}
        </section>
      )}

      {data.education.length > 0 && (
        <section style={{ marginBottom: '16px' }}>
          <h2
            style={{
              fontFamily: headingFont,
              fontSize: '11.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: accentHex,
              borderBottom: `1px solid ${isAts ? '#a1a1aa' : accentHex}`,
              paddingBottom: '3px',
              margin: '0 0 10px',
              breakAfter: 'avoid',
            }}
          >
            Education
          </h2>
          {data.education.map((edu) => (
            <article
              key={edu.id}
              style={{ marginBottom: '8px', breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#18181b' }}>
                    {edu.degree}
                  </h3>
                  <p style={{ margin: '1px 0 0', fontSize: '11.8px', color: '#52525b' }}>
                    {[edu.school, edu.location].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span style={{ fontSize: '11px', color: '#52525b', whiteSpace: 'nowrap' }}>
                  {edu.period}
                </span>
              </div>
              {edu.details.trim() && (
                <p style={{ margin: '3px 0 0', color: '#3f3f46' }}>{edu.details}</p>
              )}
            </article>
          ))}
        </section>
      )}

      {data.skills.length > 0 && (
        <section style={{ marginBottom: '16px', breakInside: 'avoid' }}>
          <h2
            style={{
              fontFamily: headingFont,
              fontSize: '11.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: accentHex,
              borderBottom: `1px solid ${isAts ? '#a1a1aa' : accentHex}`,
              paddingBottom: '3px',
              margin: '0 0 8px',
              breakAfter: 'avoid',
            }}
          >
            Skills
          </h2>
          {data.skills.map((sk) => (
            <p key={sk.id} style={{ margin: '0 0 4px', color: '#27272a' }}>
              <strong style={{ color: '#18181b' }}>
                {sk.category}
                {sk.level ? ` (${sk.level})` : ''}:
              </strong>{' '}
              {sk.items}
            </p>
          ))}
        </section>
      )}

      {data.certifications.length > 0 && (
        <section style={{ marginBottom: '16px', breakInside: 'avoid' }}>
          <h2
            style={{
              fontFamily: headingFont,
              fontSize: '11.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: accentHex,
              borderBottom: `1px solid ${isAts ? '#a1a1aa' : accentHex}`,
              paddingBottom: '3px',
              margin: '0 0 8px',
              breakAfter: 'avoid',
            }}
          >
            Certifications
          </h2>
          {data.certifications.map((cert) => (
            <p key={cert.id} style={{ margin: '0 0 4px', color: '#27272a' }}>
              <strong style={{ color: '#18181b' }}>{cert.name}</strong>
              {cert.issuer ? ` — ${cert.issuer}` : ''}
              {cert.year ? ` (${cert.year})` : ''}
            </p>
          ))}
        </section>
      )}

      {data.languages.length > 0 && (
        <section style={{ breakInside: 'avoid' }}>
          <h2
            style={{
              fontFamily: headingFont,
              fontSize: '11.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: accentHex,
              borderBottom: `1px solid ${isAts ? '#a1a1aa' : accentHex}`,
              paddingBottom: '3px',
              margin: '0 0 8px',
              breakAfter: 'avoid',
            }}
          >
            Languages
          </h2>
          <p style={{ margin: 0, color: '#27272a' }}>
            {data.languages
              .filter((l) => l.name.trim())
              .map((l) => (l.proficiency.trim() ? `${l.name} (${l.proficiency})` : l.name))
              .join('  ·  ')}
          </p>
        </section>
      )}
    </div>
  );
}
