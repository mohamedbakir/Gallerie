const { app, BrowserWindow, dialog, ipcMain, protocol, shell } = require("electron");
const crypto = require("crypto");
const { spawn } = require("child_process");
const { pipeline } = require("stream/promises");
const fs = require("fs/promises");
const nodeFs = require("fs");
const ffmpegPath = require("ffmpeg-static");
const os = require("os");
const path = require("path");
const sharp = require("sharp");
const { IMAGE_EXTENSIONS, MEDIA_FOLDER_NAMES, VIDEO_EXTENSIONS } = require("./main/constants");
const { pathExists, scanLibrary } = require("./main/library");
const {
  registerMediaProtocol,
  registerRendererProtocol,
  registerThumbnailProtocol,
  registerVideoThumbnailProtocol,
  registerSchemesAsPrivileged
} = require("./main/protocols");
const { createSettingsStore } = require("./main/settings");

const RENDERER_ROOT = path.join(__dirname, "renderer");
const APP_ICON_PATH = path.join(__dirname, "..", "assets", "icon-256.png");
const USER_DATA_ROOT = app.isPackaged
  ? app.getPath("userData")
  : path.join(process.cwd(), ".local-app-data", "gallerie-desktop");
const SESSION_DATA_ROOT = path.join(os.tmpdir(), "gallerie-desktop-session");
const THUMBNAIL_CACHE_ROOT = path.join(USER_DATA_ROOT, "thumbnail-cache");
const EDITING_TEMP_ROOT = path.join(os.tmpdir(), "gallerie-editing");
const LOG_FILE_PATH = path.join(USER_DATA_ROOT, "logs", "gallerie.log");
const FFMPEG_PATH = resolvePackagedExecutablePath(ffmpegPath);

registerSchemesAsPrivileged(protocol);

app.setPath("userData", USER_DATA_ROOT);
app.setPath("sessionData", SESSION_DATA_ROOT);
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("no-sandbox");
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("disable-gpu-compositing");
app.commandLine.appendSwitch("disable-gpu-shader-disk-cache");
app.commandLine.appendSwitch("use-angle", "swiftshader");
app.commandLine.appendSwitch("use-gl", "swiftshader");
app.commandLine.appendSwitch("disable-features", "CalculateNativeWinOcclusion,NetworkServiceSandbox");

let mainWindow;
let currentLibraryRoot = null;
let settingsStore = null;
let libraryWatcher = null;
let libraryWatcherTimer = null;
let libraryWatcherPaused = false;
const activeDownloadJobs = new Map();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 980,
    minHeight: 660,
    title: "Gallerie",
    icon: APP_ICON_PATH,
    backgroundColor: "#f4f1ec",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadURL("gallerie://app/index.html");

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady()
  .then(() => {
    settingsStore = createSettingsStore(path.join(app.getPath("userData"), "settings.json"));
    registerRendererProtocol(protocol, RENDERER_ROOT);
    registerMediaProtocol(protocol, () => currentLibraryRoot);
    registerThumbnailProtocol(protocol, () => currentLibraryRoot, () => THUMBNAIL_CACHE_ROOT);
    registerVideoThumbnailProtocol(protocol, () => currentLibraryRoot, () => THUMBNAIL_CACHE_ROOT);
    createWindow();
  })
  .catch((error) => {
    console.error(error);
  });

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("before-quit", () => {
  clearTimeout(libraryWatcherTimer);
  if (libraryWatcher) {
    libraryWatcher.close().catch(() => {});
    libraryWatcher = null;
  }
});

process.on("uncaughtException", (error) => {
  logError("uncaughtException", error).catch(() => {});
});

process.on("unhandledRejection", (error) => {
  logError("unhandledRejection", error).catch(() => {});
});

ipcMain.handle("library:chooseRoot", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choisir le dossier de la galerie",
    properties: ["openDirectory"]
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  return scanAndRememberLibrary(result.filePaths[0]);
});

ipcMain.handle("library:scanPath", async (_event, folderPath) => {
  const exists = await pathExists(folderPath);
  if (!exists) {
    throw new Error("Folder not found");
  }

  return scanAndRememberLibrary(folderPath);
});

ipcMain.handle("library:findDuplicates", async () => {
  if (!currentLibraryRoot) throw new Error("Aucun dossier actif");
  const library = await scanLibrary(currentLibraryRoot);
  return findDuplicateMedia(library);
});

ipcMain.handle("settings:get", async () => {
  return settingsStore.readSettings();
});

ipcMain.handle("settings:update", async (_event, nextSettings) => {
  await settingsStore.saveSettings(nextSettings);
  return settingsStore.readSettings();
});

ipcMain.handle("cache:thumbnailInfo", async () => {
  const size = await getFolderSize(THUMBNAIL_CACHE_ROOT);
  return {
    path: THUMBNAIL_CACHE_ROOT,
    size
  };
});

ipcMain.handle("cache:clearThumbnails", async () => {
  await clearFolderContents(THUMBNAIL_CACHE_ROOT);
  return {
    path: THUMBNAIL_CACHE_ROOT,
    size: 0
  };
});

ipcMain.handle("diagnostics:getLogPath", async () => {
  await ensureLogFile();
  return LOG_FILE_PATH;
});

ipcMain.handle("diagnostics:openLogFile", async () => {
  await ensureLogFile();
  await shell.openPath(LOG_FILE_PATH);
  return LOG_FILE_PATH;
});

ipcMain.handle("file:showInFolder", async (_event, filePath) => {
  shell.showItemInFolder(filePath);
});

ipcMain.handle("file:deleteMedia", async (_event, payload) => {
  const filePath = path.resolve(String(payload?.filePath || ""));
  if (!currentLibraryRoot) throw new Error("Aucun dossier actif");
  ensureInside(currentLibraryRoot, filePath);

  const stat = await fs.stat(filePath);
  if (!stat.isFile()) throw new Error("Fichier introuvable");

  await retryFileOperation(() => shell.trashItem(filePath), {
    retries: 16,
    delay: 180
  });
  const library = await scanAndRememberLibrary(currentLibraryRoot);
  return { library };
});

