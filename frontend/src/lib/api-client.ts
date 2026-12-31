import type { LocalizedText, LocalizedTextRead, SupportedLang } from "@/lib/i18n";

export type SkillCategory = "language" | "framework" | "database" | "tool_cloud" | "soft_skill";
export type MediaFolder = "avatars" | "logos" | "certificates" | "cv" | "projects";
export type MediaItemType = "youtube" | "image";

export interface SocialLink {
  platform: string;
  label: string;
  url: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  display_order: number;
  extra_metadata: Record<string, unknown>;
}

export interface GroupedSkills {
  language: SkillItem[];
  framework: SkillItem[];
  database: SkillItem[];
  tool_cloud: SkillItem[];
  soft_skill: SkillItem[];
}

export interface ProfileData {
  id: string;
  full_name: string;
  headline: LocalizedTextRead;
  bio_professional: LocalizedTextRead;
  bio_personal: LocalizedTextRead | null;
  avatar_url: string | null;
  cv_pdf_url: string | null;
  is_available: boolean;
  availability_label: LocalizedTextRead;
  email: string;
  phone: string | null;
  location: string;
  social_links: SocialLink[];
  extra_metadata: Record<string, unknown>;
}

export interface ExperienceItem {
  id: string;
  company: string;
  company_logo_url: string | null;
  role: LocalizedTextRead;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  location: string | null;
  achievements: LocalizedTextRead[];
  skills: SkillItem[];
  display_order: number;
  extra_metadata: Record<string, unknown>;
}

export interface EducationItem {
  id: string;
  institution: string;
  institution_logo_url: string | null;
  degree: LocalizedTextRead;
  start_date: string;
  end_date: string | null;
  location: string | null;
  description: LocalizedTextRead | null;
  display_order: number;
  extra_metadata: Record<string, unknown>;
}

export interface CertificationItem {
  id: string;
  name: LocalizedTextRead;
  issuer: string;
  issuer_logo_url: string | null;
  issue_date: string;
  distinction: LocalizedTextRead | null;
  credential_url: string | null;
  certificate_image_url: string | null;
  display_order: number;
  extra_metadata: Record<string, unknown>;
}

export interface LanguageItem {
  id: string;
  name: LocalizedTextRead;
  level: LocalizedTextRead;
  certification: string | null;
  display_order: number;
}

export interface InterestItem {
  id: string;
  title: LocalizedTextRead;
  description: LocalizedTextRead;
  icon_key: string | null;
  image_url: string | null;
  link_url: string | null;
  display_order: number;
  extra_metadata: Record<string, unknown>;
}

export interface MediaItemInput {
  id?: string | null;
  type: MediaItemType;
  url: string;
  caption?: LocalizedText | null;
  order: number;
  metadata?: Record<string, unknown>;
}

export interface MediaItemRead {
  id: string;
  type: MediaItemType;
  url: string;
  embed_url: string | null;
  caption: LocalizedTextRead | null;
  order: number;
  metadata: Record<string, unknown>;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: LocalizedTextRead;
  subtitle: LocalizedTextRead;
  description: LocalizedTextRead;
  highlights: LocalizedTextRead[];
  github_url: string | null;
  media_items: MediaItemRead[];
  skills: SkillItem[];
  is_featured: boolean;
  display_order: number;
  extra_metadata: Record<string, unknown>;
}

export interface PortfolioAggregate {
  lang: SupportedLang;
  projects: ProjectItem[];
  available_skills: SkillItem[];
}

export interface ProjectPayload {
  slug?: string | null;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  highlights: LocalizedText[];
  github_url?: string | null;
  media_items: MediaItemInput[];
  skill_ids: string[];
  is_featured: boolean;
  display_order: number;
}

export interface CVAggregate {
  lang: SupportedLang;
  profile: ProfileData;
  experiences: ExperienceItem[];
  educations: EducationItem[];
  certifications: CertificationItem[];
  skills: GroupedSkills;
  languages: LanguageItem[];
  interests: InterestItem[];
}

export interface AuthStatus {
  is_admin: boolean;
}

