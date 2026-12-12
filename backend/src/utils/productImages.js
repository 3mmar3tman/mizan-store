const cloudinary = require("../config/cloudinary");
const AppError = require("./AppError");

const PRODUCT_IMAGE_FOLDER = "mizan/products";
const PRODUCT_IMAGE_FORMATS = "jpg,png,webp";
const MAX_PRODUCT_IMAGES = 5;
const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PRODUCT_IMAGE_URL_LENGTH = 2048;

const CLOUDINARY_RESOURCE_HOST = "res.cloudinary.com";
const CLOUDINARY_UPLOAD_PATH = /^v\d+$/;

const isCloudinaryProductImageUrl = (
  value,
  { cloudName = process.env.CLOUDINARY_CLOUD_NAME } = {}
) => {
  if (
    typeof value !== "string" ||
    typeof cloudName !== "string" ||
    cloudName.trim() === ""
  ) {
    return false;
  }

  const trimmed = value.trim();

  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_PRODUCT_IMAGE_URL_LENGTH
  ) {
    return false;
  }

  let url;

  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }

  if (
    url.protocol !== "https:" ||
    url.hostname !== CLOUDINARY_RESOURCE_HOST ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash
  ) {
    return false;
  }

  const segments = url.pathname.split("/").filter(Boolean);

  if (
    segments[0] !== cloudName.trim() ||
    segments[1] !== "image" ||
    segments[2] !== "upload"
  ) {
    return false;
  }

  // URLs look like /<cloud>/image/upload/[transform/]v<version>/<folder>/<id>.
  // When a version is present, require the folder to start immediately after
  // the first version segment so a different folder cannot masquerade as
  // mizan/products by embedding those words deeper in the path.
  const versionIndex = segments.findIndex(
    (segment, index) => index >= 3 && CLOUDINARY_UPLOAD_PATH.test(segment)
  );

  const folderIndex = versionIndex === -1 ? 3 : versionIndex + 1;

  if (
    segments[folderIndex] !== "mizan" ||
    segments[folderIndex + 1] !== "products"
  ) {
    return false;
  }

  return segments.length > folderIndex + 2;
};

const normalizeProductImagesInput = (value) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();

  if (trimmed === "") {
    return undefined;
  }

  if (trimmed.startsWith("[")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // Let the schema reject malformed JSON with a normal validation error.
      return value;
    }
  }

  return [trimmed];
};

const assertValidProductImageUrls = (urls, options) => {
  for (const url of urls) {
    if (!isCloudinaryProductImageUrl(url, options)) {
      throw new AppError(
        "Each product image must be an HTTPS Cloudinary image in the mizan/products folder",
        400
      );
    }
  }
};

const getCloudinaryImageConfig = (env = process.env) => {
  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError("Image uploads are not configured", 503);
  }

  return { cloudName, apiKey, apiSecret };
};

/**
 * Build a short-lived signature that lets an authenticated admin upload a
 * product image directly from the browser to Cloudinary.
 *
 * The folder, allowed formats, and size limit are part of the signed payload,
 * so the browser cannot redirect uploads to another folder or remove the
 * restrictions. The API secret never leaves the server.
 */
const createProductImageUploadSignature = ({
  now = Date.now(),
  env = process.env,
} = {}) => {
  const { cloudName, apiKey, apiSecret } = getCloudinaryImageConfig(env);
  const timestamp = Math.floor(now / 1000);

  const signedParams = {
    folder: PRODUCT_IMAGE_FOLDER,
    allowed_formats: PRODUCT_IMAGE_FORMATS,
    max_file_size: MAX_PRODUCT_IMAGE_BYTES,
    timestamp,
  };

  return {
    cloudName,
    apiKey,
    timestamp,
    signature: cloudinary.utils.api_sign_request(
      signedParams,
      apiSecret
    ),
    folder: signedParams.folder,
    allowedFormats: signedParams.allowed_formats,
    maxFileSize: signedParams.max_file_size,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cloudName
    )}/image/upload`,
  };
};

module.exports = {
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_IMAGE_BYTES,
  MAX_PRODUCT_IMAGE_URL_LENGTH,
  PRODUCT_IMAGE_FOLDER,
  PRODUCT_IMAGE_FORMATS,
  assertValidProductImageUrls,
  createProductImageUploadSignature,
  getCloudinaryImageConfig,
  isCloudinaryProductImageUrl,
  normalizeProductImagesInput,
};