ipcMain.handle("file:rotateMedia", async (_event, payload) => {
  const filePath = path.resolve(String(payload?.filePath || ""));
  const mediaType = payload?.mediaType === "videos" ? "videos" : "images";
  const direction = payload?.direction === "left" ? "left" : "right";

  try {
    await logInfo("rotate:start", { filePath, mediaType, direction });

    if (!currentLibraryRoot) throw new Error("Aucun dossier actif");
    ensureInside(currentLibraryRoot, filePath);

    const stat = await fs.stat(filePath);
    if (!stat.isFile()) throw new Error("Fichier introuvable");

    await runWithoutLibraryWatcher(async () => {
      if (mediaType === "images") {
        await rotateImageFile(filePath, direction);
      } else {
        await rotateVideoFile(filePath, direction);
      }
    });

    const library = await scanAndRememberLibrary(currentLibraryRoot);
    await logInfo("rotate:success", { filePath, mediaType, direction });
    return {
      library,
      filePath
    };
  } catch (error) {
    await logError("rotate:failed", error, { filePath, mediaType, direction });
    throw new Error(`Rotation impossible. Detail ajoute au log: ${LOG_FILE_PATH}`);
  }
});

ipcMain.handle("file:getNextMediaName", async (_event, payload) => {
  if (!currentLibraryRoot) throw new Error("Aucun dossier actif");

  const personPath = path.resolve(String(payload?.personPath || ""));
  const mediaType = payload?.mediaType === "videos" ? "videos" : "images";
  const extension = mediaType === "videos" ? ".mp4" : ".jpg";

  ensureInside(currentLibraryRoot, personPath);
  const targetFolder = await getTargetMediaFolder(personPath, mediaType);
  const nextNumber = await getNextMediaNumber(targetFolder);
  return `${nextNumber}${extension}`;
});

ipcMain.handle("file:chooseImportSource", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choisir une image ou une video",
    properties: ["openFile"],
    filters: [
      { name: "Images et videos", extensions: getImportExtensions() },
      { name: "Images", extensions: [...IMAGE_EXTENSIONS].map(stripDot) },
      { name: "Videos", extensions: [...VIDEO_EXTENSIONS].map(stripDot) }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) return null;

  const sourcePath = result.filePaths[0];
  const extension = path.extname(sourcePath).toLowerCase();
  const mediaType = getMediaTypeFromExtension(extension);

  if (!mediaType) {
    throw new Error("Type de fichier non supporte");
  }

  return {
    path: sourcePath,
    name: path.basename(sourcePath, extension),
    extension,
    mediaType
  };
});

ipcMain.handle("file:importMedia", async (_event, payload) => {
  const result = await importMediaFile(payload);
  const library = await scanAndRememberLibrary(currentLibraryRoot);
  return {
    ...result,
    library
  };
});

ipcMain.handle("person:create", async (_event, payload) => {
  const result = await createPersonFolder(payload);
  const library = await scanAndRememberLibrary(currentLibraryRoot);
  return {
    ...result,
    library
  };
});

