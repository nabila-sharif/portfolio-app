/**
 * Centralized owner branding, contact links, and service packages for FolioPress.
 * When you're ready to enable WhatsApp ordering, paste your link below:
 *   whatsappUrl: 'https://wa.me/923XXXXXXXXX'
 */
export interface ServicePackage {
  id: string;
  title: string;
  tagline: string;
  delivery: string;
  features: string[];
  featured?: boolean;
}

export const SITE_CONFIG = {
  brandName: 'FolioPress',
  ownerName: 'Nabila Sharif',
  fullBrand: 'FolioPress by Nabila Sharif',
  year: 2026,
  copyright: '© 2026 Nabila Sharif. All rights reserved.',
  contactEmail: 'nabila.portfolio610@gmail.com',
  /** Leave empty until you are ready to add your WhatsApp link (e.g. https://wa.me/923XXXXXXXXX) */
  whatsappUrl: '',
  linkedinUrl: 'https://www.linkedin.com/in/nabila-sharif-446a752a9',
  linkedinLabel: 'LinkedIn — Nabila Sharif',
  freelanceUrl: 'https://www.linkedin.com/in/nabila-sharif-446a752a9',
  freelanceLabel: 'Connect on LinkedIn',
  /** Optional support / Buy Me a Coffee URL (leave empty to hide link) */
  supportUrl: '',
  supportLabel: 'Support FolioPress',
};

export const SERVICE_PACKAGES: ServicePackage[] = [
  {
    id: 'ats-resume',
    title: 'ATS Resume Redesign',
    tagline: 'Clean, keyword-structured resume formatted to pass job portals smoothly.',
    delivery: '2–3 days delivery',
    features: [
      'Single-column ATS-friendly layout with clean typography',
      'Proofread content hierarchy and impact-focused bullets',
      'Delivered as editable HTML/CSS + print-ready PDF',
    ],
  },
  {
    id: 'portfolio-setup',
    title: 'Custom Portfolio Website Setup',
    tagline: 'Responsive personal portfolio tailored to your brand, colors, and projects.',
    delivery: '3–5 days delivery',
    featured: true,
    features: [
      'Mobile-responsive standalone HTML, CSS & vanilla JS site',
      'Interactive project cards, dark/light toggle, and contact links',
      'Deployed live on Netlify or delivered as a ready ZIP package',
    ],
  },
  {
    id: 'full-bundle',
    title: 'Full LinkedIn + CV + Portfolio Bundle',
    tagline: 'Complete career kit with matching personal branding across every platform.',
    delivery: '5–7 days delivery',
    features: [
      'ATS-optimized CV redesign (PDF + HTML/CSS source)',
      'Custom responsive portfolio website with live deployment guide',
      'LinkedIn headline, About summary, and experience refresh',
    ],
  },
];
