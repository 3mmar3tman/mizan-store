
const { z } = require("zod");

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(120),

  description: z.string().trim().min(10),

  price: z.coerce.number().positive(),

  category: z.enum(["coffee", "matcha", "equipment"]),

  stock: z.coerce.number().int().min(0).optional(),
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