export interface MediaUploadResponse {
  url: string;
  key: string;
  content_type: string;
  size: number;
}

export interface ProfilePatchPayload {
  full_name?: string;
  headline?: LocalizedText;
  bio_professional?: LocalizedText;
  bio_personal?: LocalizedText | null;
  avatar_url?: string | null;
  cv_pdf_url?: string | null;
  is_available?: boolean;
  availability_label?: LocalizedText;
  email?: string;
  phone?: string | null;
  location?: string;
  social_links?: SocialLink[];
}

export interface ExperiencePayload {
  company: string;
  company_logo_url?: string | null;
  role: LocalizedText;
  start_date: string;
  end_date?: string | null;
  is_current: boolean;
  location?: string | null;
  achievements: LocalizedText[];
  skill_ids: string[];
  display_order: number;
}

export interface EducationPayload {
  institution: string;
  institution_logo_url?: string | null;
  degree: LocalizedText;
  start_date: string;
  end_date?: string | null;
  location?: string | null;
  description?: LocalizedText | null;
  display_order: number;
}

export interface CertificationPayload {
  name: LocalizedText;
  issuer: string;
  issuer_logo_url?: string | null;
  issue_date: string;
  distinction?: LocalizedText | null;
  credential_url?: string | null;
  certificate_image_url?: string | null;
  display_order: number;
}

export interface SkillPayload {
  name: string;
  category: SkillCategory;
  display_order: number;
  extra_metadata?: Record<string, unknown>;
}

export interface LanguagePayload {
  name: LocalizedText;
  level: LocalizedText;
  certification?: string | null;
  display_order: number;
}

export interface InterestPayload {
  title: LocalizedText;
  description: LocalizedText;
  icon_key?: string | null;
  image_url?: string | null;
  link_url?: string | null;
  display_order: number;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details: unknown;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function resolveApiBaseUrl(): string {
  const isServer = typeof window === "undefined";
  const raw = isServer
    ? (process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL)
    : process.env.NEXT_PUBLIC_API_URL;
  const trimmed = (raw ?? "http://localhost:8000/api/v1").replace(/\/+$/, "");
  return trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`;
}

function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }
  const err = (value as { error: unknown }).error;
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    "message" in err &&
    typeof (err as { code: unknown }).code === "string" &&
    typeof (err as { message: unknown }).message === "string"
  );
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = resolveApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers(init.headers);

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${baseUrl}${normalizedPath}`, {
    ...init,
    headers,
    credentials: "include",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload: unknown = isJson ? await response.json() : null;

  if (!response.ok) {
    if (isApiErrorPayload(payload)) {
      throw new ApiError(
        response.status,
        payload.error.code,
        payload.error.message,
        payload.error.details,
      );
    }
    throw new ApiError(
      response.status,
      "HTTP_ERROR",
      `Request failed with status ${response.status}.`,
    );
  }

  return payload as T;
}

export async function fetchFullCV(
  lang: SupportedLang = "es",
  init: RequestInit = {},
): Promise<CVAggregate> {
  return apiRequest<CVAggregate>(`/cv?lang=${encodeURIComponent(lang)}`, {
    cache: "no-store",
    ...init,
  });
}

export async function fetchAllSkills(includeExperienceOnly = false): Promise<SkillItem[]> {
  return apiRequest<SkillItem[]>(
    `/cv/skills?include_experience_only=${includeExperienceOnly ? "true" : "false"}`,
    { cache: "no-store" },
  );
}

export async function fetchAuthStatus(): Promise<AuthStatus> {
  return apiRequest<AuthStatus>("/auth/status", { cache: "no-store" });
}

export async function unlockAdminSession(passphrase: string): Promise<AuthStatus> {
  return apiRequest<AuthStatus>("/auth/unlock", {
    method: "POST",
    body: JSON.stringify({ passphrase }),
  });
}

export async function lockAdminSession(): Promise<AuthStatus> {
  return apiRequest<AuthStatus>("/auth/lock", {
    method: "POST",
  });
}

export async function uploadMediaFile(
  file: File,
  folder: MediaFolder,
): Promise<MediaUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);
  return apiRequest<MediaUploadResponse>("/media/upload", {
    method: "POST",
    body: formData,
  });
}

