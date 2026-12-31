import { useEffect } from 'react';
import {
  X,
  Mail,
  ExternalLink,
  Heart,
  ShieldCheck,
  MessageCircle,
  Check,
  Briefcase,
} from 'lucide-react';
import { SERVICE_PACKAGES, SITE_CONFIG } from '../config/siteConfig';

export type InfoModalType =
  | 'about'
  | 'how-to-use'
  | 'privacy'
  | 'terms'
  | 'contact'
  | 'services';

interface InfoModalProps {
  modal: InfoModalType | null;
  onClose: () => void;
  onOpenModal?: (next: InfoModalType) => void;
}

const MODAL_TITLES: Record<InfoModalType, string> = {
  about: 'About Us',
  'how-to-use': 'How to Use FolioPress',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  contact: 'Contact & Hire Me',
  services: 'Custom Services',
};

function buildWhatsappLink(message: string): string {
  const base = SITE_CONFIG.whatsappUrl.trim();
  if (!base) return '';
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}text=${encodeURIComponent(message)}`;
}

export function InfoModal({ modal, onClose, onOpenModal }: InfoModalProps) {
  useEffect(() => {
    if (!modal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [modal, onClose]);

  if (!modal) return null;

  const isWide = modal === 'services';
  const hasWhatsapp = Boolean(SITE_CONFIG.whatsappUrl.trim());

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-zinc-900/10 sm:rounded-xl ${
          isWide ? 'max-w-[920px]' : 'max-w-[640px]'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-zinc-200 px-6 py-4">
          <h2
            id="info-modal-title"
            className="font-display text-[20px] font-semibold tracking-tight text-zinc-900"
          >
            {MODAL_TITLES[modal]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="studio-scroll space-y-4 overflow-y-auto px-6 py-5 text-[14px] leading-relaxed text-zinc-600">
          {modal === 'about' && (
            <>
              <p>
                <strong className="font-semibold text-zinc-900">{SITE_CONFIG.fullBrand}</strong> is a browser-based resume and portfolio website builder created for job seekers, freelancers, students, and web developers who want clean, portable code instead of locked-in subscriptions.
              </p>
              <p>
                Every layout compiles directly to semantic HTML5, readable CSS3, and zero-dependency vanilla JavaScript (for interactive portfolio features). You can print crisp multi-page PDFs, host your portfolio free on Netlify, or customize every stylesheet token in your own code editor.
              </p>
              <div className="border-t border-zinc-100 pt-4">
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  Built for ownership and privacy
                </h3>
                <p className="mt-1">
                  Maintained by <strong className="font-semibold text-zinc-900">{SITE_CONFIG.ownerName}</strong>, {SITE_CONFIG.fullBrand} runs locally in your browser without requiring an account, login, or cloud database.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 text-[13px]">
                <a
                  href={SITE_CONFIG.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-zinc-900 underline underline-offset-2 hover:text-zinc-600"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <a
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  className="font-medium text-zinc-900 underline underline-offset-2 hover:text-zinc-600"
                >
                  {SITE_CONFIG.contactEmail}
                </a>
              </div>
            </>
          )}

          {modal === 'how-to-use' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[14px] font-semibold text-zinc-900">
                  1. Choose a mode and template
                </h3>
                <p className="mt-1">
                  Switch between <strong className="font-semibold text-zinc-900">Printable Resume</strong> (5 layouts including Editorial, Minimalist, Sidebar, Executive Classic, and ATS-Friendly Simple) and <strong className="font-semibold text-zinc-900">Portfolio Website</strong> (Modern Tech Developer, Creative Designer, and Split Glassmorphism).
                </p>
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-zinc-900">
                  2. Fill in your content and style
                </h3>
                <p className="mt-1">
                  Add your profile photo, work experience, projects, education, skills, certifications, and languages. Use the Up/Down buttons to reorder any entry, then pick a font family, accent color, and paper size (US Letter or A4). On phones and tablets, tap <strong className="font-semibold text-zinc-900">Edit content</strong> or <strong className="font-semibold text-zinc-900">Live preview</strong> to switch views.
                </p>
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-zinc-900">
                  3. Export, print, or publish
                </h3>
                <p className="mt-1">
                  Click <strong className="font-semibold text-zinc-900">Download HTML</strong> for a single offline file, <strong className="font-semibold text-zinc-900">Download ZIP</strong> to bundle <code className="font-mono text-[12.5px] text-zinc-800">index.html</code>, <code className="font-mono text-[12.5px] text-zinc-800">style.css</code>, and <code className="font-mono text-[12.5px] text-zinc-800">README.txt</code> for Netlify Drop, or <strong className="font-semibold text-zinc-900">Print / PDF</strong> to save a clean PDF resume.
                </p>
              </div>
            </div>
          )}

          {modal === 'privacy' && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-emerald-950">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <p className="text-[13px] leading-relaxed">
                  <strong>Your resume data never leaves your browser.</strong> Everything you type and any photo you upload into {SITE_CONFIG.fullBrand} are stored exclusively in your device&apos;s browser <code className="font-mono text-[12px]">localStorage</code>. We do not collect, transmit, or store your resume contents on any server.
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  Local Storage &amp; Resetting Data
                </h3>
                <p className="mt-1">
                  {SITE_CONFIG.fullBrand} uses browser <code className="font-mono text-[12.5px] text-zinc-800">localStorage</code> solely to auto-save your draft and preferences (template, font, accent color, and paper size) between visits. You can erase all saved content at any time using the <strong className="font-semibold text-zinc-900">Clear All</strong> button in the studio toolbar or by clearing your browser site data.
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  Third-Party Resources &amp; Fonts
                </h3>
                <p className="mt-1">
                  To render typography and generate downloadable ZIP archives, this application loads stylesheets from Google Fonts and the JSZip library from Cloudflare CDN only when requested. Those providers receive standard HTTP request information (such as IP address) under their own privacy policies.
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  Cookies &amp; Advertising Disclosure
                </h3>
                <p className="mt-1">
                  {SITE_CONFIG.fullBrand} itself does not set tracking cookies for your resume content. If third-party advertising services (such as Google AdSense) are enabled on the public site, those partners may use cookies to serve relevant ads based on prior visits to this and other websites. You can manage personalized ad preferences at any time via your Google Ad Settings or browser cookie controls.
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  Contact Regarding Privacy
                </h3>
                <p className="mt-1">
                  If you have questions about this Privacy Policy, contact {SITE_CONFIG.ownerName} at{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.contactEmail}`}
                    className="font-medium text-zinc-900 underline underline-offset-2"
                  >
                    {SITE_CONFIG.contactEmail}
                  </a>
                  .
                </p>
              </div>
            </div>
          )}

          {modal === 'terms' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  1. Ownership of Your Exported Files
                </h3>
                <p className="mt-1">
                  You retain full ownership of all text, images, and personal content you enter into {SITE_CONFIG.fullBrand}. Downloaded HTML, CSS, and ZIP files generated by the tool may be used freely for personal job applications, freelance client deliveries, or static website hosting.
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  2. Acceptable Use
                </h3>
                <p className="mt-1">
                  You agree not to misuse the application, attempt to disrupt site availability, or upload unlawful or harmful content. You are responsible for reviewing exported resumes and portfolio links for accuracy before sharing them publicly or with employers.
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  3. Data Backups &amp; Disclaimer
                </h3>
                <p className="mt-1">
                  Because drafts are stored in your local browser storage, clearing browser cookies/storage or switching devices may remove unsaved work. Always export an HTML or ZIP backup of important resumes. {SITE_CONFIG.fullBrand} is provided &ldquo;as is&rdquo; without warranties of any kind.
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-zinc-900">
                  4. Updates to These Terms
                </h3>
                <p className="mt-1">
                  These terms may be updated periodically as new templates or features are released. Continued use of the site constitutes acceptance of the current version.
                </p>
              </div>
            </div>
          )}

          {modal === 'services' && (
            <div className="space-y-5">
              <p className="max-w-[68ch]">
                Want {SITE_CONFIG.ownerName} to handle the writing, layout polish, and live deployment for you? Choose one of the three custom packages below.
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {SERVICE_PACKAGES.map((pkg) => {
                  const mailHref = `mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent(
                    `Order Inquiry: ${pkg.title}`
                  )}&body=${encodeURIComponent(
                    `Hi ${SITE_CONFIG.ownerName},\n\nI would like to inquire about the "${pkg.title}" package.\n\nName:\nCurrent role / goal:\nTimeline:\n`
                  )}`;
                  const waHref = buildWhatsappLink(
                    `Hi ${SITE_CONFIG.ownerName}, I'm interested in the "${pkg.title}" package.`
                  );

                  return (
                    <article
                      key={pkg.id}
                      className={`flex flex-col justify-between rounded-xl border p-5 ${
                        pkg.featured
                          ? 'border-zinc-900 bg-zinc-50/70'
                          : 'border-zinc-200 bg-white'
                      }`}
                    >
                      <div>
                        <p className="font-mono text-[11.5px] text-zinc-500">
                          {pkg.delivery}
                        </p>
                        <h3 className="mt-1.5 font-display text-[18px] font-semibold leading-snug text-zinc-900">
                          {pkg.title}
                        </h3>
                        <p className="mt-2 text-[13px] leading-relaxed text-zinc-600">
                          {pkg.tagline}
                        </p>

                        <ul className="mt-4 space-y-2 border-t border-zinc-200/80 pt-3.5 text-[12.5px] text-zinc-700">
                          {pkg.features.map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <Check
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-900"
                                aria-hidden="true"
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-5 flex flex-col gap-2">
                        {hasWhatsapp ? (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-700 px-3 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Order via WhatsApp</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled
                            title="WhatsApp number not added yet"
                            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-100 px-3 py-2 text-[12px] font-medium text-zinc-500 cursor-not-allowed whitespace-nowrap"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>WhatsApp (Coming soon)</span>
                          </button>
                        )}

                        <a
                          href={mailHref}
                          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-3 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-zinc-800 whitespace-nowrap"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Email Me</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 text-[13px] text-zinc-600">
                <span>
                  Prefer to connect directly on LinkedIn first?
                </span>
                <a
                  href={SITE_CONFIG.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-zinc-900 underline underline-offset-2 hover:text-zinc-600 whitespace-nowrap"
                >
                  <span>Visit LinkedIn Profile</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          {modal === 'contact' && (
            <div className="space-y-5">
              <p>
                Have a question, feedback on {SITE_CONFIG.brandName}, or want a custom-coded resume or portfolio website built for you by <strong className="font-semibold text-zinc-900">{SITE_CONFIG.ownerName}</strong>? Reach out directly below.
              </p>

              <div className="space-y-3 border-t border-zinc-100 pt-4">
                <a
                  href={`mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent(
                    'Custom Portfolio or FolioPress Inquiry'
                  )}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-[13.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-white"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-zinc-600" aria-hidden="true" />
                    <span className="truncate">{SITE_CONFIG.contactEmail}</span>
                  </span>
                  <span className="text-[12px] text-zinc-500 whitespace-nowrap">Email</span>
                </a>

                {hasWhatsapp ? (
                  <a
                    href={buildWhatsappLink(
                      `Hi ${SITE_CONFIG.ownerName}, I'd like to discuss a custom resume or portfolio website.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-lg bg-emerald-700 px-4 py-3 text-[13.5px] font-medium text-white transition-colors hover:bg-emerald-800"
                  >
                    <span className="flex items-center gap-2.5">
                      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Chat on WhatsApp</span>
                    </span>
                    <span className="text-[12px] text-emerald-100 whitespace-nowrap">
                      WhatsApp
                    </span>
                  </a>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-3 text-[13px] text-zinc-500">
                    <span className="flex items-center gap-2.5">
                      <MessageCircle className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </span>
                    <span className="text-[12px] text-zinc-400 whitespace-nowrap">
                      Coming soon
                    </span>
                  </div>
                )}

                <a
                  href={SITE_CONFIG.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-lg bg-zinc-900 px-4 py-3 text-[13.5px] font-medium text-white transition-colors hover:bg-zinc-800"
                >
                  <span className="flex items-center gap-2.5">
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{SITE_CONFIG.linkedinLabel}</span>
                  </span>
                  <span className="text-[12px] text-zinc-300 whitespace-nowrap">
                    LinkedIn
                  </span>
                </a>

                {onOpenModal && (
                  <button
                    type="button"
                    onClick={() => onOpenModal('services')}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3 text-[13.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50"
                  >
                    <span className="flex items-center gap-2.5">
                      <Briefcase className="h-4 w-4 shrink-0 text-zinc-600" aria-hidden="true" />
                      <span>View Custom Service Packages</span>
                    </span>
                    <span className="text-[12px] text-zinc-500 whitespace-nowrap">
                      3 Packages
                    </span>
                  </button>
                )}

                {SITE_CONFIG.supportUrl && (
                  <a
                    href={SITE_CONFIG.supportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3 text-[13.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400"
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                      <span>{SITE_CONFIG.supportLabel}</span>
                    </span>
                    <span className="text-[12px] text-zinc-500 whitespace-nowrap">Support</span>
                  </a>
                )}
              </div>

              <p className="text-[12px] text-zinc-500">
                Typical response time for custom HTML/CSS portfolio builds is within 1–2 business days.
              </p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 justify-end border-t border-zinc-100 bg-zinc-50/70 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-300 bg-white px-4 py-1.5 text-[13px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
