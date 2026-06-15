const fs = require("fs/promises");
const path = require("path");

function createSettingsStore(settingsPath) {
  async function readSettings() {
    try {
      const data = await fs.readFile(settingsPath, "utf8");
      return JSON.parse(data);
    } catch {
      return {};
    }
  }

  async function saveSettings(nextSettings) {
    const currentSettings = await readSettings();
    const mergedSettings = {
      ...currentSettings,
      ...nextSettings
    };

    await fs.mkdir(path.dirname(settingsPath), { recursive: true });
    await fs.writeFile(settingsPath, JSON.stringify(mergedSettings, null, 2), "utf8");
  }

  return {
    readSettings,
    saveSettings
  };
}

module.exports = {
  createSettingsStore
};
