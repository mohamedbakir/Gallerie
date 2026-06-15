const state = {
  library: null,
  selectedPerson: null,
  activeMedia: "images",
  peopleSort: "name",
  mediaSort: "name",
  search: "",
  appView: "library",
  tagFilter: "",
  showFavoritesOnly: false,
  showDuplicatesOnly: false,
  duplicatePaths: new Set(),
  duplicateGroups: [],
  duplicatesLoaded: false,
  isFindingDuplicates: false,
  pages: {
    people: 1,
    media: 1,
    recent: 1
  },
  appSettings: {
    thumbnailSize: "medium",
    autoplayVideos: true,
    openLastOnStart: false,
    slideshowDelay: 5000,
    pageSize: 20,
    ytDlpPath: "",
    galleryDlPath: "",
    cookiesPath: "",
    cookiesMode: "none"
  },
  favorites: {
    people: [],
    media: []
  },
  mediaTags: {},
  pendingImport: null,
  pendingSelection: null,
  libraryRefreshTimer: null,
  isRefreshingLibrary: false,
  recent: [],
  lastViewed: null,
  currentFile: null,
  currentMediaType: null,
  viewerFiles: [],
  viewerIndex: -1,
  slideshowTimer: null,
  isSlideshowActive: false,
  fullscreenZoom: 1,
  fullscreenOffsetX: 0,
  fullscreenOffsetY: 0,
  fullscreenImage: null,
  isDraggingFullscreenImage: false,
  dragStartX: 0,
  dragStartY: 0,
  dragStartOffsetX: 0,
  dragStartOffsetY: 0,
  toastHome: null
};

const elements = {
  chooseRoot: document.querySelector("#chooseRoot"),
  resumeLast: document.querySelector("#resumeLast"),
  resumeTitle: document.querySelector("#resumeTitle"),
  showLibrary: document.querySelector("#showLibrary"),
  showRecent: document.querySelector("#showRecent"),
  refreshLibrary: document.querySelector("#refreshLibrary"),
  openSettings: document.querySelector("#openSettings"),
  rootPath: document.querySelector("#rootPath"),
  peopleCount: document.querySelector("#peopleCount"),
  imageCount: document.querySelector("#imageCount"),
  videoCount: document.querySelector("#videoCount"),
  searchWrap: document.querySelector("#searchWrap"),
  searchInput: document.querySelector("#searchInput"),
  sortWrap: document.querySelector("#sortWrap"),
  sortSelect: document.querySelector("#sortSelect"),
  tagFilterWrap: document.querySelector("#tagFilterWrap"),
  tagFilter: document.querySelector("#tagFilter"),
  favoritesOnly: document.querySelector("#favoritesOnly"),
  duplicatesOnly: document.querySelector("#duplicatesOnly"),
  cycleDensity: document.querySelector("#cycleDensity"),
  openRandom: document.querySelector("#openRandom"),
  createPerson: document.querySelector("#createPerson"),
  mediaTabs: document.querySelector("#mediaTabs"),
  tabs: [...document.querySelectorAll(".tab")],
  emptyState: document.querySelector("#emptyState"),
  peopleView: document.querySelector("#peopleView"),
  peoplePagination: document.querySelector("#peoplePagination"),
  recentHeader: document.querySelector("#recentHeader"),
  recentView: document.querySelector("#recentView"),
  recentPagination: document.querySelector("#recentPagination"),
  detailHeader: document.querySelector("#detailHeader"),
  detailTitle: document.querySelector("#detailTitle"),
  importMedia: document.querySelector("#importMedia"),
  downloadUrl: document.querySelector("#downloadUrl"),
  favoritePerson: document.querySelector("#favoritePerson"),
  backToPeople: document.querySelector("#backToPeople"),
  mediaView: document.querySelector("#mediaView"),
  mediaPagination: document.querySelector("#mediaPagination"),
  viewerDialog: document.querySelector("#viewerDialog"),
  viewerBody: document.querySelector("#viewerBody"),
  viewerTitle: document.querySelector("#viewerTitle"),
  viewerSubtitle: document.querySelector("#viewerSubtitle"),
  viewerMeta: document.querySelector("#viewerMeta"),
  viewerCounter: document.querySelector("#viewerCounter"),
  viewerTags: document.querySelector("#viewerTags"),
  closeViewer: document.querySelector("#closeViewer"),
  previousMedia: document.querySelector("#previousMedia"),
  nextMedia: document.querySelector("#nextMedia"),
  toggleSlideshow: document.querySelector("#toggleSlideshow"),
  favoriteMedia: document.querySelector("#favoriteMedia"),
  toggleActionMenu: document.querySelector("#toggleActionMenu"),
  viewerActionPanel: document.querySelector("#viewerActionPanel"),
  rotateMediaLeft: document.querySelector("#rotateMediaLeft"),
  rotateMediaRight: document.querySelector("#rotateMediaRight"),
  deleteMedia: document.querySelector("#deleteMedia"),
  openLogFile: document.querySelector("#openLogFile"),
  tagActions: [...document.querySelectorAll(".tag-action")],
  showInFolder: document.querySelector("#showInFolder"),
  importDialog: document.querySelector("#importDialog"),
  importForm: document.querySelector("#importForm"),
  cancelImport: document.querySelector("#cancelImport"),
  importType: document.querySelector("#importType"),
  importSourceName: document.querySelector("#importSourceName"),
  importFileName: document.querySelector("#importFileName"),
  importHint: document.querySelector("#importHint"),
  confirmImport: document.querySelector("#confirmImport"),
  personDialog: document.querySelector("#personDialog"),
  personForm: document.querySelector("#personForm"),
  cancelPerson: document.querySelector("#cancelPerson"),
  personName: document.querySelector("#personName"),
  confirmPerson: document.querySelector("#confirmPerson"),
  downloadDialog: document.querySelector("#downloadDialog"),
  downloadForm: document.querySelector("#downloadForm"),
  cancelDownload: document.querySelector("#cancelDownload"),
  downloadUrlInput: document.querySelector("#downloadUrlInput"),
  downloadMediaType: document.querySelector("#downloadMediaType"),
  downloadFileName: document.querySelector("#downloadFileName"),
  downloadToolPathLabel: document.querySelector("#downloadToolPathLabel"),
  chooseYtDlp: document.querySelector("#chooseYtDlp"),
  chooseGalleryDl: document.querySelector("#chooseGalleryDl"),
  cookiesMode: document.querySelector("#cookiesMode"),
  cookiesPathLabel: document.querySelector("#cookiesPathLabel"),
  chooseCookies: document.querySelector("#chooseCookies"),
  downloadProgress: document.querySelector("#downloadProgress"),
  downloadProgressBar: document.querySelector("#downloadProgressBar"),
  downloadProgressText: document.querySelector("#downloadProgressText"),
  downloadLogWrap: document.querySelector("#downloadLogWrap"),
  downloadLog: document.querySelector("#downloadLog"),
  downloadHint: document.querySelector("#downloadHint"),
  confirmDownload: document.querySelector("#confirmDownload"),
  cancelActiveDownload: document.querySelector("#cancelActiveDownload"),
  selectionDialog: document.querySelector("#selectionDialog"),
  selectionForm: document.querySelector("#selectionForm"),
  cancelSelection: document.querySelector("#cancelSelection"),
  selectionTitle: document.querySelector("#selectionTitle"),
  selectionHint: document.querySelector("#selectionHint"),
  selectionGrid: document.querySelector("#selectionGrid"),
  selectAllGalleryItems: document.querySelector("#selectAllGalleryItems"),
  clearGallerySelection: document.querySelector("#clearGallerySelection"),
  cancelSelectionDownload: document.querySelector("#cancelSelectionDownload"),
  confirmSelection: document.querySelector("#confirmSelection"),
  settingsDialog: document.querySelector("#settingsDialog"),
  thumbnailSize: document.querySelector("#thumbnailSize"),
  pageSize: document.querySelector("#pageSize"),
  autoplayVideos: document.querySelector("#autoplayVideos"),
  openLastOnStart: document.querySelector("#openLastOnStart"),
  slideshowDelay: document.querySelector("#slideshowDelay"),
  thumbnailCacheSize: document.querySelector("#thumbnailCacheSize"),
  clearThumbnailCache: document.querySelector("#clearThumbnailCache"),
  toastStack: document.querySelector("#toastStack")
};

elements.chooseRoot.addEventListener("click", async () => {
  setLoading(true);
  try {
    const library = await window.gallerie.chooseRoot();
    if (library) {
      state.library = library;
      resetDuplicateState();
      state.selectedPerson = null;
      state.activeMedia = "images";
      state.appView = "library";
      resetPages();
      render();
    }
  } finally {
    setLoading(false);
  }
});

elements.resumeLast.addEventListener("click", resumeLastViewed);

elements.showLibrary.addEventListener("click", () => {
  state.appView = "library";
  state.selectedPerson = null;
  clearSearchInput();
  state.pages.people = 1;
  render();
});

elements.showRecent.addEventListener("click", () => {
  state.appView = "recent";
  state.selectedPerson = null;
  clearSearchInput();
  state.pages.recent = 1;
  render();
});

elements.refreshLibrary.addEventListener("click", refreshLibrary);

elements.openSettings.addEventListener("click", () => {
  syncSettingsForm();
  refreshThumbnailCacheInfo().catch(() => {});
  elements.settingsDialog.showModal();
  renderIcons();
});

elements.thumbnailSize.addEventListener("change", () => {
  state.appSettings.thumbnailSize = elements.thumbnailSize.value;
  applyAppSettings();
  saveAppSettings().catch(() => {});
});

elements.pageSize.addEventListener("change", () => {
  state.appSettings.pageSize = Number(elements.pageSize.value);
  resetPages();
  render();
  saveAppSettings().catch(() => {});
});

elements.autoplayVideos.addEventListener("change", () => {
  state.appSettings.autoplayVideos = elements.autoplayVideos.checked;
  saveAppSettings().catch(() => {});
});

elements.openLastOnStart.addEventListener("change", () => {
  state.appSettings.openLastOnStart = elements.openLastOnStart.checked;
  saveAppSettings().catch(() => {});
});

elements.slideshowDelay.addEventListener("change", () => {
  state.appSettings.slideshowDelay = Number(elements.slideshowDelay.value);
  saveAppSettings().catch(() => {});
  restartSlideshow();
});

elements.clearThumbnailCache.addEventListener("click", clearThumbnailCache);

elements.searchInput.addEventListener("input", (event) => {
  state.search = event.target.value.trim().toLowerCase();
  if (state.appView === "recent") {
    state.pages.recent = 1;
    renderRecent();
    return;
  }

  if (state.selectedPerson) {
    state.pages.media = 1;
    renderMedia();
    return;
  }

  state.pages.people = 1;
  renderPeople();
});