export async function deleteMediaFile(key: string): Promise<void> {
  return apiRequest<void>("/media", {
    method: "DELETE",
    body: JSON.stringify({ key }),
  });
}

export async function patchProfile(payload: ProfilePatchPayload): Promise<ProfileData> {
  return apiRequest<ProfileData>("/cv/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function createExperience(payload: ExperiencePayload): Promise<ExperienceItem> {
  return apiRequest<ExperienceItem>("/cv/experiences", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function patchExperience(
  id: string,
  payload: Partial<ExperiencePayload>,
): Promise<ExperienceItem> {
  return apiRequest<ExperienceItem>(`/cv/experiences/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteExperience(id: string): Promise<void> {
  return apiRequest<void>(`/cv/experiences/${id}`, { method: "DELETE" });
}

export async function createEducation(payload: EducationPayload): Promise<EducationItem> {
  return apiRequest<EducationItem>("/cv/educations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function patchEducation(
  id: string,
  payload: Partial<EducationPayload>,
): Promise<EducationItem> {
  return apiRequest<EducationItem>(`/cv/educations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteEducation(id: string): Promise<void> {
  return apiRequest<void>(`/cv/educations/${id}`, { method: "DELETE" });
}

export async function createCertification(
  payload: CertificationPayload,
): Promise<CertificationItem> {
  return apiRequest<CertificationItem>("/cv/certifications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function patchCertification(
  id: string,
  payload: Partial<CertificationPayload>,
): Promise<CertificationItem> {
  return apiRequest<CertificationItem>(`/cv/certifications/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteCertification(id: string): Promise<void> {
  return apiRequest<void>(`/cv/certifications/${id}`, { method: "DELETE" });
}

export async function createSkill(payload: SkillPayload): Promise<SkillItem> {
  return apiRequest<SkillItem>("/cv/skills", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function patchSkill(id: string, payload: Partial<SkillPayload>): Promise<SkillItem> {
  return apiRequest<SkillItem>(`/cv/skills/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteSkill(id: string): Promise<void> {
  return apiRequest<void>(`/cv/skills/${id}`, { method: "DELETE" });
}

export async function createLanguage(payload: LanguagePayload): Promise<LanguageItem> {
  return apiRequest<LanguageItem>("/cv/languages", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function patchLanguage(
  id: string,
  payload: Partial<LanguagePayload>,
): Promise<LanguageItem> {
  return apiRequest<LanguageItem>(`/cv/languages/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteLanguage(id: string): Promise<void> {
  return apiRequest<void>(`/cv/languages/${id}`, { method: "DELETE" });
}

export async function createInterest(payload: InterestPayload): Promise<InterestItem> {
  return apiRequest<InterestItem>("/cv/interests", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function patchInterest(
  id: string,
  payload: Partial<InterestPayload>,
): Promise<InterestItem> {
  return apiRequest<InterestItem>(`/cv/interests/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteInterest(id: string): Promise<void> {
  return apiRequest<void>(`/cv/interests/${id}`, { method: "DELETE" });
}

export async function fetchPortfolio(
  lang: SupportedLang = "es",
  skill?: string,
  init: RequestInit = {},
): Promise<PortfolioAggregate> {
  const params = new URLSearchParams({ lang });
  if (skill && skill.trim().length > 0) {
    params.set("skill", skill.trim());
  }
  return apiRequest<PortfolioAggregate>(`/portfolio?${params.toString()}`, {
    cache: "no-store",
    ...init,
  });
}

export async function createProject(payload: ProjectPayload): Promise<ProjectItem> {
  return apiRequest<ProjectItem>("/portfolio/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function patchProject(
  id: string,
  payload: Partial<ProjectPayload>,
): Promise<ProjectItem> {
  return apiRequest<ProjectItem>(`/portfolio/projects/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(id: string): Promise<void> {
  return apiRequest<void>(`/portfolio/projects/${id}`, { method: "DELETE" });
}
