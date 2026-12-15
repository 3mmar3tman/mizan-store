const test = require("node:test");
const assert = require("node:assert/strict");

const cloudinary = require("../src/config/cloudinary");
const {
  MAX_PRODUCT_IMAGE_BYTES,
  MAX_PRODUCT_IMAGES,
  PRODUCT_IMAGE_FOLDER,
  PRODUCT_IMAGE_FORMATS,
  createProductImageUploadSignature,
  isCloudinaryProductImageUrl,
  normalizeProductImagesInput,
} = require("../src/utils/productImages");
const {
  createProductSchema,
  updateProductSchema,
} = require("../src/utils/product.validation");

const CLOUD_NAME = "zb6wngrz";
const VALID_IMAGE =
  `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/v1712345678/mizan/products/abc123.webp`;

const previousCloudName = process.env.CLOUDINARY_CLOUD_NAME;

test.before(() => {
  process.env.CLOUDINARY_CLOUD_NAME = CLOUD_NAME;
});

test.after(() => {
  if (previousCloudName === undefined) {
    delete process.env.CLOUDINARY_CLOUD_NAME;
  } else {
    process.env.CLOUDINARY_CLOUD_NAME = previousCloudName;
  }
});

test("accepts Cloudinary product image URLs in mizan/products", () => {
  const urls = [
    VALID_IMAGE,
    `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/mizan/products/abc.jpg`,
    `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/c_fill,w_800/v12/mizan/products/abc.png`,
  ];

  for (const url of urls) {
    assert.equal(
      isCloudinaryProductImageUrl(url),
      true,
      `expected ${url} to be accepted`
    );
  }
});

test("rejects non-Cloudinary, insecure, and out-of-folder URLs", () => {
  const rejected = [
    "",
    "not a url",
    `http://res.cloudinary.com/${CLOUD_NAME}/image/upload/mizan/products/a.jpg`,
    `https://example.com/${CLOUD_NAME}/image/upload/mizan/products/a.jpg`,
    `https://res.cloudinary.com/other-cloud/image/upload/mizan/products/a.jpg`,
    `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/other-folder/a.jpg`,
    `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/other/mizan/products/a.jpg`,
    `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/mizan/other/a.jpg`,
    `https://user:pass@res.cloudinary.com/${CLOUD_NAME}/image/upload/mizan/products/a.jpg`,
    `https://res.cloudinary.com:8443/${CLOUD_NAME}/image/upload/mizan/products/a.jpg`,
    `${VALID_IMAGE}?x=1`,
    `${VALID_IMAGE}#fragment`,
    "javascript:alert(1)",
  ];

  for (const value of rejected) {
    assert.equal(
      isCloudinaryProductImageUrl(value),
      false,
      `expected ${JSON.stringify(value)} to be rejected`
    );
  }

  assert.equal(isCloudinaryProductImageUrl(undefined), false);
});

test("normalizes repeated fields, JSON arrays, and empty values", () => {
  assert.equal(normalizeProductImagesInput(undefined), undefined);
  assert.equal(normalizeProductImagesInput(null), undefined);
  assert.equal(normalizeProductImagesInput(""), undefined);
  assert.equal(normalizeProductImagesInput("   "), undefined);
  assert.deepEqual(normalizeProductImagesInput(VALID_IMAGE), [
    VALID_IMAGE,
  ]);
  assert.deepEqual(
    normalizeProductImagesInput(JSON.stringify([VALID_IMAGE])),
    [VALID_IMAGE]
  );
  assert.deepEqual(normalizeProductImagesInput([VALID_IMAGE]), [
    VALID_IMAGE,
  ]);
  assert.equal(
    normalizeProductImagesInput("[not-json"),
    "[not-json"
  );
});