elements.sortSelect.addEventListener("change", (event) => {
  if (state.selectedPerson) {
    state.mediaSort = event.target.value;
    state.pages.media = 1;
    renderMedia();
    return;
  }

  state.peopleSort = event.target.value;
  state.pages.people = 1;
  renderPeople();
});

elements.tagFilter.addEventListener("change", (event) => {
  state.tagFilter = event.target.value;
  if (state.appView === "recent") {
    state.pages.recent = 1;
    renderRecent();
    return;
  }
  state.pages.media = 1;
  renderMedia();
});

elements.favoritesOnly.addEventListener("click", () => {
  state.showFavoritesOnly = !state.showFavoritesOnly;
  state.pages.people = 1;
  render();
});

elements.duplicatesOnly.addEventListener("click", toggleDuplicatesOnly);
elements.cycleDensity.addEventListener("click", cycleThumbnailDensity);
elements.openRandom.addEventListener("click", openRandomMedia);
elements.createPerson.addEventListener("click", openPersonDialog);
elements.personForm.addEventListener("submit", confirmCreatePerson);
elements.cancelPerson.addEventListener("click", closePersonDialog);

elements.tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    state.activeMedia = tab.dataset.view;
    state.pages.media = 1;
    render();
  });
});

elements.backToPeople.addEventListener("click", () => {
  state.selectedPerson = null;
  state.activeMedia = "images";
  state.appView = "library";
  clearSearchInput();
  render();
});

elements.favoritePerson.addEventListener("click", () => {
  if (!state.selectedPerson) return;
  toggleFavorite("people", state.selectedPerson.path);
});

elements.importMedia.addEventListener("click", startImportMedia);
elements.importForm.addEventListener("submit", confirmImportMedia);
elements.cancelImport.addEventListener("click", closeImportDialog);
elements.downloadUrl.addEventListener("click", openDownloadDialog);
elements.downloadForm.addEventListener("submit", confirmDownloadUrl);
elements.cancelDownload.addEventListener("click", closeDownloadDialog);
elements.cancelActiveDownload.addEventListener("click", cancelActiveDownload);
elements.chooseYtDlp.addEventListener("click", chooseYtDlpExecutable);
elements.chooseGalleryDl.addEventListener("click", chooseGalleryDlExecutable);
elements.chooseCookies.addEventListener("click", chooseCookiesFile);
elements.cookiesMode.addEventListener("change", () => {
  state.appSettings.cookiesMode = elements.cookiesMode.value;
  updateCookiesPathLabel();
  saveAppSettings().catch(() => {});
});
elements.downloadMediaType.addEventListener("change", () => {
  updateDownloadHint();
  updateDownloadToolPathLabel();
  updateSuggestedDownloadName().catch(() => {});
});
elements.selectionForm.addEventListener("submit", confirmGallerySelection);
elements.cancelSelection.addEventListener("click", closeSelectionDialog);
elements.selectAllGalleryItems.addEventListener("click", () => setSelectionChecks(true));
elements.clearGallerySelection.addEventListener("click", () => setSelectionChecks(false));
elements.cancelSelectionDownload.addEventListener("click", cancelActiveDownload);
window.gallerie.onLibraryChanged(scheduleAutoRefresh);

elements.closeViewer.addEventListener("click", closeViewer);
elements.viewerDialog.addEventListener("close", () => {
  stopSlideshow();
  closeViewerActionMenu();
  restoreToastStack();
  elements.viewerBody.innerHTML = "";
  state.currentFile = null;
  state.viewerFiles = [];
  state.viewerIndex = -1;
  state.currentMediaType = null;
  resetFullscreenZoom();
});

elements.showInFolder.addEventListener("click", () => {
  if (state.currentFile) window.gallerie.showInFolder(state.currentFile.path);
});

elements.favoriteMedia.addEventListener("click", () => {
  if (!state.currentFile) return;
  toggleFavorite("media", state.currentFile.path);
});

elements.toggleActionMenu.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleViewerActionMenu();
});

elements.deleteMedia.addEventListener("click", deleteCurrentMedia);
elements.rotateMediaLeft.addEventListener("click", () => rotateCurrentMedia("left"));
elements.rotateMediaRight.addEventListener("click", () => rotateCurrentMedia("right"));
elements.openLogFile.addEventListener("click", openLogFile);

elements.tagActions.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!state.currentFile) return;
    toggleMediaTag(state.currentFile.path, button.dataset.tag);
    closeViewerActionMenu();
  });
});

elements.previousMedia.addEventListener("click", () => navigateViewer(-1));
elements.nextMedia.addEventListener("click", () => navigateViewer(1));
elements.toggleSlideshow.addEventListener("click", toggleSlideshow);

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) {
    resetFullscreenZoom();
    refitCurrentViewerImage();
    return;
  }

  const image = getFullscreenImage();
  if (image) {
    image.style.width = "100vw";
    image.style.height = "100vh";
    clampFullscreenOffsets();
    applyFullscreenZoom();
  }
});
document.addEventListener("click", (event) => {
  if (elements.viewerActionPanel.hidden) return;
  if (event.target.closest(".viewer-action-menu")) return;
  closeViewerActionMenu();
});

document.addEventListener("wheel", zoomFullscreenImage, { passive: false });
elements.viewerBody.addEventListener("wheel", zoomFullscreenImage, { passive: false });
elements.viewerBody.addEventListener("mousedown", startFullscreenImageDrag);
document.addEventListener("mousemove", dragFullscreenImage);
document.addEventListener("mouseup", stopFullscreenImageDrag);
document.addEventListener("keydown", handleViewerKeyboard);
window.addEventListener("resize", refitCurrentViewerImage);

function render() {
  renderIcons();

  const hasLibrary = Boolean(state.library);
  const isDetail = Boolean(state.selectedPerson);
  const isRecent = state.appView === "recent";

  elements.emptyState.hidden = hasLibrary;
  elements.refreshLibrary.disabled = !hasLibrary;
  elements.peopleView.hidden = !hasLibrary || isDetail || isRecent;
  elements.peoplePagination.hidden = !hasLibrary || isDetail || isRecent;
  elements.recentHeader.hidden = !hasLibrary || !isRecent;
  elements.recentView.hidden = !hasLibrary || !isRecent;
  elements.recentPagination.hidden = !hasLibrary || !isRecent;
  elements.detailHeader.hidden = !hasLibrary || !isDetail || isRecent;
  elements.mediaView.hidden = !hasLibrary || !isDetail || isRecent;
  elements.mediaPagination.hidden = !hasLibrary || !isDetail || isRecent;
  elements.importMedia.hidden = !hasLibrary || !isDetail || isRecent;
  elements.downloadUrl.hidden = !hasLibrary || !isDetail || isRecent;
  elements.mediaTabs.hidden = !hasLibrary || !isDetail || isRecent;
  elements.searchWrap.hidden = !hasLibrary;
  elements.sortWrap.hidden = !hasLibrary || isRecent;
  elements.tagFilterWrap.hidden = !hasLibrary || (!isDetail && !isRecent);
  elements.favoritesOnly.hidden = !hasLibrary || isRecent;
  elements.duplicatesOnly.hidden = !hasLibrary;
  elements.cycleDensity.hidden = !hasLibrary;
  elements.openRandom.hidden = !hasLibrary;
  elements.createPerson.hidden = !hasLibrary || isDetail || isRecent;
  elements.favoritesOnly.classList.toggle("is-active", state.showFavoritesOnly);
  elements.duplicatesOnly.classList.toggle("is-active", state.showDuplicatesOnly);
  elements.showLibrary.classList.toggle("is-active", !isRecent);
  elements.showRecent.classList.toggle("is-active", isRecent);
  updateResumeControl();
  updateSearchControl();
  updateSortControl();
  updateRandomControl();
  updateDensityButton();
  updateDuplicateButton();
  applyAppSettings();

  elements.tabs.forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.view === state.activeMedia);
  });

  if (!hasLibrary) return;

  elements.rootPath.textContent = state.library.root;
  elements.peopleCount.textContent = state.library.people.length;
  elements.imageCount.textContent = state.library.totals.images;
  elements.videoCount.textContent = state.library.totals.videos;

  if (isRecent) {
    renderRecent();
    return;
  }

  if (isDetail) {
    elements.detailTitle.textContent = state.selectedPerson.name;
    updateFavoriteButton(elements.favoritePerson, isFavorite("people", state.selectedPerson.path));
    renderMedia();
    return;
  }

  renderPeople();
}

function renderPeople() {
  if (!state.library || state.selectedPerson) return;

  const people = sortPeople(filteredPeople()).filter((person) => {
    if (state.showFavoritesOnly && !isFavorite("people", person.path)) return false;
    if (state.showDuplicatesOnly && !personHasDuplicateMedia(person)) return false;
    return true;
  });
  const page = getPageSlice(people, state.pages.people);

  state.pages.people = page.currentPage;
  elements.peopleView.innerHTML = "";

  if (people.length === 0) {
    elements.peopleView.appendChild(emptyMessage("Aucun acteur trouve"));
    renderPagination(elements.peoplePagination, "people", 0);
    return;
  }

  for (const person of page.items) {
    const card = document.createElement("button");
    card.className = `person-card ${isFavorite("people", person.path) ? "is-favorite" : ""}`;
    card.type = "button";
    card.addEventListener("click", () => {
      state.selectedPerson = person;
      state.activeMedia = "images";
      clearSearchInput();
      state.pages.media = 1;
      render();
    });

    const cover = document.createElement("div");
    cover.className = "person-cover";
    if (person.cover?.url && isImage(person.cover)) {
      cover.style.backgroundImage = `url("${person.cover.thumbnailUrl || person.cover.url}")`;
    } else {
      cover.classList.add("is-video");
      cover.innerHTML = `<i data-lucide="video" aria-hidden="true"></i>`;
    }

    const body = document.createElement("div");
    body.className = "person-body";
    body.innerHTML = `
      <strong>${escapeHtml(person.name)}</strong>
      <span><i data-lucide="image" aria-hidden="true"></i>${person.images.length} images</span>
      <span><i data-lucide="video" aria-hidden="true"></i>${person.videos.length} videos</span>
    `;

    card.append(cover, body);
    elements.peopleView.appendChild(card);
  }

  renderIcons();
  renderPagination(elements.peoplePagination, "people", people.length);
}

function getPageSlice(items, requestedPage) {
  const pageSize = getPageSize();
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = clampNumber(requestedPage, 1, totalPages);
  const start = (currentPage - 1) * pageSize;

  return {
    currentPage,
    totalPages,
    items: items.slice(start, start + pageSize)
  };
}

