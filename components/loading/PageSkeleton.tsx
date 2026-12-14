import ClientOnly from "@/components/loading/ClientOnly";
import Header from "@/components/navigation/Header";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import styles from "./page-skeleton.module.css";

type Variant = "skills" | "projects" | "journey" | "contact";

function Bar({ width, className = "" }: { width: string; className?: string }) {
  return <span className={`${styles.bar} ${className}`} style={{ width }} />;
}

function SkillsSkeleton() {
  return (
    <div className={styles.skillsGrid}>
      {Array.from({ length: 9 }, (_, card) => (
        <div key={card} className={styles.box}>
          <div className={styles.boxHead}><Bar width="38%" /><Bar width="18%" /></div>
          <div className={styles.iconGrid}>
            {Array.from({ length: 6 }, (_, icon) => (
              <span key={icon} className={styles.iconCell}><span className={styles.icon} /><Bar width="60%" /></span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ProjectsSkeleton() {
  return (
    <div className={`${styles.box} ${styles.fill}`}>
      <div className={styles.toolbar}><Bar width="9rem" className={styles.tall} /><span className={styles.search} /></div>
      <div className={styles.tabs}>{[5, 4, 4.5, 5].map((w, i) => <Bar key={i} width={`${w}rem`} />)}</div>
      <div className={styles.repoGrid}>
        {Array.from({ length: 6 }, (_, row) => (
          <div key={row} className={styles.repo}>
            <Bar width="45%" className={styles.tall} />
            <Bar width="92%" />
            <Bar width="70%" />
            <div className={styles.chips}>{Array.from({ length: 5 }, (_, chip) => <span key={chip} className={styles.chip} />)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function JourneySkeleton() {
  return (
    <div className={`${styles.box} ${styles.narrow}`}>
      <div className={styles.boxHead}><Bar width="30%" className={styles.tall} /><Bar width="12%" /></div>
      {Array.from({ length: 7 }, (_, row) => (
        <div key={row} className={styles.commit}>
          <span className={styles.dot} />
          <span className={styles.logo} />
          <span className={styles.commitText}><Bar width="55%" /><Bar width="35%" /></span>
        </div>
      ))}
    </div>
  );
}

function ContactSkeleton() {
  return (
    <div className={`${styles.box} ${styles.fill} ${styles.contact}`}>
      <div className={styles.profile}><span className={styles.portrait} /><Bar width="70%" /><Bar width="50%" /></div>
      <div className={styles.form}>
        <Bar width="40%" className={styles.tall} />
        <div className={styles.fields}><span className={styles.field} /><span className={styles.field} /></div>
        <span className={styles.textarea} />
        <Bar width="8rem" className={styles.button} />
      </div>
    </div>
  );
}

const VARIANTS: Record<Variant, () => React.JSX.Element> = {
  skills: SkillsSkeleton,
  projects: ProjectsSkeleton,
  journey: JourneySkeleton,
  contact: ContactSkeleton,
};

/** Route loading state in the shape of the finished page, under the real header. */
export default async function PageSkeleton({ variant }: { variant: Variant }) {
  const dictionary = await getDictionary(await getRequestLocale());
  const Body = VARIANTS[variant];
  return (
    <ClientOnly>
    <div className="relative flex h-dvh min-h-0 w-full flex-col overflow-hidden" data-page-skeleton={variant}>
      <Header />
      {/* Not a <main>: during the first load the skeleton and the streamed
          page are briefly in the document together. */}
      <div className={styles.main} aria-busy="true">
        <span role="status" className="sr-only">{dictionary.common.loading}</span>
        <div aria-hidden="true" className={styles.body}>
          <Body />
        </div>
      </div>
    </div>
    </ClientOnly>
  );
}
