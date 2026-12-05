
const { z } = require("zod");

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid Product ID");

const addToCartSchema = z.object({
  productId: objectIdSchema,
  quantity: z.number().int().min(1).default(1),
});

const updateCartItemSchema = z.object({
  productId: objectIdSchema,
  quantity: z.number().int().min(1),
});

const removeFromCartSchema = z.object({
  productId: objectIdSchema,
});

module.exports = {
  addToCartSchema,
  updateCartItemSchema,
  removeFromCartSchema,
};
