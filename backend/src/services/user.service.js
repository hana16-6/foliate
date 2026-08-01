import fs from 'node:fs/promises';
import path from 'node:path';

import { AVATARS_DIR, AVATARS_ROUTE } from '../config/paths.js';
import { User } from '../models/index.js';
import { NotFoundError } from '../utils/errors.utils.js';
import logger from '../utils/logger.utils.js';

/**
 * Removes an avatar file from disk.
 *
 * Failures are logged, never thrown: a leftover orphan file is a much smaller
 * problem than a failed request, and the file may legitimately be gone already.
 */
async function removeAvatarFile(avatarUrl) {
  if (!avatarUrl?.startsWith(`${AVATARS_ROUTE}/`)) {
    return;
  }

  // Resolve through basename so a crafted stored value cannot escape the
  // avatars directory.
  const filename = path.basename(avatarUrl);
  const absolutePath = path.join(AVATARS_DIR, filename);

  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      logger.warn(`Could not delete avatar ${filename}`, error);
    }
  }
}

async function findUserOrFail(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return user;
}

/**
 * Points the user at a newly uploaded file and deletes the previous one.
 *
 * @param {{ userId: string, filename: string }} input
 */
async function setAvatar({ userId, filename }) {
  const user = await findUserOrFail(userId);
  const previousAvatarUrl = user.avatarUrl;

  user.avatarUrl = `${AVATARS_ROUTE}/${filename}`;
  await user.save();

  if (previousAvatarUrl && previousAvatarUrl !== user.avatarUrl) {
    await removeAvatarFile(previousAvatarUrl);
  }

  return user;
}

/** Clears the avatar and deletes the file. */
async function clearAvatar(userId) {
  const user = await findUserOrFail(userId);
  const previousAvatarUrl = user.avatarUrl;

  user.avatarUrl = null;
  await user.save();

  await removeAvatarFile(previousAvatarUrl);

  return user;
}

/**
 * @param {{ userId: string, name?: string }} input
 */
async function updateProfile({ userId, name }) {
  const user = await findUserOrFail(userId);

  if (name !== undefined) {
    user.name = name;
  }

  await user.save();

  return user;
}

export default { clearAvatar, removeAvatarFile, setAvatar, updateProfile };
