const { z } = require("zod");

const {
  MAX_PRODUCT_IMAGES,
  isCloudinaryProductImageUrl,
  normalizeProductImagesInput,
} = require("./productImages");

const imageUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required")
  .max(2048, "Image URL is too long")
  .refine((value) => isCloudinaryProductImageUrl(value), {
    message:
      "Each image must be an HTTPS Cloudinary image in the mizan/products folder",
  });

const imagesSchema = z
  .preprocess(
    normalizeProductImagesInput,
    z
      .array(imageUrlSchema)
      .max(
        MAX_PRODUCT_IMAGES,
        `A product can have at most ${MAX_PRODUCT_IMAGES} images`
      )
      .optional()
  )
  .optional();

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(120),

  description: z.string().trim().min(10),

  price: z.coerce.number().positive(),

  category: z.enum(["coffee", "matcha", "equipment"]),

  stock: z.coerce.number().int().min(0).optional(),

  images: imagesSchema,
});

const booleanFromForm = z.preprocess(
  (value) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  },
  z.boolean()
);

const updateProductSchema = createProductSchema.partial().extend({
  isActive: booleanFromForm.optional(),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
};
