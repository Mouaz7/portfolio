"use client";
import type { NextPage } from "next";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import MouazPremiumLogo from "@/components/brand/MouazPremiumLogo";
import RouteScrollNavigator from "./RouteScrollNavigator";
import ThemeToggle from "./ThemeToggle";
import LanguageSwitcher from "./LanguageSwitcher";
import { useI18n } from "@/components/i18n/I18nProvider";
import { localizedPath, stripLocaleFromPathname } from "@/lib/i18n/config";
import { useNavigationExperience } from "./NavigationExperienceProvider";

type HeaderType = {
  className?: string;
  disableRouteTouch?: boolean;
  disableRouteNavigation?: boolean;
};

const BASE_ROUTES = [
  "/",
  "/skills",
  "/journey",
  "/projects",
  "/contact",
];

type NavItemProps = {
  href: string;
  label: string;
  active?: boolean;
  size?: "md" | "sm";
};

function NavItem({ href, label, active = false, size = "md" }: NavItemProps) {
  const router = useRouter();
  const { markInternalNavigation } = useNavigationExperience();
  const prefetchOnIntent = () => {
    if (!active) router.prefetch(href);
  };

  return (
    <Link
      href={href}
      // Every route renders on request, so viewport prefetching would start
      // four server renders while the page is still loading. Prefetch on
      // pointer, focus or touch intent instead.
      prefetch={false}
      aria-current={active ? "page" : undefined}
      onClick={() => {
        if (!active) markInternalNavigation(href);
      }}
      onPointerEnter={prefetchOnIntent}
      onFocus={prefetchOnIntent}
      onTouchStart={prefetchOnIntent}
      className={[
        "site-header-nav-item",
        "relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center",
        size === "md" ? "px-2.5 pt-2 pb-3" : "px-2 pt-1.5 pb-2.5",
        "appearance-none bg-transparent border-0",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--navigation-accent)]",
        active ? "cursor-default" : "cursor-pointer group",
      ].join(" ")}
    >
      <span
        className={[
          "site-header-nav-label",
          "font-urbanist font-bold tracking-[-0.01em]",
          size === "md" ? "text-xl" : "text-lg",
          "transition-colors duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
          active
            ? "text-white"
            : "text-white group-hover:text-cornflowerblue-100 group-focus-visible:text-cornflowerblue-100",
        ].join(" ")}
      >
        {label}
      </span>
    </Link>
  );
}

