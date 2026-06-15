const fs = require("fs/promises");
const path = require("path");
const { IMAGE_EXTENSIONS, MEDIA_FOLDER_NAMES, VIDEO_EXTENSIONS } = require("./constants");

async function scanLibrary(rootPath) {
  const root = path.resolve(rootPath);
  const entries = await safeReadDir(root);
  const people = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith(".")) continue;

    const personPath = path.join(root, entry.name);
    const person = await scanPerson(personPath, entry.name);

    if (person.images.length > 0 || person.videos.length > 0 || person.hasMediaFolders) {
      people.push(person);
    }
  }

  people.sort((a, b) => a.name.localeCompare(b.name, "fr", { sensitivity: "base" }));

  return {
    root,
    people,
    totals: people.reduce(
      (acc, person) => {
        acc.images += person.images.length;
        acc.videos += person.videos.length;
        return acc;
      },
      { images: 0, videos: 0 }
    )
  };
}

async function pathExists(folderPath) {
  try {
    const stat = await fs.stat(folderPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

async function scanPerson(personPath, name) {
  const folders = await safeReadDir(personPath);
  const imageFolders = [];
  const videoFolders = [];

  for (const entry of folders) {
    if (!entry.isDirectory()) continue;
    const normalized = normalizeFolderName(entry.name);
    const fullPath = path.join(personPath, entry.name);

    if (MEDIA_FOLDER_NAMES.images.has(normalized)) imageFolders.push(fullPath);
    if (MEDIA_FOLDER_NAMES.videos.has(normalized)) videoFolders.push(fullPath);
  }

  const images = await collectMedia(imageFolders, IMAGE_EXTENSIONS);
  const videos = await collectMedia(videoFolders, VIDEO_EXTENSIONS);
  const cover = images[0] || videos[0] || null;

  return {
    id: personPath,
    name,
    path: personPath,
    hasMediaFolders: imageFolders.length > 0 || videoFolders.length > 0,
    images,
    videos,
    cover
  };
}

async function collectMedia(folders, allowedExtensions) {
  const media = [];

  for (const folder of folders) {
    const entries = await safeReadDir(folder);

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (isTemporaryMediaFile(entry.name)) continue;
      const extension = path.extname(entry.name).toLowerCase();
      if (!allowedExtensions.has(extension)) continue;

      const filePath = path.join(folder, entry.name);
      const stat = await fs.stat(filePath);
      const version = getMediaVersion(stat);
      media.push({
        name: entry.name,
        path: filePath,
        url: fileToMediaUrl(filePath, version),
        thumbnailUrl: getThumbnailUrl(filePath, allowedExtensions, version),
        extension,
        size: stat.size,
        modifiedAt: stat.mtimeMs
      });
    }
  }

  media.sort((a, b) => naturalCompare(a.name, b.name));
  return media;
}

async function safeReadDir(folderPath) {
  try {
    return await fs.readdir(folderPath, { withFileTypes: true });
  } catch {
    return [];
  }
}

function fileToMediaUrl(filePath, version = "") {
  const encoded = Buffer.from(filePath, "utf8").toString("base64url");
  return `gallerie-media://file/${encoded}${version ? `?v=${version}` : ""}`;
}

function fileToThumbnailUrl(filePath, version = "") {
  const encoded = Buffer.from(filePath, "utf8").toString("base64url");
  return `gallerie-thumb://file/${encoded}${version ? `?v=${version}` : ""}`;
}

function fileToVideoThumbnailUrl(filePath, version = "") {
  const encoded = Buffer.from(filePath, "utf8").toString("base64url");
  return `gallerie-video-thumb://file/${encoded}${version ? `?v=${version}` : ""}`;
}

function getThumbnailUrl(filePath, allowedExtensions, version = "") {
  if (allowedExtensions === IMAGE_EXTENSIONS) return fileToThumbnailUrl(filePath, version);
  if (allowedExtensions === VIDEO_EXTENSIONS) return fileToVideoThumbnailUrl(filePath, version);
  return "";
}

function getMediaVersion(stat) {
  return `${Math.round(stat.mtimeMs)}-${stat.size}`;
}

function isTemporaryMediaFile(fileName) {
  return fileName.startsWith(".") || fileName.includes(".editing-");
}

function normalizeFolderName(name) {
  return name.trim().toLowerCase();
}

function naturalCompare(a, b) {
  return a.localeCompare(b, "fr", { numeric: true, sensitivity: "base" });
}

module.exports = {
  pathExists,
  scanLibrary
};
