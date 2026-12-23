import {
  CertificationsSection,
  ContactBannerSection,
  CVErrorState,
  DossierSection,
  EducationSection,
  ExperienceSection,
  HeroSection,
  InterestsSection,
  SkillsSection,
} from "@/features/cv/components";
import { getCVData } from "@/features/cv/service";
import type { CVAggregate, SupportedLang } from "@/features/cv/types";
import { ApiError } from "@/lib/api-client";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ lang?: string }>;
}

function parseLang(raw: string | undefined): SupportedLang {
  return raw === "en" ? "en" : "es";
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const lang = parseLang(params.lang);

  let cv: CVAggregate | null = null;
  let errorMessage: string | undefined;

  try {
    cv = await getCVData(lang);
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      errorMessage = err.message;
    } else {
      errorMessage = "No se pudo cargar la información del CV desde el servidor.";
    }
  }

  if (!cv) {
    return <CVErrorState message={errorMessage} />;
  }

  return (
    <div className="space-y-16 md:space-y-24">
      <HeroSection profile={cv.profile} lang={lang} />
      <DossierSection profile={cv.profile} lang={lang} />
      <ExperienceSection experiences={cv.experiences} lang={lang} />
      <EducationSection educations={cv.educations} lang={lang} />
      <CertificationsSection certifications={cv.certifications} lang={lang} />
      <SkillsSection skills={cv.skills} languages={cv.languages} lang={lang} />
      <InterestsSection interests={cv.interests} lang={lang} />
      <ContactBannerSection profile={cv.profile} />
    </div>
  );
}