function renderPagination(container, key, totalItems) {
  const pageSize = getPageSize();
  const totalPages = Math.ceil(totalItems / pageSize);

  container.innerHTML = "";
  container.hidden = totalPages <= 1;
  if (totalPages <= 1) return;

  state.pages[key] = clampNumber(state.pages[key], 1, totalPages);
  const currentPage = state.pages[key];
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  const previous = createPaginationButton("chevron-left", "Precedent", currentPage === 1, () => {
    state.pages[key] = Math.max(1, currentPage - 1);
    renderPaginatedView(key);
  });
  const next = createPaginationButton("chevron-right", "Suivant", currentPage === totalPages, () => {
    state.pages[key] = Math.min(totalPages, currentPage + 1);
    renderPaginatedView(key);
  });

  const status = document.createElement("span");
  status.className = "pagination-status";
  status.textContent = `${start}-${end} sur ${totalItems} - page ${currentPage}/${totalPages}`;

  container.append(previous, status, next);
  renderIcons();
}

function createPaginationButton(icon, label, disabled, onClick) {
  const button = document.createElement("button");
  button.className = "pagination-button";
  button.type = "button";
  button.disabled = disabled;
  button.innerHTML = `<i data-lucide="${icon}" aria-hidden="true"></i>${label}`;
  button.addEventListener("click", onClick);
  return button;
}

function renderPaginatedView(key) {
  if (key === "people") {
    renderPeople();
    return;
  }

  if (key === "recent") {
    renderRecent();
    return;
  }

  renderMedia();
}

function getPageSize() {
  return [10, 20, 50].includes(state.appSettings.pageSize)
    ? state.appSettings.pageSize
    : 20;
}

function resetPages() {
  state.pages.people = 1;
  state.pages.media = 1;
  state.pages.recent = 1;
}

function clampNumber(value, min, max) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function renderMedia() {
  const person = state.selectedPerson;
  if (!person) return;

  const mediaType = state.activeMedia === "videos" ? "videos" : "images";
  const files = getRenderableMediaFiles(person, mediaType, true)
    .filter(matchesDuplicateFilter)
    .filter(matchesActiveTagFilter)
    .filter(matchesMediaSearch);
  const page = getPageSlice(files, state.pages.media);

  state.pages.media = page.currentPage;
  elements.mediaView.innerHTML = "";

  if (files.length === 0) {
    const label = state.search
      ? "Aucun media ne correspond a la recherche"
      : (mediaType === "images" ? "Aucune image pour cet acteur" : "Aucune video pour cet acteur");
    elements.mediaView.appendChild(emptyMessage(label));
    renderPagination(elements.mediaPagination, "media", 0);
    return;
  }

  for (const file of page.items) {
    const item = document.createElement("button");
    item.className = `media-item ${mediaType === "videos" ? "video-item" : "image-item is-loading"} ${
      isFavorite("media", file.path) ? "is-favorite" : ""
    }`;
    item.type = "button";
    item.addEventListener("click", () => openViewer(files, files.indexOf(file), mediaType));

    const preview = document.createElement("div");
    preview.className = "media-preview";
    preview.insertAdjacentHTML("beforeend", renderTagBadges(file.path));

    if (mediaType === "images") {
      const image = document.createElement("img");
      image.loading = "lazy";
      image.src = file.thumbnailUrl || file.url;
      image.alt = file.name;
      image.addEventListener("load", () => setImageOrientation(item, image));
      preview.appendChild(image);
    } else {
      preview.append(createVideoPoster(file, preview), createVideoHoverPreview(file, preview), createPlayMark());
    }

    const label = document.createElement("div");
    label.className = "media-label";
    label.innerHTML = `
      <strong>${escapeHtml(file.name)}</strong>
      <span><i data-lucide="${mediaType === "videos" ? "video" : "image"}" aria-hidden="true"></i>${escapeHtml(file.extension.replace(".", "").toUpperCase())}</span>
    `;

    item.append(preview, label);
    elements.mediaView.appendChild(item);
  }

  renderIcons();
  renderPagination(elements.mediaPagination, "media", files.length);
}

function renderRecent() {
  elements.recentView.innerHTML = "";

  const references = getRecentReferences()
    .filter((reference) => matchesDuplicateFilter(reference.file))
    .filter((reference) => matchesActiveTagFilter(reference.file))
    .filter((reference) => matchesMediaSearch(reference.file));
  const page = getPageSlice(references, state.pages.recent);

  state.pages.recent = page.currentPage;
  if (references.length === 0) {
    elements.recentView.appendChild(emptyMessage(state.search ? "Aucun media recent ne correspond a la recherche" : "Aucun media recent"));
    renderPagination(elements.recentPagination, "recent", 0);
    return;
  }

  for (const reference of page.items) {
    const item = createMediaCard(reference.file, reference.mediaType, () => {
      const sameType = references.filter((entry) => entry.mediaType === reference.mediaType);
      const files = sameType.map((entry) => entry.file);
      openViewer(files, files.findIndex((file) => file.path === reference.file.path), reference.mediaType);
    });

    elements.recentView.appendChild(item);
  }

  renderIcons();
  renderPagination(elements.recentPagination, "recent", references.length);
}

function createMediaCard(file, mediaType, onOpen) {
  const item = document.createElement("button");
  item.className = `media-item ${mediaType === "videos" ? "video-item" : "image-item is-loading"} ${
    isFavorite("media", file.path) ? "is-favorite" : ""
  }`;
  item.type = "button";
  item.addEventListener("click", onOpen);

  const preview = document.createElement("div");
  preview.className = "media-preview";
  preview.insertAdjacentHTML("beforeend", renderTagBadges(file.path));

  if (mediaType === "images") {
    const image = document.createElement("img");
    image.loading = "lazy";
    image.src = file.thumbnailUrl || file.url;
    image.alt = file.name;
    image.addEventListener("load", () => setImageOrientation(item, image));
    preview.appendChild(image);
  } else {
    preview.append(createVideoPoster(file, preview), createVideoHoverPreview(file, preview), createPlayMark());
  }

  const label = document.createElement("div");
  label.className = "media-label";
  label.innerHTML = `
    <strong>${escapeHtml(file.name)}</strong>
    <span><i data-lucide="${mediaType === "videos" ? "video" : "image"}" aria-hidden="true"></i>${escapeHtml(file.personName || "")}</span>
  `;

  item.append(preview, label);
  return item;
}

function filteredPeople() {
  if (!state.search) return state.library.people;
  return state.library.people.filter((person) => person.name.toLowerCase().includes(state.search));
}

function clearSearchInput() {
  state.search = "";
  elements.searchInput.value = "";
}

function matchesMediaSearch(file) {
  if (!state.search) return true;
  const haystack = [
    file.name,
    file.extension,
    file.personName
  ].filter(Boolean).join(" ").toLowerCase();
  return haystack.includes(state.search);
}

function updateSearchControl() {
  if (state.appView === "recent") {
    elements.searchInput.placeholder = "Rechercher dans les medias recents";
    return;
  }

  if (state.selectedPerson) {
    elements.searchInput.placeholder = `Rechercher dans ${state.selectedPerson.name}`;
    return;
  }

  elements.searchInput.placeholder = "Rechercher un acteur ou une actrice";
}

function updateSortControl() {
  const nextOptions = state.selectedPerson
    ? [
        ["name", "Nom"],
        ["newest", "Plus recent"],
        ["oldest", "Plus ancien"],
        ["largest", "Plus lourd"],
        ["smallest", "Plus leger"]
      ]
    : [
        ["name", "Nom"],
        ["images", "Plus d'images"],
        ["videos", "Plus de videos"],
        ["total", "Plus de medias"]
      ];
  const currentValue = state.selectedPerson ? state.mediaSort : state.peopleSort;

  elements.sortSelect.innerHTML = "";

  for (const [value, label] of nextOptions) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === currentValue;
    elements.sortSelect.appendChild(option);
  }
}

function updateRandomControl() {
  if (!state.library) {
    elements.openRandom.disabled = true;
    return;
  }

  const hasMedia = getRandomMediaPool().length > 0;
  elements.openRandom.disabled = !hasMedia;
  elements.openRandom.title = hasMedia
    ? "Ouvrir un media au hasard"
    : "Aucun media disponible avec les filtres actuels";
}

function openPersonDialog() {
  elements.personName.value = "";
  elements.personDialog.showModal();
  elements.personName.focus();
  renderIcons();
}

function closePersonDialog() {
  elements.personDialog.close();
}

async function confirmCreatePerson(event) {
  event.preventDefault();

  elements.confirmPerson.disabled = true;
  elements.confirmPerson.innerHTML = `<i data-lucide="loader" aria-hidden="true"></i>Creation...`;
  renderIcons();

  try {
    const result = await window.gallerie.createPerson({
      name: elements.personName.value
    });

    closePersonDialog();
    state.library = result.library;
    state.selectedPerson = state.library.people.find((person) => person.path === result.personPath) || null;
    state.activeMedia = "images";
    state.appView = "library";
    resetPages();
    render();
  } catch (error) {
    showImportError(error);
    if (elements.viewerDialog.open && state.currentFile) renderViewerFile();
  } finally {
    elements.confirmPerson.disabled = false;
    elements.confirmPerson.innerHTML = `<i data-lucide="folder-plus" aria-hidden="true"></i>Creer`;
    renderIcons();
  }
}

async function openDownloadDialog() {
  if (!state.selectedPerson) return;

  elements.downloadUrlInput.value = "";
  elements.downloadFileName.value = "";
  elements.downloadMediaType.value = state.activeMedia === "images" ? "images" : "videos";
  await updateSuggestedDownloadName();
  updateDownloadHint();
  resetDownloadProgress();
  updateDownloadToolPathLabel();
  elements.cookiesMode.value = state.appSettings.cookiesMode;
  updateCookiesPathLabel();
  elements.downloadDialog.showModal();
  elements.downloadUrlInput.focus();
  renderIcons();
}

function closeDownloadDialog() {
  if (isDownloadBusy()) {
    cancelActiveDownload();
    return;
  }
  elements.downloadDialog.close();
}

function scheduleAutoRefresh() {
  if (!state.library || !state.library.root) return;
  clearTimeout(state.libraryRefreshTimer);
  state.libraryRefreshTimer = setTimeout(() => {
    if (isDownloadBusy() || isSelectionDownloadBusy() || state.isRefreshingLibrary) return;
    refreshLibrary({ silent: true }).catch(() => {});
  }, 1200);
}

async function refreshLibrary(options = {}) {
  if (!state.library || !state.library.root) return;

  const root = state.library.root;
  const selectedPersonPath = state.selectedPerson ? state.selectedPerson.path : "";
  const currentAppView = state.appView;

  state.isRefreshingLibrary = true;
  if (!options.silent) setRefreshLoading(true);
  try {
    const library = await window.gallerie.scanPath(root);
    state.library = library;
    resetDuplicateState();
    state.selectedPerson = selectedPersonPath
      ? library.people.find((person) => person.path === selectedPersonPath) || null
      : null;

    if (selectedPersonPath && !state.selectedPerson) {
      state.appView = "library";
      state.activeMedia = "images";
      resetPages();
    } else {
      state.appView = currentAppView;
    }

    render();
  } catch (error) {
    if (!options.silent) showImportError(error);
  } finally {
    state.isRefreshingLibrary = false;
    if (!options.silent) setRefreshLoading(false);
  }
}

