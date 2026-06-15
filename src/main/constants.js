const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".avif"]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".webm", ".ogg", ".mov", ".m4v", ".mkv", ".avi"]);

const MEDIA_FOLDER_NAMES = {
  images: new Set(["images", "image", "photos", "photo", "pictures", "pics"]),
  videos: new Set(["videos", "video", "films", "movies"])
};

module.exports = {
  IMAGE_EXTENSIONS,
  MEDIA_FOLDER_NAMES,
  VIDEO_EXTENSIONS
};
