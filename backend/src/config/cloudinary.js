
const cloudinary = require("cloudinary").v2;

const normalizeCloudinaryCredential = (value) => {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();

  return trimmed === "" ? undefined : trimmed;
};

/**
 * Normalize Cloudinary credentials from an environment object by trimming
 * surrounding whitespace and rejecting missing, non-string, or blank values.
 */
const resolveCloudinaryCredentials = (env = process.env) => {
  const source = env && typeof env === "object" ? env : {};

  return {
    cloudName: normalizeCloudinaryCredential(source.CLOUDINARY_CLOUD_NAME),
    apiKey: normalizeCloudinaryCredential(source.CLOUDINARY_API_KEY),
    apiSecret: normalizeCloudinaryCredential(source.CLOUDINARY_API_SECRET),
  };
};

const { cloudName, apiKey, apiSecret } = resolveCloudinaryCredentials();

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
});

cloudinary.resolveCloudinaryCredentials = resolveCloudinaryCredentials;

module.exports = cloudinary;