async function chooseYtDlpExecutable() {
  const ytDlpPath = await window.gallerie.chooseYtDlp();
  if (!ytDlpPath) return;

  state.appSettings.ytDlpPath = ytDlpPath;
  updateDownloadToolPathLabel();
  saveAppSettings().catch(() => {});
}

async function chooseGalleryDlExecutable() {
  const galleryDlPath = await window.gallerie.chooseGalleryDl();
  if (!galleryDlPath) return;

  state.appSettings.galleryDlPath = galleryDlPath;
  updateDownloadToolPathLabel();
  saveAppSettings().catch(() => {});
}

async function chooseCookiesFile() {
  const cookiesPath = await window.gallerie.chooseCookies();
  if (!cookiesPath) return;

  state.appSettings.cookiesPath = cookiesPath;
  state.appSettings.cookiesMode = "file";
  elements.cookiesMode.value = "file";
  updateCookiesPathLabel();
  saveAppSettings().catch(() => {});
}

async function confirmDownloadUrl(event) {
  event.preventDefault();
  if (!state.selectedPerson) return;

  setDownloadBusy(true);
  setDownloadProgress({ percent: 0, text: "Preparation..." });
  const unsubscribe = window.gallerie.onDownloadProgress(setDownloadProgress);
  renderIcons();

  try {
    const mediaType = elements.downloadMediaType.value;
    if (mediaType === "images") {
      const result = await window.gallerie.previewGalleryImages({
        url: elements.downloadUrlInput.value,
        galleryDlPath: state.appSettings.galleryDlPath,
        cookiesPath: state.appSettings.cookiesPath,
        cookiesMode: state.appSettings.cookiesMode
      });

      openSelectionDialog(result.items, "images");
      return;
    }

    const result = await window.gallerie.previewVideos({
      url: elements.downloadUrlInput.value,
      ytDlpPath: state.appSettings.ytDlpPath,
      cookiesPath: state.appSettings.cookiesPath,
      cookiesMode: state.appSettings.cookiesMode
    });

    openSelectionDialog(result.items, "videos");
  } catch (error) {
    if (isCancelError(error)) {
      setDownloadProgress({ percent: 0, text: "Operation annulee" });
    } else {
      showImportError(error);
    }
  } finally {
    unsubscribe();
    setDownloadBusy(false);
    renderIcons();
  }
}

function updateDownloadToolPathLabel() {
  const isImageMode = elements.downloadMediaType.value === "images";
  elements.chooseYtDlp.hidden = isImageMode;
  elements.chooseGalleryDl.hidden = !isImageMode;
  elements.downloadToolPathLabel.textContent = isImageMode
    ? state.appSettings.galleryDlPath || "gallery-dl depuis le PATH"
    : state.appSettings.ytDlpPath || "yt-dlp depuis le PATH";
}

function updateCookiesPathLabel() {
  const mode = state.appSettings.cookiesMode;
  elements.chooseCookies.hidden = mode !== "file";
  if (mode === "firefox") {
    elements.cookiesPathLabel.textContent = "Firefox connecte";
    return;
  }
  elements.cookiesPathLabel.textContent = mode === "file"
    ? state.appSettings.cookiesPath || "Aucun fichier cookies"
    : "Aucun cookie utilise";
}

function updateDownloadHint() {
  if (!state.selectedPerson) return;
  elements.downloadHint.textContent = `Destination: ${state.selectedPerson.name} / ${elements.downloadMediaType.value}`;
}

async function updateSuggestedDownloadName() {
  if (!state.selectedPerson) return;
  const name = await window.gallerie.getNextMediaName({
    personPath: state.selectedPerson.path,
    mediaType: elements.downloadMediaType.value
  });
  elements.downloadFileName.value = name;
}

function getDownloadTypeLabel() {
  return elements.downloadMediaType.value === "images" ? "image" : "video";
}

function openSelectionDialog(items, mediaType) {
  const typeLabel = mediaType === "images" ? "image" : "video";
  const pluralLabel = mediaType === "images" ? "images" : "videos";
  state.pendingSelection = {
    items,
    mediaType,
    url: elements.downloadUrlInput.value,
    fileName: elements.downloadFileName.value,
    personPath: state.selectedPerson.path
  };

  elements.selectionTitle.textContent = `Choisir les ${pluralLabel}`;
  elements.selectionHint.textContent = `${items.length} ${typeLabel}(s) detectee(s). Coche celles que tu veux importer.`;
  elements.selectionGrid.innerHTML = "";

  for (const item of items) {
    const label = document.createElement("label");
    label.className = `selection-item${mediaType === "videos" ? " is-video" : ""}`;
    const thumbnail = mediaType === "videos" ? item.thumbnail : item.url;
    const meta = mediaType === "videos" && item.duration ? `<small>${escapeHtml(item.duration)}</small>` : "";
    const preview = thumbnail
      ? `<img src="${escapeHtml(thumbnail)}" alt="${escapeHtml(item.name)}" loading="lazy" />`
      : `<div class="selection-placeholder"><i data-lucide="play" aria-hidden="true"></i></div>`;
    label.innerHTML = `
      <input type="checkbox" value="${escapeHtml(item.id)}" checked />
      ${preview}
      <span>${escapeHtml(item.name)}</span>
      ${meta}
    `;
    elements.selectionGrid.appendChild(label);
  }

  elements.selectionDialog.showModal();
  renderIcons();
}

function closeSelectionDialog() {
  if (isSelectionDownloadBusy()) {
    cancelActiveDownload();
    return;
  }
  state.pendingSelection = null;
  elements.selectionDialog.close();
}

function setSelectionChecks(isChecked) {
  elements.selectionGrid.querySelectorAll("input[type='checkbox']").forEach((input) => {
    input.checked = isChecked;
  });
}

async function confirmGallerySelection(event) {
  event.preventDefault();
  if (!state.pendingSelection) return;

  const checkedIds = new Set([...elements.selectionGrid.querySelectorAll("input[type='checkbox']:checked")].map((input) => input.value));
  const selectedItems = state.pendingSelection.items.filter((item) => checkedIds.has(item.id));
  if (selectedItems.length === 0) {
    showToast("Selectionne au moins un media.", "info");
    return;
  }

  elements.confirmSelection.disabled = true;
  elements.confirmSelection.innerHTML = `<i data-lucide="loader" aria-hidden="true"></i>Telechargement...`;
  setSelectionDownloadBusy(true);
  setDownloadProgress({ percent: 0, text: "Telechargement de la selection..." });
  const unsubscribe = window.gallerie.onDownloadProgress(setDownloadProgress);
  renderIcons();

  try {
    const personPath = state.pendingSelection.personPath;
    const result = state.pendingSelection.mediaType === "videos"
      ? await window.gallerie.downloadSelectedVideos({
        items: selectedItems,
        fileName: state.pendingSelection.fileName,
        personPath,
        ytDlpPath: state.appSettings.ytDlpPath,
        cookiesPath: state.appSettings.cookiesPath,
        cookiesMode: state.appSettings.cookiesMode
      })
      : await window.gallerie.downloadSelectedImages({
        urls: selectedItems.map((item) => item.url),
        fileName: state.pendingSelection.fileName,
        personPath
      });

    closeSelectionDialog();
    closeDownloadDialog();
    applyImportedLibrary(result.library, personPath, result.mediaType);
  } catch (error) {
    if (isCancelError(error)) {
      setDownloadProgress({ percent: 0, text: "Operation annulee" });
    } else {
      showImportError(error);
    }
  } finally {
    unsubscribe();
    elements.confirmSelection.disabled = false;
    setSelectionDownloadBusy(false);
    elements.confirmSelection.innerHTML = `<i data-lucide="download" aria-hidden="true"></i>Telecharger la selection`;
    renderIcons();
  }
}

function setDownloadBusy(isBusy) {
  elements.confirmDownload.disabled = isBusy;
  elements.chooseYtDlp.disabled = isBusy;
  elements.chooseGalleryDl.disabled = isBusy;
  elements.chooseCookies.disabled = isBusy;
  elements.downloadMediaType.disabled = isBusy;
  elements.downloadUrlInput.disabled = isBusy;
  elements.downloadFileName.disabled = isBusy;
  elements.cookiesMode.disabled = isBusy;
  elements.cancelActiveDownload.hidden = !isBusy;
  elements.cancelActiveDownload.disabled = false;
  elements.confirmDownload.innerHTML = isBusy
    ? `<i data-lucide="loader" aria-hidden="true"></i>Recherche...`
    : `<i data-lucide="download" aria-hidden="true"></i>Telecharger`;
}

function isDownloadBusy() {
  return !elements.cancelActiveDownload.hidden && !elements.cancelActiveDownload.disabled;
}

function setSelectionDownloadBusy(isBusy) {
  elements.confirmSelection.disabled = isBusy;
  elements.selectAllGalleryItems.disabled = isBusy;
  elements.clearGallerySelection.disabled = isBusy;
  elements.cancelSelectionDownload.hidden = !isBusy;
  elements.cancelSelectionDownload.disabled = false;
}

function isSelectionDownloadBusy() {
  return !elements.cancelSelectionDownload.hidden && !elements.cancelSelectionDownload.disabled;
}

async function cancelActiveDownload() {
  elements.cancelActiveDownload.disabled = true;
  elements.cancelSelectionDownload.disabled = true;
  setDownloadProgress({ percent: null, text: "Annulation en cours..." });
  try {
    await window.gallerie.cancelDownload();
  } catch (error) {
    showImportError(error);
  }
}

function isCancelError(error) {
  return String(error && error.message ? error.message : error).toLowerCase().includes("annulee");
}

function resetDownloadProgress() {
  elements.downloadProgress.hidden = true;
  elements.downloadProgressBar.style.width = "0%";
  elements.downloadProgressText.textContent = "Pret";
  elements.downloadLogWrap.hidden = true;
  elements.downloadLog.textContent = "";
}

function setDownloadProgress(progress) {
  elements.downloadProgress.hidden = false;
  if (typeof progress.percent === "number") {
    elements.downloadProgressBar.style.width = `${Math.max(0, Math.min(100, progress.percent))}%`;
  }
  elements.downloadProgressText.textContent = progress.text || "Telechargement...";
  if (progress.log) {
    elements.downloadLogWrap.hidden = false;
    elements.downloadLog.textContent += progress.log;
    elements.downloadLog.scrollTop = elements.downloadLog.scrollHeight;
  }
}

