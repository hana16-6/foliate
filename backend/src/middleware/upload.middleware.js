import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';

import { AVATARS_DIR, ensureUploadDirectories } from '../config/paths.js';
import { BadRequestError } from '../utils/errors.utils.js';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

ensureUploadDirectories();

const storage = multer.diskStorage({
  destination(_req, _file, callback) {
    callback(null, AVATARS_DIR);
  },
  filename(_req, file, callback) {
    // The client's filename is never reused — it is attacker-controlled and a
    // path-traversal risk. The extension comes from the allow-list, not from
    // the upload.
    const extension = ALLOWED_MIME_TYPES.get(file.mimetype) ?? '.bin';

    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

function fileFilter(_req, file, callback) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return callback(
      new BadRequestError(
        `Unsupported image type "${file.mimetype}". Use JPEG, PNG, WebP or GIF.`,
        [{ field: 'avatar', message: 'Unsupported image type' }]
      )
    );
  }

  return callback(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_AVATAR_BYTES, files: 1 },
});

/** Accepts a single `avatar` file field. */
const uploadAvatar = upload.single('avatar');

export { MAX_AVATAR_BYTES, uploadAvatar };
export default uploadAvatar;
