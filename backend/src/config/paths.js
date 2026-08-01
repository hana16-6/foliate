import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ESM has no __dirname; derive the project root from this file's location
// (src/config/paths.js → two levels up).
const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));

const PROJECT_ROOT = path.resolve(CURRENT_DIR, '..', '..');
const UPLOADS_DIR = path.join(PROJECT_ROOT, 'uploads');
const AVATARS_DIR = path.join(UPLOADS_DIR, 'avatars');

/** URL prefix the static handler is mounted on. */
const UPLOADS_ROUTE = '/uploads';
const AVATARS_ROUTE = `${UPLOADS_ROUTE}/avatars`;

/** Multer will not create the destination directory itself. */
function ensureUploadDirectories() {
  fs.mkdirSync(AVATARS_DIR, { recursive: true });
}

export {
  AVATARS_DIR,
  AVATARS_ROUTE,
  ensureUploadDirectories,
  PROJECT_ROOT,
  UPLOADS_DIR,
  UPLOADS_ROUTE,
};