async function startImportMedia() {
  if (!state.selectedPerson) return;

  try {
    const source = await window.gallerie.chooseImportSource();
    if (!source) return;

    state.pendingImport = source;
    const suggestedName = await window.gallerie.getNextMediaName({
      personPath: state.selectedPerson.path,
      mediaType: source.mediaType
    });
    elements.importType.textContent = source.mediaType === "videos" ? "Video" : "Image";
    elements.importSourceName.textContent = `${source.name}${source.extension}`;
    elements.importFileName.value = suggestedName;
    elements.importHint.textContent = `Destination: ${state.selectedPerson.name} / ${source.mediaType}`;
    elements.importDialog.showModal();
    elements.importFileName.focus();
    elements.importFileName.select();
    renderIcons();
  } catch (error) {
    showImportError(error);
  }
}

async function confirmImportMedia(event) {
  event.preventDefault();
  if (!state.selectedPerson || !state.pendingImport) return;

  elements.confirmImport.disabled = true;
  elements.confirmImport.innerHTML = `<i data-lucide="loader" aria-hidden="true"></i>Import...`;
  renderIcons();

  try {
    const result = await window.gallerie.importMedia({
      sourcePath: state.pendingImport.path,
      personPath: state.selectedPerson.path,
      mediaType: state.pendingImport.mediaType,
      fileName: elements.importFileName.value
    });

    closeImportDialog();
    applyImportedLibrary(result.library, state.selectedPerson.path, result.mediaType);
  } catch (error) {
    showImportError(error);
    if (elements.viewerDialog.open && state.currentFile) renderViewerFile();
  } finally {
    elements.confirmImport.disabled = false;
    elements.confirmImport.innerHTML = `<i data-lucide="copy-plus" aria-hidden="true"></i>Importer`;
    renderIcons();
  }
}

function closeImportDialog() {
  state.pendingImport = null;
  elements.importDialog.close();
}

function toggleViewerActionMenu() {
  const shouldOpen = elements.viewerActionPanel.hidden;
  elements.viewerActionPanel.hidden = !shouldOpen;
  elements.toggleActionMenu.setAttribute("aria-expanded", String(shouldOpen));
  elements.toggleActionMenu.classList.toggle("is-active", shouldOpen);
}

function closeViewerActionMenu() {
  elements.viewerActionPanel.hidden = true;
  elements.toggleActionMenu.setAttribute("aria-expanded", "false");
  elements.toggleActionMenu.classList.remove("is-active");
}

async function deleteCurrentMedia() {
  if (!state.currentFile) return;

  closeViewerActionMenu();
  const file = state.currentFile;
  const confirmed = window.confirm(`Supprimer "${file.name}" de la galerie ?\n\nLe fichier sera deplace vers la corbeille Windows.`);
  if (!confirmed) return;

  elements.deleteMedia.disabled = true;
  elements.deleteMedia.innerHTML = `<i data-lucide="loader" aria-hidden="true"></i>Suppression...`;
  renderIcons();

  try {
    await releaseCurrentViewerMedia();
    const result = await window.gallerie.deleteMedia({ filePath: file.path });
    cleanupDeletedMedia(file.path);
    applyDeletedLibrary(result.library, file);
    showToast("Media deplace vers la corbeille.", "success");
  } catch (error) {
    showImportError(error);
  } finally {
    elements.deleteMedia.disabled = false;
    elements.deleteMedia.innerHTML = `<i data-lucide="trash-2" aria-hidden="true"></i>Supprimer`;
    renderIcons();
  }
}

async function rotateCurrentMedia(direction) {
  if (!state.currentFile || !state.currentMediaType) return;

  closeViewerActionMenu();
  const file = state.currentFile;

  setRotateBusy(true, direction);

  try {
    await releaseCurrentViewerMedia();
    const result = await window.gallerie.rotateMedia({
      filePath: file.path,
      mediaType: state.currentMediaType,
      direction
    });
    applyEditedLibrary(result.library, file.path, state.currentMediaType);
    showToast("Rotation appliquee.", "success");
  } catch (error) {
    showImportError(error);
    if (elements.viewerDialog.open && state.currentFile) renderViewerFile();
  } finally {
    setRotateBusy(false, direction);
  }
}

async function openLogFile() {
  closeViewerActionMenu();

  try {
    const logPath = await window.gallerie.openLogFile();
    showToast(`Log ouvert: ${logPath}`, "info");
  } catch (error) {
    showImportError(error);
  }
}

async function releaseCurrentViewerMedia() {
  if (document.fullscreenElement) {
    await document.exitFullscreen().catch(() => {});
  }

  elements.viewerBody.querySelectorAll("video").forEach((video) => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  });
  elements.viewerBody.querySelectorAll("img").forEach((image) => {
    image.removeAttribute("src");
  });
  elements.viewerBody.innerHTML = "";
  resetFullscreenZoom();
  await wait(500);
}

function setRotateBusy(isBusy, direction) {
  const activeButton = direction === "left" ? elements.rotateMediaLeft : elements.rotateMediaRight;
  elements.rotateMediaLeft.disabled = isBusy;
  elements.rotateMediaRight.disabled = isBusy;
  elements.deleteMedia.disabled = isBusy;
  elements.showInFolder.disabled = isBusy;
  activeButton.innerHTML = isBusy
    ? `<i data-lucide="loader" aria-hidden="true"></i>Rotation...`
    : `<i data-lucide="${direction === "left" ? "rotate-ccw" : "rotate-cw"}" aria-hidden="true"></i>${direction === "left" ? "Pivoter a gauche" : "Pivoter a droite"}`;

  if (!isBusy) {
    elements.rotateMediaLeft.innerHTML = `<i data-lucide="rotate-ccw" aria-hidden="true"></i>Pivoter a gauche`;
    elements.rotateMediaRight.innerHTML = `<i data-lucide="rotate-cw" aria-hidden="true"></i>Pivoter a droite`;
  }

  renderIcons();
}

function cleanupDeletedMedia(filePath) {
  state.favorites.media = state.favorites.media.filter((item) => item !== filePath);
  delete state.mediaTags[filePath];
  state.recent = state.recent.filter((item) => item.filePath !== filePath);

  if (state.lastViewed?.filePath === filePath) {
    state.lastViewed = null;
  }

  window.gallerie.updateSettings({
    favorites: state.favorites,
    mediaTags: state.mediaTags,
    recent: state.recent,
    lastViewed: state.lastViewed
  }).catch(() => {});
}

function applyDeletedLibrary(library, deletedFile) {
  state.library = library;
  resetDuplicateState();
  state.selectedPerson = library.people.find((person) => person.path === (deletedFile.personPath || state.selectedPerson?.path)) || null;

  if (!state.selectedPerson) {
    closeViewer();
    render();
    return;
  }

  const files = getRenderableMediaFiles(state.selectedPerson, state.currentMediaType, true).filter(matchesActiveTagFilter);

  if (files.length === 0) {
    closeViewer();
    render();
    return;
  }

  state.viewerFiles = files;
  state.viewerIndex = Math.min(state.viewerIndex, files.length - 1);
  render();
  renderViewerFile();
}

function applyImportedLibrary(library, personPath, mediaType) {
  state.library = library;
  resetDuplicateState();
  state.selectedPerson = library.people.find((person) => person.path === personPath) || null;
  state.activeMedia = mediaType === "videos" ? "videos" : "images";
  state.appView = "library";
  state.pages.media = 1;
  render();
}

function applyEditedLibrary(library, filePath, mediaType) {
  state.library = library;
  resetDuplicateState();
  const personPath = state.currentFile?.personPath || state.selectedPerson?.path || "";
  state.selectedPerson = library.people.find((person) => person.path === personPath) || null;

  if (!state.selectedPerson) {
    closeViewer();
    render();
    return;
  }

  state.activeMedia = mediaType === "videos" ? "videos" : "images";
  const files = getRenderableMediaFiles(state.selectedPerson, state.activeMedia, true).filter(matchesActiveTagFilter);
  const nextIndex = files.findIndex((file) => file.path === filePath);

  state.viewerFiles = files;
  state.viewerIndex = nextIndex >= 0 ? nextIndex : Math.min(state.viewerIndex, files.length - 1);
  render();
  renderViewerFile();
}

function showImportError(error) {
  const message = error?.message || "Import impossible";
  showToast(message, "error");
}

function showToast(message, type = "info") {
  if (!elements.toastStack) return;

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  const icon = type === "error" ? "triangle-alert" : type === "success" ? "check-circle-2" : "info";
  toast.innerHTML = `
    <i data-lucide="${icon}" aria-hidden="true"></i>
    <span>${escapeHtml(message)}</span>
  `;

  elements.toastStack.appendChild(toast);
  renderIcons();

  setTimeout(() => {
    toast.classList.add("is-hiding");
    setTimeout(() => toast.remove(), 180);
  }, 3600);
}

async function toggleDuplicatesOnly() {
  if (!state.library || state.isFindingDuplicates) return;

  if (!state.duplicatesLoaded) {
    await findDuplicates();
  }

  state.showDuplicatesOnly = !state.showDuplicatesOnly;
  resetPages();
  render();

  if (state.showDuplicatesOnly && state.duplicatePaths.size === 0) {
    showToast("Aucun doublon strictement identique trouve.", "info");
  }
}

async function findDuplicates() {
  state.isFindingDuplicates = true;
  updateDuplicateButton();

  try {
    const result = await window.gallerie.findDuplicates();
    state.duplicateGroups = Array.isArray(result.groups) ? result.groups : [];
    state.duplicatePaths = new Set(Array.isArray(result.paths) ? result.paths : []);
    state.duplicatesLoaded = true;
    const count = state.duplicatePaths.size;
    showToast(count > 0 ? `${count} fichiers doublons detectes.` : "Aucun doublon strictement identique trouve.", count > 0 ? "success" : "info");
  } catch (error) {
    showImportError(error);
  } finally {
    state.isFindingDuplicates = false;
    updateDuplicateButton();
  }
}

function matchesDuplicateFilter(file) {
  return !state.showDuplicatesOnly || state.duplicatePaths.has(file.path);
}

function personHasDuplicateMedia(person) {
  return [...person.images, ...person.videos].some((file) => state.duplicatePaths.has(file.path));
}

function resetDuplicateState() {
  state.showDuplicatesOnly = false;
  state.duplicatePaths = new Set();
  state.duplicateGroups = [];
  state.duplicatesLoaded = false;
  state.isFindingDuplicates = false;
}

function updateDuplicateButton() {
  if (!elements.duplicatesOnly) return;

  elements.duplicatesOnly.disabled = state.isFindingDuplicates;
  if (state.isFindingDuplicates) {
    elements.duplicatesOnly.innerHTML = `<i data-lucide="loader" aria-hidden="true"></i>Analyse...`;
  } else {
    const count = state.duplicatePaths.size;
    elements.duplicatesOnly.innerHTML = `<i data-lucide="copy" aria-hidden="true"></i>${count > 0 ? `Doublons (${count})` : "Doublons"}`;
  }
  renderIcons();
}