ipcMain.handle("download:chooseYtDlp", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choisir yt-dlp.exe",
    properties: ["openFile"],
    filters: [
      { name: "yt-dlp", extensions: ["exe"] },
      { name: "Tous les fichiers", extensions: ["*"] }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle("download:chooseGalleryDl", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choisir gallery-dl.exe",
    properties: ["openFile"],
    filters: [
      { name: "gallery-dl", extensions: ["exe"] },
      { name: "Tous les fichiers", extensions: ["*"] }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle("download:chooseCookies", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choisir cookies.txt",
    properties: ["openFile"],
    filters: [
      { name: "Cookies", extensions: ["txt"] },
      { name: "Tous les fichiers", extensions: ["*"] }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle("download:url", async (event, payload) => {
  return withDownloadJob(event.sender, async (job) => {
    const result = await downloadUrlToPerson(event.sender, payload, job);
    const library = await scanAndRememberLibrary(currentLibraryRoot);
    return {
      ...result,
      library
    };
  });
});

ipcMain.handle("download:previewGalleryImages", async (event, payload) => {
  return withDownloadJob(event.sender, (job) => previewGalleryImages(event.sender, payload, job));
});

ipcMain.handle("download:selectedImages", async (event, payload) => {
  return withDownloadJob(event.sender, async (job) => {
    const result = await downloadSelectedImages(event.sender, payload, job);
    const library = await scanAndRememberLibrary(currentLibraryRoot);
    return {
      ...result,
      library
    };
  });
});

ipcMain.handle("download:previewVideos", async (event, payload) => {
  return withDownloadJob(event.sender, (job) => previewVideos(event.sender, payload, job));
});

ipcMain.handle("download:selectedVideos", async (event, payload) => {
  return withDownloadJob(event.sender, async (job) => {
    const result = await downloadSelectedVideos(event.sender, payload, job);
    const library = await scanAndRememberLibrary(currentLibraryRoot);
    return {
      ...result,
      library
    };
  });
});

ipcMain.handle("download:cancel", async (event) => {
  const job = activeDownloadJobs.get(event.sender.id);
  if (!job) return false;

  job.cancelled = true;
  for (const child of job.children) {
    terminateChildProcess(child);
  }
  for (const controller of job.abortControllers) {
    controller.abort();
  }

  event.sender.send("download:progress", {
    percent: null,
    text: "Annulation en cours...",
    log: "\nAnnulation demandee par l'utilisateur.\n"
  });
  return true;
});

async function scanAndRememberLibrary(folderPath) {
  await cleanupEditingArtifacts(folderPath);
  const library = await scanLibrary(folderPath);
  currentLibraryRoot = library.root;
  await settingsStore.saveSettings({ lastRoot: library.root });
  watchLibraryRoot(library.root).catch((error) => {
    console.error("Unable to watch library root", error);
  });
  return library;
}

async function cleanupEditingArtifacts(rootPath) {
  const root = path.resolve(rootPath);
  const entries = await safeReadDir(root);

  for (const personEntry of entries) {
    if (!personEntry.isDirectory() || personEntry.name.startsWith(".")) continue;
    const personPath = path.join(root, personEntry.name);
    const folders = await safeReadDir(personPath);

    for (const folderEntry of folders) {
      if (!folderEntry.isDirectory()) continue;
      const normalized = folderEntry.name.trim().toLowerCase();
      if (!MEDIA_FOLDER_NAMES.images.has(normalized) && !MEDIA_FOLDER_NAMES.videos.has(normalized)) continue;

      const mediaFolder = path.join(personPath, folderEntry.name);
      const mediaEntries = await safeReadDir(mediaFolder);
      for (const mediaEntry of mediaEntries) {
        if (!mediaEntry.isFile() || !isCleanupArtifact(mediaEntry.name)) continue;
        const fullPath = path.join(mediaFolder, mediaEntry.name);
        await fs.rm(fullPath, { force: true }).catch(() => {});
      }
    }
  }
}

function isCleanupArtifact(fileName) {
  return fileName.includes(".editing-") || fileName.startsWith(".gallerie-renaming-") || fileName.startsWith(".gallerie-edit-");
}

async function safeReadDir(folderPath) {
  try {
    return await fs.readdir(folderPath, { withFileTypes: true });
  } catch {
    return [];
  }
}

async function findDuplicateMedia(library) {
  const files = [];

  for (const person of library.people) {
    for (const mediaType of ["images", "videos"]) {
      for (const file of person[mediaType]) {
        files.push({
          ...file,
          mediaType,
          personName: person.name,
          personPath: person.path
        });
      }
    }
  }

  const bySize = new Map();
  for (const file of files) {
    if (!file.size) continue;
    const entries = bySize.get(file.size) || [];
    entries.push(file);
    bySize.set(file.size, entries);
  }

  const groups = [];
  for (const candidates of bySize.values()) {
    if (candidates.length < 2) continue;
    const byHash = new Map();

    for (const file of candidates) {
      let hash;
      try {
        hash = await hashFile(file.path);
      } catch {
        continue;
      }
      const entries = byHash.get(hash) || [];
      entries.push(file);
      byHash.set(hash, entries);
    }

    for (const [hash, duplicates] of byHash.entries()) {
      if (duplicates.length < 2) continue;
      groups.push({
        hash,
        size: duplicates[0].size,
        files: duplicates.map((file) => ({
          path: file.path,
          name: file.name,
          mediaType: file.mediaType,
          personName: file.personName,
          personPath: file.personPath,
          size: file.size
        }))
      });
    }
  }

  return {
    groups,
    paths: groups.flatMap((group) => group.files.map((file) => file.path))
  };
}

function hashFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = nodeFs.createReadStream(filePath);

    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(hash.digest("hex")));
  });
}

async function watchLibraryRoot(rootPath) {
  if (libraryWatcher) {
    await libraryWatcher.close();
    libraryWatcher = null;
  }

  if (!rootPath) return;

  const { watch } = await import("chokidar");
  libraryWatcher = watch(rootPath, {
    awaitWriteFinish: {
      stabilityThreshold: 1200,
      pollInterval: 200
    },
    depth: 3,
    ignored: (watchedPath) => path.basename(watchedPath).startsWith("."),
    ignoreInitial: true,
    persistent: true
  });

  const scheduleChange = () => {
    if (libraryWatcherPaused) return;
    clearTimeout(libraryWatcherTimer);
    libraryWatcherTimer = setTimeout(() => {
      if (libraryWatcherPaused) return;
      if (!mainWindow || mainWindow.isDestroyed()) return;
      mainWindow.webContents.send("library:changed");
    }, 900);
  };

  libraryWatcher
    .on("add", scheduleChange)
    .on("change", scheduleChange)
    .on("unlink", scheduleChange)
    .on("addDir", scheduleChange)
    .on("unlinkDir", scheduleChange)
    .on("error", (error) => {
      console.error("Library watcher error", error);
    });
}

async function getFolderSize(folderPath) {
  let total = 0;

  async function walk(currentPath) {
    let entries;
    try {
      entries = await fs.readdir(currentPath, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(currentPath, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;
      try {
        const stat = await fs.stat(fullPath);
        total += stat.size;
      } catch {
        // Ignore files that disappear while computing the cache size.
      }
    }
  }

  await walk(folderPath);
  return total;
}

async function clearFolderContents(folderPath) {
  const resolvedFolder = path.resolve(folderPath);
  const resolvedCacheRoot = path.resolve(THUMBNAIL_CACHE_ROOT);
  if (resolvedFolder !== resolvedCacheRoot) {
    throw new Error("Cache invalide");
  }

  let entries;
  try {
    entries = await fs.readdir(resolvedFolder, { withFileTypes: true });
  } catch {
    await fs.mkdir(resolvedFolder, { recursive: true });
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(resolvedFolder, entry.name);
    await fs.rm(fullPath, { recursive: true, force: true });
  }
}

async function rotateImageFile(filePath, direction) {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".gif") {
    throw new Error("La rotation des GIF animes n'est pas encore supportee");
  }

  const tempInputPath = getTempOutputPath(filePath, extension);
  const tempOutputPath = getTempOutputPath(filePath, extension);
  const angle = direction === "left" ? -90 : 90;

  try {
    await fs.mkdir(EDITING_TEMP_ROOT, { recursive: true });
    await retryFileOperation(() => fs.copyFile(filePath, tempInputPath), {
      retries: 16,
      delay: 180
    });
    await rotateImagePixels(tempInputPath, tempOutputPath, angle, extension);
    await replaceOriginalFileSafely(filePath, tempOutputPath);
  } finally {
    cleanupTemporaryFile(tempInputPath);
    cleanupTemporaryFile(tempOutputPath);
  }
}

async function rotateImagePixels(inputPath, outputPath, angle, extension) {
  let pipeline = sharp(inputPath, { animated: false })
    .rotate()
    .rotate(angle);

  if (extension === ".png") {
    pipeline = pipeline.png({ compressionLevel: 9 });
  } else if (extension === ".webp") {
    pipeline = pipeline.webp({ quality: 92 });
  } else if (extension === ".avif") {
    pipeline = pipeline.avif({ quality: 90 });
  } else if (extension === ".tif" || extension === ".tiff") {
    pipeline = pipeline.tiff({ quality: 92 });
  } else {
    pipeline = pipeline.jpeg({ quality: 94, mozjpeg: true });
  }

  await pipeline.toFile(outputPath);
}

async function rotateVideoFile(filePath, direction) {
  if (!FFMPEG_PATH) throw new Error("FFmpeg indisponible");

  const extension = path.extname(filePath).toLowerCase() || ".mp4";
  const tempInputPath = getTempOutputPath(filePath, extension);
  const tempOutputPath = getTempOutputPath(filePath, extension);
  const transpose = direction === "left" ? "2" : "1";

  try {
    await fs.mkdir(EDITING_TEMP_ROOT, { recursive: true });
    await retryFileOperation(() => fs.copyFile(filePath, tempInputPath), {
      retries: 16,
      delay: 180
    });
    await runProcess(FFMPEG_PATH, [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      tempInputPath,
      "-vf",
      `transpose=${transpose}`,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "20",
      "-c:a",
      "copy",
      tempOutputPath
    ]);
    await replaceOriginalFileSafely(filePath, tempOutputPath);
  } finally {
    cleanupTemporaryFile(tempInputPath);
    cleanupTemporaryFile(tempOutputPath);
  }
}

function getTempOutputPath(filePath, extension) {
  const parsed = path.parse(filePath);
  const token = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return path.join(EDITING_TEMP_ROOT, `${parsed.name}.editing-${token}${extension}`);
}

async function replaceOriginalFileSafely(originalPath, nextPath) {
  const stat = await fs.stat(nextPath);
  if (!stat.isFile() || stat.size === 0) {
    throw new Error("Le fichier genere est invalide");
  }

  const extension = path.extname(originalPath) || ".bak";
  const backupPath = getTempOutputPath(originalPath, extension);

  try {
    await retryFileOperation(() => fs.copyFile(originalPath, backupPath), {
      retries: 10,
      delay: 140,
      label: "backup-original-before-replace",
      details: { originalPath, backupPath }
    });
    await retryFileOperation(() => copyFileWithFallback(nextPath, originalPath), {
      retries: 12,
      delay: 160,
      label: "replace-original-with-edited-file",
      details: { originalPath, nextPath }
    });
  } catch (error) {
    await retryFileOperation(() => fs.copyFile(backupPath, originalPath), {
      retries: 6,
      delay: 120,
      label: "restore-original-after-replace-failure",
      details: { originalPath, backupPath }
    }).catch(() => {});
    throw error;
  } finally {
    cleanupTemporaryFile(backupPath);
  }
}

async function copyFileWithFallback(sourcePath, destinationPath) {
  try {
    const data = await fs.readFile(sourcePath);
    await fs.writeFile(destinationPath, data);
  } catch (error) {
    await logError("writefile:fallback-to-stream", error, { sourcePath, destinationPath });
    await pipeline(
      nodeFs.createReadStream(sourcePath),
      nodeFs.createWriteStream(destinationPath, { flags: "w" })
    );
  }
}

async function runWithoutLibraryWatcher(operation) {
  libraryWatcherPaused = true;
  clearTimeout(libraryWatcherTimer);

  try {
    return await operation();
  } finally {
    libraryWatcherPaused = false;
  }
}

function cleanupTemporaryFile(filePath) {
  retryFileOperation(() => fs.rm(filePath, { force: true }), {
    retries: 8,
    delay: 150
  }).catch((error) => {
    console.warn(`Unable to remove temporary file ${filePath}`, error);
  });
}

async function retryFileOperation(operation, options = {}) {
  const retries = options.retries ?? 8;
  const delay = options.delay ?? 120;
  const label = options.label || "file-operation";
  const details = options.details || {};
  const retryableCodes = new Set(["EPERM", "EBUSY", "EACCES", "UNKNOWN"]);
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      await logError("file-operation:attempt-failed", error, {
        ...details,
        label,
        attempt: attempt + 1,
        maxAttempts: retries + 1
      });
      if (!retryableCodes.has(error.code) || attempt === retries) {
        throw error;
      }
      await wait(delay * (attempt + 1));
    }
  }

  throw lastError;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureLogFile() {
  await fs.mkdir(path.dirname(LOG_FILE_PATH), { recursive: true });
  await fs.appendFile(LOG_FILE_PATH, "", "utf8");
}

async function logInfo(event, details = {}) {
  await appendLog("info", event, { details });
}

async function logError(event, error, details = {}) {
  await appendLog("error", event, {
    details,
    error: serializeError(error)
  });
}

async function appendLog(level, event, payload = {}) {
  const entry = {
    time: new Date().toISOString(),
    level,
    event,
    ...payload
  };

  try {
    await fs.mkdir(path.dirname(LOG_FILE_PATH), { recursive: true });
    await fs.appendFile(LOG_FILE_PATH, `${JSON.stringify(entry)}\n`, "utf8");
  } catch (error) {
    console.error("Unable to write Gallerie log", error);
  }
}

function serializeError(error) {
  if (!error || typeof error !== "object") {
    return { message: String(error) };
  }

  return {
    name: error.name,
    message: error.message,
    code: error.code,
    errno: error.errno,
    syscall: error.syscall,
    path: error.path,
    dest: error.dest,
    stack: error.stack
  };
}

async function previewGalleryImages(sender, payload, job) {
  if (!payload || typeof payload !== "object") throw new Error("Previsualisation invalide");
  assertDownloadNotCancelled(job);

  const url = String(payload.url || "").trim();
  const galleryDlPath = String(payload.galleryDlPath || "").trim();
  const cookiesPath = String(payload.cookiesPath || "").trim();
  const cookiesMode = payload.cookiesMode === "firefox" ? "firefox" : (payload.cookiesMode === "file" ? "file" : "none");
  const command = galleryDlPath || "gallery-dl";
  const args = ["-g", url];

  validateDownloadUrl(url);
  addCookiesArgs(args, cookiesPath, cookiesMode);

  sender.send("download:progress", {
    percent: 0,
    text: "Recherche des images...",
    log: `Commande: ${command} ${formatLoggedArgs(args).join(" ")}\n`
  });

  const output = await runCommandCollect(command, args, sender, "gallery-dl", job);
  const urls = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^https?:\/\//i.test(line));

  const uniqueUrls = [...new Set(urls)];
  if (uniqueUrls.length === 0) {
    throw new Error("Aucune image detectee par gallery-dl");
  }

  return {
    items: uniqueUrls.map((itemUrl, index) => ({
      id: String(index),
      index: index + 1,
      name: getRemoteDisplayName(itemUrl, index + 1),
      url: itemUrl
    }))
  };
}

async function previewVideos(sender, payload, job) {
  if (!payload || typeof payload !== "object") throw new Error("Previsualisation invalide");
  assertDownloadNotCancelled(job);

  const url = String(payload.url || "").trim();
  const ytDlpPath = String(payload.ytDlpPath || "").trim();
  const cookiesPath = String(payload.cookiesPath || "").trim();
  const cookiesMode = payload.cookiesMode === "firefox" ? "firefox" : (payload.cookiesMode === "file" ? "file" : "none");
  const command = ytDlpPath || "yt-dlp";
  const args = getYtDlpPreviewArgs(url, cookiesPath, cookiesMode);

  validateDownloadUrl(url);

  sender.send("download:progress", {
    percent: 0,
    text: "Recherche des videos...",
    log: `Commande: ${command} ${formatLoggedArgs(args).join(" ")}\n`
  });

  const output = await runCommandCollect(command, args, sender, "yt-dlp", job);
  const entries = flattenPreviewEntries(parseJsonLines(output));
  const items = entries
    .map((entry, index) => createVideoPreviewItem(entry, index + 1, url))
    .filter((item) => item.url);

  const uniqueItems = dedupePreviewItems(items);
  if (uniqueItems.length === 0) {
    throw new Error("Aucune video detectee par yt-dlp");
  }

  return {
    items: uniqueItems
  };
}

async function downloadSelectedImages(sender, payload, job) {
  if (!currentLibraryRoot) throw new Error("Aucun dossier actif");
  if (!payload || typeof payload !== "object") throw new Error("Selection invalide");
  assertDownloadNotCancelled(job);

  const personPath = path.resolve(String(payload.personPath || ""));
  const selectedUrls = Array.isArray(payload.urls) ? payload.urls.filter((url) => typeof url === "string") : [];

  if (selectedUrls.length === 0) throw new Error("Aucune image selectionnee");
  ensureInside(currentLibraryRoot, personPath);

  const targetFolder = await getTargetMediaFolder(personPath, "images");
  const beforeFiles = await listMediaFiles(targetFolder, IMAGE_EXTENSIONS);
  const startNumber = await getNextMediaNumber(targetFolder);

  for (let index = 0; index < selectedUrls.length; index += 1) {
    assertDownloadNotCancelled(job);
    const url = selectedUrls[index];
    validateDownloadUrl(url);
    sender.send("download:progress", {
      percent: Math.round((index / selectedUrls.length) * 100),
      text: `Telechargement image ${index + 1}/${selectedUrls.length}`,
      log: `Telechargement direct: ${url}\n`
    });
    await downloadRemoteImage(url, targetFolder, String(startNumber + index), job);
  }

  const afterFiles = await listMediaFiles(targetFolder, IMAGE_EXTENSIONS);
  const createdFiles = [...afterFiles].filter((filePath) => !beforeFiles.has(filePath));

  sender.send("download:progress", {
    percent: 100,
    text: `${createdFiles.length} image(s) importee(s)`
  });

  return {
    personPath,
    mediaType: "images",
    createdFiles
  };
}

async function downloadSelectedVideos(sender, payload, job) {
  if (!currentLibraryRoot) throw new Error("Aucun dossier actif");
  if (!payload || typeof payload !== "object") throw new Error("Selection invalide");
  assertDownloadNotCancelled(job);

  const personPath = path.resolve(String(payload.personPath || ""));
  const ytDlpPath = String(payload.ytDlpPath || "").trim();
  const cookiesPath = String(payload.cookiesPath || "").trim();
  const cookiesMode = payload.cookiesMode === "firefox" ? "firefox" : (payload.cookiesMode === "file" ? "file" : "none");
  const selectedItems = Array.isArray(payload.items) ? payload.items.filter(Boolean) : [];

  if (selectedItems.length === 0) throw new Error("Aucune video selectionnee");
  ensureInside(currentLibraryRoot, personPath);

  const targetFolder = await getTargetMediaFolder(personPath, "videos");
  const beforeFiles = await listMediaFiles(targetFolder, VIDEO_EXTENSIONS);
  const startNumber = await getNextMediaNumber(targetFolder);
  const command = ytDlpPath || "yt-dlp";

  for (let index = 0; index < selectedItems.length; index += 1) {
    assertDownloadNotCancelled(job);
    const downloadInfo = getSelectedVideoDownloadInfo(selectedItems[index]);
    validateDownloadUrl(downloadInfo.url);
    const outputTemplate = path.join(targetFolder, `${startNumber + index}.%(ext)s`);
    const args = getYtDlpArgs(outputTemplate, downloadInfo.url, cookiesPath, cookiesMode, {
      playlistItems: downloadInfo.playlistItems
    });

    sender.send("download:progress", {
      percent: Math.round((index / selectedItems.length) * 100),
      text: `Telechargement video ${index + 1}/${selectedItems.length}`,
      log: `Commande: ${command} ${formatLoggedArgs(args).join(" ")}\nDossier cible: ${targetFolder}\n`
    });
    await runDownloader(command, args, sender, "yt-dlp", job);
  }

  const afterFiles = await listMediaFiles(targetFolder, VIDEO_EXTENSIONS);
  const createdFiles = [...afterFiles].filter((filePath) => !beforeFiles.has(filePath));

  if (createdFiles.length === 0) {
    sender.send("download:progress", {
      percent: 100,
      text: "Termine, mais aucune nouvelle video detectee",
      log: "\nAucune nouvelle video detectee dans le dossier cible apres yt-dlp.\n"
    });
  }

  return {
    personPath,
    mediaType: "videos",
    createdFiles
  };
}

async function downloadUrlToPerson(sender, payload, job) {
  if (!currentLibraryRoot) throw new Error("Aucun dossier actif");
  if (!payload || typeof payload !== "object") throw new Error("Telechargement invalide");
  assertDownloadNotCancelled(job);

  const url = String(payload.url || "").trim();
  const personPath = path.resolve(String(payload.personPath || ""));
  const ytDlpPath = String(payload.ytDlpPath || "").trim();
  const galleryDlPath = String(payload.galleryDlPath || "").trim();
  const cookiesPath = String(payload.cookiesPath || "").trim();
  const cookiesMode = payload.cookiesMode === "firefox" ? "firefox" : (payload.cookiesMode === "file" ? "file" : "none");
  const mediaType = payload.mediaType === "images" ? "images" : "videos";
  const allowedExtensions = mediaType === "images" ? IMAGE_EXTENSIONS : VIDEO_EXTENSIONS;

  validateDownloadUrl(url);
  ensureInside(currentLibraryRoot, personPath);

  const targetFolder = await getTargetMediaFolder(personPath, mediaType);
  const beforeFiles = await listMediaFiles(targetFolder, allowedExtensions);
  const outputTemplate = await getDownloadOutputTemplate(targetFolder, payload.fileName, mediaType);
  const command = mediaType === "images" ? galleryDlPath || "gallery-dl" : ytDlpPath || "yt-dlp";
  const args = mediaType === "images"
    ? getGalleryDlArgs(targetFolder, outputTemplate, url, cookiesPath, cookiesMode)
    : getYtDlpArgs(outputTemplate, url, cookiesPath, cookiesMode);
  const toolName = mediaType === "images" ? "gallery-dl" : "yt-dlp";

  sender.send("download:progress", {
    percent: 0,
    text: `${toolName} demarre`,
    log: `Commande: ${command} ${formatLoggedArgs(args).join(" ")}\nDossier cible: ${targetFolder}\n`
  });
  await runDownloader(command, args, sender, toolName, job);
  const afterFiles = await listMediaFiles(targetFolder, allowedExtensions);
  const createdFiles = [...afterFiles].filter((filePath) => !beforeFiles.has(filePath));

  if (createdFiles.length === 0) {
    const label = mediaType === "images" ? "image" : "video";
    sender.send("download:progress", {
      percent: 100,
      text: `Termine, mais aucun nouveau fichier ${label} detecte`,
      log: `\nAucun nouveau fichier ${label} detecte dans le dossier cible apres ${toolName}.\nSi le log indique 0 element ou aucun telechargement, le lien ne donne aucun media telechargeable sans cookies/connexion, ou le post ne contient pas le type choisi.\n`
    });
  }

  return {
    personPath,
    mediaType,
    createdFiles
  };
}

function getYtDlpArgs(outputTemplate, url, cookiesPath, cookiesMode, options = {}) {
  const args = [
    "--windows-filenames",
    "--newline",
    "-f",
    "bv*+ba/best",
    "--merge-output-format",
    "mp4",
    "-o",
    outputTemplate
  ];

  if (options.playlistItems) {
    args.push("--playlist-items", String(options.playlistItems));
  } else {
    args.push("--no-playlist");
  }

  args.push(url);
  addCookiesArgs(args, cookiesPath, cookiesMode);
  return args;
}

function getYtDlpPreviewArgs(url, cookiesPath, cookiesMode) {
  const args = [
    "--flat-playlist",
    "--dump-json",
    url
  ];
  addCookiesArgs(args, cookiesPath, cookiesMode);
  return args;
}

function getGalleryDlArgs(targetFolder, outputTemplate, url, cookiesPath, cookiesMode) {
  const args = [
    "--no-part",
    "-D",
    targetFolder,
    "-f",
    outputTemplate,
    url
  ];
  addCookiesArgs(args, cookiesPath, cookiesMode);
  return args;
}

function addCookiesArgs(args, cookiesPath, cookiesMode) {
  if (cookiesMode === "firefox") {
    args.splice(args.length - 1, 0, "--cookies-from-browser", "firefox");
    return;
  }

  if (cookiesMode !== "file" || !cookiesPath) return;

  args.splice(args.length - 1, 0, "--cookies", cookiesPath);
}

function formatLoggedArgs(args) {
  const loggedArgs = [];

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--cookies" && index + 1 < args.length) {
      loggedArgs.push("--cookies", "[cookies.txt]");
      index += 1;
      continue;
    }
    if (arg === "--cookies-from-browser" && index + 1 < args.length) {
      loggedArgs.push("--cookies-from-browser", args[index + 1]);
      index += 1;
      continue;
    }

    loggedArgs.push(arg.includes(" ") ? `"${arg}"` : arg);
  }

  return loggedArgs;
}

