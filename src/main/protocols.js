const fs = require("fs/promises");
const nodeFs = require("fs");
const crypto = require("crypto");
const path = require("path");
const { spawn } = require("child_process");
const { Readable } = require("stream");
const ffmpegPath = require("ffmpeg-static");
const ffprobeStatic = require("ffprobe-static");
const sharp = require("sharp");
const { getMimeType } = require("./mime");

const ffmpegExecutablePath = resolvePackagedExecutablePath(ffmpegPath);
const ffprobePath = resolvePackagedExecutablePath(ffprobeStatic.path);

function registerSchemesAsPrivileged(protocol) {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: "gallerie",
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true
      }
    },
    {
      scheme: "gallerie-media",
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true
      }
    },
    {
      scheme: "gallerie-thumb",
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true
      }
    },
    {
      scheme: "gallerie-video-thumb",
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true
      }
    }
  ]);
}

function registerRendererProtocol(protocol, rendererRoot) {
  protocol.handle("gallerie", async (request) => {
    const url = new URL(request.url);
    const requestedPath = decodeURIComponent(url.pathname.replace(/^\/+/, "")) || "index.html";
    const filePath = path.resolve(rendererRoot, requestedPath);

    if (!filePath.startsWith(rendererRoot)) {
      return new Response("Forbidden", { status: 403 });
    }

    try {
      const data = await fs.readFile(filePath);
      return new Response(data, {
        headers: {
          "content-type": getMimeType(filePath)
        }
      });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  });
}

function registerThumbnailProtocol(protocol, getCurrentLibraryRoot, getThumbnailCacheRoot) {
  protocol.handle("gallerie-thumb", async (request) => {
    const filePath = mediaUrlToFilePath(request.url);
    const currentLibraryRoot = getCurrentLibraryRoot();

    if (!filePath || !currentLibraryRoot || !isPathInside(filePath, currentLibraryRoot)) {
      return new Response("Forbidden", { status: 403 });
    }

    try {
      const thumbnailPath = await getThumbnailPath(filePath, getThumbnailCacheRoot());
      return new Response(Readable.toWeb(nodeFs.createReadStream(thumbnailPath)), {
        headers: {
          "content-type": "image/webp",
          "cache-control": "private, max-age=31536000"
        }
      });
    } catch {
      return streamOriginalFile(filePath);
    }
  });
}

function registerVideoThumbnailProtocol(protocol, getCurrentLibraryRoot, getThumbnailCacheRoot) {
  protocol.handle("gallerie-video-thumb", async (request) => {
    const filePath = mediaUrlToFilePath(request.url);
    const currentLibraryRoot = getCurrentLibraryRoot();

    if (!filePath || !currentLibraryRoot || !isPathInside(filePath, currentLibraryRoot)) {
      return new Response("Forbidden", { status: 403 });
    }

    try {
      const thumbnailPath = await getVideoThumbnailPath(filePath, getThumbnailCacheRoot());
      return new Response(Readable.toWeb(nodeFs.createReadStream(thumbnailPath)), {
        headers: {
          "content-type": "image/webp",
          "cache-control": "private, max-age=31536000"
        }
      });
    } catch (error) {
      console.error("Video thumbnail generation failed", error);
      return new Response("Not found", { status: 404 });
    }
  });
}

function registerMediaProtocol(protocol, getCurrentLibraryRoot) {
  protocol.handle("gallerie-media", async (request) => {
    const filePath = mediaUrlToFilePath(request.url);
    const currentLibraryRoot = getCurrentLibraryRoot();

    if (!filePath || !currentLibraryRoot || !isPathInside(filePath, currentLibraryRoot)) {
      return new Response("Forbidden", { status: 403 });
    }

    try {
      const stat = await fs.stat(filePath);
      const range = request.headers.get("range");
      const contentType = getMimeType(filePath);
      const headers = {
        "content-type": contentType,
        "cache-control": "no-store"
      };

      if (contentType.startsWith("image/")) {
        const data = await fs.readFile(filePath);
        headers["content-length"] = String(data.length);
        return new Response(data, { headers });
      }

      headers["accept-ranges"] = "bytes";

      if (range) {
        const { start, end } = parseRange(range, stat.size);
        headers["content-range"] = `bytes ${start}-${end}/${stat.size}`;
        headers["content-length"] = String(end - start + 1);

        return new Response(Readable.toWeb(nodeFs.createReadStream(filePath, { start, end })), {
          status: 206,
          headers
        });
      }

      headers["content-length"] = String(stat.size);

      return new Response(Readable.toWeb(nodeFs.createReadStream(filePath)), {
        headers
      });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  });
}

async function getThumbnailPath(filePath, cacheRoot) {
  const stat = await fs.stat(filePath);
  const key = crypto
    .createHash("sha256")
    .update(`${filePath}:${stat.size}:${stat.mtimeMs}`)
    .digest("hex");
  const thumbnailPath = path.join(cacheRoot, `${key}.webp`);

  try {
    await fs.access(thumbnailPath);
    return thumbnailPath;
  } catch {
    await fs.mkdir(cacheRoot, { recursive: true });
    const imageBuffer = await fs.readFile(filePath);
    await sharp(imageBuffer, { animated: false })
      .rotate()
      .resize({
        width: 640,
        height: 640,
        fit: "inside",
        withoutEnlargement: true
      })
      .webp({ quality: 78 })
      .toFile(thumbnailPath);
    return thumbnailPath;
  }
}

async function getVideoThumbnailPath(filePath, cacheRoot) {
  if (!ffmpegExecutablePath) throw new Error("FFmpeg indisponible");

  const stat = await fs.stat(filePath);
  const key = crypto
    .createHash("sha256")
    .update(`video:${filePath}:${stat.size}:${stat.mtimeMs}`)
    .digest("hex");
  const thumbnailPath = path.join(cacheRoot, `${key}.webp`);

  try {
    await fs.access(thumbnailPath);
    return thumbnailPath;
  } catch {
    await fs.mkdir(cacheRoot, { recursive: true });
    const duration = await getVideoDuration(filePath);
    const seekTime = getThumbnailSeekTime(duration);
    await runProcess(ffmpegExecutablePath, [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-ss",
      String(seekTime),
      "-i",
      filePath,
      "-frames:v",
      "1",
      "-vf",
      "scale=640:640:force_original_aspect_ratio=decrease",
      "-f",
      "webp",
      thumbnailPath
    ]);
    return thumbnailPath;
  }
}

async function getVideoDuration(filePath) {
  if (!ffprobePath) return 0;

  try {
    const output = await runProcess(ffprobePath, [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "json",
      filePath
    ]);
    const data = JSON.parse(output || "{}");
    const duration = Number(data.format && data.format.duration);
    return Number.isFinite(duration) ? duration : 0;
  } catch {
    return 0;
  }
}

function resolvePackagedExecutablePath(executablePath) {
  if (!executablePath) return "";
  return executablePath.replace(/app\.asar([/\\])/i, "app.asar.unpacked$1");
}

function getThumbnailSeekTime(duration) {
  if (!Number.isFinite(duration) || duration <= 0) return 1;
  return Math.max(0.4, Math.min(duration * 0.2, 12));
}

function runProcess(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true
    });
    let output = "";
    let errorOutput = "";

    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      errorOutput += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve(output);
        return;
      }
      reject(new Error(errorOutput || `Process exited with code ${code}`));
    });
  });
}

async function streamOriginalFile(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return new Response(Readable.toWeb(nodeFs.createReadStream(filePath)), {
      headers: {
        "content-type": getMimeType(filePath),
        "content-length": String(stat.size)
      }
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

function mediaUrlToFilePath(urlValue) {
  try {
    const url = new URL(urlValue);
    const encoded = url.pathname.replace(/^\/+/, "");
    return path.resolve(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function isPathInside(filePath, rootPath) {
  const normalizedFile = path.resolve(filePath).toLowerCase();
  const normalizedRoot = path.resolve(rootPath).toLowerCase();
  const relativePath = path.relative(normalizedRoot, normalizedFile);

  return relativePath === "" || (!relativePath.startsWith("..") && !path.isAbsolute(relativePath));
}

function parseRange(range, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);

  if (!match) {
    return { start: 0, end: size - 1 };
  }

  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Number(match[2]) : size - 1;

  return {
    start: Math.min(start, size - 1),
    end: Math.min(Math.max(end, start), size - 1)
  };
}

module.exports = {
  registerMediaProtocol,
  registerRendererProtocol,
  registerThumbnailProtocol,
  registerVideoThumbnailProtocol,
  registerSchemesAsPrivileged
};
