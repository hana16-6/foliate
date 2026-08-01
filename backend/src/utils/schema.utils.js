/**
 * Shared Mongoose schema helpers.
 *
 * Every model in this project serialises the same way: `_id` becomes a string
 * `id`, and Mongo bookkeeping fields never leave the process. The frontend
 * types (`BaseEntity` in `frontend/src/types/common.d.ts`) expect exactly
 * `{ id, createdAt, updatedAt }`.
 */

/** Fields stripped from every JSON response. */
const INTERNAL_FIELDS = ['_id', '__v'];

/**
 * Builds the `toJSON` / `toObject` options shared by all schemas.
 *
 * @param {string[]} [hiddenFields] Extra paths to strip (e.g. `password`).
 */
function buildSerializationOptions(hiddenFields = []) {
  const stripped = [...INTERNAL_FIELDS, ...hiddenFields];

  return {
    virtuals: true,
    versionKey: false,
    transform(_document, plain) {
      // Mongoose's built-in `id` virtual already holds the hex string.
      for (const field of stripped) {
        delete plain[field];
      }

      return plain;
    },
  };
}

/**
 * Base options applied to every schema: timestamps plus consistent
 * serialisation. Spread this into `new Schema(definition, { ... })`.
 *
 * @param {string[]} [hiddenFields]
 */
function baseSchemaOptions(hiddenFields = []) {
  return {
    timestamps: true,
    toJSON: buildSerializationOptions(hiddenFields),
    toObject: buildSerializationOptions(hiddenFields),
  };
}

/**
 * Mongoose accepts `NaN` and `Infinity` into Number paths, and both poison
 * every downstream calculation in a discussion tree. Reject them at the door.
 */
const finiteNumber = {
  validator: (value) => typeof value === 'number' && Number.isFinite(value),
  message: '{PATH} must be a finite number',
};

export { baseSchemaOptions, buildSerializationOptions, finiteNumber };