async function withDownloadJob(sender, task) {
  const previousJob = activeDownloadJobs.get(sender.id);
  if (previousJob) {
    previousJob.cancelled = true;
    for (const child of previousJob.children) {
      terminateChildProcess(child);
    }
  }

  const job = {
    cancelled: false,
    children: new Set(),
    abortControllers: new Set()
  };
  activeDownloadJobs.set(sender.id, job);

  try {
    return await task(job);
  } finally {
    if (activeDownloadJobs.get(sender.id) === job) {
      activeDownloadJobs.delete(sender.id);
    }
  }
}

function assertDownloadNotCancelled(job) {
  if (job && job.cancelled) {
    throw new Error("Operation annulee");
  }
}

function terminateChildProcess(child) {
  if (!child || child.killed) return;

  if (process.platform === "win32" && child.pid) {
    const killer = spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
      windowsHide: true
    });
    killer.on("error", () => {
      child.kill("SIGTERM");
    });
    return;
  }

  child.kill("SIGTERM");
}

function resolvePackagedExecutablePath(executablePath) {
  if (!executablePath) return "";
  return executablePath.replace(/app\.asar([/\\])/i, "app.asar.unpacked$1");
}

function runProcess(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true
    });
    let errorOutput = "";

    child.stderr.on("data", (chunk) => {
      errorOutput += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(errorOutput || `Process exited with code ${code}`));
    });
  });
}

