import { OG_SIZE, renderRepoCard } from "@/lib/og/repo-card";

export const alt = "Mouaz Naji: Contact";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderRepoCard({
    repo: "contact",
    title: "Contact",
    description: "Get in touch about jobs, internships or projects.",
  });
}
