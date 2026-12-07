const fs = require('fs/promises');
const path = require('path');
const { eventUploadDirectory } = require('../middlewares/eventUpload');

async function removeUploadedEventImage(file) {
  if (!file?.path) return;
  try {
    await fs.unlink(file.path);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Failed to remove orphaned event image:', error);
    }
  }
}

async function removeEventImageByUrl(imageUrl, { ignoreErrors = false } = {}) {
  if (!imageUrl) return;
  try {
    const parsed = new URL(imageUrl, 'http://localhost');
    const filename = path.basename(parsed.pathname);
    if (!filename || filename === '.' || filename === '..') return;
    const uploadRoot = path.resolve(eventUploadDirectory);
    const target = path.resolve(uploadRoot, filename);
    if (!target.startsWith(`${uploadRoot}${path.sep}`)) return;
    await fs.unlink(target);
  } catch (error) {
    if (error.code === 'ENOENT') return;
    if (ignoreErrors) {
      console.error('Failed to remove event image:', error);
      return;
    }
    throw error;
  }
}

module.exports = { removeUploadedEventImage, removeEventImageByUrl };
