// components/ui/StateBlock.tsx
import type { CSSProperties } from "react";
import styles from "./StateBlock.module.css";

// GitHub octicons, drawn with the text colour.
const ICONS = {
  alert: "M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z",
  search: "M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z",
  repo: "M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z",
  commit: "M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5Zm-1.43-.75a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z",
} as const;

type StateBlockProps = {
  /** "error" announces the title as an alert. */
  tone?: "empty" | "error";
  /** Defaults to the alert icon for errors and the repository icon otherwise. */
  icon?: keyof typeof ICONS;
  title: string;
  body?: string;
  /** Render the title as a heading of this level instead of a paragraph. */
  headingLevel?: 2 | 3;
  action?: { label: string; onClick: () => void };
  /** Smaller and dashed, for a state inside a list. */
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
};

/**
 * The one empty and error state of the site, after GitHub's blankslate: an
 * icon, a title, an optional line of explanation and an optional action.
 */
export default function StateBlock({
  tone = "empty",
  icon = tone === "error" ? "alert" : "repo",
  title,
  body,
  headingLevel,
  action,
  compact = false,
  className,
  style,
}: StateBlockProps) {
  const Title = headingLevel ? (`h${headingLevel}` as const) : "p";
  return (
    <div
      className={[styles.block, className].filter(Boolean).join(" ")}
      data-state-block={tone}
      data-compact={compact ? "true" : undefined}
      style={style}
    >
      <svg className={styles.icon} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
      {/* dir="auto": some pages force LTR, which misplaces Arabic punctuation. */}
      <Title className={styles.title} dir="auto" role={tone === "error" ? "alert" : undefined}>
        {title}
      </Title>
      {body && <p className={styles.body} dir="auto">{body}</p>}
      {action && (
        <button type="button" className={styles.action} onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
