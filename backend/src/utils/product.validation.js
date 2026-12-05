const { z } = require("zod");

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(120),

  description: z.string().trim().min(10),

  price: z.coerce.number().positive(),

  category: z.enum(["coffee", "matcha", "equipment"]),

  images: z.array(z.string().url()).optional(),

  stock: z.coerce.number().int().min(0).optional(),
});

const updateProductSchema = createProductSchema.partial();

module.exports = {
  createProductSchema,
  updateProductSchema,
};