function runDownloader(command, args, sender, toolName, job) {
  return new Promise((resolve, reject) => {
    assertDownloadNotCancelled(job);
    const child = spawn(command, args, {
      windowsHide: true
    });
    let output = "";
    let settled = false;
    if (job) job.children.add(child);

    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      output += text;
      emitDownloadProgress(sender, text);
    });

    child.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      output += text;
      emitDownloadProgress(sender, text);
    });

    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      if (job) job.children.delete(child);
      if (job && job.cancelled) {
        reject(new Error("Operation annulee"));
        return;
      }
      reject(new Error(`${toolName} indisponible: ${error.message}`));
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      if (job) job.children.delete(child);
      if (job && job.cancelled) {
        reject(new Error("Operation annulee"));
        return;
      }

      if (code === 0) {
        sender.send("download:progress", { percent: 100, text: "Telechargement termine" });
        resolve();
        return;
      }

      reject(new Error(getDownloaderErrorMessage(output)));
    });
  });
}

function runCommandCollect(command, args, sender, toolName, job) {
  return new Promise((resolve, reject) => {
    assertDownloadNotCancelled(job);
    const child = spawn(command, args, {
      windowsHide: true
    });
    let output = "";
    let settled = false;
    if (job) job.children.add(child);

    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      output += text;
      emitDownloadProgress(sender, text);
    });

    child.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      output += text;
      emitDownloadProgress(sender, text);
    });

    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      if (job) job.children.delete(child);
      if (job && job.cancelled) {
        reject(new Error("Operation annulee"));
        return;
      }
      reject(new Error(`${toolName} indisponible: ${error.message}`));
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      if (job) job.children.delete(child);
      if (job && job.cancelled) {
        reject(new Error("Operation annulee"));
        return;
      }

      if (code === 0) {
        resolve(output);
        return;
      }

      reject(new Error(getDownloaderErrorMessage(output)));
    });
  });
}