function cycleThumbnailDensity() {
  const values = ["small", "medium", "large"];
  const currentIndex = Math.max(0, values.indexOf(state.appSettings.thumbnailSize));
  state.appSettings.thumbnailSize = values[(currentIndex + 1) % values.length];
  applyAppSettings();
  updateDensityButton();
  saveAppSettings().catch(() => {});
}

function updateDensityButton() {
  if (!elements.cycleDensity) return;

  const labels = {
    small: ["rows-2", "Vue compacte"],
    medium: ["rows-3", "Vue moyenne"],
    large: ["panel-top", "Vue large"]
  };
  const [icon, label] = labels[state.appSettings.thumbnailSize] || labels.medium;
  elements.cycleDensity.innerHTML = `<i data-lucide="${icon}" aria-hidden="true"></i>${label}`;
  renderIcons();
}

function sortPeople(people) {
  return [...people].sort((a, b) => {
    if (state.peopleSort === "images") return b.images.length - a.images.length || compareName(a.name, b.name);
    if (state.peopleSort === "videos") return b.videos.length - a.videos.length || compareName(a.name, b.name);
    if (state.peopleSort === "total") {
      return b.images.length + b.videos.length - (a.images.length + a.videos.length) || compareName(a.name, b.name);
    }

    return compareName(a.name, b.name);
  });
}

function sortMediaFiles(files) {
  return [...files].sort((a, b) => {
    if (state.mediaSort === "newest") return (b.modifiedAt || 0) - (a.modifiedAt || 0) || compareName(a.name, b.name);
    if (state.mediaSort === "oldest") return (a.modifiedAt || 0) - (b.modifiedAt || 0) || compareName(a.name, b.name);
    if (state.mediaSort === "largest") return (b.size || 0) - (a.size || 0) || compareName(a.name, b.name);
    if (state.mediaSort === "smallest") return (a.size || 0) - (b.size || 0) || compareName(a.name, b.name);

    return compareName(a.name, b.name);
  });
}

function getRenderableMediaFiles(person, mediaType, applyFavoriteFilter) {
  return sortMediaFiles(person[mediaType].map((file) => ({
    ...file,
    personName: person.name,
    personPath: person.path
  }))).filter((file) => {
    return !applyFavoriteFilter || !state.showFavoritesOnly || isFavorite("media", file.path);
  });
}

function openRandomMedia() {
  const pool = getRandomMediaPool();
  if (pool.length === 0) return;

  const mediaType = Math.random() < 0.5 ? "images" : "videos";
  const preferred = pool.filter((entry) => entry.mediaType === mediaType);
  const candidates = preferred.length > 0 ? preferred : pool;
  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  const files = pool
    .filter((entry) => entry.mediaType === picked.mediaType)
    .map((entry) => entry.file);
  const index = files.findIndex((file) => file.path === picked.file.path);

  openViewer(files, index, picked.mediaType);
}

function getRandomMediaPool() {
  if (!state.library) return [];

  if (state.appView === "recent") {
    return getRecentReferences()
      .filter((reference) => matchesActiveTagFilter(reference.file))
      .map((reference) => ({
        mediaType: reference.mediaType,
        file: reference.file
      }));
  }

  const people = state.selectedPerson ? [state.selectedPerson] : state.library.people;
  const mediaTypes = state.selectedPerson ? [state.activeMedia === "videos" ? "videos" : "images"] : ["images", "videos"];
  const pool = [];

  for (const person of people) {
    for (const mediaType of mediaTypes) {
      const files = getRenderableMediaFiles(person, mediaType, true).filter(matchesActiveTagFilter);
      for (const file of files) {
        if (!matchesDuplicateFilter(file)) continue;
        pool.push({ mediaType, file });
      }
    }
  }

  return pool;
}

function compareName(a, b) {
  return a.localeCompare(b, "fr", { numeric: true, sensitivity: "base" });
}

function openViewer(files, index, mediaType) {
  state.viewerFiles = files;
  state.viewerIndex = index;
  state.currentMediaType = mediaType;
  if (!elements.viewerDialog.open) {
    elements.viewerDialog.showModal();
  }
  moveToastStackToViewer();
  renderViewerFile();
}

function moveToastStackToViewer() {
  if (!state.toastHome) {
    state.toastHome = elements.toastStack.parentElement;
  }

  if (elements.toastStack.parentElement !== elements.viewerDialog) {
    elements.viewerDialog.appendChild(elements.toastStack);
  }
}

function restoreToastStack() {
  if (state.toastHome && elements.toastStack.parentElement !== state.toastHome) {
    state.toastHome.appendChild(elements.toastStack);
  }
}

function renderViewerFile() {
  const file = state.viewerFiles[state.viewerIndex];
  const mediaType = state.currentMediaType;
  if (!file || !mediaType) return;

  closeViewerActionMenu();
  if (mediaType !== "images") {
    stopSlideshow();
  }

  state.currentFile = file;
  rememberLastViewed(file, mediaType);
  elements.viewerBody.innerHTML = "";
  elements.viewerBody.scrollTop = 0;
  resetFullscreenZoom();
  elements.viewerTitle.textContent = file.personName || "";
  elements.viewerSubtitle.textContent = file.name;
  elements.viewerMeta.textContent = formatFileMeta(file);
  updateFavoriteButton(elements.favoriteMedia, isFavorite("media", file.path));
  updateViewerTags();
  updateViewerNavigation();
  updateSlideshowButton();

  if (mediaType === "images") {
    const image = document.createElement("img");
    image.className = "viewer-image";
    image.src = file.url;
    image.alt = file.name;
    image.title = "Double-clic pour passer en plein ecran";
    image.addEventListener("load", () => {
      fitViewerImage(image, elements.viewerBody);
      elements.viewerMeta.textContent = `${formatFileMeta(file)} - ${image.naturalWidth} x ${image.naturalHeight}`;
    });
    image.addEventListener("dblclick", () => toggleFullscreen(image));
    elements.viewerBody.appendChild(image);
  } else {
    const videoFrame = document.createElement("div");
    videoFrame.className = "viewer-video-frame is-loading";

    const video = document.createElement("video");
    video.className = "viewer-video";
    video.src = file.url;
    video.controls = true;
    video.autoplay = state.appSettings.autoplayVideos;
    video.playsInline = true;
    video.preload = "metadata";
    video.addEventListener("loadedmetadata", () => {
      setVideoOrientation(videoFrame, video);
      elements.viewerMeta.textContent = `${formatFileMeta(file)} - ${formatDuration(video.duration)}`;
    });
    video.addEventListener("dblclick", (event) => {
      event.preventDefault();
      toggleViewerFullscreen();
    });

    videoFrame.appendChild(video);
    elements.viewerBody.appendChild(videoFrame);
  }
}

function closeViewer() {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
  resetFullscreenZoom();
  elements.viewerDialog.close();
}

function navigateViewer(direction) {
  if (state.viewerFiles.length === 0) return;

  const nextIndex = state.viewerIndex + direction;
  if (nextIndex < 0 || nextIndex >= state.viewerFiles.length) {
    if (state.isSlideshowActive && direction > 0 && state.currentMediaType === "images") {
      state.viewerIndex = 0;
      renderViewerFile();
      return;
    }

    stopSlideshow();
    return;
  }

  const shouldKeepFullscreen = Boolean(document.fullscreenElement);

  state.viewerIndex = nextIndex;
  renderViewerFile();

  if (shouldKeepFullscreen && document.fullscreenElement !== elements.viewerBody) {
    elements.viewerBody.requestFullscreen().catch(() => {});
  }

  if (shouldKeepFullscreen) {
    setTimeout(() => {
      if (elements.viewerDialog.open && !document.fullscreenElement) {
        elements.viewerBody.requestFullscreen().catch(() => {});
      }
    }, 80);
  }
}

function updateViewerNavigation() {
  const hasPrevious = state.viewerIndex > 0;
  const hasNext = state.viewerIndex < state.viewerFiles.length - 1;

  elements.previousMedia.disabled = !hasPrevious;
  elements.nextMedia.disabled = !hasNext;
  elements.viewerCounter.textContent = `${state.viewerIndex + 1} / ${state.viewerFiles.length}`;
}

function toggleSlideshow() {
  if (state.isSlideshowActive) {
    stopSlideshow();
    return;
  }

  startSlideshow();
}

function startSlideshow() {
  if (state.currentMediaType !== "images" || state.viewerFiles.length < 2) return;

  state.isSlideshowActive = true;
  restartSlideshow();
  updateSlideshowButton();
}

function stopSlideshow() {
  state.isSlideshowActive = false;
  if (state.slideshowTimer) {
    clearInterval(state.slideshowTimer);
    state.slideshowTimer = null;
  }
  updateSlideshowButton();
}

function restartSlideshow() {
  if (!state.isSlideshowActive) return;

  if (state.slideshowTimer) {
    clearInterval(state.slideshowTimer);
  }

  state.slideshowTimer = setInterval(() => {
    navigateViewer(1);
  }, state.appSettings.slideshowDelay);
}

function updateSlideshowButton() {
  const canSlideshow = state.currentMediaType === "images" && state.viewerFiles.length > 1;
  elements.toggleSlideshow.hidden = !canSlideshow;
  elements.toggleSlideshow.classList.toggle("is-active", state.isSlideshowActive);
  elements.toggleSlideshow.innerHTML = state.isSlideshowActive
    ? `<i data-lucide="pause" aria-hidden="true"></i>Pause`
    : `<i data-lucide="presentation" aria-hidden="true"></i>Diaporama`;
  renderIcons();
}

function isFavorite(type, id) {
  return state.favorites[type].includes(id);
}

async function toggleFavorite(type, id) {
  const values = new Set(state.favorites[type]);

  if (values.has(id)) {
    values.delete(id);
  } else {
    values.add(id);
  }

  state.favorites[type] = [...values];
  await saveFavorites();
  renderFavoriteState();
}

async function saveFavorites() {
  await window.gallerie.updateSettings({
    favorites: state.favorites
  });
}

function getMediaTags(filePath) {
  return Array.isArray(state.mediaTags[filePath]) ? state.mediaTags[filePath] : [];
}

function hasMediaTag(filePath, tag) {
  return getMediaTags(filePath).includes(tag);
}

function toggleMediaTag(filePath, tag) {
  const tags = new Set(getMediaTags(filePath));

  if (tags.has(tag)) {
    tags.delete(tag);
  } else {
    tags.add(tag);
  }

  if (tags.size === 0) {
    delete state.mediaTags[filePath];
  } else {
    state.mediaTags[filePath] = [...tags];
  }

  updateViewerTags();
  renderMedia();
  if (state.appView === "recent") renderRecent();
  window.gallerie.updateSettings({ mediaTags: state.mediaTags }).catch(() => {});
}

