"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import MouazPremiumLogo from "@/components/brand/MouazPremiumLogo";
import { useI18n } from "@/components/i18n/I18nProvider";
import { localizedPath, stripLocaleFromPathname, type Locale } from "@/lib/i18n/config";

// The year the page was rendered, so the notice never goes stale.
const COPYRIGHT_YEAR = new Date().getFullYear();
// The name in the reader's script, as in the page titles and share images.
const OWNER: Record<Locale, string> = {
  en: "Mouaz Naji",
  sv: "Mouaz Naji",
  ar: "معاذ ناجي",
};

// Phones have no room beside the copyright (Swedish already fills the row),
// so the link sits just above it, inside the footer's own padding. Being
// absolutely positioned there, it never changes the footer's height or moves
// the copyright and logo. From 676px it follows the copyright inline.
const PRIVACY_LINK_CLASS = [
  "site-footer-privacy absolute bottom-full start-0 whitespace-nowrap rounded-sm",
  "text-inherit underline-offset-2 hover:underline focus-visible:underline",
  // --navigation-accent keeps the focus ring at ≥3:1 in the light theme too.
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navigation-accent)]",
  // An invisible tap area around the small text, 44px tall.
  "after:absolute after:-inset-x-1.5 after:-inset-y-3.5 after:content-['']",
  // Relative (not static) so the tap area stays around the link itself.
  "min-[676px]:relative min-[676px]:bottom-auto min-[676px]:start-auto min-[676px]:ms-2",
].join(" ");

const SOURCE_URL = "https://github.com/Mouaz7/portfolio";

const SOURCE_LINK_CLASS = [
  "site-footer-source relative hidden min-[676px]:inline ms-2 whitespace-nowrap rounded-sm",
  "text-inherit underline-offset-2 hover:underline focus-visible:underline",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navigation-accent)]",
  "after:absolute after:-inset-x-1.5 after:-inset-y-1 after:content-['']",
].join(" ");

type Props = {
  className?: string;
};

export default function Footer({ className = "" }: Props) {
  const { locale, dictionary } = useI18n();
  const pathname = usePathname();
  const onPrivacyPage = stripLocaleFromPathname(pathname ?? "/") === "/privacy";

  return (
    <footer
      className={[
        "site-footer w-full flex items-center justify-between",
        "gap-2",
        "py-3",
        "px-3",
        "max-[341px]:px-2 max-[341px]:text-[12px]",
        className,
      ].join(" ")}
    >
      <div
        className={[
          "site-footer-copy relative whitespace-nowrap text-[13px] font-medium leading-tight tracking-normal",
          "text-[var(--fg-70)] min-[676px]:text-[14px]",
        ].join(" ")}
      >
        <span suppressHydrationWarning>© {COPYRIGHT_YEAR}</span> {OWNER[locale]}. {dictionary.footer.rights}
        <span aria-hidden="true" className="hidden min-[676px]:inline ms-2">·</span>
        <Link
          href={localizedPath("/privacy", locale)}
          aria-current={onPrivacyPage ? "page" : undefined}
          className={PRIVACY_LINK_CLASS}
        >
          {dictionary.footer.privacy}
        </Link>
        {/* Phones keep the row to the copyright and privacy link. */}
        <span aria-hidden="true" className="hidden min-[676px]:inline ms-2">·</span>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={SOURCE_LINK_CLASS}
        >
          {dictionary.footer.source}
        </a>
      </div>

      <MouazPremiumLogo size="sm" />
    </footer>
  );
}
