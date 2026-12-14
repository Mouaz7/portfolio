"use client";

import type { NextPage } from "next";
import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import SocialIcon from "./SocialIcon";
import { useContactLinks } from "./use-contact-links";
import { useI18n } from "@/components/i18n/I18nProvider";
import {
  contactEmailFromLinks,
  FALLBACK_CONTACT_LINKS,
  type ContactSocialLink,
} from "@/lib/contact/social-links";

type PhotoSocialContainerType = {
  className?: string;
  initialLinks?: ContactSocialLink[];
};

// Phones (<676px) never show the portrait (the profile column is hidden).
const PORTRAIT_MEDIA = "(min-width: 676px)";
const PHONE_MEDIA = "(max-width: 675px)";
// A 1x1 transparent GIF: what a phone picks for the hidden portrait, so it
// downloads nothing.
const EMPTY_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const { props: portraitProps } = getImageProps({
  src: "/home/portfolio-cutout-1600.webp",
  alt: "Mouaz Naji",
  fill: true,
  sizes: "(min-width: 1200px) 310px, (min-width: 900px) 270px, 230px",
});

/** The GitHub profile link shows the handle instead of its title. */
function isGitHubProfile(href: string) {
  try {
    const host = new URL(href).hostname.toLowerCase();
    return host === "github.com" || host === "www.github.com";
  } catch {
    return false;
  }
}

const PhotoSocialContainer: NextPage<PhotoSocialContainerType> = ({
  className = "",
  initialLinks,
}) => {
  // A preload in the server HTML, for wider screens only (the media query).
  preload(portraitProps.src, {
    as: "image",
    imageSrcSet: portraitProps.srcSet,
    imageSizes: portraitProps.sizes,
    fetchPriority: "high",
    media: PORTRAIT_MEDIA,
  });
  const { dictionary } = useI18n();
  const copy = dictionary.contact;
  const links = useContactLinks(true, initialLinks);
  const contactEmail = contactEmailFromLinks(
    links.length > 0 ? links : initialLinks ?? FALLBACK_CONTACT_LINKS,
  );
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (copiedTimerRef.current !== null) clearTimeout(copiedTimerRef.current);
  }, []);

  async function copyEmail() {
    if (!contactEmail) return;
    try {
      await navigator.clipboard.writeText(contactEmail);
    } catch {
      // Clipboard access can be blocked; the mailto link below still works.
      return;
    }
    setCopied(true);
    if (copiedTimerRef.current !== null) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => {
      copiedTimerRef.current = null;
      setCopied(false);
    }, 2000);
  }

  return (
    <section
      className={[
        "contact-portrait-panel relative flex h-full w-full flex-col items-center justify-center",
        className,
      ].join(" ")}
      aria-label={copy.portrait}
    >
      <div className="contact-profile-heading">
        <div>
          <span className="contact-profile-role" title={copy.maintainer}>
            <svg aria-hidden viewBox="0 0 16 16"><path d="M3 2.25h7l3 3v8.5H3V2.25Z" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" /><path d="M10 2.5v3h3" fill="none" stroke="currentColor" strokeWidth="1.25" /></svg>
            README.md
          </span>
          <h2>Mouaz Naji</h2>
          <span className="contact-profile-handle">{copy.maintainerHandle}</span>
        </div>
        <span className="contact-profile-verified">
          <svg aria-hidden viewBox="0 0 16 16"><path d="m3.6 8.2 2.6 2.6 6.2-6.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {copy.profileVerified}
        </span>
      </div>

      <div className="contact-profile-portrait-row">
        <div className="contact-portrait-frame relative overflow-hidden">
          <div className="contact-portrait-aura" aria-hidden="true" />
          {/* The portrait is the largest image on wider screens, so it loads
              first there (preload and high priority); phones pick the empty
              source and load nothing. */}
          <picture>
            <source media={PHONE_MEDIA} srcSet={EMPTY_IMAGE} />
            <img
              {...portraitProps}
              alt={portraitProps.alt}
              loading="eager"
              fetchPriority="high"
              className="relative z-[2] object-contain object-bottom"
            />
          </picture>
        </div>
      </div>

      <div className="contact-profile-details">
        <div className="contact-profile-terminal">
          <code><span>$</span> git config user.name &quot;Mouaz Naji&quot;</code>
          {contactEmail && (
            <div className="contact-profile-email">
              <code dir="ltr"><span>$</span> git config user.email &quot;{contactEmail}&quot;</code>
              <button
                type="button"
                className="contact-profile-copy"
                onClick={copyEmail}
                aria-label={copied ? copy.emailCopied : copy.copyEmail}
                title={copied ? copy.emailCopied : copy.copyEmail}
              >
                {copied ? (
                  <svg aria-hidden viewBox="0 0 16 16"><path d="m3.6 8.2 2.6 2.6 6.2-6.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                ) : (
                  <svg aria-hidden viewBox="0 0 16 16"><rect x="5.25" y="5.25" width="8" height="8.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M10.5 3.25V3a1.25 1.25 0 0 0-1.25-1.25H4A1.25 1.25 0 0 0 2.75 3v6.5A1.25 1.25 0 0 0 4 10.75h1" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
                )}
              </button>
              <span role="status" aria-live="polite" className="sr-only">{copied ? copy.emailCopied : ""}</span>
            </div>
          )}
          <p>{copy.maintainerBio}</p>
        </div>

        <div className="contact-profile-branch-row">
          <span>
            <svg aria-hidden viewBox="0 0 16 16"><circle cx="4" cy="3" r="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><circle cx="4" cy="13" r="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><circle cx="12" cy="5" r="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M4 4.5v7M5.5 8h2A4.5 4.5 0 0 0 12 6.5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
            {copy.branch}
          </span>
          <span><i aria-hidden />{copy.gitStatus}</span>
        </div>

        {links.length > 0 && (
          <div className="contact-portrait-links" role="group" aria-label={copy.socialLinks}>
            {links.map((link) => {
              // Brand names stay as they are; "Email" is a word and is
              // translated. Social rows have no content translations.
              const title = link.href.startsWith("mailto:") ? copy.email : link.title;
              return (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                // The spoken name contains the visible text (WCAG 2.5.3).
                aria-label={isGitHubProfile(link.href) ? `${title}: Mouaz7` : title}
                title={title}
                className="contact-profile-social-link"
              >
                <SocialIcon link={link} size={22} className="h-[22px] w-[22px] select-none object-contain pointer-events-none" />
                <span>{isGitHubProfile(link.href) ? "Mouaz7" : title}</span>
              </a>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default PhotoSocialContainer;
