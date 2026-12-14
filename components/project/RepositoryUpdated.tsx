"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import { localeTag } from "@/lib/i18n/config";
import { lastActivityAt } from "@/lib/projects/filter";
import { formatAbsoluteDate, formatRelativeTime } from "@/lib/projects/relative-time";
import type { RepositoryStats } from "@/lib/projects/repository-stats.server";

/**
 * "Updated 3 days ago", like GitHub's repository list. `renderedAt` is the
 * server's render time, so the server and the hydration render agree on the
 * text. Renders nothing until GitHub's stats and that time are known.
 */
export default function RepositoryUpdated({
  stats,
  renderedAt,
  className,
}: {
  stats: RepositoryStats | undefined;
  renderedAt: number | undefined;
  className?: string;
}) {
  const { locale, dictionary, format } = useI18n();
  const iso = lastActivityAt(stats);
  if (!iso || renderedAt === undefined) return null;
  const tag = localeTag(locale);
  const relative = formatRelativeTime(iso, renderedAt, tag);
  if (!relative) return null;
  return (
    <time className={className} dateTime={iso} title={formatAbsoluteDate(iso, tag) ?? undefined}>
      {format(dictionary.projects.updated, { time: relative })}
    </time>
  );
}
