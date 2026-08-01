import userService from '../services/user.service.js';
import { BadRequestError } from '../utils/errors.utils.js';
import { sendSuccess } from '../utils/response.utils.js';

/** PATCH /api/users/me */
async function updateMe(req, res) {
  const user = await userService.updateProfile({ userId: req.user.id, name: req.body.name });

  return sendSuccess(res, { data: user, message: 'Profile updated' });
}

/** POST /api/users/me/avatar — multipart/form-data, field name `avatar`. */
async function uploadAvatar(req, res) {
  if (!req.file) {
    throw new BadRequestError('No image was uploaded', [
      { field: 'avatar', message: 'An image file is required' },
    ]);
  }

  const user = await userService.setAvatar({
    userId: req.user.id,
    filename: req.file.filename,
  });

  return sendSuccess(res, { data: user, message: 'Profile picture updated' });
}

/** DELETE /api/users/me/avatar */
async function removeAvatar(req, res) {
  const user = await userService.clearAvatar(req.user.id);

  return sendSuccess(res, { data: user, message: 'Profile picture removed' });
}

export default { removeAvatar, updateMe, uploadAvatar };
