import { render, screen } from "@/tests/test-utils";
import { I18nProvider, useI18n } from "@/components/i18n/I18nProvider";
import ar from "@/lib/i18n/dictionaries/ar";
import sv from "@/lib/i18n/dictionaries/sv";
import {
  isLocale,
  localeDirection,
  localeFromQuery,
  localeTag,
  localizedPath,
  stripLocaleFromPathname,
} from "@/lib/i18n/config";
import { formatMessage, selectPlural } from "@/lib/i18n/types";
import en from "@/lib/i18n/dictionaries/en";
import { fallbackHomeContent, withMasterProgrammeRole } from "@/lib/home/types";

function LocaleProbe() {
  const { locale, dictionary, format } = useI18n();
  return <div>{locale}|{dictionary.nav.home}|{format(dictionary.common.open, { name: "repo" })}</div>;
}

describe("portfolio internationalization", () => {
  it("recognizes and extracts supported locales", () => {
    expect(isLocale("sv")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(stripLocaleFromPathname("/sv/projects-page")).toBe("/projects-page");
    expect(stripLocaleFromPathname("/ar")).toBe("/");
  });

  it("builds canonical English and prefixed localized paths", () => {
    expect(localizedPath("/sv/journey", "en")).toBe("/journey");
    expect(localizedPath("/projects-page", "sv")).toBe("/sv/projects-page");
    expect(localizedPath("/", "ar")).toBe("/ar");
  });

  it("exposes direction and formatting tags", () => {
    expect(localeDirection("ar")).toBe("rtl");
    expect(localeDirection("sv")).toBe("ltr");
    expect(localeTag("sv")).toBe("sv-SE");
    expect(localeTag("ar")).toBe("ar-u-nu-latn");
    // Same output as plain "ar" on current engines; pinned for older ones.
    expect(new Intl.DateTimeFormat(localeTag("ar"), { year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(2023, 7, 15)))).toBe("2023");
    expect(localeTag("en")).toBe("en-US");
  });

  it("formats placeholders without removing unknown values", () => {
    expect(formatMessage("Open {name}", { name: "repo" })).toBe("Open repo");
    expect(formatMessage("{known} {unknown}", { known: 3 })).toBe("3 {unknown}");
    expect(formatMessage("Plain")).toBe("Plain");
  });

  it("provides the selected dictionary to client components", () => {
    render(
      <I18nProvider locale="sv" dictionary={sv}>
        <LocaleProbe />
      </I18nProvider>,
    );
    expect(screen.getByText("sv|Hem|Öppna repo")).toBeInTheDocument();
  });

  it("ships localized fallback home content for database rollouts", () => {
    expect(fallbackHomeContent("sv").introPrefix).toBe("Jag är ");
    expect(fallbackHomeContent("ar").displayName).toBe("معاذ");
    expect(fallbackHomeContent("en").displayName).toBe("Mouaz");
    expect(fallbackHomeContent("sv").roleWords).toEqual([
      "Master i programvaruteknik",
      "Designer",
      "Utvecklare",
      "AI-utvecklare",
      "Webbutvecklare",
      "Cybersäkerhet",
      "Master i programvaruteknik",
    ]);
    expect(fallbackHomeContent("ar").roleWords).toEqual([
      "ماجستير في هندسة البرمجيات",
      "مصمم",
      "مطوّر",
      "مطوّر ذكاء اصطناعي",
      "مطوّر ويب",
      "الأمن السيبراني",
      "ماجستير في هندسة البرمجيات",
    ]);
    expect(ar.nav.home).toBe("الرئيسية");
    expect(withMasterProgrammeRole("en", ["Software Engineer", "Designer", "Software Engineer"]))
      .toEqual(["M.Sc. Software Engineering", "Designer", "M.Sc. Software Engineering"]);
    expect(withMasterProgrammeRole("en", ["Architect", "Designer", "Architect"]))
      .toEqual(["Architect", "Designer", "Architect"]);
    // Without a closing row the sequence still ends on the opening title.
    expect(withMasterProgrammeRole("en", ["Software Engineer", "Designer", "Cybersecurity"]))
      .toEqual(["M.Sc. Software Engineering", "Designer", "Cybersecurity", "M.Sc. Software Engineering"]);
    expect(withMasterProgrammeRole("en", ["Software Engineer"])).toEqual(["M.Sc. Software Engineering"]);
    expect(withMasterProgrammeRole("sv", ["Masterstudent i programvaruteknik", "Designer", "Masterstudent i programvaruteknik"]))
      .toEqual(["Master i programvaruteknik", "Designer", "Master i programvaruteknik"]);
    expect(withMasterProgrammeRole("ar", ["طالب ماجستير هندسة البرمجيات", "مصمم", "طالب ماجستير هندسة البرمجيات"]))
      .toEqual(["ماجستير في هندسة البرمجيات", "مصمم", "ماجستير في هندسة البرمجيات"]);
  });

  it("keeps corrected public copy in every dictionary", () => {
    expect(sv.contact.repositoryName).toBe("kontaktformulär");
    expect(sv.contact.maintainer).toBe("Ansvarig");
    expect(sv.contact.preview).toBe("Förhandsgranska");
    expect(sv.journey.commits.other).toBe("commits");
    expect(sv.journey.branches.other).toBe("branches");
    expect(sv.nav.contact).toBe("Kontakt");
    expect(ar.journey.commits.few).toBe("التزامات");
    expect(ar.contact.commitAndSend).toBe("إنشاء التزام وإرسال");
    expect(ar.home.hello).toBe("مرحبًا!");

    const activeCopy = JSON.stringify({ sv, ar });
    expect(activeCopy).not.toContain("Cybersäkerhetsingenjör");
    expect(activeCopy).not.toContain("عمليات اعتماد");
    expect(activeCopy).not.toContain("kontaktformular");
    expect(activeCopy).not.toContain("Förhandsvisa");
    expect(activeCopy).not.toContain("مهندس أمن سيبراني");
  });

  it("reads the locale query parameter of API requests", () => {
    expect(localeFromQuery("https://x.test/api/project?locale=sv")).toBe("sv");
    expect(localeFromQuery("https://x.test/api/project?locale=xx")).toBe("en");
    expect(localeFromQuery("https://x.test/api/project")).toBe("en");
  });
});

describe("selectPlural", () => {
  it("uses the singular for one commit in English and Swedish", () => {
    expect(selectPlural("en", 1, en.journey.commits)).toBe("commit");
    expect(selectPlural("en", 7, en.journey.commits)).toBe("commits");
    expect(selectPlural("sv-SE", 1, sv.journey.branches)).toBe("branch");
    expect(selectPlural("sv-SE", 2, sv.journey.branches)).toBe("branches");
  });

  it("follows the Arabic plural categories", () => {
    const forms = ar.journey.branches;
    expect(selectPlural("ar", 1, forms)).toBe(forms.one);
    expect(selectPlural("ar", 2, forms)).toBe(forms.two);
    expect(selectPlural("ar", 7, forms)).toBe(forms.few);
    expect(selectPlural("ar", 11, forms)).toBe(forms.many);
    expect(selectPlural("ar", 100, forms)).toBe(forms.other);
  });
});
