import { useRef, useState, type ChangeEvent } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Eye,
  EyeOff,
  User,
  ShieldCheck,
} from 'lucide-react';
import {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  ProjectItem,
  ResumeData,
  SKILL_LEVEL_OPTIONS,
  SkillGroup,
  SkillLevel,
} from '../types/resume';

interface ResumeEditorProps {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
  onNotice?: (message: string) => void;
}

type SectionKey =
  | 'profile'
  | 'experience'
  | 'projects'
  | 'education'
  | 'skills'
  | 'certs_langs';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function moveItem<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const target = index + dir;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const maxSide = 360;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl =
          mime === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.86);
        resolve(dataUrl);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

const inputClass =
  'w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-[13px] text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/10';

const labelClass = 'block text-[12px] font-medium text-zinc-600 mb-1';

interface ItemControlsProps {
  label: string;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}

function ItemControls({
  label,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onRemove,
}: ItemControlsProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[12px] font-medium text-zinc-500">{label}</span>
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          aria-label={`Move ${label} up`}
          title="Move up"
          className="rounded p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1}
          aria-label={`Move ${label} down`}
          title="Move down"
          className="rounded p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          title="Remove"
          className="rounded p-1.5 text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ResumeEditor({ data, onChange, onNotice }: ResumeEditorProps) {
  const [openSection, setOpenSection] = useState<SectionKey>('profile');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updateField = <K extends keyof ResumeData>(field: K, value: ResumeData[K]) => {
    onChange({ ...data, [field]: value });
  };

  // Profile photo upload
  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotice?.('Please select a PNG, JPG, or WebP image.');
      return;
    }
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onChange({
        ...data,
        photoUrl: dataUrl,
        showPhoto: true,
      });
      onNotice?.('Profile photo updated');
    } catch {
      onNotice?.('Could not process that image. Try another file.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removePhoto = () => {
    onChange({
      ...data,
      photoUrl: '',
      showPhoto: false,
    });
  };

  // Experience helpers
  const addExperience = () => {
    const next: ExperienceItem = {
      id: uid('exp'),
      role: 'New Role Title',
      company: 'Company Name',
      location: 'City, ST',
      startDate: '2024',
      endDate: 'Present',
      highlights: ['Describe a measurable impact or core responsibility.'],
    };
    onChange({ ...data, experience: [next, ...data.experience] });
    setOpenSection('experience');
  };

  const updateExperience = (id: string, patch: Partial<ExperienceItem>) => {
    onChange({
      ...data,
      experience: data.experience.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  // Project helpers
  const addProject = () => {
    const next: ProjectItem = {
      id: uid('pr'),
      name: 'Project Name',
      roleOrStack: 'Lead · HTML, CSS, TypeScript',
      link: 'example.com/project',
      year: '2025',
      description: 'Short summary of what you built and why it mattered.',
    };
    onChange({ ...data, projects: [...data.projects, next] });
    setOpenSection('projects');
  };

  const updateProject = (id: string, patch: Partial<ProjectItem>) => {
    onChange({
      ...data,
      projects: data.projects.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  // Education helpers
  const addEducation = () => {
    const next: EducationItem = {
      id: uid('edu'),
      degree: 'Degree / Program',
      school: 'Institution Name',
      location: 'City, ST',
      period: '2020 – 2024',
      details: '',
    };
    onChange({ ...data, education: [...data.education, next] });
    setOpenSection('education');
  };

  const updateEducation = (id: string, patch: Partial<EducationItem>) => {
    onChange({
      ...data,
      education: data.education.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  // Skill helpers
  const addSkillGroup = () => {
    const next: SkillGroup = {
      id: uid('sk'),
      category: 'New Category',
      items: 'Skill A, Skill B, Skill C',
      level: '',
    };
    onChange({ ...data, skills: [...data.skills, next] });
    setOpenSection('skills');
  };

  const updateSkill = (id: string, patch: Partial<SkillGroup>) => {
    onChange({
      ...data,
      skills: data.skills.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  // Certification helpers
  const addCertification = () => {
    const next: CertificationItem = {
      id: uid('cert'),
      name: 'Certification Name',
      issuer: 'Issuing Organization',
      year: '2025',
      link: '',
    };
    onChange({ ...data, certifications: [...data.certifications, next] });
    setOpenSection('certs_langs');
  };

  const updateCertification = (id: string, patch: Partial<CertificationItem>) => {
    onChange({
      ...data,
      certifications: data.certifications.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  // Language helpers
  const addLanguage = () => {
    const next: LanguageItem = {
      id: uid('lang'),
      name: 'New Language',
      proficiency: 'Conversational',
    };
    onChange({ ...data, languages: [...data.languages, next] });
    setOpenSection('certs_langs');
  };

  const updateLanguage = (id: string, patch: Partial<LanguageItem>) => {
    onChange({
      ...data,
      languages: data.languages.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const sections: { key: SectionKey; title: string; count?: number }[] = [
    { key: 'profile', title: 'Profile & Contact' },
    { key: 'experience', title: 'Work Experience', count: data.experience.length },
    { key: 'projects', title: 'Projects', count: data.projects.length },
    { key: 'education', title: 'Education', count: data.education.length },
    { key: 'skills', title: 'Skills', count: data.skills.length },
    {
      key: 'certs_langs',
      title: 'Certifications & Languages',
      count: data.certifications.length + data.languages.length,
    },
  ];

  return (
    <div className="flex flex-col divide-y divide-zinc-200 bg-white">
      <div className="flex items-center gap-2 bg-zinc-50/90 px-5 py-2.5 text-[12px] text-zinc-600">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
        <span>Auto-saved locally — your data never leaves your browser.</span>
      </div>
      {sections.map((section) => {
        const isOpen = openSection === section.key;
        return (
          <section key={section.key}>
            <button
              type="button"
              onClick={() => setOpenSection(section.key)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900"
            >
              <span className="flex items-center gap-2 text-[13.5px] font-semibold text-zinc-900">
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                )}
                <span>{section.title}</span>
              </span>
              {typeof section.count === 'number' && (
                <span className="font-mono text-[11.5px] tabular-nums text-zinc-400">
                  {section.count}
                </span>
              )}
            </button>

            {isOpen && (
              <div className="px-5 pb-5 pt-1">
                {section.key === 'profile' && (
                  <div className="space-y-4">
                    {/* Profile Photo Uploader */}
                    <div className="flex items-start gap-3.5 border-b border-zinc-100 pb-4">
                      <div
                        className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-zinc-200 bg-zinc-50 ${
                          data.photoShape === 'rounded' ? 'rounded-lg' : 'rounded-full'
                        } ${data.showPhoto ? '' : 'opacity-45'}`}
                      >
                        {data.photoUrl ? (
                          <img
                            src={data.photoUrl}
                            alt="Profile preview"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <User className="h-6 w-6 text-zinc-400" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handlePhotoSelect}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadingPhoto}
                            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-50 whitespace-nowrap"
                          >
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {uploadingPhoto
                                ? 'Loading...'
                                : data.photoUrl
                                  ? 'Change photo'
                                  : 'Upload photo'}
                            </span>
                          </button>

                          {data.photoUrl && (
                            <button
                              type="button"
                              onClick={removePhoto}
                              aria-label="Remove profile photo"
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[12px] text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateField('showPhoto', !data.showPhoto)}
                            disabled={!data.photoUrl}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11.5px] font-medium transition-colors disabled:opacity-40 whitespace-nowrap ${
                              data.showPhoto && data.photoUrl
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900'
                            }`}
                          >
                            {data.showPhoto && data.photoUrl ? (
                              <>
                                <Eye className="h-3 w-3" aria-hidden="true" />
                                <span>Shown</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3" aria-hidden="true" />
                                <span>Hidden</span>
                              </>
                            )}
                          </button>

                          <div
                            role="group"
                            aria-label="Photo shape"
                            className="inline-flex rounded-md bg-zinc-100 p-0.5"
                          >
                            {(['circle', 'rounded'] as const).map((shape) => (
                              <button
                                key={shape}
                                type="button"
                                onClick={() => updateField('photoShape', shape)}
                                className={`rounded px-2 py-0.5 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                                  data.photoShape === shape
                                    ? 'bg-white text-zinc-900 shadow-sm'
                                    : 'text-zinc-600 hover:text-zinc-900'
                                }`}
                              >
                                {shape === 'circle' ? 'Circle' : 'Rounded'}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="rf-name" className={labelClass}>
                          Full name
                        </label>
                        <input
                          id="rf-name"
                          type="text"
                          value={data.fullName}
                          onChange={(e) => updateField('fullName', e.target.value)}
                          className={inputClass}
                          placeholder="Ayesha Khan"
                        />
                      </div>
                      <div>
                        <label htmlFor="rf-title" className={labelClass}>
                          Role or headline
                        </label>
                        <input
                          id="rf-title"
                          type="text"
                          value={data.title}
                          onChange={(e) => updateField('title', e.target.value)}
                          className={inputClass}
                          placeholder="Senior Frontend Engineer"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="rf-email" className={labelClass}>
                          Email
                        </label>
                        <input
                          id="rf-email"
                          type="email"
                          value={data.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          className={inputClass}
                          placeholder="you@example.com"
                        />
                      </div>
                      <div>
                        <label htmlFor="rf-phone" className={labelClass}>
                          Phone
                        </label>
                        <input
                          id="rf-phone"
                          type="tel"
                          value={data.phone}
                          onChange={(e) => updateField('phone', e.target.value)}
                          className={inputClass}
                          placeholder="+1 (415) 555-0194"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="rf-location" className={labelClass}>
                          Location
                        </label>
                        <input
                          id="rf-location"
                          type="text"
                          value={data.location}
                          onChange={(e) => updateField('location', e.target.value)}
                          className={inputClass}
                          placeholder="San Francisco, CA"
                        />
                      </div>
                      <div>
                        <label htmlFor="rf-website" className={labelClass}>
                          Website / Portfolio
                        </label>
                        <input
                          id="rf-website"
                          type="text"
                          value={data.website}
                          onChange={(e) => updateField('website', e.target.value)}
                          className={inputClass}
                          placeholder="yoursite.dev"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="rf-linkedin" className={labelClass}>
                        LinkedIn or GitHub
                      </label>
                      <input
                        id="rf-linkedin"
                        type="text"
                        value={data.linkedin}
                        onChange={(e) => updateField('linkedin', e.target.value)}
                        className={inputClass}
                        placeholder="linkedin.com/in/username"
                      />
                    </div>

                    <div>
                      <label htmlFor="rf-summary" className={labelClass}>
                        Professional summary
                      </label>
                      <textarea
                        id="rf-summary"
                        rows={4}
                        value={data.summary}
                        onChange={(e) => updateField('summary', e.target.value)}
                        className={`${inputClass} resize-y leading-relaxed`}
                        placeholder="Brief overview of your experience and focus areas."
                      />
                    </div>
                  </div>
                )}

                {section.key === 'experience' && (
                  <div className="space-y-5">
                    {data.experience.length === 0 && (
                      <p className="text-[12.5px] text-zinc-500">
                        No work experience added yet.
                      </p>
                    )}

                    {data.experience.map((exp, idx) => (
                      <div
                        key={exp.id}
                        className="space-y-3 border-b border-zinc-100 pb-5 last:border-b-0 last:pb-0"
                      >
                        <ItemControls
                          label={`Position ${idx + 1}`}
                          index={idx}
                          total={data.experience.length}
                          onMoveUp={() =>
                            updateField('experience', moveItem(data.experience, idx, -1))
                          }
                          onMoveDown={() =>
                            updateField('experience', moveItem(data.experience, idx, 1))
                          }
                          onRemove={() =>
                            updateField(
                              'experience',
                              data.experience.filter((item) => item.id !== exp.id)
                            )
                          }
                        />

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className={labelClass}>Job title</label>
                            <input
                              type="text"
                              value={exp.role}
                              onChange={(e) => updateExperience(exp.id, { role: e.target.value })}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Company</label>
                            <input
                              type="text"
                              value={exp.company}
                              onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                              className={inputClass}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className={labelClass}>Start</label>
                            <input
                              type="text"
                              value={exp.startDate}
                              onChange={(e) =>
                                updateExperience(exp.id, { startDate: e.target.value })
                              }
                              className={`${inputClass} font-mono text-[12px]`}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>End</label>
                            <input
                              type="text"
                              value={exp.endDate}
                              onChange={(e) => updateExperience(exp.id, { endDate: e.target.value })}
                              className={`${inputClass} font-mono text-[12px]`}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Location</label>
                            <input
                              type="text"
                              value={exp.location}
                              onChange={(e) =>
                                updateExperience(exp.id, { location: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>
                            Bullet points (one per line)
                          </label>
                          <textarea
                            rows={4}
                            value={exp.highlights.join('\n')}
                            onChange={(e) =>
                              updateExperience(exp.id, {
                                highlights: e.target.value.split('\n'),
                              })
                            }
                            className={`${inputClass} resize-y leading-relaxed`}
                          />
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={addExperience}
                      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add position
                    </button>
                  </div>
                )}

                {section.key === 'projects' && (
                  <div className="space-y-5">
                    {data.projects.length === 0 && (
                      <p className="text-[12.5px] text-zinc-500">No projects added yet.</p>
                    )}

                    {data.projects.map((pr, idx) => (
                      <div
                        key={pr.id}
                        className="space-y-3 border-b border-zinc-100 pb-5 last:border-b-0 last:pb-0"
                      >
                        <ItemControls
                          label={`Project ${idx + 1}`}
                          index={idx}
                          total={data.projects.length}
                          onMoveUp={() =>
                            updateField('projects', moveItem(data.projects, idx, -1))
                          }
                          onMoveDown={() =>
                            updateField('projects', moveItem(data.projects, idx, 1))
                          }
                          onRemove={() =>
                            updateField(
                              'projects',
                              data.projects.filter((item) => item.id !== pr.id)
                            )
                          }
                        />

                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="col-span-2">
                            <label className={labelClass}>Project name</label>
                            <input
                              type="text"
                              value={pr.name}
                              onChange={(e) => updateProject(pr.id, { name: e.target.value })}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Year</label>
                            <input
                              type="text"
                              value={pr.year}
                              onChange={(e) => updateProject(pr.id, { year: e.target.value })}
                              className={`${inputClass} font-mono text-[12px]`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>Role / Tech stack</label>
                          <input
                            type="text"
                            value={pr.roleOrStack ?? ''}
                            onChange={(e) =>
                              updateProject(pr.id, { roleOrStack: e.target.value })
                            }
                            className={inputClass}
                            placeholder="Creator · React, TypeScript, CSS Grid"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Link</label>
                          <input
                            type="text"
                            value={pr.link}
                            onChange={(e) => updateProject(pr.id, { link: e.target.value })}
                            className={inputClass}
                            placeholder="github.com/you/project"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Description</label>
                          <textarea
                            rows={2}
                            value={pr.description}
                            onChange={(e) =>
                              updateProject(pr.id, { description: e.target.value })
                            }
                            className={`${inputClass} resize-y`}
                          />
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={addProject}
                      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add project
                    </button>
                  </div>
                )}

                {section.key === 'education' && (
                  <div className="space-y-5">
                    {data.education.length === 0 && (
                      <p className="text-[12.5px] text-zinc-500">No education added yet.</p>
                    )}

                    {data.education.map((edu, idx) => (
                      <div
                        key={edu.id}
                        className="space-y-3 border-b border-zinc-100 pb-5 last:border-b-0 last:pb-0"
                      >
                        <ItemControls
                          label={`Education ${idx + 1}`}
                          index={idx}
                          total={data.education.length}
                          onMoveUp={() =>
                            updateField('education', moveItem(data.education, idx, -1))
                          }
                          onMoveDown={() =>
                            updateField('education', moveItem(data.education, idx, 1))
                          }
                          onRemove={() =>
                            updateField(
                              'education',
                              data.education.filter((item) => item.id !== edu.id)
                            )
                          }
                        />

                        <div>
                          <label className={labelClass}>Degree or program</label>
                          <input
                            type="text"
                            value={edu.degree}
                            onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                            className={inputClass}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className={labelClass}>Institution</label>
                            <input
                              type="text"
                              value={edu.school}
                              onChange={(e) => updateEducation(edu.id, { school: e.target.value })}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Year / Period</label>
                            <input
                              type="text"
                              value={edu.period}
                              onChange={(e) => updateEducation(edu.id, { period: e.target.value })}
                              className={`${inputClass} font-mono text-[12px]`}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className={labelClass}>Location</label>
                            <input
                              type="text"
                              value={edu.location}
                              onChange={(e) => updateEducation(edu.id, { location: e.target.value })}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Grade / Details</label>
                            <input
                              type="text"
                              value={edu.details}
                              onChange={(e) => updateEducation(edu.id, { details: e.target.value })}
                              className={inputClass}
                              placeholder="Honors, focus, GPA"
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={addEducation}
                      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add education
                    </button>
                  </div>
                )}

                {section.key === 'skills' && (
                  <div className="space-y-4">
                    {/* Display format switch */}
                    <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                      <span className="text-[12px] font-medium text-zinc-600">
                        Display style
                      </span>
                      <div
                        role="group"
                        aria-label="Skills display style"
                        className="inline-flex rounded-md bg-zinc-100 p-0.5"
                      >
                        {(
                          [
                            { id: 'categorized', label: 'Categorized' },
                            { id: 'tags', label: 'Tags / Pills' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateField('skillsFormat', opt.id)}
                            className={`rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                              data.skillsFormat === opt.id
                                ? 'bg-white text-zinc-900 shadow-sm'
                                : 'text-zinc-600 hover:text-zinc-900'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {data.skills.length === 0 && (
                      <p className="text-[12.5px] text-zinc-500">No skills added yet.</p>
                    )}

                    {data.skills.map((sk, idx) => (
                      <div
                        key={sk.id}
                        className="space-y-2.5 border-b border-zinc-100 pb-4 last:border-b-0 last:pb-0"
                      >
                        <ItemControls
                          label={`Skill group ${idx + 1}`}
                          index={idx}
                          total={data.skills.length}
                          onMoveUp={() =>
                            updateField('skills', moveItem(data.skills, idx, -1))
                          }
                          onMoveDown={() =>
                            updateField('skills', moveItem(data.skills, idx, 1))
                          }
                          onRemove={() =>
                            updateField(
                              'skills',
                              data.skills.filter((item) => item.id !== sk.id)
                            )
                          }
                        />

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className={labelClass}>Category</label>
                            <input
                              type="text"
                              value={sk.category}
                              onChange={(e) => updateSkill(sk.id, { category: e.target.value })}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Proficiency (optional)</label>
                            <select
                              value={sk.level ?? ''}
                              onChange={(e) =>
                                updateSkill(sk.id, { level: e.target.value as SkillLevel })
                              }
                              className={inputClass}
                            >
                              {SKILL_LEVEL_OPTIONS.map((lvl) => (
                                <option key={lvl || 'none'} value={lvl}>
                                  {lvl || 'Not shown'}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>Skills (comma-separated)</label>
                          <textarea
                            rows={2}
                            value={sk.items}
                            onChange={(e) => updateSkill(sk.id, { items: e.target.value })}
                            className={`${inputClass} resize-y`}
                          />
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={addSkillGroup}
                      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add skill group
                    </button>
                  </div>
                )}

                {section.key === 'certs_langs' && (
                  <div className="space-y-6">
                    {/* Certifications sub-section */}
                    <div className="space-y-4">
                      <h3 className="text-[12.5px] font-semibold text-zinc-900">
                        Certifications
                      </h3>

                      {data.certifications.length === 0 && (
                        <p className="text-[12.5px] text-zinc-500">
                          No certifications added yet.
                        </p>
                      )}

                      {data.certifications.map((cert, idx) => (
                        <div
                          key={cert.id}
                          className="space-y-2.5 border-b border-zinc-100 pb-4 last:border-b-0 last:pb-0"
                        >
                          <ItemControls
                            label={`Certification ${idx + 1}`}
                            index={idx}
                            total={data.certifications.length}
                            onMoveUp={() =>
                              updateField(
                                'certifications',
                                moveItem(data.certifications, idx, -1)
                              )
                            }
                            onMoveDown={() =>
                              updateField(
                                'certifications',
                                moveItem(data.certifications, idx, 1)
                              )
                            }
                            onRemove={() =>
                              updateField(
                                'certifications',
                                data.certifications.filter((item) => item.id !== cert.id)
                              )
                            }
                          />

                          <div>
                            <label className={labelClass}>Certification name</label>
                            <input
                              type="text"
                              value={cert.name}
                              onChange={(e) =>
                                updateCertification(cert.id, { name: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-2.5">
                            <div className="col-span-2">
                              <label className={labelClass}>Issuer</label>
                              <input
                                type="text"
                                value={cert.issuer}
                                onChange={(e) =>
                                  updateCertification(cert.id, { issuer: e.target.value })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className={labelClass}>Year</label>
                              <input
                                type="text"
                                value={cert.year}
                                onChange={(e) =>
                                  updateCertification(cert.id, { year: e.target.value })
                                }
                                className={`${inputClass} font-mono text-[12px]`}
                              />
                            </div>
                          </div>

                          <div>
                            <label className={labelClass}>Credential link (optional)</label>
                            <input
                              type="text"
                              value={cert.link ?? ''}
                              onChange={(e) =>
                                updateCertification(cert.id, { link: e.target.value })
                              }
                              className={inputClass}
                              placeholder="credential.example.com/id"
                            />
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={addCertification}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add certification
                      </button>
                    </div>

                    {/* Languages sub-section */}
                    <div className="space-y-4 border-t border-zinc-200 pt-5">
                      <h3 className="text-[12.5px] font-semibold text-zinc-900">
                        Languages
                      </h3>

                      {data.languages.length === 0 && (
                        <p className="text-[12.5px] text-zinc-500">No languages added yet.</p>
                      )}

                      {data.languages.map((lang, idx) => (
                        <div
                          key={lang.id}
                          className="space-y-2.5 border-b border-zinc-100 pb-4 last:border-b-0 last:pb-0"
                        >
                          <ItemControls
                            label={`Language ${idx + 1}`}
                            index={idx}
                            total={data.languages.length}
                            onMoveUp={() =>
                              updateField('languages', moveItem(data.languages, idx, -1))
                            }
                            onMoveDown={() =>
                              updateField('languages', moveItem(data.languages, idx, 1))
                            }
                            onRemove={() =>
                              updateField(
                                'languages',
                                data.languages.filter((item) => item.id !== lang.id)
                              )
                            }
                          />

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                              <label className={labelClass}>Language</label>
                              <input
                                type="text"
                                value={lang.name}
                                onChange={(e) => updateLanguage(lang.id, { name: e.target.value })}
                                className={inputClass}
                                placeholder="English"
                              />
                            </div>
                            <div>
                              <label className={labelClass}>Proficiency</label>
                              <input
                                type="text"
                                value={lang.proficiency}
                                onChange={(e) =>
                                  updateLanguage(lang.id, { proficiency: e.target.value })
                                }
                                className={inputClass}
                                placeholder="Native / Fluent / Conversational"
                              />
                            </div>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={addLanguage}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add language
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
