(function renderNextProjectSections() {
  function getNextProject(projects, currentProjectId) {
    const currentIndex = projects.findIndex((project) => project.id === currentProjectId);
    const nextIndex = (currentIndex + 1) % projects.length;
    return projects[nextIndex];
  }

  const projects = window.workItems || [];
  const mounts = document.querySelectorAll("[data-next-project]");

  if (!projects.length || !mounts.length) {
    return;
  }

  mounts.forEach((mount) => {
    const nextProject = getNextProject(projects, mount.dataset.currentProjectId);

    if (!nextProject) {
      return;
    }

    const thumbnailScale = nextProject.id === "project1" ? 2.5 : 1;
    const thumbnailPosition = nextProject.id === "project1" ? "center 0%" : "center";

    mount.innerHTML = `
      <p class="next-project__heading">다른 프로젝트 작업 읽기</p>
      <a href="${nextProject.href}" class="next-project__card">
        <div class="next-project__thumbnail-wrapper">
          <div
            class="next-project__thumbnail"
            style="background-image: url('${nextProject.thumbnail}'); --next-image-scale: ${thumbnailScale}; --next-image-position: ${thumbnailPosition};"
          ></div>
        </div>
        <div class="next-project__text-group">
          <span class="next-project__title">${nextProject.title}</span>
          <span class="next-project__tag next-project__tag--secondary">LK2.0</span>
        </div>
      </a>
    `;
  });
})();
