export type AppMode = 'resume' | 'portfolio';

export type TemplateId =
  | 'editorial'
  | 'minimalist'
  | 'sidebar'
  | 'executive'
  | 'ats'
  | 'developer'
  | 'designer'
  | 'glass';

export interface TemplateMeta {
  id: TemplateId;
  label: string;
  shortLabel: string;
  mode: AppMode;
  description: string;
}

export const TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    id: 'editorial',
    label: 'Editorial',
    shortLabel: 'Editorial',
    mode: 'resume',
    description: 'Refined serif masthead with balanced hierarchy and classic rules.',
  },
  {
    id: 'minimalist',
    label: 'Minimalist',
    shortLabel: 'Minimalist',
    mode: 'resume',
    description: 'Swiss-inspired left-label grid with sharp spacing and rules.',
  },
  {
    id: 'sidebar',
    label: 'Sidebar',
    shortLabel: 'Sidebar',
    mode: 'resume',
    description: 'Two-column print layout with a subtle tinted contact and skills rail.',
  },
  {
    id: 'executive',
    label: 'Executive Classic',
    shortLabel: 'Executive',
    mode: 'resume',
    description: 'Formal corporate resume with double rules and crisp section bars.',
  },
  {
    id: 'ats',
    label: 'ATS-Friendly Simple',
    shortLabel: 'ATS Simple',
    mode: 'resume',
    description: 'Single-column plain structure optimized for job portals and parsers.',
  },
  {
    id: 'developer',
    label: 'Modern Tech Developer',
    shortLabel: 'Tech Dev',
    mode: 'portfolio',
    description: 'Interactive portfolio with dark/light toggle and filterable project cards.',
  },
  {
    id: 'designer',
    label: 'Creative Designer',
    shortLabel: 'Designer',
    mode: 'portfolio',
    description: 'Bold display typography with asymmetric hero and showcase grid.',
  },
  {
    id: 'glass',
    label: 'Split Glassmorphism',
    shortLabel: 'Glass Split',
    mode: 'portfolio',
    description: 'Modern split-screen portfolio with frosted-glass identity column.',
  },
];

export function getTemplatesByMode(mode: AppMode): TemplateMeta[] {
  return TEMPLATE_CATALOG.filter((t) => t.mode === mode);
}

export function getTemplateMeta(id: TemplateId): TemplateMeta {
  return TEMPLATE_CATALOG.find((t) => t.id === id) ?? TEMPLATE_CATALOG[0];
}

export type PaperSize = 'letter' | 'a4';

export type WorkspaceView = 'studio' | 'code' | 'guide';

export type PhotoShape = 'circle' | 'rounded';

export type SkillsFormat = 'categorized' | 'tags';

export type SkillLevel = '' | 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type FontId =
  | 'fraunces'
  | 'inter'
  | 'georgia'
  | 'playfair'
  | 'roboto'
  | 'merriweather';

export interface FontOption {
  id: FontId;
  label: string;
  headingFamily: string;
  bodyFamily: string;
  googleFontsQuery: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'fraunces',
    label: 'Editorial (Fraunces)',
    headingFamily: '"Fraunces", Georgia, "Times New Roman", serif',
    bodyFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    googleFontsQuery:
      'family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700',
  },
  {
    id: 'inter',
    label: 'Inter',
    headingFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    bodyFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    googleFontsQuery: 'family=Inter:wght@400;500;600;700',
  },
  {
    id: 'georgia',
    label: 'Georgia',
    headingFamily: 'Georgia, "Times New Roman", Times, serif',
    bodyFamily: 'Georgia, "Times New Roman", Times, serif',
    googleFontsQuery: '',
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    headingFamily: '"Playfair Display", Georgia, serif',
    bodyFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    googleFontsQuery:
      'family=Playfair+Display:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700',
  },
  {
    id: 'roboto',
    label: 'Roboto',
    headingFamily: '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    bodyFamily: '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    googleFontsQuery: 'family=Roboto:wght@400;500;700',
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    headingFamily: '"Merriweather", Georgia, serif',
    bodyFamily: '"Merriweather", Georgia, serif',
    googleFontsQuery: 'family=Merriweather:wght@400;700',
  },
];

export interface AccentOption {
  id: string;
  label: string;
  hex: string;
  tint: string;
}

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'obsidian', label: 'Obsidian', hex: '#18181b', tint: '#f4f4f5' },
  { id: 'navy', label: 'Oxford Navy', hex: '#1e3a5f', tint: '#f0f4f8' },
  { id: 'forest', label: 'Deep Forest', hex: '#1b4332', tint: '#f0f5f2' },
  { id: 'burgundy', label: 'Burgundy', hex: '#6b1f2a', tint: '#f7f1f2' },
];

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  school: string;
  location: string;
  period: string;
  details: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string;
  level?: SkillLevel;
}

export interface ProjectItem {
  id: string;
  name: string;
  roleOrStack?: string;
  link: string;
  year: string;
  description: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
  link?: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  proficiency: string;
}

export interface ResumeData {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  summary: string;
  photoUrl: string;
  showPhoto: boolean;
  photoShape: PhotoShape;
  skillsFormat: SkillsFormat;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  languages: LanguageItem[];
}

export const EMPTY_RESUME: ResumeData = {
  fullName: '',
  title: '',
  email: '',
  phone: '',
  location: '',
  website: '',
  linkedin: '',
  summary: '',
  photoUrl: '',
  showPhoto: false,
  photoShape: 'circle',
  skillsFormat: 'categorized',
  experience: [],
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  languages: [],
};