function emitDownloadProgress(sender, text) {
  const match = text.match(/\[download\]\s+([0-9]+(?:\.[0-9]+)?)%/);
  sender.send("download:progress", {
    percent: match ? Number(match[1]) : null,
    text: text.trim().split(/\r?\n/).filter(Boolean).slice(-1)[0] || "Telechargement...",
    log: text
  });
}

async function downloadRemoteImage(url, targetFolder, baseName, job) {
  assertDownloadNotCancelled(job);
  const controller = new AbortController();
  if (job) job.abortControllers.add(controller);

  let response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });
  } catch (error) {
    if (job && job.cancelled) throw new Error("Operation annulee");
    throw error;
  } finally {
    if (job) job.abortControllers.delete(controller);
  }

  assertDownloadNotCancelled(job);
  if (!response.ok) throw new Error(`Telechargement image impossible: HTTP ${response.status}`);

  const contentType = response.headers.get("content-type") || "";
  if (contentType && !contentType.toLowerCase().startsWith("image/")) {
    throw new Error(`Le fichier selectionne n'est pas une image (${contentType})`);
  }

  let bytes;
  try {
    bytes = Buffer.from(await response.arrayBuffer());
  } catch (error) {
    if (job && job.cancelled) throw new Error("Operation annulee");
    throw error;
  }
  assertDownloadNotCancelled(job);
  const extension = getImageExtensionFromResponse(url, response);
  const targetName = await getAvailableImageName(targetFolder, baseName, extension);
  await fs.writeFile(path.join(targetFolder, targetName), bytes);
}

