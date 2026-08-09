(function renderWorkSection() {
  const mount = document.querySelector("[data-work-list]");
  const items = window.workItems || [];

  if (!mount || !items.length) {
    return;
  }

  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "work__card";

    const link = document.createElement("a");
    link.className = "work__card-link";
    link.href = item.href;

    const thumbnail = document.createElement("span");
    thumbnail.className = "work__thumbnail";
    thumbnail.setAttribute("aria-hidden", "true");

    if (item.thumbnail) {
      const image = document.createElement("img");
      image.src = item.thumbnail;
      image.alt = "";
      image.decoding = "async";
      thumbnail.append(image);
    }

    const textGroup = document.createElement("span");
    textGroup.className = "work__text-group";

    const titleBlock = document.createElement("span");
    titleBlock.className = "work__title-block";

    const title = document.createElement("h3");
    title.className = "work__title";
    title.textContent = item.title;
    titleBlock.append(title);

    if (item.date) {
      const date = document.createElement("time");
      date.className = "work__date";
      date.textContent = item.date;
      titleBlock.append(date);
    }

    textGroup.append(titleBlock);

    const tagGroup = document.createElement("span");
    tagGroup.className = "work__tag-group";

    const tagEl = document.createElement("span");
    tagEl.className = "work__tag work__tag--secondary";
    tagEl.textContent = "LK2.0";
    tagGroup.append(tagEl);

    textGroup.append(tagGroup);

    link.append(thumbnail, textGroup);
    card.append(link);
    fragment.append(card);
  });

  mount.replaceChildren(fragment);
})();
