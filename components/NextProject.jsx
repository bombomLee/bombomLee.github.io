import styles from "./NextProject.module.css";

export function getNextProject(projects, currentProjectId) {
  if (!projects.length) {
    return undefined;
  }

  const currentIndex = projects.findIndex((project) => project.id === currentProjectId);
  const nextIndex = (currentIndex + 1) % projects.length;
  return projects[nextIndex];
}

export default function NextProject({ projects, currentProjectId }) {
  const nextProject = getNextProject(projects, currentProjectId);

  if (!nextProject) {
    return null;
  }

  const tagVariant = nextProject.tag?.variant || "primary";
  const tagClassName = [
    styles.nextProjectTag,
    tagVariant === "secondary" ? styles.nextProjectTagSecondary : styles.nextProjectTagPrimary,
  ].join(" ");

  return (
    <section className={styles.nextProject} aria-label="다음 프로젝트">
      <p className={styles.nextProjectHeading}>다른 프로젝트 작업 읽기</p>

      <a href={nextProject.href} className={styles.nextProjectCard}>
        <div className={styles.nextProjectThumbnailWrapper}>
          <div
            className={styles.nextProjectThumbnail}
            style={{ backgroundImage: `url("${nextProject.thumbnail}")` }}
          />
        </div>
        <div className={styles.nextProjectTextGroup}>
          <span className={styles.nextProjectTitle}>{nextProject.title}</span>
          {nextProject.tag ? <span className={tagClassName}>{nextProject.tag.label}</span> : null}
        </div>
      </a>
    </section>
  );
}