const Header: NextPage<HeaderType> = ({
  className = "",
  disableRouteTouch = false,
  disableRouteNavigation = false,
}) => {
  const pathname = usePathname();
  const { locale, dictionary } = useI18n();
  const basePathname = stripLocaleFromPathname(pathname ?? "/");
  const routes = useMemo(
    () => BASE_ROUTES.map((route) => localizedPath(route, locale)),
    [locale],
  );
  const labels = dictionary.nav;

  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const desktopNavRef = useRef<HTMLElement>(null);
  // Set when the menu closes because the window grew past the breakpoint:
  // the opener is hidden then, so focus goes to the desktop navigation.
  const closedByResizeRef = useRef(false);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const desktopNavigation = window.matchMedia("(min-width: 900px)");
    const closeAtDesktopWidth = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      closedByResizeRef.current = true;
      setOpen(false);
    };

    desktopNavigation.addEventListener("change", closeAtDesktopWidth);
    return () => desktopNavigation.removeEventListener("change", closeAtDesktopWidth);
  }, []);
  useEffect(() => {
    if (!open) return;
    const returnFocus = openerRef.current;
    const panel = panelRef.current;
    const desktopNav = desktopNavRef.current;
    // Everything outside the menu is inert while it is open (aria-modal
    // alone does not stop touch screen readers or the pointer reaching it):
    // the siblings of the panel and of each of its ancestors up to <body>.
    const madeInert: HTMLElement[] = [];
    for (let node: HTMLElement | null = panel; node && node !== document.body; node = node.parentElement) {
      for (const sibling of Array.from(node.parentElement?.children ?? [])) {
        if (sibling === node || !(sibling instanceof HTMLElement) || sibling.hasAttribute("inert")) continue;
        if (sibling.tagName === "SCRIPT" || sibling.tagName === "STYLE") continue;
        sibling.setAttribute("inert", "");
        madeInert.push(sibling);
      }
    }
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      for (const element of madeInert) element.removeAttribute("inert");
      const focusWasInMenu = !document.activeElement
        || document.activeElement === document.body
        || Boolean(panel?.contains(document.activeElement));
      if (closedByResizeRef.current) {
        closedByResizeRef.current = false;
        if (!focusWasInMenu) return;
        const target = desktopNav?.querySelector<HTMLElement>('[aria-current="page"]')
          ?? desktopNav?.querySelector<HTMLElement>("a[href]");
        target?.focus();
        return;
      }
      if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const pnl = panelRef.current;
      if (pnl && !pnl.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    // One shared name keeps the header still while the page under it changes.
    <ViewTransition name="site-header">
    <header
      className={[
        "site-header relative z-[90]",
        "self-stretch flex flex-row items-center justify-between",
        "pt-2.5 px-3 pb-0",
        "max-[900px]:pt-1.5 max-[900px]:px-3",
        className,
      ].join(" ")}
      data-route-navigation={disableRouteNavigation ? "disabled" : "enabled"}
      suppressHydrationWarning
    >
      <div className="site-header-brand flex items-center gap-2" suppressHydrationWarning>
        <MouazPremiumLogo />
      </div>

      <nav
        ref={desktopNavRef}
        className={[
          "site-header-nav m-0 self-start flex flex-row items-center justify-start gap-5",
          "text-center text-xl text-white font-urbanist max-[900px]:hidden",
        ].join(" ")}
      >
        <NavItem href={localizedPath("/", locale)} label={labels.home} active={basePathname === "/"} />
        <NavItem href={localizedPath("/skills", locale)} label={labels.skills} active={basePathname === "/skills"} />
        <NavItem href={localizedPath("/journey", locale)} label={labels.journey} active={basePathname === "/journey"} />
        <NavItem href={localizedPath("/projects", locale)} label={labels.projects} active={basePathname === "/projects"} />
        <NavItem href={localizedPath("/contact", locale)} label={labels.contact} active={basePathname === "/contact"} />
        <LanguageSwitcher />
        <ThemeToggle className="ml-1" />
      </nav>

      <div
        className="site-header-mobile-controls hidden max-[900px]:flex items-center"
      >
        <button
          ref={openerRef}
          type="button"
          className={[
            "inline-flex min-h-11 min-w-11 items-center justify-center",
            "rounded-xl p-2 focus-visible:outline-none",
            "focus-visible:ring-2 focus-visible:ring-[var(--navigation-accent)]",
          ].join(" ")}
          aria-label={labels.openMenu}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" className="text-white" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div
        className={[
          "site-header-mobile-backdrop",
          "hidden max-[900px]:block",
          "fixed inset-0 z-[70] bg-black/40 transition-opacity duration-300",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        ].join(" ")}
      />

      <div
        id="mobile-menu"
        ref={panelRef}
        className={[
          "site-header-mobile-panel",
          "hidden max-[900px]:flex",
          "fixed z-[80] top-0 right-0 h-dvh w-[78vw] max-w-[360px]",
          "bg-[rgba(var(--bg-rgb),0.95)] backdrop-blur-md border-l border-white/10",
          open ? "translate-x-0" : "translate-x-full",
          "transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
          "flex-col",
        ].join(" ")}
        role="dialog"
        data-open={open ? "true" : "false"}
        aria-modal="true"
        aria-label={labels.siteNavigation}
        aria-hidden={!open}
        inert={!open ? true : undefined}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div className="flex items-center gap-2">
            <MouazPremiumLogo />
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label={labels.closeMenu}
            className={[
              "min-h-11 min-w-11 rounded-xl p-2 focus-visible:outline-none",
              "focus-visible:ring-2 focus-visible:ring-[var(--navigation-accent)]",
            ].join(" ")}
            onClick={() => setOpen(false)}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" className="text-white" aria-hidden="true">
              <path d="M6 6l12 12M18 6l-12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="mt-2 flex items-center justify-start gap-2 px-4">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        <nav className="mt-2 px-2 text-white font-urbanist">
          <ul className="flex flex-col">
            <li><NavItem href={localizedPath("/", locale)} label={labels.home} size="sm" active={basePathname === "/"} /></li>
            <li><NavItem href={localizedPath("/skills", locale)} label={labels.skills} size="sm" active={basePathname === "/skills"} /></li>
            <li><NavItem href={localizedPath("/journey", locale)} label={labels.journey} size="sm" active={basePathname === "/journey"} /></li>
            <li><NavItem href={localizedPath("/projects", locale)} label={labels.projects} size="sm" active={basePathname === "/projects"} /></li>
            <li><NavItem href={localizedPath("/contact", locale)} label={labels.contact} size="sm" active={basePathname === "/contact"} /></li>
          </ul>
        </nav>

        <div className="mt-auto p-4 text-xs text-white/60 select-none">
          <span suppressHydrationWarning>© {new Date().getFullYear()}</span>
        </div>
      </div>

      {!disableRouteNavigation && (
        <RouteScrollNavigator
          routes={routes}
          wheelThreshold={160}
          cooldownMs={900}
          touchThreshold={60}
          disableTouch={disableRouteTouch}
        />
      )}
    </header>
    </ViewTransition>
  );
};

export default Header;
