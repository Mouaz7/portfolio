import type { Locale } from "@/lib/i18n/config";

export type SharePage = "skills" | "journey" | "projects" | "contact";

export const SHARE_PAGES: readonly SharePage[] = ["skills", "journey", "projects", "contact"];

type ShareCopy = { title: string; description: string };

/** Title and description of each page's share card, per language. */
export const SHARE_COPY: Record<SharePage, Record<Locale, ShareCopy>> = {
  skills: {
    en: {
      title: "Skills",
      description: "Frontend, backend, mobile, databases, DevOps and the tools I use in real projects.",
    },
    sv: {
      title: "Kompetenser",
      description: "Frontend, backend, mobil, databaser, DevOps och verktygen jag använder i riktiga projekt.",
    },
    ar: {
      title: "المهارات",
      description: "الواجهات الأمامية والخلفية وتطبيقات الجوال وقواعد البيانات وDevOps والأدوات التي أستخدمها في مشاريع حقيقية",
    },
  },
  journey: {
    en: {
      title: "Journey",
      description: "B.Sc. and M.Sc. in Software Engineering at BTH, full-stack internships at Softhouse and teaching C++.",
    },
    sv: {
      title: "Resa",
      description: "Kandidat- och masterprogram i programvaruteknik vid BTH, fullstackpraktik på Softhouse och undervisning i C++.",
    },
    ar: {
      title: "المسيرة",
      description: "بكالوريوس وماجستير في هندسة البرمجيات من BTH وتدريب في التطوير المتكامل لدى Softhouse وتدريس C++",
    },
  },
  projects: {
    en: {
      title: "Projects",
      description: "Web and mobile apps, build tooling and systems work, with links to GitHub.",
    },
    sv: {
      title: "Projekt",
      description: "Webb- och mobilappar, byggverktyg och systemprojekt, med länkar till GitHub.",
    },
    ar: {
      title: "المشاريع",
      description: "تطبيقات ويب وجوال وأدوات بناء ومشاريع أنظمة مع روابط إلى GitHub",
    },
  },
  contact: {
    en: {
      title: "Contact",
      description: "Get in touch about jobs, internships or projects.",
    },
    sv: {
      title: "Kontakt",
      description: "Hör av dig om jobb, praktik eller projekt.",
    },
    ar: {
      title: "تواصل",
      description: "تواصل معي بخصوص الوظائف أو التدريب أو المشاريع",
    },
  },
};