function updateViewerTags() {
  if (!state.currentFile) return;

  const tags = getMediaTags(state.currentFile.path);
  elements.viewerTags.textContent = tags.length > 0
    ? `Tags: ${tags.map(getTagLabel).join(", ")}`
    : "";

  elements.tagActions.forEach((button) => {
    const isActive = hasMediaTag(state.currentFile.path, button.dataset.tag);
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function matchesActiveTagFilter(file) {
  return !state.tagFilter || hasMediaTag(file.path, state.tagFilter);
}

function renderTagBadges(filePath) {
  const tags = getMediaTags(filePath);
  if (tags.length === 0) return "";

  return `<div class="tag-badges">${tags.map((tag) => {
    const label = escapeHtml(getTagLabel(tag));
    return `<span title="${label}" aria-label="${label}"><i data-lucide="${getTagIcon(tag)}" aria-hidden="true"></i></span>`;
  }).join("")}</div>`;
}

function getTagLabel(tag) {
  const labels = {
    top: "Top",
    review: "A revoir",
    archive: "Archive"
  };
  return labels[tag] || tag;
}

function getTagIcon(tag) {
  const icons = {
    top: "badge-check",
    review: "rotate-ccw",
    archive: "archive"
  };
  return icons[tag] || "tag";
}

function syncSettingsForm() {
  elements.thumbnailSize.value = state.appSettings.thumbnailSize;
  elements.pageSize.value = String(getPageSize());
  elements.autoplayVideos.checked = state.appSettings.autoplayVideos;
  elements.openLastOnStart.checked = state.appSettings.openLastOnStart;
  elements.slideshowDelay.value = String(state.appSettings.slideshowDelay);
}

async function refreshThumbnailCacheInfo() {
  elements.thumbnailCacheSize.textContent = "Calcul...";
  const info = await window.gallerie.getThumbnailCacheInfo();
  elements.thumbnailCacheSize.textContent = formatBytes(info.size || 0);
}

async function clearThumbnailCache() {
  elements.clearThumbnailCache.disabled = true;
  elements.clearThumbnailCache.innerHTML = `<i data-lucide="loader" aria-hidden="true"></i>Vidage...`;
  renderIcons();

  try {
    await window.gallerie.clearThumbnailCache();
    elements.thumbnailCacheSize.textContent = "0 o";
  } catch (error) {
    showImportError(error);
  } finally {
    elements.clearThumbnailCache.disabled = false;
    elements.clearThumbnailCache.innerHTML = `<i data-lucide="trash-2" aria-hidden="true"></i>Vider`;
    renderIcons();
  }
}

function applyAppSettings() {
  document.body.classList.remove("thumbnails-small", "thumbnails-medium", "thumbnails-large");
  document.body.classList.add(`thumbnails-${state.appSettings.thumbnailSize}`);
}

async function saveAppSettings() {
  await window.gallerie.updateSettings({
    appSettings: state.appSettings
  });
}

function rememberLastViewed(file, mediaType) {
  const lastViewed = {
    personPath: state.selectedPerson?.path || file.personPath || "",
    filePath: file.path,
    mediaType
  };

  state.lastViewed = lastViewed;
  rememberRecent(file, mediaType, lastViewed.personPath);
  updateResumeControl();
  window.gallerie.updateSettings({
    lastViewed,
    recent: state.recent
  }).catch(() => {});
}

function rememberRecent(file, mediaType, personPath) {
  const nextItem = {
    personPath,
    filePath: file.path,
    mediaType,
    viewedAt: Date.now()
  };

  state.recent = [
    nextItem,
    ...state.recent.filter((item) => item.filePath !== file.path)
  ].slice(0, 20);
}

function resumeLastViewed() {
  const reference = findLastViewedReference();
  if (!reference) return;

  state.selectedPerson = reference.person;
  state.activeMedia = reference.mediaType;
  render();
  openViewer(reference.files, reference.index, reference.mediaType);
}

function updateResumeControl() {
  const reference = findLastViewedReference();
  elements.resumeLast.hidden = !reference;

  if (!reference) return;

  elements.resumeTitle.textContent = `${reference.person.name} - ${reference.file.name}`;
}

function findLastViewedReference() {
  if (!state.library || !state.lastViewed) return null;

  const person = state.library.people.find((item) => item.path === state.lastViewed.personPath);
  if (!person) return null;

  const mediaType = state.lastViewed.mediaType === "videos" ? "videos" : "images";
  const files = getRenderableMediaFiles(person, mediaType, false);
  const index = files.findIndex((file) => file.path === state.lastViewed.filePath);

  if (index === -1) return null;

  return {
    person,
    mediaType,
    files,
    index,
    file: files[index]
  };
}

function getRecentReferences() {
  if (!state.library) return [];

  return state.recent
    .map((item) => {
      const person = state.library.people.find((entry) => entry.path === item.personPath);
      if (!person) return null;

      const mediaType = item.mediaType === "videos" ? "videos" : "images";
      const file = person[mediaType].find((entry) => entry.path === item.filePath);
      if (!file) return null;

      return {
        mediaType,
        person,
        file: {
          ...file,
          personName: person.name,
          personPath: person.path
        }
      };
    })
    .filter(Boolean);
}

function renderFavoriteState() {
  if (state.selectedPerson) {
    updateFavoriteButton(elements.favoritePerson, isFavorite("people", state.selectedPerson.path));
  }

  if (state.currentFile) {
    updateFavoriteButton(elements.favoriteMedia, isFavorite("media", state.currentFile.path));
  }

  if (state.appView === "recent") {
    renderRecent();
  } else if (state.selectedPerson) {
    renderMedia();
  } else {
    renderPeople();
  }
}

function updateFavoriteButton(button, isActive) {
  button.classList.toggle("is-active", isActive);
  const icon = isActive ? "star-off" : "star";
  const label = isActive ? "Retirer favori" : "Ajouter favori";
  button.innerHTML = `<i data-lucide="${icon}" aria-hidden="true"></i>${label}`;
  button.setAttribute("aria-pressed", String(isActive));
  renderIcons();
}

function handleViewerKeyboard(event) {
  if (event.key === "Escape" && elements.viewerDialog.open) {
    event.preventDefault();
    if (!elements.viewerActionPanel.hidden) {
      closeViewerActionMenu();
      return;
    }
    closeViewer();
    return;
  }

  if (!elements.viewerDialog.open) {
    if (state.selectedPerson && event.key.toLowerCase() === "i") {
      event.preventDefault();
      state.activeMedia = "images";
      render();
    }

    if (state.selectedPerson && event.key.toLowerCase() === "v") {
      event.preventDefault();
      state.activeMedia = "videos";
      render();
    }

    return;
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    navigateViewer(-1);
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    navigateViewer(1);
    return;
  }

  if (event.key.toLowerCase() === "f") {
    event.preventDefault();
    toggleViewerFullscreenForCurrentMedia();
    return;
  }

  if (event.key.toLowerCase() === "s") {
    event.preventDefault();
    toggleSlideshow();
    return;
  }

  if (event.key === " " && state.currentMediaType === "videos") {
    const video = elements.viewerBody.querySelector(".viewer-video");
    if (video) {
      event.preventDefault();
      if (video.paused) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
  }
}

function setImageOrientation(target, image) {
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const isPortrait = height > width;
  const aspectRatio = width && height ? width / height : 4 / 3;

  target.style.setProperty("--image-aspect-ratio", String(aspectRatio));
  target.classList.remove("is-loading", "is-portrait", "is-landscape");
  target.classList.add(isPortrait ? "is-portrait" : "is-landscape");
}

function fitViewerImage(image, container) {
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height) return;

  if (document.fullscreenElement) {
    image.style.width = "100vw";
    image.style.height = "100vh";
    image.style.maxWidth = "none";
    image.style.maxHeight = "none";
    return;
  }

  const fittedSize = getContainedSize(width, height, container);
  const isPortrait = fittedSize.height > fittedSize.width;

  image.style.setProperty("--image-aspect-ratio", String(width / height));
  image.style.width = `${fittedSize.width}px`;
  image.style.height = `${fittedSize.height}px`;
  image.style.maxWidth = "none";
  image.style.maxHeight = "none";
  image.classList.remove("is-loading", "is-portrait", "is-landscape");
  image.classList.add(isPortrait ? "is-portrait" : "is-landscape");
}

function refitCurrentViewerImage() {
  const image = elements.viewerBody.querySelector(".viewer-image");
  if (!image || document.fullscreenElement) return;

  fitViewerImage(image, elements.viewerBody);
}

function getContainedSize(sourceWidth, sourceHeight, container) {
  const style = getComputedStyle(container);
  const horizontalPadding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const verticalPadding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  const availableWidth = Math.max(1, container.clientWidth - horizontalPadding);
  const availableHeight = Math.max(1, container.clientHeight - verticalPadding);
  const ratio = Math.min(availableWidth / sourceWidth, availableHeight / sourceHeight, 1);

  return {
    width: Math.round(sourceWidth * ratio),
    height: Math.round(sourceHeight * ratio)
  };
}

function setVideoOrientation(target, video) {
  const isPortrait = video.videoHeight > video.videoWidth;
  const aspectRatio = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 16 / 9;

  target.style.setProperty("--video-aspect-ratio", String(aspectRatio));
  target.classList.remove("is-loading", "is-portrait", "is-landscape");
  target.classList.add(isPortrait ? "is-portrait" : "is-landscape");
}

function seekVideoThumbnail(video) {
  const targetTime = Math.min(0.25, Math.max(0, video.duration || 0));

  try {
    video.currentTime = targetTime;
  } catch {
    video.load();
  }
}

function createVideoPoster(file, preview) {
  const poster = document.createElement("img");
  poster.className = "video-poster";
  poster.loading = "lazy";
  poster.src = file.thumbnailUrl || "";
  poster.alt = file.name;
  poster.addEventListener("load", () => preview.classList.add("has-thumbnail"));
  poster.addEventListener("error", () => {
    poster.hidden = true;
    poster.removeAttribute("src");
    preview.classList.add("has-thumbnail-error");
  });
  return poster;
}

function createVideoHoverPreview(file, preview) {
  const video = document.createElement("video");
  video.className = "video-hover-preview";
  video.src = file.url;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "none";

  preview.addEventListener("mouseenter", () => startVideoHoverPreview(video, preview));
  preview.addEventListener("mouseleave", () => stopVideoHoverPreview(video, preview));
  preview.addEventListener("focusin", () => startVideoHoverPreview(video, preview));
  preview.addEventListener("focusout", () => stopVideoHoverPreview(video, preview));
  return video;
}

function startVideoHoverPreview(video, preview) {
  preview.classList.add("is-hovering-video");
  video.preload = "metadata";
  const play = () => {
    video.play().catch(() => {});
  };

  if (video.readyState >= 2) {
    play();
    return;
  }

  video.addEventListener("loadeddata", play, { once: true });
  video.load();
}

function stopVideoHoverPreview(video, preview) {
  preview.classList.remove("is-hovering-video");
  video.pause();
}

function createPlayMark() {
  const mark = document.createElement("span");
  mark.className = "play-mark";
  mark.innerHTML = `<i data-lucide="play" aria-hidden="true"></i>`;
  return mark;
}

function renderIcons() {
  if (!window.lucide) return;
  window.lucide.createIcons({
    attrs: {
      "stroke-width": 2,
      "aria-hidden": "true"
    }
  });
}

function toggleViewerFullscreenForCurrentMedia() {
  const image = elements.viewerBody.querySelector(".viewer-image");
  if (image) {
    toggleFullscreen(image);
    return;
  }

  if (elements.viewerBody.querySelector(".viewer-video")) {
    toggleViewerFullscreen();
  }
}

function toggleFullscreen(element) {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
    return;
  }

  resetFullscreenZoom();
  state.fullscreenImage = element;
  applyFullscreenZoom();
  elements.viewerBody.requestFullscreen().catch(() => {
    element.requestFullscreen().catch(() => {});
  });
}

function toggleViewerFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
    return;
  }

  elements.viewerBody.requestFullscreen().catch(() => {});
}