async function getAvailableImageName(folderPath, baseName, extension) {
  let candidate = `${baseName}${extension}`;
  let index = 1;

  while (await fileExists(path.join(folderPath, candidate))) {
    candidate = `${baseName} (${index})${extension}`;
    index += 1;
  }

  return candidate;
}

function getImageExtensionFromResponse(url, response) {
  const pathnameExtension = path.extname(new URL(url).pathname).toLowerCase();
  if (IMAGE_EXTENSIONS.has(pathnameExtension)) return pathnameExtension;

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("png")) return ".png";
  if (contentType.includes("webp")) return ".webp";
  if (contentType.includes("gif")) return ".gif";
  if (contentType.includes("bmp")) return ".bmp";
  if (contentType.includes("avif")) return ".avif";
  return ".jpg";
}

function getRemoteDisplayName(url, index) {
  try {
    const basename = path.basename(new URL(url).pathname);
    return basename || `Image ${index}`;
  } catch {
    return `Image ${index}`;
  }
}

function parseJsonLines(output) {
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("{") && line.endsWith("}"))
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function flattenPreviewEntries(entries) {
  return entries.flatMap((entry) => {
    if (Array.isArray(entry.entries) && entry.entries.length > 0) {
      return entry.entries.filter(Boolean);
    }
    return [entry];
  });
}

function createVideoPreviewItem(entry, index, fallbackUrl) {
  const downloadUrl = getVideoPreviewUrl(entry, fallbackUrl);
  const playlistUrl = getPlaylistPreviewUrl(entry);
  const playlistIndex = getPlaylistIndex(entry);
  const title = String(entry.title || entry.fulltitle || entry.id || `Video ${index}`);
  const duration = getVideoDurationLabel(entry);
  const thumbnail = getVideoThumbnail(entry);
  const url = playlistUrl && playlistIndex ? playlistUrl : downloadUrl;

  return {
    id: String(index - 1),
    index,
    name: title,
    title,
    url,
    downloadUrl,
    playlistUrl,
    playlistIndex,
    uniqueKey: getVideoPreviewUniqueKey(entry, url, playlistUrl, playlistIndex),
    thumbnail,
    duration
  };
}

function getSelectedVideoDownloadInfo(item) {
  const playlistUrl = String(item.playlistUrl || "").trim();
  const playlistIndex = Number(item.playlistIndex);
  if (/^https?:\/\//i.test(playlistUrl) && Number.isInteger(playlistIndex) && playlistIndex > 0) {
    return {
      url: playlistUrl,
      playlistItems: String(playlistIndex)
    };
  }

  return {
    url: String(item.downloadUrl || item.url || "").trim(),
    playlistItems: ""
  };
}

function getPlaylistPreviewUrl(entry) {
  const playlistUrl = String(entry.playlist_webpage_url || "").trim();
  return /^https?:\/\//i.test(playlistUrl) ? playlistUrl : "";
}

function getPlaylistIndex(entry) {
  const index = Number(entry.playlist_index || entry.playlist_autonumber);
  return Number.isInteger(index) && index > 0 ? index : null;
}

function getVideoPreviewUniqueKey(entry, url, playlistUrl, playlistIndex) {
  if (playlistUrl && playlistIndex) return `${playlistUrl}#${playlistIndex}`;

  const extractor = String(entry.extractor_key || entry.extractor || "").toLowerCase();
  const id = String(entry.id || entry.display_id || "").trim();
  if (extractor && id) return `${extractor}:${id}`;

  return url;
}

function getVideoPreviewUrl(entry, fallbackUrl) {
  const candidate = String(entry.webpage_url || entry.original_url || entry.url || "").trim();
  if (/^https?:\/\//i.test(candidate)) return candidate;

  const extractor = String(entry.ie_key || entry.extractor_key || entry.extractor || "").toLowerCase();
  const id = String(entry.id || entry.url || "").trim();
  if (extractor.includes("youtube") && /^[A-Za-z0-9_-]{11}$/.test(id)) {
    return `https://www.youtube.com/watch?v=${id}`;
  }

  return /^https?:\/\//i.test(fallbackUrl) ? fallbackUrl : "";
}

function getVideoThumbnail(entry) {
  if (typeof entry.thumbnail === "string" && entry.thumbnail) return entry.thumbnail;
  if (!Array.isArray(entry.thumbnails) || entry.thumbnails.length === 0) return "";

  const thumbnail = [...entry.thumbnails].reverse().find((item) => item && typeof item.url === "string" && item.url);
  return thumbnail ? thumbnail.url : "";
}

function getVideoDurationLabel(entry) {
  if (typeof entry.duration_string === "string" && entry.duration_string) return entry.duration_string;
  const duration = Number(entry.duration);
  if (!Number.isFinite(duration) || duration <= 0) return "";

  const totalSeconds = Math.round(duration);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function dedupePreviewItems(items) {
  const seen = new Set();
  const uniqueItems = [];

  for (const item of items) {
    const key = item.uniqueKey || item.url;
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueItems.push({
      ...item,
      id: String(uniqueItems.length),
      index: uniqueItems.length + 1
    });
  }

  return uniqueItems;
}

function getDownloaderErrorMessage(output) {
  const lines = output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const errorLine = [...lines].reverse().find((line) => /error|unsupported|failed/i.test(line));
  return errorLine || "Le telechargement a echoue";
}

async function getDownloadOutputTemplate(targetFolder, fileName, mediaType) {
  const rawName = String(fileName || "").trim();
  const allowedExtensions = mediaType === "images" ? IMAGE_EXTENSIONS : VIDEO_EXTENSIONS;

  if (!rawName) {
    const nextNumber = await getNextMediaNumber(targetFolder);
    return mediaType === "images"
      ? `${nextNumber}.{extension}`
      : path.join(targetFolder, `${nextNumber}.%(ext)s`);
  }

  const baseName = sanitizeMediaBaseName(path.parse(rawName).name || rawName);
  const availableBase = await getAvailableMediaBase(targetFolder, baseName, allowedExtensions);
  return mediaType === "images"
    ? `${availableBase}_{num}.{extension}`
    : path.join(targetFolder, `${availableBase}.%(ext)s`);
}

async function getAvailableMediaBase(folderPath, baseName, allowedExtensions) {
  let candidate = baseName;
  let index = 1;

  while (await mediaBaseExists(folderPath, candidate, allowedExtensions)) {
    candidate = `${baseName} (${index})`;
    index += 1;
  }

  return candidate;
}

async function getNextMediaNumber(folderPath) {
  const numberedFiles = await listNumberedMediaFiles(folderPath);
  if (numberedFiles.length === 0) return 1;
  return Math.max(...numberedFiles.map((file) => file.number)) + 1;
}

async function compactMediaFolder(folderPath, preferredExtension) {
  const numberedFiles = await listNumberedMediaFiles(folderPath);
  if (numberedFiles.length === 0) return;

  const sortedFiles = numberedFiles.sort((a, b) => a.number - b.number);
  const moves = sortedFiles
    .map((file, index) => ({
      from: file.path,
      to: path.join(folderPath, `${index + 1}${file.extension || preferredExtension}`)
    }))
    .filter((move) => move.from !== move.to);

  if (moves.length === 0) return;

  const temporaryMoves = [];
  for (const move of moves) {
    const temporaryPath = path.join(folderPath, `.gallerie-renaming-${Date.now()}-${temporaryMoves.length}${path.extname(move.from)}`);
    await fs.rename(move.from, temporaryPath);
    temporaryMoves.push({
      from: temporaryPath,
      to: move.to
    });
  }

  for (const move of temporaryMoves) {
    await fs.rename(move.from, move.to);
  }
}

async function listNumberedMediaFiles(folderPath) {
  const entries = await fs.readdir(folderPath, { withFileTypes: true }).catch(() => []);
  const files = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const parsed = path.parse(entry.name);
    if (!/^\d+$/.test(parsed.name)) continue;
    files.push({
      number: Number(parsed.name),
      extension: parsed.ext.toLowerCase(),
      path: path.join(folderPath, entry.name)
    });
  }

  return files;
}

async function mediaBaseExists(folderPath, baseName, allowedExtensions) {
  for (const extension of allowedExtensions) {
    if (await fileExists(path.join(folderPath, `${baseName}${extension}`))) {
      return true;
    }
  }

  return false;
}

async function listMediaFiles(folderPath, allowedExtensions) {
  const files = new Set();
  const entries = await fs.readdir(folderPath, { withFileTypes: true }).catch(() => []);

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const extension = path.extname(entry.name).toLowerCase();
    if (!allowedExtensions.has(extension)) continue;
    files.add(path.join(folderPath, entry.name));
  }

  return files;
}

function validateDownloadUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("URL invalide");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("URL invalide");
  }
}

async function createPersonFolder(payload) {
  if (!currentLibraryRoot) throw new Error("Aucun dossier actif");
  const name = sanitizeFolderName(payload?.name);
  const personPath = path.join(currentLibraryRoot, name);

  if (await fileExists(personPath)) {
    throw new Error("Un acteur avec ce nom existe deja");
  }

  await fs.mkdir(path.join(personPath, "images"), { recursive: true });
  await fs.mkdir(path.join(personPath, "videos"), { recursive: true });

  return { personPath };
}

async function importMediaFile(payload) {
  if (!currentLibraryRoot) throw new Error("Aucun dossier actif");
  if (!payload || typeof payload !== "object") throw new Error("Import invalide");

  const sourcePath = path.resolve(String(payload.sourcePath || ""));
  const personPath = path.resolve(String(payload.personPath || ""));
  const mediaType = payload.mediaType === "videos" ? "videos" : "images";
  const allowedExtensions = mediaType === "videos" ? VIDEO_EXTENSIONS : IMAGE_EXTENSIONS;
  const sourceExtension = path.extname(sourcePath).toLowerCase();

  if (!allowedExtensions.has(sourceExtension)) {
    throw new Error("Le fichier ne correspond pas au type choisi");
  }

  ensureInside(currentLibraryRoot, personPath);
  const sourceStat = await fs.stat(sourcePath);
  if (!sourceStat.isFile()) throw new Error("Fichier source introuvable");

  const targetFolder = await getTargetMediaFolder(personPath, mediaType);
  const targetName = sanitizeImportName(payload.fileName, sourceExtension, allowedExtensions);
  const targetPath = await getAvailableTargetPath(targetFolder, targetName);

  await fs.copyFile(sourcePath, targetPath);

  return {
    path: targetPath,
    mediaType
  };
}

function sanitizeFolderName(name) {
  const cleanName = String(name || "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/g, "");

  if (!cleanName) {
    throw new Error("Nom invalide");
  }

  return cleanName;
}

async function getTargetMediaFolder(personPath, mediaType) {
  const expectedNames = MEDIA_FOLDER_NAMES[mediaType];
  const defaultName = mediaType === "videos" ? "videos" : "images";
  const entries = await fs.readdir(personPath, { withFileTypes: true }).catch(() => []);
  const existing = entries.find((entry) => {
    return entry.isDirectory() && expectedNames.has(entry.name.trim().toLowerCase());
  });
  const folderPath = path.join(personPath, existing?.name || defaultName);
  await fs.mkdir(folderPath, { recursive: true });
  return folderPath;
}

function sanitizeImportName(fileName, fallbackExtension, allowedExtensions) {
  const parsed = path.parse(String(fileName || "").trim());
  const base = sanitizeMediaBaseName(parsed.name || "media");
  const extension = parsed.ext ? parsed.ext.toLowerCase() : fallbackExtension;

  if (!allowedExtensions.has(extension)) {
    throw new Error("Extension non supportee");
  }

  return `${base}${extension}`;
}

function sanitizeMediaBaseName(name) {
  return String(name || "media")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/g, "") || "media";
}

async function getAvailableTargetPath(folderPath, fileName) {
  const parsed = path.parse(fileName);
  let candidate = path.join(folderPath, fileName);
  let index = 1;

  while (await fileExists(candidate)) {
    candidate = path.join(folderPath, `${parsed.name} (${index})${parsed.ext}`);
    index += 1;
  }

  return candidate;
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function ensureInside(rootPath, candidatePath) {
  const relative = path.relative(path.resolve(rootPath), path.resolve(candidatePath));
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("Dossier cible invalide");
  }
}

function getMediaTypeFromExtension(extension) {
  if (IMAGE_EXTENSIONS.has(extension)) return "images";
  if (VIDEO_EXTENSIONS.has(extension)) return "videos";
  return null;
}

function getImportExtensions() {
  return [...IMAGE_EXTENSIONS, ...VIDEO_EXTENSIONS].map(stripDot);
}

function stripDot(extension) {
  return extension.replace(/^\./, "");
}