export const DEFAULT_RESUME: ResumeData = {
  fullName: 'Ayesha Khan',
  title: 'Frontend Developer & UI Designer',
  email: 'ayesha.khan@example.com',
  phone: '+92 300 555 0142',
  location: 'Lahore, Pakistan',
  website: 'ayeshakhan.design',
  linkedin: 'linkedin.com/in/ayeshakhan-dev',
  summary:
    'Frontend developer and UI designer with 5+ years of experience creating fast, accessible web interfaces and responsive portfolio sites. Skilled in semantic HTML5, modern CSS architecture, JavaScript, React, and turning design concepts into crisp production experiences.',
  photoUrl: '',
  showPhoto: false,
  photoShape: 'circle',
  skillsFormat: 'categorized',
  experience: [
    {
      id: 'exp-1',
      role: 'Senior Frontend Developer',
      company: 'PixelCraft Digital',
      location: 'Lahore, PK',
      startDate: '2023',
      endDate: 'Present',
      highlights: [
        'Redesigned client SaaS onboarding and billing flows in React and TypeScript, reducing page load time by 42% and improving mobile conversion.',
        'Built a reusable CSS design token system shared across 5 client web applications, cutting front-end maintenance time in half.',
        'Conducted weekly accessibility and responsive QA reviews ensuring WCAG 2.1 AA contrast and keyboard usability.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Web Developer & UI Designer',
      company: 'Crescent Web Studio',
      location: 'Remote',
      startDate: '2021',
      endDate: '2023',
      highlights: [
        'Delivered 25+ custom portfolio websites, landing pages, and business profiles using semantic HTML5, CSS Grid, and vanilla JavaScript.',
        'Converted Figma mockups into responsive, SEO-ready static sites deployed seamlessly on Netlify and Vercel.',
        'Collaborated directly with founders and job-seeking clients to craft cohesive branding across web and printable CV layouts.',
      ],
    },
    {
      id: 'exp-3',
      role: 'Junior Frontend Developer',
      company: 'BrightPath Tech',
      location: 'Islamabad, PK',
      startDate: '2019',
      endDate: '2021',
      highlights: [
        'Maintained responsive marketing sites and interactive documentation pages with clean HTML, CSS, and JavaScript.',
        'Refactored legacy float-based layouts into Flexbox and CSS Grid, eliminating mobile overflow issues across 12 pages.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.S. in Software Engineering',
      school: 'COMSATS University',
      location: 'Lahore, PK',
      period: '2015 – 2019',
      details: 'Focus on Web Technologies and Human-Computer Interaction. CGPA 3.75/4.0.',
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Markup & Styling',
      items:
        'Semantic HTML5, Modern CSS3, Grid & Flexbox, Custom Properties, Print Stylesheets, Responsive Design',
      level: 'Expert',
    },
    {
      id: 'sk-2',
      category: 'Languages & Frameworks',
      items: 'JavaScript (ES2023), TypeScript, React, Next.js, Tailwind CSS, Vite',
      level: 'Advanced',
    },
    {
      id: 'sk-3',
      category: 'Design & Tooling',
      items: 'Figma, UI/UX Prototyping, WCAG Accessibility, SEO Fundamentals, Git, Netlify',
      level: 'Advanced',
    },
  ],
  projects: [
    {
      id: 'pr-1',
      name: 'CleanGrid UI Kit',
      roleOrStack: 'Creator · HTML5, CSS Grid, @page',
      link: 'github.com/ayeshakhan/cleangrid',
      year: '2025',
      description:
        'A lightweight stylesheet collection for print-ready resumes, proposals, and case studies built purely with CSS custom properties.',
    },
    {
      id: 'pr-2',
      name: 'ColorCheck Utility',
      roleOrStack: 'Lead Developer · TypeScript, Canvas API',
      link: 'colorcheck.example.com',
      year: '2024',
      description:
        'Browser tool that validates text and background contrast ratios against WCAG AA and AAA readability guidelines in real time.',
    },
    {
      id: 'pr-3',
      name: 'FluidType Scale',
      roleOrStack: 'Designer & Dev · Vanilla JS, CSS Tokens',
      link: 'fluidtype.example.com',
      year: '2023',
      description:
        'Interactive typographic scale generator that outputs responsive CSS clamp() variables for modern editorial websites.',
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'Responsive Web Design Certification',
      issuer: 'freeCodeCamp',
      year: '2024',
      link: '',
    },
    {
      id: 'cert-2',
      name: 'Meta Front-End Developer Professional Certificate',
      issuer: 'Coursera / Meta',
      year: '2022',
      link: '',
    },
  ],
  languages: [
    {
      id: 'lang-1',
      name: 'English',
      proficiency: 'Fluent',
    },
    {
      id: 'lang-2',
      name: 'Urdu',
      proficiency: 'Native',
    },
  ],
};

export const PAPER_DIMENSIONS: Record<
  PaperSize,
  { label: string; widthPx: number; heightPx: number; cssSize: string; widthLabel: string }
> = {
  letter: {
    label: 'US Letter',
    widthPx: 816,
    heightPx: 1056,
    cssSize: '8.5in 11in',
    widthLabel: '8.5 × 11 in',
  },
  a4: {
    label: 'A4',
    widthPx: 794,
    heightPx: 1123,
    cssSize: '210mm 297mm',
    widthLabel: '210 × 297 mm',
  },
};

export const SKILL_LEVEL_OPTIONS: SkillLevel[] = [
  '',
  'Beginner',
  'Intermediate',
  'Advanced',
  'Expert',
];