function zoomFullscreenImage(event) {
  const image = getFullscreenImage();
  if (!image) return;

  event.preventDefault();

  const direction = event.deltaY < 0 ? 1 : -1;
  const previousZoom = state.fullscreenZoom;
  const nextZoom = clamp(previousZoom + direction * 0.12, 0.5, 4);
  const rect = elements.viewerBody.getBoundingClientRect();
  const pointerX = event.clientX - rect.left - rect.width / 2;
  const pointerY = event.clientY - rect.top - rect.height / 2;
  const scaleRatio = nextZoom / previousZoom;

  state.fullscreenZoom = nextZoom;
  state.fullscreenOffsetX = pointerX - (pointerX - state.fullscreenOffsetX) * scaleRatio;
  state.fullscreenOffsetY = pointerY - (pointerY - state.fullscreenOffsetY) * scaleRatio;
  clampFullscreenOffsets();
  applyFullscreenZoom();
}

function resetFullscreenZoom() {
  state.fullscreenZoom = 1;
  state.fullscreenOffsetX = 0;
  state.fullscreenOffsetY = 0;
  state.isDraggingFullscreenImage = false;
  const image = state.fullscreenImage || elements.viewerBody.querySelector(".viewer-image");
  if (image) {
    image.style.removeProperty("--fullscreen-zoom");
    image.style.removeProperty("--fullscreen-offset-x");
    image.style.removeProperty("--fullscreen-offset-y");
    image.style.removeProperty("transform");
  }
  state.fullscreenImage = null;
  elements.viewerBody.classList.remove("is-dragging-image");
}

function applyFullscreenZoom() {
  const image = state.fullscreenImage;
  if (!image) return;

  image.style.setProperty("--fullscreen-zoom", String(state.fullscreenZoom));
  image.style.setProperty("--fullscreen-offset-x", `${state.fullscreenOffsetX}px`);
  image.style.setProperty("--fullscreen-offset-y", `${state.fullscreenOffsetY}px`);
  image.style.transform = `translate(${state.fullscreenOffsetX}px, ${state.fullscreenOffsetY}px) scale(${state.fullscreenZoom})`;
}

function startFullscreenImageDrag(event) {
  const image = getFullscreenImage();
  if (!image || event.button !== 0 || state.fullscreenZoom <= 1) return;

  event.preventDefault();
  state.isDraggingFullscreenImage = true;
  state.dragStartX = event.clientX;
  state.dragStartY = event.clientY;
  state.dragStartOffsetX = state.fullscreenOffsetX;
  state.dragStartOffsetY = state.fullscreenOffsetY;
  elements.viewerBody.classList.add("is-dragging-image");
}

function dragFullscreenImage(event) {
  if (!state.isDraggingFullscreenImage) return;

  event.preventDefault();
  state.fullscreenOffsetX = state.dragStartOffsetX + event.clientX - state.dragStartX;
  state.fullscreenOffsetY = state.dragStartOffsetY + event.clientY - state.dragStartY;
  clampFullscreenOffsets();
  applyFullscreenZoom();
}

function stopFullscreenImageDrag() {
  if (!state.isDraggingFullscreenImage) return;

  state.isDraggingFullscreenImage = false;
  elements.viewerBody.classList.remove("is-dragging-image");
}

function clampFullscreenOffsets() {
  const image = state.fullscreenImage;
  if (!image || !document.fullscreenElement) return;

  const bounds = getFullscreenPanBounds(image);
  state.fullscreenOffsetX = clamp(state.fullscreenOffsetX, -bounds.x, bounds.x);
  state.fullscreenOffsetY = clamp(state.fullscreenOffsetY, -bounds.y, bounds.y);
}

function getFullscreenPanBounds(image) {
  const containerRect = elements.viewerBody.getBoundingClientRect();
  const imageRatio = image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1;
  const containerRatio = containerRect.width / containerRect.height;

  let baseWidth;
  let baseHeight;

  if (imageRatio > containerRatio) {
    baseWidth = containerRect.width;
    baseHeight = containerRect.width / imageRatio;
  } else {
    baseHeight = containerRect.height;
    baseWidth = containerRect.height * imageRatio;
  }

  const scaledWidth = baseWidth * state.fullscreenZoom;
  const scaledHeight = baseHeight * state.fullscreenZoom;

  return {
    x: Math.max(0, (scaledWidth - containerRect.width) / 2),
    y: Math.max(0, (scaledHeight - containerRect.height) / 2)
  };
}

function getFullscreenImage() {
  const fullscreenElement = document.fullscreenElement;

  if (fullscreenElement?.classList.contains("viewer-image")) {
    state.fullscreenImage = fullscreenElement;
    return fullscreenElement;
  }

  if (fullscreenElement === elements.viewerBody) {
    const image = elements.viewerBody.querySelector(".viewer-image");
    if (image) {
      state.fullscreenImage = image;
      return image;
    }
  }

  if (state.fullscreenImage && fullscreenElement) {
    return state.fullscreenImage;
  }

  return null;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function emptyMessage(message) {
  const element = document.createElement("div");
  element.className = "inline-empty";
  element.textContent = message;
  return element;
}

function setLoading(isLoading) {
  elements.chooseRoot.disabled = isLoading;
  elements.chooseRoot.innerHTML = isLoading
    ? `<i data-lucide="loader" aria-hidden="true"></i>Lecture du dossier...`
    : `<i data-lucide="folder-open" aria-hidden="true"></i>Choisir le dossier`;
  renderIcons();
}

function setRefreshLoading(isLoading) {
  elements.refreshLibrary.disabled = isLoading || !state.library;
  elements.refreshLibrary.innerHTML = isLoading
    ? `<i data-lucide="loader" aria-hidden="true"></i>Lecture...`
    : `<i data-lucide="refresh-cw" aria-hidden="true"></i>Rafraichir`;
  renderIcons();
}

function isImage(file) {
  return [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".avif"].includes(file.extension);
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => {
    const replacements = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return replacements[char];
  });
}

function formatFileMeta(file) {
  const parts = [file.extension.replace(".", "").toUpperCase()];

  if (file.size) {
    parts.push(formatBytes(file.size));
  }

  if (file.modifiedAt) {
    parts.push(formatDate(file.modifiedAt));
  }

  return parts.join(" - ");
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} Go`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(new Date(value));
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return "duree inconnue";

  const totalSeconds = Math.round(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

async function loadLastLibrary() {
  const settings = await window.gallerie.getSettings();
  state.favorites = normalizeFavorites(settings.favorites);
  state.mediaTags = normalizeMediaTags(settings.mediaTags);
  state.lastViewed = normalizeLastViewed(settings.lastViewed);
  state.recent = normalizeRecent(settings.recent);
  state.appSettings = normalizeAppSettings(settings.appSettings);
  applyAppSettings();
  if (!settings.lastRoot) return;

  setLoading(true);
  try {
    const library = await window.gallerie.scanPath(settings.lastRoot);
    state.library = library;
    resetDuplicateState();
    state.selectedPerson = null;
    state.activeMedia = "images";
    resetPages();
    render();
    if (state.appSettings.openLastOnStart) {
      resumeLastViewed();
    }
  } catch {
    elements.rootPath.textContent = "Dernier dossier indisponible";
  } finally {
    setLoading(false);
  }
}

function normalizeFavorites(favorites) {
  return {
    people: Array.isArray(favorites?.people) ? favorites.people : [],
    media: Array.isArray(favorites?.media) ? favorites.media : []
  };
}

function normalizeMediaTags(mediaTags) {
  if (!mediaTags || typeof mediaTags !== "object") return {};

  const allowedTags = new Set(["top", "review", "archive"]);
  const normalized = {};

  for (const [filePath, tags] of Object.entries(mediaTags)) {
    if (typeof filePath !== "string" || !Array.isArray(tags)) continue;
    const cleanTags = [...new Set(tags.filter((tag) => allowedTags.has(tag)))];
    if (cleanTags.length > 0) normalized[filePath] = cleanTags;
  }

  return normalized;
}

function normalizeLastViewed(lastViewed) {
  if (!lastViewed || typeof lastViewed !== "object") return null;
  if (typeof lastViewed.personPath !== "string") return null;
  if (typeof lastViewed.filePath !== "string") return null;
  if (!["images", "videos"].includes(lastViewed.mediaType)) return null;

  return lastViewed;
}

function normalizeRecent(recent) {
  if (!Array.isArray(recent)) return [];

  return recent.filter((item) => {
    return item
      && typeof item.personPath === "string"
      && typeof item.filePath === "string"
      && ["images", "videos"].includes(item.mediaType);
  }).slice(0, 20);
}

function normalizeAppSettings(settings) {
  const thumbnailSize = ["small", "medium", "large"].includes(settings?.thumbnailSize)
    ? settings.thumbnailSize
    : "medium";
  const pageSize = [10, 20, 50].includes(settings?.pageSize)
    ? settings.pageSize
    : 20;
  const cookiesMode = ["none", "file", "firefox"].includes(settings?.cookiesMode)
    ? settings.cookiesMode
    : (settings?.cookiesPath ? "file" : "none");

  return {
    thumbnailSize,
    autoplayVideos: typeof settings?.autoplayVideos === "boolean" ? settings.autoplayVideos : true,
    openLastOnStart: typeof settings?.openLastOnStart === "boolean" ? settings.openLastOnStart : false,
    slideshowDelay: [3000, 5000, 8000, 10000].includes(settings?.slideshowDelay) ? settings.slideshowDelay : 5000,
    pageSize,
    ytDlpPath: typeof settings?.ytDlpPath === "string" ? settings.ytDlpPath : "",
    galleryDlPath: typeof settings?.galleryDlPath === "string" ? settings.galleryDlPath : "",
    cookiesPath: typeof settings?.cookiesPath === "string" ? settings.cookiesPath : "",
    cookiesMode
  };
}

render();
loadLastLibrary();
