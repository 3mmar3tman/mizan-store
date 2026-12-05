const { z } = require("zod");

const updateOrderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]),
});

const checkoutSchema = z.object({
  fullName: z.string().trim().min(3).max(100),
  phone: z.string().trim().regex(/^01[0125][0-9]{8}$/),
  city: z.string().trim().min(2).max(100),
  street: z.string().trim().min(5).max(200),
});

module.exports = {
  updateOrderStatusSchema,
  checkoutSchema,
};