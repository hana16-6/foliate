/**
 * Escapes regular-expression metacharacters so user input can be embedded in a
 * `RegExp` literally. Without this a search for "c++" throws, and a search for
 * ".*" would match every document.
 *
 * @param {string} value
 * @returns {string}
 */
function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export { escapeRegExp };
