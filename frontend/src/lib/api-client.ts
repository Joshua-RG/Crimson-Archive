import type { LocalizedTextRead, SupportedLang } from "@/lib/i18n";

export type SkillCategory = "language" | "framework" | "database" | "tool_cloud" | "soft_skill";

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

export async function fetchAuthStatus(): Promise<AuthStatus> {
  return apiRequest<AuthStatus>("/auth/status", { cache: "no-store" });
}
