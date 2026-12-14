"use client";
import Header from "@/components/navigation/Header";
import SkillsGrid from "@/components/skills/SkillsGrid";
import type { SkillCategoryData, SkillData } from "@/lib/skills/data.server";
import { useRouteEntrance } from "@/components/navigation/NavigationExperienceProvider";
import styles from "@/components/skills/SkillsGrid.module.css";

type SkillsPageProps = {
  initialCategories?: SkillCategoryData[];
  initialSkills?: SkillData[];
  initialProjectSkillNames?: string[];
  performanceAudit?: boolean;
  initialMobile?: boolean;
};

export default function Page({
  initialCategories,
  initialSkills,
  initialProjectSkillNames,
  performanceAudit = false,
  initialMobile = true,
}: SkillsPageProps) {
  const routeEntrance = useRouteEntrance();
  return (
    <div
      className="relative flex h-dvh min-h-0 w-full flex-col overflow-hidden text-white"
      data-viewport-page="skills"
      data-route-entrance={routeEntrance}
    >
      {performanceAudit ? (
        <style>{`.animate-card{animation:none!important;opacity:1!important;transform:none!important;filter:none!important}`}</style>
      ) : null}
      <Header />

      {/* Background is the shared global WebGL nebula (see app/layout.tsx) */}
      <div className={`${styles.viewport} relative z-10 flex-1 min-h-0`}>
        <SkillsGrid
          initialCategories={initialCategories}
          initialSkills={initialSkills}
          initialProjectSkillNames={initialProjectSkillNames}
          initialMobile={initialMobile}
        />
      </div>
    </div>
  );
}