test("builds a signature that pins the folder and formats", () => {
  const env = {
    CLOUDINARY_CLOUD_NAME: CLOUD_NAME,
    CLOUDINARY_API_KEY: "test-key",
    CLOUDINARY_API_SECRET: "test-secret",
  };
  const now = 1_700_000_000_000;

  const signature = createProductImageUploadSignature({ now, env });

  assert.equal(signature.cloudName, CLOUD_NAME);
  assert.equal(signature.apiKey, "test-key");
  assert.equal(signature.timestamp, 1_700_000_000);
  assert.equal(signature.folder, PRODUCT_IMAGE_FOLDER);
  assert.equal(signature.allowedFormats, PRODUCT_IMAGE_FORMATS);
  assert.equal(signature.maxFileSize, undefined);
  assert.equal(
    signature.uploadUrl,
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`
  );

  const expectedSignature = cloudinary.utils.api_sign_request(
    {
      folder: PRODUCT_IMAGE_FOLDER,
      allowed_formats: PRODUCT_IMAGE_FORMATS,
      timestamp: 1_700_000_000,
    },
    "test-secret"
  );

  assert.equal(signature.signature, expectedSignature);
  assert.equal(signature.apiSecret, undefined);
});

test("trims surrounding whitespace and newlines from Cloudinary credentials", () => {
  const env = {
    CLOUDINARY_CLOUD_NAME: `  ${CLOUD_NAME}\n`,
    CLOUDINARY_API_KEY: "\ttest-key\r\n",
    CLOUDINARY_API_SECRET: " test-secret\n ",
  };
  const now = 1_700_000_000_000;

  assert.deepEqual(cloudinary.resolveCloudinaryCredentials(env), {
    cloudName: CLOUD_NAME,
    apiKey: "test-key",
    apiSecret: "test-secret",
  });

  const signature = createProductImageUploadSignature({ now, env });

  assert.equal(signature.cloudName, CLOUD_NAME);
  assert.equal(signature.apiKey, "test-key");
  assert.equal(
    signature.uploadUrl,
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`
  );

  const expectedSignature = cloudinary.utils.api_sign_request(
    {
      folder: PRODUCT_IMAGE_FOLDER,
      allowed_formats: PRODUCT_IMAGE_FORMATS,
      timestamp: 1_700_000_000,
    },
    "test-secret"
  );

  assert.equal(signature.signature, expectedSignature);
});

test("refuses to sign when Cloudinary is not configured or has invalid credentials", () => {
  const invalidEnvs = [
    {
      CLOUDINARY_CLOUD_NAME: CLOUD_NAME,
    },
    {
      CLOUDINARY_CLOUD_NAME: "   \n\t ",
      CLOUDINARY_API_KEY: "test-key",
      CLOUDINARY_API_SECRET: "test-secret",
    },
    {
      CLOUDINARY_CLOUD_NAME: CLOUD_NAME,
      CLOUDINARY_API_KEY: "\r\n ",
      CLOUDINARY_API_SECRET: "test-secret",
    },
    {
      CLOUDINARY_CLOUD_NAME: CLOUD_NAME,
      CLOUDINARY_API_KEY: "test-key",
      CLOUDINARY_API_SECRET: "  \n  ",
    },
    {
      CLOUDINARY_CLOUD_NAME: CLOUD_NAME,
      CLOUDINARY_API_KEY: 12345,
      CLOUDINARY_API_SECRET: "test-secret",
    },
  ];

  for (const env of invalidEnvs) {
    assert.throws(
      () => createProductImageUploadSignature({ env }),
      (error) => {
        assert.equal(error.statusCode, 503);
        assert.match(error.message, /not configured/);
        return true;
      }
    );
  }
});

test("product validation accepts up to five Cloudinary URLs", () => {
  const images = Array.from(
    { length: MAX_PRODUCT_IMAGES },
    (_, index) => `${VALID_IMAGE}${index}`
  );

  const result = createProductSchema.safeParse({
    name: "Coffee",
    description: "A delicious coffee",
    price: "100",
    category: "coffee",
    images,
  });

  assert.equal(result.success, true);
  assert.deepEqual(result.data.images, images);
});

test("product validation accepts a JSON-encoded images field", () => {
  const result = createProductSchema.safeParse({
    name: "Coffee",
    description: "A delicious coffee",
    price: "100",
    category: "coffee",
    images: JSON.stringify([VALID_IMAGE]),
  });

  assert.equal(result.success, true);
  assert.deepEqual(result.data.images, [VALID_IMAGE]);
});

test("product validation rejects too many or invalid image URLs", () => {
  const base = {
    name: "Coffee",
    description: "A delicious coffee",
    price: "100",
    category: "coffee",
  };
  const tooMany = Array.from(
    { length: MAX_PRODUCT_IMAGES + 1 },
    (_, index) => `${VALID_IMAGE}${index}`
  );

  const tooManyResult = createProductSchema.safeParse({
    ...base,
    images: tooMany,
  });

  assert.equal(tooManyResult.success, false);
  assert.match(
    tooManyResult.error.issues[0].message,
    /at most 5 images/
  );

  const invalidResult = createProductSchema.safeParse({
    ...base,
    images: ["https://example.com/not-cloudinary.jpg"],
  });

  assert.equal(invalidResult.success, false);
  assert.match(
    invalidResult.error.issues[0].message,
    /Cloudinary image/
  );
});

test("update validation also accepts image URLs and active state", () => {
  const result = updateProductSchema.safeParse({
    images: [VALID_IMAGE],
    isActive: "false",
  });

  assert.equal(result.success, true);
  assert.deepEqual(result.data.images, [VALID_IMAGE]);
  assert.equal(result.data.isActive, false);
});
