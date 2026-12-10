const { z } = require("zod");

const trimString = (schema) =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : value),
    schema
  );

const storeDescriptionSchema = z.object({
  en: trimString(z.string().max(600)),
  ar: trimString(z.string().max(600)),
});

const updateSettingsSchema = z.object({
  storeName: trimString(z.string().min(2).max(80)),

  storeDescription: storeDescriptionSchema,

  supportEmail: trimString(
    z.union([
      z.literal(""),
      z.string().email("Please provide a valid email address").max(254),
    ])
  ),

  supportPhone: trimString(
    z.union([
      z.literal(""),
      z
        .string()
        .max(30)
        .regex(
          /^[0-9+\-()\s]{5,30}$/,
          "Please provide a valid phone number"
        ),
    ])
  ),

  lowStockThreshold: z.coerce.number().int().min(1).max(1000),
});

module.exports = {
  updateSettingsSchema,
};
